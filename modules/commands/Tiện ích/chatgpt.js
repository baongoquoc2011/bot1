
const axios = require("axios");

module.exports.config = {
    name: "chatgpt",
    version: "1.0.0",
    hasPermssion: 0,
    credits: "Professional Bot",
    description: "Chat với ChatGPT AI - Bot 5 ⭐",
    commandCategory: "Tiện ích",
    usages: "[câu hỏi]",
    cooldowns: 3
};

module.exports.run = async ({ api, event, args }) => {
    const { threadID, messageID } = event;
    
    if (!args[0]) {
        return api.sendMessage("🤖 **ChatGPT AI** ⭐⭐⭐⭐⭐\n\n💡 Vui lòng nhập câu hỏi!\n\n📝 Ví dụ: .chatgpt Viết một bài thơ về tình yêu", threadID, messageID);
    }
    
    const query = args.join(" ");
    const processingMsg = await api.sendMessage("🔄 ChatGPT đang suy nghĩ...", threadID);
    
    try {
        const response = await axios.get(`https://api.popcat.xyz/chatbot?msg=${encodeURIComponent(query)}&owner=Professional Bot&botname=ChatGPT`);
        
        api.unsendMessage(processingMsg.messageID);
        
        const aiResponse = response.data.response;
        const formattedResponse = `🤖 **ChatGPT AI** ⭐⭐⭐⭐⭐\n\n${aiResponse}\n\n━━━━━━━━━━━━━━━━━━━\n💎 Professional Bot Technology`;
        
        api.sendMessage(formattedResponse, threadID, messageID);
        
    } catch (error) {
        api.unsendMessage(processingMsg.messageID);
        api.sendMessage("❌ Không thể kết nối với ChatGPT AI", threadID, messageID);
    }
};
