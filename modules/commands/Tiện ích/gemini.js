const axios = require("axios");

module.exports.config = {
    name: "gemini",
    version: "2.0.1", 
    hasPermssion: 0,
    credits: "Niiozic",
    description: "Chat với AI Gemini 2.0 Flash - Bot 5 ⭐",
    commandCategory: "Tiện ích",
    usages: "[câu hỏi]",
    cooldowns: 2
};

module.exports.run = async ({ api, event, args }) => {
    const { threadID, messageID, senderID } = event;

    if (!args[0]) {
        return api.sendMessage("🤖 **Gemini 2.0 Flash** ⭐⭐⭐⭐⭐\n\n💡 Vui lòng nhập câu hỏi để chat với AI!\n\n📝 Ví dụ: .gemini Giải thích về AI", threadID, messageID);
    }

    const query = args.join(" ");
    const apiKey = "AIzaSyCiIQWDIvzwGoUwWVEGfI6lDhynF70Zf2Q";

    // Gửi tin nhắn đang xử lý
    const processingMsg = await api.sendMessage("🔄 Đang xử lý câu hỏi với Gemini AI...", threadID);

    try {
        const response = await axios.post(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${apiKey}`,
            {
                contents: [{
                    parts: [{
                        text: `Bạn là một AI assistant thông minh và hữu ích. Hãy trả lời câu hỏi sau một cách chi tiết và dễ hiểu: ${query}`
                    }]
                }],
                generationConfig: {
                    temperature: 0.7,
                    topK: 40,
                    topP: 0.95,
                    maxOutputTokens: 2048,
                }
            },
            {
                headers: {
                    'Content-Type': 'application/json'
                }
            }
        );

        // Xóa tin nhắn đang xử lý
        api.unsendMessage(processingMsg.messageID);

        const aiResponse = response.data.candidates[0].content.parts[0].text;

        // Format tin nhắn đẹp hơn
        const formattedResponse = `🤖 **Gemini 2.0 Flash** ⭐⭐⭐⭐⭐\n\n${aiResponse}\n\n━━━━━━━━━━━━━━━━━━━\n💎 Powered by Professional Bot`;

        api.sendMessage(formattedResponse, threadID, messageID);

    } catch (error) {
        // Xóa tin nhắn đang xử lý
        api.unsendMessage(processingMsg.messageID);

        console.error("Gemini Error:", error.response?.data || error.message);

        let errorMsg = "❌ Đã xảy ra lỗi khi kết nối với Gemini AI";

        if (error.response?.status === 400) {
            errorMsg = "⚠️ Câu hỏi không hợp lệ hoặc quá dài";
        } else if (error.response?.status === 403) {
            errorMsg = "🔑 API Key không hợp lệ hoặc đã hết quota";
        } else if (error.response?.status === 429) {
            errorMsg = "⏱️ Đã vượt quá giới hạn request, vui lòng thử lại sau";
        }

        api.sendMessage(errorMsg, threadID, messageID);
    }
};