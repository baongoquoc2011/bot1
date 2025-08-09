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
        message += `📂 Phân loại theo danh mục:\n`;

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
        }

        for (const [category, count] of Object.entries(categories)) {
            message += `${getCategoryEmoji(category)} ${category}: ${count} lệnh\n`;
        }

        message += `\n━━━━━━━━━━━━━━━━━━━\n`;
        message += `⭐ BOT CHUYÊN NGHIỆP 5 SAO ⭐\n`;
        message += `🎯 Tổng cộng: ${totalCommands} lệnh mạnh mẽ\n`;
        message += `🚀 Hệ thống hoạt động 24/7\n`;
        message += `💪 Được tối ưu hóa cho hiệu suất cao\n`;
        message += `🛡️ Bảo mật cấp độ enterprise`;

        api.sendMessage(message, threadID, messageID);
    } catch (error) {
        console.error('Cmdcount error:', error);
        api.sendMessage('❌ Không thể thống kê lệnh. Vui lòng thử lại sau.', threadID, messageID);
    }
};