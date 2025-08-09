
const fs = require('fs-extra');
const path = require('path');

class Logger {
    constructor() {
        this.logDir = './logs';
        this.ensureLogDir();
    }

    ensureLogDir() {
        if (!fs.existsSync(this.logDir)) {
            fs.mkdirSync(this.logDir, { recursive: true });
        }
    }

    formatMessage(level, message, category = 'GENERAL') {
        const timestamp = new Date().toISOString();
        return `[${timestamp}] [${level}] [${category}] ${message}`;
    }

    writeToFile(filename, message) {
        const filePath = path.join(this.logDir, filename);
        fs.appendFileSync(filePath, message + '\n');
    }

    info(message, category) {
        const formatted = this.formatMessage('INFO', message, category);
        console.log('\x1b[32m%s\x1b[0m', formatted);
        this.writeToFile('info.log', formatted);
    }

    warn(message, category) {
        const formatted = this.formatMessage('WARN', message, category);
        console.warn('\x1b[33m%s\x1b[0m', formatted);
        this.writeToFile('warn.log', formatted);
    }

    error(message, category, error = null) {
        const formatted = this.formatMessage('ERROR', message, category);
        console.error('\x1b[31m%s\x1b[0m', formatted);
        
        if (error) {
            const errorDetails = `${formatted}\nStack: ${error.stack}`;
            this.writeToFile('errors.log', errorDetails);
        } else {
            this.writeToFile('errors.log', formatted);
        }
    }

    debug(message, category) {
        if (process.env.NODE_ENV !== 'production') {
            const formatted = this.formatMessage('DEBUG', message, category);
            console.log('\x1b[36m%s\x1b[0m', formatted);
            this.writeToFile('debug.log', formatted);
        }
    }

    performance(commandName, executionTime, userId) {
        const message = `Command: ${commandName}, User: ${userId}, Time: ${executionTime}ms`;
        const formatted = this.formatMessage('PERF', message, 'PERFORMANCE');
        this.writeToFile('performance.log', formatted);
        
        if (executionTime > 5000) { // Warn if command takes more than 5 seconds
            this.warn(`Slow command execution: ${message}`, 'PERFORMANCE');
        }
    }

    // Log cleanup - chỉ giữ logs 30 ngày
    cleanupOldLogs() {
        const logFiles = fs.readdirSync(this.logDir);
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - 30);

        logFiles.forEach(file => {
            const filePath = path.join(this.logDir, file);
            const stats = fs.statSync(filePath);
            
            if (stats.mtime < cutoffDate) {
                fs.unlinkSync(filePath);
                this.info(`Deleted old log file: ${file}`, 'CLEANUP');
            }
        });
    }
}

module.exports = new Logger();
