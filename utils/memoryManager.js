
const logger = require('./logger');
const fs = require('fs-extra');
const path = require('path');

class MemoryManager {
    constructor() {
        this.config = {
            maxMemoryUsage: 450 * 1024 * 1024, // 450MB
            cleanupInterval: 10 * 60 * 1000,    // 10 minutes
            forceCleanupThreshold: 400 * 1024 * 1024, // 400MB
            monitorInterval: 60 * 1000          // 1 minute
        };
        
        this.stats = {
            totalCleanups: 0,
            lastCleanup: Date.now(),
            avgMemoryUsage: 0,
            peakMemoryUsage: 0
        };

        this.cachePaths = [
            './modules/commands/Tiện ích/cache',
            './modules/commands/Thống kê/cache',
            './modules/commands/Admin/cache',
            './modules/commands/Coin/cache',
            './modules/commands/Game/cache',
            './modules/commands/Nhóm/cache',
            './modules/commands/Tìm kiếm/cache',
            './modules/commands/Ảnh/cache',
            './logs',
            './temp'
        ];

        this.allowedExtensions = [
            '.png', '.jpg', '.jpeg', '.gif', '.mp4', '.mp3', '.m4a', 
            '.ttf', '.log', '.tmp', '.cache'
        ];
    }

    startMonitoring() {
        // Regular monitoring
        this.monitorInterval = setInterval(() => {
            this.checkMemoryUsage();
        }, this.config.monitorInterval);

        // Automatic cleanup
        this.cleanupInterval = setInterval(() => {
            this.performCleanup();
        }, this.config.cleanupInterval);

        logger.info('Memory monitoring started', 'MEMORY');
    }

    stopMonitoring() {
        if (this.monitorInterval) {
            clearInterval(this.monitorInterval);
        }
        if (this.cleanupInterval) {
            clearInterval(this.cleanupInterval);
        }
        logger.info('Memory monitoring stopped', 'MEMORY');
    }

    checkMemoryUsage() {
        const memUsage = process.memoryUsage();
        const currentUsage = memUsage.heapUsed;
        
        // Update statistics
        this.stats.avgMemoryUsage = (this.stats.avgMemoryUsage + currentUsage) / 2;
        
        if (currentUsage > this.stats.peakMemoryUsage) {
            this.stats.peakMemoryUsage = currentUsage;
        }

        // Force cleanup if memory usage is too high
        if (currentUsage > this.config.forceCleanupThreshold) {
            logger.warn(`High memory usage: ${Math.round(currentUsage / 1024 / 1024)}MB`, 'MEMORY');
            this.forceCleanup();
        }

        // Log memory stats (debug mode only)
        if (process.env.NODE_ENV !== 'production') {
            logger.debug(`Memory usage: ${Math.round(currentUsage / 1024 / 1024)}MB`, 'MEMORY');
        }
    }

    async performCleanup() {
        try {
            logger.info('Starting automatic memory cleanup', 'MEMORY');
            
            let totalFilesDeleted = 0;
            let totalSizeFreed = 0;

            // Clean cache directories
            for (const cachePath of this.cachePaths) {
                if (await fs.pathExists(cachePath)) {
                    const result = await this.cleanDirectory(cachePath);
                    totalFilesDeleted += result.files;
                    totalSizeFreed += result.size;
                }
            }

            // Force garbage collection if available
            if (global.gc) {
                global.gc();
            }

            // Clean Node.js cache
            this.clearRequireCache();

            this.stats.totalCleanups++;
            this.stats.lastCleanup = Date.now();

            logger.info(`Cleanup completed: ${totalFilesDeleted} files deleted, ${Math.round(totalSizeFreed / 1024 / 1024)}MB freed`, 'MEMORY');

        } catch (error) {
            logger.error('Memory cleanup failed', 'MEMORY', error);
        }
    }

