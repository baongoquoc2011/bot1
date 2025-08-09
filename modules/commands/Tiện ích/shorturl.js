
const axios = require("axios");

module.exports.config = {
    name: "shorturl",
    version: "1.0.0",
    hasPermssion: 0,
    credits: "Professional Bot",
    description: "Rút gọn link chuyên nghiệp - Bot 5 ⭐",
    commandCategory: "Tiện ích",
    usages: "[link]",
    cooldowns: 3
};

module.exports.run = async ({ api, event, args }) => {
    const { threadID, messageID } = event;
    
    if (!args[0]) {
        return api.sendMessage("🔗 **URL Shortener** ⭐⭐⭐⭐⭐\n\n💡 Vui lòng nhập link cần rút gọn!\n\n📝 Ví dụ: .shorturl https://facebook.com/very/long/url", threadID, messageID);
    }
    
    const url = args[0];
    
    // Kiểm tra định dạng URL
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
        return api.sendMessage("❌ Link không hợp lệ! Vui lòng thêm http:// hoặc https://", threadID, messageID);
    }
    
    const processingMsg = await api.sendMessage("🔄 Đang rút gọn link...", threadID);
    
    try {
        const response = await axios.get(`https://is.gd/create.php?format=simple&url=${encodeURIComponent(url)}`);
        
        api.unsendMessage(processingMsg.messageID);
        
        const shortUrl = response.data;
        
        const result = `🔗 **URL Shortener** ⭐⭐⭐⭐⭐\n\n✅ Rút gọn thành công!\n\n📎 **Link gốc:** ${url.length > 50 ? url.substring(0, 50) + "..." : url}\n\n🔗 **Link rút gọn:** ${shortUrl}\n\n💾 **Tiết kiệm:** ${url.length - shortUrl.length} ký tự\n\n━━━━━━━━━━━━━━━━━━━\n💎 Professional URL Service`;
        
        api.sendMessage(result, threadID, messageID);
        
    } catch (error) {
        api.unsendMessage(processingMsg.messageID);
        api.sendMessage("❌ Không thể rút gọn link này", threadID, messageID);
    }
};
