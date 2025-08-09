module.exports.config = {
	name: "system",
	version: "1.0.1",
	hasPermssion: 0,
	credits: "Mirai Team",
	description: "Xem thông tin phần cứng mà bot đang sử dụng",
	commandCategory: "Thống kê",
	cooldowns: 5
};

function byte2mb(bytes) {
	const units = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];
	let l = 0, n = parseInt(bytes, 10) || 0;
	while (n >= 1024 && ++l) n = n / 1024;
	return `${n.toFixed(n < 10 && l > 0 ? 1 : 0)}${units[l]}`;
}

module.exports.run = async function({ api, event }) {
    const { threadID, messageID } = event;

    try {
        const process = require('process');
        const os = require('os');
        const healthMonitor = require('../../../utils/healthMonitor');
        const memoryManager = require('../../../utils/memoryManager');
        const rateLimiter = require('../../../utils/rateLimiter');

        const uptime = process.uptime();
        const memUsage = process.memoryUsage();
        const healthStatus = healthMonitor.getHealthStatus();
        const memStats = memoryManager.getMemoryStats();
        const rateLimitStats = rateLimiter.getStats();

        const formatUptime = (seconds) => {
            const days = Math.floor(seconds / 86400);
            const hours = Math.floor((seconds % 86400) / 3600);
            const minutes = Math.floor((seconds % 3600) / 60);
            const remainingSeconds = Math.floor(seconds % 60);

            return `${days}d ${hours}h ${minutes}m ${remainingSeconds}s`;
        };

        const formatBytes = (bytes) => {
            return Math.round(bytes / 1024 / 1024) + ' MB';
        };

        const getStatusEmoji = (status) => {
            switch(status) {
                case 'HEALTHY': return '🟢';
                case 'WARNING': return '🟡';
                case 'CRITICAL': return '🔴';
                default: return '⚪';
            }
        };

        let systemInfo = `🤖 **BOT 5 SAO - SYSTEM STATUS**\n\n`;
        systemInfo += `${getStatusEmoji(healthStatus.status)} **Trạng thái:** ${healthStatus.status}\n\n`;

        systemInfo += `⏱️ **Uptime:** ${formatUptime(uptime)}\n`;
        systemInfo += `💾 **Memory:** ${formatBytes(memUsage.heapUsed)} / ${formatBytes(memUsage.heapTotal)}\n`;
        systemInfo += `📊 **RSS:** ${formatBytes(memUsage.rss)}\n`;
        systemInfo += `🔄 **External:** ${formatBytes(memUsage.external)}\n\n`;

        systemInfo += `📈 **Performance:**\n`;
        systemInfo += `   • Commands: ${healthStatus.commands.total} (${healthStatus.commands.success}✅ ${healthStatus.commands.failed}❌)\n`;
        systemInfo += `   • Error Rate: ${healthStatus.commands.errorRate}\n`;
        systemInfo += `   • Avg Response: ${healthStatus.commands.avgResponseTime}ms\n`;

        if (healthStatus.issues && healthStatus.issues.length > 0) {
            systemInfo += `\n⚠️ **Issues:**\n`;
            healthStatus.issues.forEach(issue => {
                systemInfo += `   • ${issue}\n`;
            });
        }

        return api.sendMessage(systemInfo, event.threadID, event.messageID);
    } catch (error) {
        console.error('System command error:', error);
        return api.sendMessage('❌ Có lỗi xảy ra khi lấy thông tin hệ thống', event.threadID, event.messageID);
    }
};