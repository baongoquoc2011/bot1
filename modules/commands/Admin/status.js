
module.exports.config = {
    name: "status",
    version: "1.0.0", 
    hasPermssion: 2,
    credits: "Admin",
    description: "Kiểm tra tình trạng hệ thống bot",
    commandCategory: "Admin",
    usages: "",
    cooldowns: 3
};

module.exports.run = async ({ api, event }) => {
    const healthMonitor = require('../../../utils/healthMonitor');
    const rateLimiter = require('../../../utils/rateLimiter');
    
    try {
        const healthStatus = healthMonitor.getHealthStatus();
        const memUsage = process.memoryUsage();
        const uptime = process.uptime();
        
        // Format uptime
        const hours = Math.floor(uptime / 3600);
        const minutes = Math.floor((uptime % 3600) / 60);
        const seconds = Math.floor(uptime % 60);
        
        const formatBytes = (bytes) => {
            return Math.round(bytes / 1024 / 1024) + 'MB';
        };
        
        let statusMsg = `🤖 **BOT SYSTEM STATUS**\n\n`;
        statusMsg += `📊 **Tổng quan:**\n`;
        statusMsg += `   • Trạng thái: ${healthStatus.status}\n`;
        statusMsg += `   • Uptime: ${hours}h ${minutes}m ${seconds}s\n`;
        statusMsg += `   • Memory: ${formatBytes(memUsage.heapUsed)}/${formatBytes(memUsage.heapTotal)}\n\n`;
        
        statusMsg += `📈 **Commands:**\n`;
        statusMsg += `   • Tổng: ${healthStatus.commands.total}\n`;
        statusMsg += `   • Thành công: ${healthStatus.commands.success}\n`;
        statusMsg += `   • Thất bại: ${healthStatus.commands.failed}\n`;
        statusMsg += `   • Error Rate: ${healthStatus.commands.errorRate}\n`;
        statusMsg += `   • Avg Response: ${healthStatus.commands.avgResponseTime}\n\n`;
        
        statusMsg += `🔧 **Rate Limits:**\n`;
        statusMsg += `   • User Commands: 5/phút\n`;
        statusMsg += `   • Thread Commands: 25/phút\n`;
        statusMsg += `   • Global Commands: 500/phút\n`;
        statusMsg += `   • Cooldown: 5 giây\n\n`;
        
        if (healthStatus.commands.errorRate.includes('100.00')) {
            statusMsg += `⚠️ **Cảnh báo:** Error rate cao - cần kiểm tra!`;
        } else {
            statusMsg += `✅ **Hệ thống hoạt động bình thường**`;
        }
        
        return api.sendMessage(statusMsg, event.threadID, event.messageID);
        
    } catch (error) {
        console.error('Status command error:', error);
        return api.sendMessage('❌ Lỗi khi lấy thông tin hệ thống', event.threadID, event.messageID);
    }
};
