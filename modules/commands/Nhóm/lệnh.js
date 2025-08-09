
module.exports.config = {
    name: "lệnh",
    version: "1.0.0",
    hasPermssion: 0,
    credits: "Professional Bot Team",
    description: "Hệ thống lệnh chuyên nghiệp với giao diện đẹp - Bot 5 ⭐",
    commandCategory: "Nhóm",
    usages: "[tên lệnh/all/category]",
    cooldowns: 3,
    envConfig: {
        autoUnsend: true,
        delayUnsend: 120
    }
};

module.exports.languages = {
    "vi": {},
    "en": {}
}

module.exports.run = async function({ api, event, args }) {
    const { threadID: tid, messageID: mid, senderID: sid } = event;
    const type = !args[0] ? "" : args[0].toLowerCase();
    const cmds = global.client.commands;
    const TIDdata = global.data.threadData.get(tid) || {};
    const moment = require("moment-timezone");
    
    // Format thời gian
    let thu = moment.tz('Asia/Ho_Chi_Minh').format('dddd');
    const dayMap = {
        'Sunday': 'Chủ Nhật', 'Monday': 'Thứ Hai', 'Tuesday': 'Thứ Ba',
        'Wednesday': 'Thứ Tư', 'Thursday': 'Thứ Năm', 'Friday': 'Thứ Sáu', 'Saturday': 'Thứ Bảy'
    };
    thu = dayMap[thu] || thu;
    
    const time = moment.tz("Asia/Ho_Chi_Minh").format("HH:mm:ss | DD/MM/YYYY");
    const hours = moment.tz("Asia/Ho_Chi_Minh").format("HH");
    const admin = global.config.ADMINBOT;
    const NameBot = global.config.BOTNAME;
    const version = global.config.version;
    const prefix = TIDdata.PREFIX || global.config.PREFIX;
    
    // Greeting theo giờ
    let greeting = "";
    if (hours >= 5 && hours < 11) greeting = "🌅 Chào buổi sáng";
    else if (hours >= 11 && hours < 13) greeting = "☀️ Chào buổi trưa"; 
    else if (hours >= 13 && hours < 18) greeting = "🌤️ Chào buổi chiều";
    else if (hours >= 18 && hours < 22) greeting = "🌆 Chào buổi tối";
    else greeting = "🌙 Chào đêm muộn";

    // Hiển thị tất cả lệnh
    if (type === "all") {
        const commandsList = Array.from(cmds.values())
            .map((cmd, index) => {
                const emoji = getCommandEmoji(cmd.config.commandCategory);
                return `${index + 1}. ${emoji} ${cmd.config.name}\n   📝 ${cmd.config.description}\n   ⏱️ Cooldown: ${cmd.config.cooldowns}s\n`;
            }).join('');
        
        const allMsg = `
╭─────────────────────╮
│  🌟 TẤT CẢ LỆNH BOT  │
╰─────────────────────╯

${commandsList}

┌─────────────────────┐
│ 📊 THỐNG KÊ TỔNG QUAN │
├─────────────────────┤
│ 📝 Tổng lệnh: ${cmds.size}        │
│ 👤 Admin: ${admin.length}            │
│ 🤖 ${NameBot}       │
│ 🔢 Version: ${version}      │
└─────────────────────┘

💡 Sử dụng: ${prefix}lệnh <tên lệnh> để xem chi tiết!`;
        
        return api.sendMessage(allMsg, tid, mid);
    }

    // Hiển thị theo category
    const categories = ["admin", "coin", "game", "nhóm", "spam", "thống kê", "tiện ích", "tìm kiếm", "ảnh"];
    if (categories.includes(type)) {
        const categoryCommands = Array.from(cmds.values())
            .filter(cmd => cmd.config.commandCategory.toLowerCase() === type)
            .map((cmd, index) => {
                const emoji = getCommandEmoji(cmd.config.commandCategory);
                return `${index + 1}. ${emoji} ${prefix}${cmd.config.name}\n   📋 ${cmd.config.description}`;
            }).join('\n\n');

        const categoryMsg = `
╭─────────────────────╮
│  📂 ${type.toUpperCase()} COMMANDS  │
╰─────────────────────╯

${categoryCommands}

💡 Dùng: ${prefix}lệnh <tên lệnh> để xem hướng dẫn chi tiết!`;
        
        return api.sendMessage(categoryMsg, tid, mid);
    }

    // Hiển thị chi tiết lệnh
    if (type) {
        const command = Array.from(cmds.values()).find(cmd => 
            cmd.config.name.toLowerCase() === type
        );
        
        if (!command) {
            const stringSimilarity = require('string-similarity');
            const commandNames = Array.from(cmds.keys());
            const checker = stringSimilarity.findBestMatch(type, commandNames);
            
            const notFoundMsg = `
╭─────────────────────╮
│   ⚠️ LỆNH KHÔNG TỒN TẠI   │
╰─────────────────────╯

🔍 Không tìm thấy lệnh: "${type}"

${checker.bestMatch.rating >= 0.5 ? 
`💡 Có phải bạn muốn tìm: "${checker.bestMatch.target}"?

📝 Sử dụng: ${prefix}lệnh ${checker.bestMatch.target}` : 
`📋 Các lệnh phổ biến:
• ${prefix}lệnh help - Hướng dẫn sử dụng
• ${prefix}lệnh menu - Danh sách lệnh
• ${prefix}lệnh all - Tất cả lệnh`}

💭 Hoặc dùng: ${prefix}lệnh all để xem tất cả!`;
            
            return api.sendMessage(notFoundMsg, tid, mid);
        }

        const cmd = command.config;
        const emoji = getCommandEmoji(cmd.commandCategory);
        const permission = getPermissionText(cmd.hasPermssion);
        
        const detailMsg = `
╭─────────────────────╮
│   📖 HƯỚNG DẪN CHI TIẾT   │
╰─────────────────────╯

${emoji} **${cmd.name}** (v${cmd.version})

📝 **Mô tả:**
   ${cmd.description}

🔧 **Thông tin kỹ thuật:**
   • 🏷️ Danh mục: ${cmd.commandCategory}
   • 🔑 Quyền hạn: ${permission}
   • ⏱️ Cooldown: ${cmd.cooldowns}s
   • 👨‍💻 Tác giả: ${cmd.credits}

📋 **Cách sử dụng:**
   ${prefix}${cmd.name} ${cmd.usages}

💡 **Ví dụ:**
   ${prefix}${cmd.name}${cmd.usages ? ' ' + cmd.usages : ''}

┌─────────────────────┐
│ 🎯 TIPS & TRICKS     │
├─────────────────────┤
│ • Đọc kỹ hướng dẫn   │
│ • Chú ý cooldown     │
│ • Kiểm tra quyền hạn │
└─────────────────────┘`;
        
        return api.sendMessage(detailMsg, tid, mid);
    }

    // Menu chính
    const commandsArray = Array.from(cmds.values()).map(cmd => cmd.config);
    const categorizedCommands = {};
    
    commandsArray.forEach(cmd => {
        const category = cmd.commandCategory;
        if (!categorizedCommands[category]) {
            categorizedCommands[category] = [];
        }
        categorizedCommands[category].push(cmd.name);
    });

    // Sắp xếp theo số lượng lệnh
    const sortedCategories = Object.entries(categorizedCommands)
        .sort(([,a], [,b]) => b.length - a.length);

    let mainMsg = `
╭─────────────────────╮
│  🌟 HỆ THỐNG LỆNH BOT  │
╰─────────────────────╯

${greeting}! 👋

`;

    sortedCategories.forEach(([category, commands]) => {
        // Ẩn category ADMIN cho user thường
        if (category.toUpperCase() === 'ADMIN' && !admin.includes(sid)) return;
        
        const emoji = getCommandEmoji(category);
        const commandList = commands.slice(0, 5).join(', ');
        const more = commands.length > 5 ? ` +${commands.length - 5} khác` : '';
        
        mainMsg += `
┌─────────────────────┐
│ ${emoji} ${category.toUpperCase()} (${commands.length})
├─────────────────────┤
│ ${commandList}${more}
└─────────────────────┘
`;
    });

    mainMsg += `

╭─────────────────────╮
│  📊 THỐNG KÊ SYSTEM   │
├─────────────────────┤
│ 📝 Tổng lệnh: ${cmds.size}        │
│ 👤 Admin bot: ${admin.length}       │
│ 🤖 ${NameBot}       │
│ 🔢 Phiên bản: ${version}     │
│ ⏰ ${thu}            │
│ 🕐 ${time}    │
╰─────────────────────╯

🎯 **CÁCH SỬ DỤNG:**
• ${prefix}lệnh <tên> - Chi tiết lệnh
• ${prefix}lệnh <category> - Lệnh theo danh mục  
• ${prefix}lệnh all - Tất cả lệnh

💎 **Bot chất lượng 5 sao - Luôn sẵn sàng phục vụ!** ⭐⭐⭐⭐⭐`;

    return api.sendMessage(mainMsg, tid, mid);
};

// Helper functions
function getCommandEmoji(category) {
    const emojiMap = {
        'Admin': '👑',
        'Coin': '💰', 
        'Game': '🎮',
        'Nhóm': '👥',
        'Spam': '📢',
        'Thống kê': '📊',
        'Tiện ích': '🛠️',
        'Tìm kiếm': '🔍',
        'Ảnh': '🖼️'
    };
    return emojiMap[category] || '📌';
}

function getPermissionText(permission) {
    const permMap = {
        0: "👤 Thành viên",
        1: "👮 Quản trị viên", 
        2: "👑 Admin Bot",
        3: "⚡ Toàn quyền"
    };
    return permMap[permission] || "❓ Không xác định";
}
