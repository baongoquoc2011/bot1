
const fs = require('fs');
const fs = require('fs');
const path = require('path');

module.exports.config = {
    name: "cmdcount",
    version: "2.0.0",
    hasPermssion: 0,
    credits: "Professional Bot",
    description: "Thống kê lệnh chuyên nghiệp - Bot 5 ⭐",
    commandCategory: "Thống kê",
    usages: "",
    cooldowns: 5
};

module.exports.run = async ({ api, event }) => {
    const { threadID, messageID } = event;
    
    try {
        const commandsPath = path.join(__dirname, '../');
        let commandCount = 0;
        let categoryStats = {};
        
        // Đọc tất cả thư mục trong commands
        const categories = fs.readdirSync(commandsPath).filter(item => {
            return fs.statSync(path.join(commandsPath, item)).isDirectory();
        });
        
        for (const category of categories) {
            const categoryPath = path.join(commandsPath, category);
            const files = fs.readdirSync(categoryPath).filter(file => file.endsWith('.js'));
            
            commandCount += files.length;
            categoryStats[category] = files.length;
        }
        
        // Tạo thống kê chi tiết
        let categoryDetails = "";
        for (const [category, count] of Object.entries(categoryStats)) {
            const emoji = getCategoryEmoji(category);
            categoryDetails += `${emoji} **${category}:** ${count} lệnh\n`;
        }
        
        const totalCommands = Object.values(global.client.commands).length || commandCount;
        
        const result = `📊 **Thống Kê Lệnh Bot** ⭐⭐⭐⭐⭐\n\n🎯 **Tổng số lệnh:** ${totalCommands} lệnh\n\n📂 **Phân loại theo danh mục:**\n${categoryDetails}\n🏆 **Trạng thái:** Bot Chuyên Nghiệp 5 Sao\n💎 **Chất lượng:** Premium Commands\n🚀 **Hiệu suất:** Tối ưu hoàn hảo\n\n━━━━━━━━━━━━━━━━━━━\n💼 Professional Bot Statistics`;
        
        api.sendMessage(result, threadID, messageID);
        
    } catch (error) {
        api.sendMessage("❌ Không thể thống kê lệnh", threadID, messageID);
    }
};

function getCategoryEmoji(category) {
    const emojiMap = {
        'Admin': '⚙️',
        'Coin': '💰',
        'Game': '🎮', 
        'Nhóm': '👥',
        'Spam': '⚡',
        'Thống kê': '📊',
        'Tiện ích': '🛠️',
        'Tìm kiếm': '🔍',
        'Ảnh': '🖼️'
    };
    return emojiMap[category] || '📁';
}ldowns: 5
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
