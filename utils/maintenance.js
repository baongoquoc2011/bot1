
const fs = require('fs-extra');
const path = require('path');
const { execSync } = require('child_process');
const logger = require('./logger');

class MaintenanceManager {
    constructor() {
        this.backupDir = './backups';
        this.maxBackups = 30; // Giữ 30 backup gần nhất
        this.startScheduledTasks();
    }

    startScheduledTasks() {
        // Backup hàng ngày lúc 3:00 AM
        const dailyBackup = () => {
            const now = new Date();
            if (now.getHours() === 3 && now.getMinutes() === 0) {
                this.createBackup();
            }
        };

        // Cleanup logs hàng tuần
        const weeklyCleanup = () => {
            const now = new Date();
            if (now.getDay() === 0 && now.getHours() === 2) { // Chủ nhật 2:00 AM
                this.cleanupOldLogs();
                this.cleanupOldBackups();
            }
        };

        setInterval(() => {
            dailyBackup();
            weeklyCleanup();
        }, 60 * 1000); // Check mỗi phút
    }

    async createBackup() {
        try {
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
            const backupPath = path.join(this.backupDir, `backup-${timestamp}`);
            
            await fs.ensureDir(backupPath);
            
            // Backup các thư mục quan trọng
            const importantDirs = [
                'modules/data',
                'modules/commands',
                'includes',
                'utils',
                'logs'
            ];
            
            const importantFiles = [
                'config.json',
                'package.json',
                'index.js',
                'niio-limit.js'
            ];

            for (const dir of importantDirs) {
                if (await fs.pathExists(dir)) {
                    await fs.copy(dir, path.join(backupPath, dir));
                }
            }

            for (const file of importantFiles) {
                if (await fs.pathExists(file)) {
                    await fs.copy(file, path.join(backupPath, file));
                }
            }

            // Tạo file thông tin backup
            const backupInfo = {
                timestamp: new Date().toISOString(),
                version: require('../package.json').version,
                files: await this.getFileList(backupPath),
                size: await this.getDirSize(backupPath)
            };

            await fs.writeJSON(path.join(backupPath, 'backup-info.json'), backupInfo, { spaces: 2 });
            
            logger.info(`Backup created successfully: ${backupPath}`, 'MAINTENANCE');
            
        } catch (error) {
            logger.error(`Backup failed: ${error.message}`, 'MAINTENANCE', error);
        }
    }

    async cleanupOldBackups() {
        try {
            if (!await fs.pathExists(this.backupDir)) return;

            const backups = await fs.readdir(this.backupDir);
            const backupDirs = backups.filter(name => name.startsWith('backup-'));
            
            backupDirs.sort((a, b) => b.localeCompare(a)); // Sắp xếp mới nhất trước

            if (backupDirs.length > this.maxBackups) {
                const toDelete = backupDirs.slice(this.maxBackups);
                
                for (const backup of toDelete) {
                    await fs.remove(path.join(this.backupDir, backup));
                    logger.info(`Deleted old backup: ${backup}`, 'MAINTENANCE');
                }
            }
            
        } catch (error) {
            logger.error(`Cleanup backups failed: ${error.message}`, 'MAINTENANCE', error);
        }
    }

    async cleanupOldLogs() {
        try {
            const logsDir = './logs';
            if (!await fs.pathExists(logsDir)) return;

            const logs = await fs.readdir(logsDir);
            const cutoffDate = new Date();
            cutoffDate.setDate(cutoffDate.getDate() - 30); // Xóa logs cũ hơn 30 ngày

            for (const log of logs) {
                const logPath = path.join(logsDir, log);
                const stats = await fs.stat(logPath);
                
                if (stats.mtime < cutoffDate) {
                    await fs.remove(logPath);
                    logger.info(`Deleted old log: ${log}`, 'MAINTENANCE');
                }
            }
            
        } catch (error) {
            logger.error(`Cleanup logs failed: ${error.message}`, 'MAINTENANCE', error);
        }
    }

    async getFileList(dir) {
        const files = [];
        
        async function scanDir(currentDir) {
            const items = await fs.readdir(currentDir);
            
            for (const item of items) {
                const itemPath = path.join(currentDir, item);
                const stats = await fs.stat(itemPath);
                
                if (stats.isDirectory()) {
                    await scanDir(itemPath);
                } else {
                    files.push(path.relative(dir, itemPath));
                }
            }
        }
        
        await scanDir(dir);
        return files;
    }

    async getDirSize(dir) {
        let size = 0;
        
        async function scanDir(currentDir) {
            const items = await fs.readdir(currentDir);
            
            for (const item of items) {
                const itemPath = path.join(currentDir, item);
                const stats = await fs.stat(itemPath);
                
                if (stats.isDirectory()) {
                    await scanDir(itemPath);
                } else {
                    size += stats.size;
                }
            }
        }
        
        await scanDir(dir);
        return size;
    }

    async restoreBackup(backupName) {
        try {
            const backupPath = path.join(this.backupDir, backupName);
            
            if (!await fs.pathExists(backupPath)) {
                throw new Error(`Backup not found: ${backupName}`);
            }

            // Tạo backup hiện tại trước khi restore
            await this.createBackup();
            
            // Copy files từ backup
            const items = await fs.readdir(backupPath);
            
            for (const item of items) {
                if (item === 'backup-info.json') continue;
                
                const srcPath = path.join(backupPath, item);
                const destPath = path.join('./', item);
                
                await fs.copy(srcPath, destPath, { overwrite: true });
            }
            
            logger.info(`Restored from backup: ${backupName}`, 'MAINTENANCE');
            
        } catch (error) {
            logger.error(`Restore failed: ${error.message}`, 'MAINTENANCE', error);
            throw error;
        }
    }

    async updateBot() {
        try {
            logger.info('Starting bot update...', 'MAINTENANCE');
            
            // Tạo backup trước khi update
            await this.createBackup();
            
            // Update dependencies
            execSync('npm update', { stdio: 'inherit' });
            
            // Restart bot
            logger.info('Bot updated successfully, restarting...', 'MAINTENANCE');
            process.exit(201); // Exit code để restart
            
        } catch (error) {
            logger.error(`Update failed: ${error.message}`, 'MAINTENANCE', error);
            throw error;
        }
    }
}

module.exports = new MaintenanceManager();
