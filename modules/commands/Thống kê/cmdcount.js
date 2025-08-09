
const fs = require('fs');
const path = require('path');

module.exports.config = {
    name: "cmdcount",
    version: "1.0.0",
    hasPermssion: 0,
    credits: "Admin",
    description: "Đếm tổng số lệnh trong bot",
    commandCategory: "Thống kê",
    usages: "",
    cooldowns: 5
};

module.exports.run = async function({ api, event }) {
    const { threadID, messageID } = event;
    
    try {
        const commandsPath = path.join(__dirname, '../');
        let totalCommands = 0;
        const categories = {};
        
        function countCommandsInDir(dir, category = null) {
            const items = fs.readdirSync(dir);
            let count = 0;
            
            for (const item of items) {
                const itemPath = path.join(dir, item);
                const stat = fs.statSync(itemPath);
                
                if (stat.isDirectory() && !item.startsWith('.')) {
                    count += countCommandsInDir(itemPath, item);
                } else if (stat.isFile() && item.endsWith('.js')) {
                    count++;
                    if (category) {
                        categories[category] = (categories[category] || 0) + 1;
                    }
                }
            }
            return count;
        }
        
        totalCommands = countCommandsInDir(commandsPath);
        
        let message = `📊 THỐNG KÊ LỆNH BOT 5 SAO ⭐\n\n`;
        message += `🎯 Tổng số lệnh: ${totalCommands}\n\n`;
        message += `📁 Phân loại theo danh mục:\n`;
        
        for (const [category, count] of Object.entries(categories)) {
            message += `• ${category}: ${count} lệnh\n`;
        }
        
        message += `\n🌟 Bot với ${totalCommands} lệnh đa dạng!\n`;
        message += `💎 Chất lượng 5 sao - Hiệu suất cao\n`;
        message += `🚀 Được cập nhật liên tục`;
        
        api.sendMessage(message, threadID, messageID);
        
    } catch (error) {
        console.error("Error counting commands:", error);
        api.sendMessage("❌ Không thể đếm số lệnh", threadID, messageID);
    }
};
