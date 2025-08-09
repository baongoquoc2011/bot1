
const logger = require('./logger');
const fs = require('fs-extra');

class HealthMonitor {
    constructor() {
        this.metrics = {
            commands: {
                total: 0,
                success: 0,
                failed: 0,
                avgResponseTime: 0
            },
            memory: {
                current: 0,
                peak: 0,
                warnings: 0
            },
            uptime: {
                start: Date.now(),
                lastRestart: Date.now(),
                restartCount: 0
            },
            errors: {
                total: 0,
                critical: 0,
                last24h: []
            }
        };
        
        this.thresholds = {
            memory: 400 * 1024 * 1024,  // 400MB
            responseTime: 5000,          // 5s
            errorRate: 0.05              // 5%
        };

        this.startMonitoring();
    }

    startMonitoring() {
        // Cập nhật metrics mỗi phút
        setInterval(() => {
            this.updateMetrics();
            this.checkHealth();
        }, 60 * 1000);

        // Lưu report mỗi giờ
        setInterval(() => {
            this.saveHealthReport();
        }, 60 * 60 * 1000);
    }

    recordCommand(success, responseTime) {
        this.metrics.commands.total++;
        
        if (success) {
            this.metrics.commands.success++;
        } else {
            this.metrics.commands.failed++;
        }

        // Cập nhật avg response time
        const total = this.metrics.commands.total;
        const current = this.metrics.commands.avgResponseTime;
        this.metrics.commands.avgResponseTime = ((current * (total - 1)) + responseTime) / total;
    }

    recordError(severity = 'normal') {
        this.metrics.errors.total++;
        
        if (severity === 'critical') {
            this.metrics.errors.critical++;
        }

        // Lưu lỗi trong 24h gần nhất
        this.metrics.errors.last24h.push({
            timestamp: Date.now(),
            severity
        });

        // Cleanup lỗi cũ hơn 24h
        const cutoff = Date.now() - (24 * 60 * 60 * 1000);
        this.metrics.errors.last24h = this.metrics.errors.last24h.filter(
            error => error.timestamp > cutoff
        );
    }

    updateMetrics() {
        const memUsage = process.memoryUsage();
        const currentMem = memUsage.heapUsed;
        
        this.metrics.memory.current = currentMem;
        
        if (currentMem > this.metrics.memory.peak) {
            this.metrics.memory.peak = currentMem;
        }

        if (currentMem > this.thresholds.memory) {
            this.metrics.memory.warnings++;
        }
    }

    checkHealth() {
        const issues = [];
        
        // Kiểm tra memory
        if (this.metrics.memory.current > this.thresholds.memory) {
            issues.push(`High memory usage: ${Math.round(this.metrics.memory.current / 1024 / 1024)}MB`);
        }

        // Kiểm tra response time
        if (this.metrics.commands.avgResponseTime > this.thresholds.responseTime) {
            issues.push(`Slow response time: ${this.metrics.commands.avgResponseTime}ms`);
        }

        // Kiểm tra error rate
        if (this.metrics.commands.total > 0) {
            const errorRate = this.metrics.commands.failed / this.metrics.commands.total;
            if (errorRate > this.thresholds.errorRate) {
                issues.push(`High error rate: ${(errorRate * 100).toFixed(2)}%`);
            }
        }

        if (issues.length > 0) {
            logger.warn(`Health issues detected: ${issues.join(', ')}`, 'HEALTH');
        }
    }

    getHealthStatus() {
        const uptime = Date.now() - this.metrics.uptime.start;
        const memUsageMB = Math.round(this.metrics.memory.current / 1024 / 1024);
        const errorRate = this.metrics.commands.total > 0 
            ? (this.metrics.commands.failed / this.metrics.commands.total * 100).toFixed(2)
            : '0.00';

        return {
            status: this.isHealthy() ? 'HEALTHY' : 'WARNING',
            uptime: this.formatUptime(uptime),
            memory: `${memUsageMB}MB`,
            commands: {
                total: this.metrics.commands.total,
                success: this.metrics.commands.success,
                failed: this.metrics.commands.failed,
                errorRate: `${errorRate}%`,
                avgResponseTime: `${Math.round(this.metrics.commands.avgResponseTime)}ms`
            },
            errors: {
                total: this.metrics.errors.total,
                critical: this.metrics.errors.critical,
                last24h: this.metrics.errors.last24h.length
            }
        };
    }

    isHealthy() {
        return this.metrics.memory.current < this.thresholds.memory &&
               this.metrics.commands.avgResponseTime < this.thresholds.responseTime &&
               (this.metrics.commands.total === 0 || 
                (this.metrics.commands.failed / this.metrics.commands.total) < this.thresholds.errorRate);
    }

    formatUptime(ms) {
        const seconds = Math.floor(ms / 1000);
        const days = Math.floor(seconds / 86400);
        const hours = Math.floor((seconds % 86400) / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        
        return `${days}d ${hours}h ${minutes}m`;
    }

    saveHealthReport() {
        const report = {
            timestamp: new Date().toISOString(),
            ...this.getHealthStatus()
        };

        const reportPath = './logs/health-reports.jsonl';
        fs.appendFileSync(reportPath, JSON.stringify(report) + '\n');
        
        logger.info('Health report saved', 'HEALTH');
    }
}

module.exports = new HealthMonitor();
