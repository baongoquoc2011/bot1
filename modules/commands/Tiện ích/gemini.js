
const { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } = require("@google/generative-ai");

module.exports.config = {
    name: "gemini",
    version: "1.0.0",
    hasPermssion: 0,
    credits: "Admin",
    description: "Chat với Gemini AI",
    commandCategory: "Tiện ích",
    usages: "[câu hỏi]",
    cooldowns: 3
};

const API_KEY = "AIzaSyCiIQWDIvzwGoUwWVEGfI6lDhynF70Zf2Q";
const genAI = new GoogleGenerativeAI(API_KEY);

const generationConfig = {
    temperature: 1,
    topK: 0,
    topP: 0.95,
    maxOutputTokens: 8192,
};

const safetySettings = [
    {
        category: HarmCategory.HARM_CATEGORY_HARASSMENT,
        threshold: HarmBlockThreshold.BLOCK_NONE,
    },
    {
        category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
        threshold: HarmBlockThreshold.BLOCK_NONE,
    },
    {
        category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
        threshold: HarmBlockThreshold.BLOCK_NONE,
    },
    {
        category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
        threshold: HarmBlockThreshold.BLOCK_NONE,
    },
];

module.exports.run = async function({ api, event, args }) {
    const { threadID, messageID, senderID } = event;
    
    if (!args[0]) {
        return api.sendMessage("⚠️ Vui lòng nhập câu hỏi cho Gemini!", threadID, messageID);
    }

    const prompt = args.join(" ");
    
    try {
        api.sendMessage("🤖 Gemini đang suy nghĩ...", threadID, async (err, info) => {
            try {
                const model = genAI.getGenerativeModel({
                    model: "gemini-2.0-flash",
                    generationConfig,
                    safetySettings,
                });

                const result = await model.generateContent(prompt);
                const response = result.response;
                const text = response.text();

                if (text) {
                    api.editMessage(`🤖 Gemini AI:\n\n${text}`, info.messageID);
                } else {
                    api.editMessage("❌ Gemini không thể trả lời câu hỏi này.", info.messageID);
                }
            } catch (error) {
                console.error("Gemini Error:", error);
                api.editMessage(`❌ Lỗi khi gọi Gemini: ${error.message}`, info.messageID);
            }
        });
    } catch (error) {
        console.error("Error:", error);
        api.sendMessage(`❌ Đã xảy ra lỗi: ${error.message}`, threadID, messageID);
    }
};
