
const logger = require('./logger');

class RateLimiter {
    constructor() {
        this.limits = new Map();
        this.globalLimits = new Map();
        this.stats = {
            totalRequests: 0,
            blockedRequests: 0,
            globalRequests: 0
        };

        // Rate limit configurations
        this.config = {
            user: {
                maxRequests: 10,
                window: 60 * 1000, // 1 minute
                blockDuration: 5 * 60 * 1000 // 5 minutes
            },
            thread: {
                maxRequests: 50,
                window: 60 * 1000, // 1 minute
                blockDuration: 2 * 60 * 1000 // 2 minutes
            },
            global: {
                maxRequests: 1000,
                window: 60 * 1000, // 1 minute
                blockDuration: 10 * 1000 // 10 seconds
            },
            command: {
                cooldown: 3 * 1000 // 3 seconds default
            }
        };

        // Auto cleanup old entries
        setInterval(() => {
            this.cleanup();
        }, 5 * 60 * 1000); // Every 5 minutes
    }

    checkUserLimit(userID, commandName = null) {
        const now = Date.now();
        const key = `user_${userID}`;
        
        if (!this.limits.has(key)) {
            this.limits.set(key, {
                requests: [],
                blocked: false,
                blockExpiry: 0
            });
        }

        const userLimit = this.limits.get(key);
        
        // Check if user is currently blocked
        if (userLimit.blocked && now < userLimit.blockExpiry) {
            this.stats.blockedRequests++;
            return {
                allowed: false,
                reason: 'USER_BLOCKED',
                retryAfter: userLimit.blockExpiry - now
            };
        }

        // Remove expired requests
        userLimit.requests = userLimit.requests.filter(
            timestamp => now - timestamp < this.config.user.window
        );

        // Check rate limit
        if (userLimit.requests.length >= this.config.user.maxRequests) {
            userLimit.blocked = true;
            userLimit.blockExpiry = now + this.config.user.blockDuration;
            
            logger.warn(`User ${userID} rate limited`, 'RATE_LIMIT');
            this.stats.blockedRequests++;
            
            return {
                allowed: false,
                reason: 'RATE_LIMIT_EXCEEDED',
                retryAfter: this.config.user.blockDuration
            };
        }

        // Check command-specific cooldown
        if (commandName && global.client?.cooldowns) {
            const cooldownKey = `${userID}_${commandName}`;
            const lastUsed = global.client.cooldowns.get(cooldownKey);
            
            if (lastUsed && now - lastUsed < this.config.command.cooldown) {
                return {
                    allowed: false,
                    reason: 'COMMAND_COOLDOWN',
                    retryAfter: this.config.command.cooldown - (now - lastUsed)
                };
            }
            
            global.client.cooldowns.set(cooldownKey, now);
        }

        // Add request
        userLimit.requests.push(now);
        userLimit.blocked = false;
        this.stats.totalRequests++;

        return { allowed: true };
    }

    checkThreadLimit(threadID) {
        const now = Date.now();
        const key = `thread_${threadID}`;
        
        if (!this.limits.has(key)) {
            this.limits.set(key, {
                requests: [],
                blocked: false,
                blockExpiry: 0
            });
        }

        const threadLimit = this.limits.get(key);
        
        // Check if thread is currently blocked
        if (threadLimit.blocked && now < threadLimit.blockExpiry) {
            this.stats.blockedRequests++;
            return {
                allowed: false,
                reason: 'THREAD_BLOCKED',
                retryAfter: threadLimit.blockExpiry - now
            };
        }

        // Remove expired requests
        threadLimit.requests = threadLimit.requests.filter(
            timestamp => now - timestamp < this.config.thread.window
        );

        // Check rate limit
        if (threadLimit.requests.length >= this.config.thread.maxRequests) {
            threadLimit.blocked = true;
            threadLimit.blockExpiry = now + this.config.thread.blockDuration;
            
            logger.warn(`Thread ${threadID} rate limited`, 'RATE_LIMIT');
            this.stats.blockedRequests++;
            
            return {
                allowed: false,
                reason: 'THREAD_RATE_LIMIT_EXCEEDED',
                retryAfter: this.config.thread.blockDuration
            };
        }

        // Add request
        threadLimit.requests.push(now);
        threadLimit.blocked = false;

        return { allowed: true };
    }