    async forceCleanup() {
        logger.warn('Performing force cleanup due to high memory usage', 'MEMORY');
        
        try {
            // Aggressive cleanup
            await this.performCleanup();
            
            // Clear more caches
            if (global.client) {
                // Clear command cooldowns older than 1 hour
                const oneHourAgo = Date.now() - (60 * 60 * 1000);
                if (global.client.cooldowns) {
                    for (const [key, value] of global.client.cooldowns) {
                        if (value < oneHourAgo) {
                            global.client.cooldowns.delete(key);
                        }
                    }
                }

                // Clear old reactions and replies
                if (global.client.handleReaction) {
                    global.client.handleReaction = global.client.handleReaction.slice(-50); // Keep only last 50
                }
                if (global.client.handleReply) {
                    global.client.handleReply = global.client.handleReply.slice(-50); // Keep only last 50
                }
            }

            // Multiple garbage collections
            if (global.gc) {
                for (let i = 0; i < 3; i++) {
                    global.gc();
                    await new Promise(resolve => setTimeout(resolve, 100));
                }
            }

        } catch (error) {
            logger.error('Force cleanup failed', 'MEMORY', error);
        }
    }

    async cleanDirectory(dirPath, maxAge = 24 * 60 * 60 * 1000) { // 24 hours
        let filesDeleted = 0;
        let sizeFreed = 0;
        const cutoffTime = Date.now() - maxAge;

        try {
            const items = await fs.readdir(dirPath);
            
            for (const item of items) {
                const itemPath = path.join(dirPath, item);
                const stats = await fs.stat(itemPath);
                
                if (stats.isFile()) {
                    const shouldDelete = 
                        stats.mtime.getTime() < cutoffTime && 
                        this.allowedExtensions.some(ext => item.endsWith(ext));
                    
                    if (shouldDelete) {
                        await fs.unlink(itemPath);
                        filesDeleted++;
                        sizeFreed += stats.size;
                    }
                } else if (stats.isDirectory()) {
                    const result = await this.cleanDirectory(itemPath, maxAge);
                    filesDeleted += result.files;
                    sizeFreed += result.size;
                    
                    // Remove empty directories
                    try {
                        const remainingItems = await fs.readdir(itemPath);
                        if (remainingItems.length === 0) {
                            await fs.rmdir(itemPath);
                        }
                    } catch (e) {
                        // Directory not empty or other error, ignore
                    }
                }
            }
        } catch (error) {
            logger.debug(`Failed to clean directory ${dirPath}: ${error.message}`, 'MEMORY');
        }

        return { files: filesDeleted, size: sizeFreed };
    }

    clearRequireCache() {
        try {
            const cacheKeys = Object.keys(require.cache);
            let cleared = 0;
            
            cacheKeys.forEach(key => {
                // Only clear cache for command files and modules, not core files
                if (key.includes('/modules/commands/') || 
                    key.includes('/modules/events/') ||
                    key.includes('node_modules')) {
                    delete require.cache[key];
                    cleared++;
                }
            });
            
            if (cleared > 0) {
                logger.debug(`Cleared ${cleared} require cache entries`, 'MEMORY');
            }
        } catch (error) {
            logger.debug(`Failed to clear require cache: ${error.message}`, 'MEMORY');
        }
    }

    getMemoryStats() {
        const memUsage = process.memoryUsage();
        
        return {
            current: {
                rss: Math.round(memUsage.rss / 1024 / 1024),
                heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024),
                heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024),
                external: Math.round(memUsage.external / 1024 / 1024)
            },
            stats: {
                totalCleanups: this.stats.totalCleanups,
                lastCleanup: new Date(this.stats.lastCleanup).toISOString(),
                avgUsage: Math.round(this.stats.avgMemoryUsage / 1024 / 1024),
                peakUsage: Math.round(this.stats.peakMemoryUsage / 1024 / 1024)
            },
            thresholds: {
                maxUsage: Math.round(this.config.maxMemoryUsage / 1024 / 1024),
                forceCleanup: Math.round(this.config.forceCleanupThreshold / 1024 / 1024)
            }
        };
    }

    async optimizeDatabase() {
        try {
            // Optimize JSON databases by rewriting them
            const dataFiles = [
                './modules/data/data.json',
                './modules/data/autosetname.json',
                './modules/data/disable-command.json'
            ];

            for (const file of dataFiles) {
                if (await fs.pathExists(file)) {
                    const data = await fs.readJSON(file);
                    await fs.writeJSON(file, data, { spaces: 2 });
                }
            }

            logger.info('Database optimization completed', 'MEMORY');
        } catch (error) {
            logger.error('Database optimization failed', 'MEMORY', error);
        }
    }
}

module.exports = new MemoryManager();
