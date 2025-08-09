
const logger = require('./logger');

class RateLimiter {
    constructor() {
        this.userLimits = new Map();
        this.commandLimits = new Map();
        this.globalLimits = new Map();
        
        // Cấu hình giới hạn
        this.config = {
            user: {
                maxRequests: 30,        // 30 lệnh/phút
                windowMs: 60 * 1000,    // 1 phút
                blockDuration: 5 * 60 * 1000  // Block 5 phút
            },
            command: {
                heavy: {                 // Lệnh nặng (AI, download...)
                    maxRequests: 3,
                    windowMs: 60 * 1000,
                    blockDuration: 2 * 60 * 1000
                },
                normal: {               // Lệnh thường
                    maxRequests: 10,
                    windowMs: 60 * 1000,
                    blockDuration: 60 * 1000
                }
            },
            global: {
                maxRequests: 1000,      // 1000 lệnh/phút toàn bot
                windowMs: 60 * 1000
            }
        };

        this.heavyCommands = ['gemini', 'chatgpt', 'down', 'autodown', 'weather', 'search'];
        this.startCleanup();
    }

    startCleanup() {
        // Cleanup expired limits every 5 minutes
        setInterval(() => {
            this.cleanupExpiredLimits();
        }, 5 * 60 * 1000);
    }

    checkUserLimit(userId) {
        const now = Date.now();
        const userKey = `user_${userId}`;
        const limit = this.userLimits.get(userKey) || { requests: [], blocked: false, blockedUntil: 0 };

        // Kiểm tra nếu user đang bị block
        if (limit.blocked && now < limit.blockedUntil) {
            const remainingTime = Math.ceil((limit.blockedUntil - now) / 1000);
            return {
                allowed: false,
                reason: `Bạn đang bị giới hạn. Thời gian còn lại: ${remainingTime}s`,
                retryAfter: remainingTime
            };
        } else if (limit.blocked && now >= limit.blockedUntil) {
            // Unblock user
            limit.blocked = false;
            limit.requests = [];
        }

        // Lọc requests trong window
        const windowStart = now - this.config.user.windowMs;
        limit.requests = limit.requests.filter(time => time > windowStart);

        if (limit.requests.length >= this.config.user.maxRequests) {
            // Block user
            limit.blocked = true;
            limit.blockedUntil = now + this.config.user.blockDuration;
            this.userLimits.set(userKey, limit);
            
            logger.warn(`User ${userId} rate limited`, 'RATE_LIMIT');
            
            return {
                allowed: false,
                reason: `Quá nhiều yêu cầu! Bạn bị giới hạn ${this.config.user.blockDuration / 1000}s`,
                retryAfter: this.config.user.blockDuration / 1000
            };
        }

        limit.requests.push(now);
        this.userLimits.set(userKey, limit);

        return { allowed: true };
    }

    checkCommandLimit(userId, commandName) {
        const isHeavyCommand = this.heavyCommands.includes(commandName);
        const config = isHeavyCommand ? this.config.command.heavy : this.config.command.normal;
        
        const now = Date.now();
        const commandKey = `${commandName}_${userId}`;
        const limit = this.commandLimits.get(commandKey) || { requests: [], blocked: false, blockedUntil: 0 };

        // Kiểm tra block
        if (limit.blocked && now < limit.blockedUntil) {
            const remainingTime = Math.ceil((limit.blockedUntil - now) / 1000);
            return {
                allowed: false,
                reason: `Lệnh ${commandName} bị giới hạn. Thời gian còn lại: ${remainingTime}s`,
                retryAfter: remainingTime
            };
        } else if (limit.blocked && now >= limit.blockedUntil) {
            limit.blocked = false;
            limit.requests = [];
        }

        // Lọc requests
        const windowStart = now - config.windowMs;
        limit.requests = limit.requests.filter(time => time > windowStart);

        if (limit.requests.length >= config.maxRequests) {
            limit.blocked = true;
            limit.blockedUntil = now + config.blockDuration;
            this.commandLimits.set(commandKey, limit);
            
            logger.warn(`Command ${commandName} rate limited for user ${userId}`, 'RATE_LIMIT');
            
            return {
                allowed: false,
                reason: `Lệnh ${commandName} bị giới hạn ${config.blockDuration / 1000}s`,
                retryAfter: config.blockDuration / 1000
            };
        }

        limit.requests.push(now);
        this.commandLimits.set(commandKey, limit);
        return { allowed: true };
    }

    checkGlobalLimit() {
        const now = Date.now();
        const globalKey = 'global';
        const limit = this.globalLimits.get(globalKey) || { requests: [] };

        const windowStart = now - this.config.global.windowMs;
        limit.requests = limit.requests.filter(time => time > windowStart);

        if (limit.requests.length >= this.config.global.maxRequests) {
            logger.error('Global rate limit exceeded!', 'RATE_LIMIT');
            return {
                allowed: false,
                reason: 'Bot đang quá tải, vui lòng thử lại sau',
                retryAfter: 60
            };
        }

        limit.requests.push(now);
        this.globalLimits.set(globalKey, limit);
        return { allowed: true };
    }

    cleanupExpiredLimits() {
        const now = Date.now();
        
        // Cleanup user limits
        for (const [key, limit] of this.userLimits.entries()) {
            if (!limit.blocked && limit.requests.length === 0) {
                this.userLimits.delete(key);
            }
        }
        
        // Cleanup command limits
        for (const [key, limit] of this.commandLimits.entries()) {
            if (!limit.blocked && limit.requests.length === 0) {
                this.commandLimits.delete(key);
            }
        }

        logger.debug('Cleaned up expired rate limits', 'RATE_LIMIT');
    }

    getStats() {
        return {
            activeUsers: this.userLimits.size,
            activeCommands: this.commandLimits.size,
            globalRequests: this.globalLimits.get('global')?.requests?.length || 0
        };
    }
}

module.exports = new RateLimiter();