    checkGlobalLimit() {
        const now = Date.now();
        const key = 'global';
        
        if (!this.globalLimits.has(key)) {
            this.globalLimits.set(key, {
                requests: [],
                blocked: false,
                blockExpiry: 0
            });
        }

        const globalLimit = this.globalLimits.get(key);
        
        // Check if globally blocked
        if (globalLimit.blocked && now < globalLimit.blockExpiry) {
            this.stats.blockedRequests++;
            return {
                allowed: false,
                reason: 'GLOBAL_BLOCKED',
                retryAfter: globalLimit.blockExpiry - now
            };
        }

        // Remove expired requests
        globalLimit.requests = globalLimit.requests.filter(
            timestamp => now - timestamp < this.config.global.window
        );

        // Check global rate limit
        if (globalLimit.requests.length >= this.config.global.maxRequests) {
            globalLimit.blocked = true;
            globalLimit.blockExpiry = now + this.config.global.blockDuration;
            
            logger.warn('Global rate limit exceeded', 'RATE_LIMIT');
            this.stats.blockedRequests++;
            
            return {
                allowed: false,
                reason: 'GLOBAL_RATE_LIMIT_EXCEEDED',
                retryAfter: this.config.global.blockDuration
            };
        }

        // Add request
        globalLimit.requests.push(now);
        globalLimit.blocked = false;
        this.stats.globalRequests++;

        return { allowed: true };
    }

    checkAllLimits(userID, threadID, commandName = null) {
        // Check global limit first
        const globalCheck = this.checkGlobalLimit();
        if (!globalCheck.allowed) {
            return globalCheck;
        }

        // Check user limit
        const userCheck = this.checkUserLimit(userID, commandName);
        if (!userCheck.allowed) {
            return userCheck;
        }

        // Check thread limit
        const threadCheck = this.checkThreadLimit(threadID);
        if (!threadCheck.allowed) {
            return threadCheck;
        }

        return { allowed: true };
    }

    unblockUser(userID) {
        const key = `user_${userID}`;
        if (this.limits.has(key)) {
            const userLimit = this.limits.get(key);
            userLimit.blocked = false;
            userLimit.blockExpiry = 0;
            userLimit.requests = [];
            logger.info(`User ${userID} unblocked`, 'RATE_LIMIT');
        }
    }

    unblockThread(threadID) {
        const key = `thread_${threadID}`;
        if (this.limits.has(key)) {
            const threadLimit = this.limits.get(key);
            threadLimit.blocked = false;
            threadLimit.blockExpiry = 0;
            threadLimit.requests = [];
            logger.info(`Thread ${threadID} unblocked`, 'RATE_LIMIT');
        }
    }

    cleanup() {
        const now = Date.now();
        let cleaned = 0;

        // Clean up expired user/thread limits
        for (const [key, limit] of this.limits) {
            if (limit.blocked && now > limit.blockExpiry) {
                limit.blocked = false;
                limit.blockExpiry = 0;
            }
            
            // Remove old requests
            const oldLength = limit.requests.length;
            limit.requests = limit.requests.filter(
                timestamp => now - timestamp < Math.max(this.config.user.window, this.config.thread.window)
            );
            
            // Remove empty entries
            if (limit.requests.length === 0 && !limit.blocked) {
                this.limits.delete(key);
                cleaned++;
            }
        }

        // Clean up global limits
        for (const [key, limit] of this.globalLimits) {
            if (limit.blocked && now > limit.blockExpiry) {
                limit.blocked = false;
                limit.blockExpiry = 0;
            }
            
            limit.requests = limit.requests.filter(
                timestamp => now - timestamp < this.config.global.window
            );
        }

        if (cleaned > 0) {
            logger.debug(`Cleaned up ${cleaned} expired rate limit entries`, 'RATE_LIMIT');
        }
    }

    getStats() {
        return {
            ...this.stats,
            activeUsers: this.limits.size,
            blockedUsers: Array.from(this.limits.values()).filter(l => l.blocked).length,
            blockedRate: this.stats.totalRequests > 0 
                ? (this.stats.blockedRequests / this.stats.totalRequests * 100).toFixed(2) + '%'
                : '0%'
        };
    }

    updateConfig(newConfig) {
        this.config = { ...this.config, ...newConfig };
        logger.info('Rate limiter configuration updated', 'RATE_LIMIT');
    }

    resetStats() {
        this.stats = {
            totalRequests: 0,
            blockedRequests: 0,
            globalRequests: 0
        };
        logger.info('Rate limiter stats reset', 'RATE_LIMIT');
    }
}

module.exports = new RateLimiter();
