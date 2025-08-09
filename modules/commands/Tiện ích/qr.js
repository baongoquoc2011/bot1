
const axios = require("axios");

module.exports.config = {
    name: "qr",
    version: "1.0.0",
    hasPermssion: 0,
    credits: "Professional Bot",
    description: "Tạo mã QR chuyên nghiệp - Bot 5 ⭐",
    commandCategory: "Tiện ích",
    usages: "[text/link]",
    cooldowns: 3
};

module.exports.run = async ({ api, event, args }) => {
    const { threadID, messageID } = event;
    
    if (!args[0]) {
        return api.sendMessage("📱 **QR Code Generator** ⭐⭐⭐⭐⭐\n\n💡 Vui lòng nhập text hoặc link để tạo QR!\n\n📝 Ví dụ: .qr https://facebook.com", threadID, messageID);
    }
    
    const text = args.join(" ");
    const processingMsg = await api.sendMessage("🔄 Đang tạo mã QR...", threadID);
    
    try {
        const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(text)}&bgcolor=ffffff&color=000000&format=png&margin=20`;
        
        const response = await axios.get(qrUrl, { responseType: 'stream' });
        
        api.unsendMessage(processingMsg.messageID);
        
        api.sendMessage({
            body: `📱 **QR Code** ⭐⭐⭐⭐⭐\n\n✅ Đã tạo thành công mã QR!\n📝 Nội dung: ${text.length > 50 ? text.substring(0, 50) + "..." : text}\n\n━━━━━━━━━━━━━━━━━━━\n💎 Professional QR Generator`,
            attachment: response.data
        }, threadID, messageID);
        
    } catch (error) {
        api.unsendMessage(processingMsg.messageID);
        api.sendMessage("❌ Không thể tạo mã QR", threadID, messageID);
    }
};
