
const fs = require('fs-extra');
const logger = require('./logger');

class MemoryManager {
    constructor() {
        this.memoryThreshold = 500 * 1024 * 1024; // 500MB
        this.checkInterval = 5 * 60 * 1000; // 5 phút
        this.startMonitoring();
    }

    startMonitoring() {
        setInterval(() => {
            this.checkMemoryUsage();
            this.cleanupCache();
        }, this.checkInterval);
    }

    checkMemoryUsage() {
        const memUsage = process.memoryUsage();
        const usedMB = Math.round(memUsage.heapUsed / 1024 / 1024);
        const totalMB = Math.round(memUsage.heapTotal / 1024 / 1024);

        logger.debug(`Memory Usage: ${usedMB}MB / ${totalMB}MB`, 'MEMORY');

        if (memUsage.heapUsed > this.memoryThreshold) {
            logger.warn(`High memory usage detected: ${usedMB}MB`, 'MEMORY');
            this.forceGarbageCollection();
        }
    }

    forceGarbageCollection() {
        if (global.gc) {
            global.gc();
            logger.info('Forced garbage collection', 'MEMORY');
        } else {
            logger.warn('Garbage collection not available. Start with --expose-gc flag', 'MEMORY');
        }
    }

    cleanupCache() {
        const cacheConfig = global.config.autoCleanCache;
        if (!cacheConfig || !cacheConfig.Enable) return;

        cacheConfig.CachePaths.forEach(cachePath => {
            if (fs.existsSync(cachePath)) {
                const files = fs.readdirSync(cachePath);
                const cutoffTime = Date.now() - (2 * 60 * 60 * 1000); // 2 giờ

                files.forEach(file => {
                    const filePath = `${cachePath}/${file}`;
                    const stats = fs.statSync(filePath);
                    
                    if (stats.mtime.getTime() < cutoffTime) {
                        const ext = file.substring(file.lastIndexOf('.'));
                        if (cacheConfig.AllowFileExtension.includes(ext)) {
                            fs.unlinkSync(filePath);
                            logger.debug(`Cleaned cache file: ${file}`, 'CACHE');
                        }
                    }
                });
            }
        });
    }

    getMemoryStats() {
        const memUsage = process.memoryUsage();
        return {
            heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024),
            heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024),
            external: Math.round(memUsage.external / 1024 / 1024),
            rss: Math.round(memUsage.rss / 1024 / 1024)
        };
    }
}

module.exports = new MemoryManager();
