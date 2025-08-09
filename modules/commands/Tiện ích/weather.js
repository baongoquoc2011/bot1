
const axios = require("axios");

module.exports.config = {
    name: "weather",
    version: "1.0.0",
    hasPermssion: 0,
    credits: "Professional Bot",
    description: "Xem thời tiết chi tiết - Bot 5 ⭐",
    commandCategory: "Tiện ích",
    usages: "[tên thành phố]",
    cooldowns: 5
};

module.exports.run = async ({ api, event, args }) => {
    const { threadID, messageID } = event;
    
    if (!args[0]) {
        return api.sendMessage("🌤️ **Thời Tiết Chuyên Nghiệp** ⭐⭐⭐⭐⭐\n\n📍 Vui lòng nhập tên thành phố!\n\n📝 Ví dụ: .weather Hà Nội", threadID, messageID);
    }
    
    const city = args.join(" ");
    const processingMsg = await api.sendMessage("🔄 Đang tải thông tin thời tiết...", threadID);
    
    try {
        const response = await axios.get(`https://api.popcat.xyz/weather/${encodeURIComponent(city)}`);
        const data = response.data[0];
        
        api.unsendMessage(processingMsg.messageID);
        
        const weatherInfo = `🌤️ **Thời Tiết ${data.location}** ⭐⭐⭐⭐⭐\n\n🌡️ **Nhiệt độ:** ${data.current.temperature}°C\n🌡️ **Cảm giác như:** ${data.current.feels_like}°C\n💧 **Độ ẩm:** ${data.current.humidity}%\n🌪️ **Tốc độ gió:** ${data.current.wind_speed} km/h\n☁️ **Mô tả:** ${data.current.description}\n👁️ **Tầm nhìn xa:** ${data.current.visibility} km\n🔄 **Cập nhật:** ${data.current.day}\n\n━━━━━━━━━━━━━━━━━━━\n💎 Professional Weather Service`;
        
        api.sendMessage(weatherInfo, threadID, messageID);
        
    } catch (error) {
        api.unsendMessage(processingMsg.messageID);
        api.sendMessage("❌ Không tìm thấy thông tin thời tiết cho thành phố này", threadID, messageID);
    }
};
