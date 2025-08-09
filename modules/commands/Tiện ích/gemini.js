
const axios = require('axios');
const logger = require('../../../utils/logger');

module.exports.config = {
    name: 'gemini',
    version: '2.0.0',
    hasPermssion: 0,
    credits: 'Professional Bot',
    description: 'Gemini AI 2.0 Flash với tối ưu hóa chuyên nghiệp',
    commandCategory: 'Tiện ích',
    usages: '[câu hỏi]',
    cooldowns: 3,
    dependencies: {
        "axios": ""
    }
};

const API_KEYS = [
    'AIzaSyCiIQWDIvzwGoUwWVEGfI6lDhynF70Zf2Q',
    // Thêm nhiều API key khác để load balancing
];

class GeminiAI {
    constructor() {
        this.currentKeyIndex = 0;
        this.requestCount = new Map();
        this.maxRetries = 3;
        this.retryDelay = 1000;
    }

    getApiKey() {
        const key = API_KEYS[this.currentKeyIndex];
        this.currentKeyIndex = (this.currentKeyIndex + 1) % API_KEYS.length;
        return key;
    }

    async makeRequest(prompt, retryCount = 0) {
        const apiKey = this.getApiKey();
        
        try {
            const response = await axios.post(
                `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${apiKey}`,
                {
                    contents: [{
                        parts: [{
                            text: `Bạn là AI assistant chuyên nghiệp, thông minh và hữu ích. Hãy trả lời một cách chi tiết, chính xác và dễ hiểu. Sử dụng emoji phù hợp để làm câu trả lời sinh động hơn.\n\nCâu hỏi: ${prompt}`
                        }]
                    }],
                    generationConfig: {
                        temperature: 0.7,
                        topK: 40,
                        topP: 0.95,
                        maxOutputTokens: 2048,
                        stopSequences: []
                    },
                    safetySettings: [
                        {
                            category: "HARM_CATEGORY_HARASSMENT",
                            threshold: "BLOCK_NONE"
                        },
                        {
                            category: "HARM_CATEGORY_HATE_SPEECH", 
                            threshold: "BLOCK_NONE"
                        },
                        {
                            category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
                            threshold: "BLOCK_NONE"
                        },
                        {
                            category: "HARM_CATEGORY_DANGEROUS_CONTENT",
                            threshold: "BLOCK_NONE"
                        }
                    ]
                },
                {
                    headers: {
                        'Content-Type': 'application/json',
                        'User-Agent': 'Professional-Bot/2.0'
                    },
                    timeout: 30000
                }
            );

            if (response.data.candidates && response.data.candidates[0]) {
                return {
                    success: true,
                    data: response.data.candidates[0].content.parts[0].text
                };
            } else {
                throw new Error('Invalid response structure');
            }

        } catch (error) {
            logger.error(`Gemini API Error (attempt ${retryCount + 1}): ${error.message}`, 'GEMINI', error);

            if (retryCount < this.maxRetries) {
                await new Promise(resolve => setTimeout(resolve, this.retryDelay * (retryCount + 1)));
                return this.makeRequest(prompt, retryCount + 1);
            }

            return {
                success: false,
                error: this.getErrorMessage(error)
            };
        }
    }

    getErrorMessage(error) {
        if (error.response) {
            const status = error.response.status;
            const data = error.response.data;
            
            switch (status) {
                case 400:
                    return "❌ Yêu cầu không hợp lệ. Vui lòng thử lại với câu hỏi khác.";
                case 403:
                    return "❌ API key không hợp lệ hoặc đã hết quota.";
                case 429:
                    return "⏰ Quá nhiều yêu cầu. Vui lòng thử lại sau ít phút.";
                case 500:
                    return "⚠️ Lỗi server Gemini. Đang thử lại...";
                default:
                    return `❌ Lỗi API (${status}): ${data?.error?.message || 'Unknown error'}`;
            }
        } else if (error.code === 'ENOTFOUND') {
            return "🌐 Không thể kết nối đến server Gemini. Vui lòng kiểm tra kết nối mạng.";
        } else if (error.code === 'ETIMEDOUT') {
            return "⏰ Timeout khi kết nối đến Gemini. Vui lòng thử lại.";
        } else {
            return "❌ Lỗi không xác định. Vui lòng thử lại sau.";
        }
    }
}

const gemini = new GeminiAI();

module.exports.run = async function({ api, event, args }) {
    const { threadID, messageID, senderID } = event;
    
    if (args.length === 0) {
        return api.sendMessage(
            "❓ **Cách sử dụng Gemini AI 2.0**\n\n" +
            "📝 Cú pháp: .gemini [câu hỏi]\n" +
            "💡 Ví dụ: .gemini Giải thích về AI\n\n" +
            "🌟 **Tính năng:**\n" +
            "• Trả lời câu hỏi thông minh\n" +
            "• Giải thích khái niệm\n" +
            "• Tư vấn và hỗ trợ\n" +
            "• Sáng tạo nội dung\n\n" +
            "⚡ Powered by Gemini 2.0 Flash",
            threadID,
            messageID
        );
    }

    const query = args.join(' ').trim();
    
    if (query.length > 4000) {
        return api.sendMessage("📝 Câu hỏi quá dài! Vui lòng rút ngắn câu hỏi (dưới 4000 ký tự)", threadID, messageID);
    }

    const startTime = Date.now();
    
    // Gửi tin nhắn đang xử lý
    const processingMsg = await api.sendMessage(
        "🤖 **Gemini 2.0 đang suy nghĩ...**\n⏳ Vui lòng chờ trong giây lát",
        threadID
    );

    try {
        const result = await gemini.makeRequest(query);
        const executionTime = Date.now() - startTime;
        
        // Xóa tin nhắn đang xử lý
        api.unsendMessage(processingMsg.messageID);
        
        if (result.success) {
            const response = result.data;
            
            // Format tin nhắn response
            const formattedResponse = 
                "🤖 **Gemini 2.0 Flash** ⭐⭐⭐⭐⭐\n\n" +
                response + 
                "\n\n━━━━━━━━━━━━━━━━━━━\n" +
                `⚡ Thời gian xử lý: ${executionTime}ms\n` +
                "💎 Professional Bot System";

            // Chia nhỏ nếu tin nhắn quá dài
            if (formattedResponse.length > 2000) {
                const chunks = this.splitMessage(formattedResponse, 2000);
                for (let i = 0; i < chunks.length; i++) {
                    await api.sendMessage(chunks[i], threadID, i === 0 ? messageID : null);
                    if (i < chunks.length - 1) {
                        await new Promise(resolve => setTimeout(resolve, 1000));
                    }
                }
            } else {
                api.sendMessage(formattedResponse, threadID, messageID);
            }
            
            // Log performance
            logger.performance('gemini', executionTime, senderID);
            
        } else {
            api.sendMessage(
                `🤖 **Gemini 2.0 Flash**\n\n${result.error}\n\n━━━━━━━━━━━━━━━━━━━\n💡 Vui lòng thử lại sau ít phút`,
                threadID,
                messageID
            );
        }
        
    } catch (error) {
        // Xóa tin nhắn đang xử lý
        api.unsendMessage(processingMsg.messageID);
        
        logger.error(`Gemini command error: ${error.message}`, 'GEMINI', error);
        
        api.sendMessage(
            "❌ **Lỗi hệ thống Gemini**\n\n" +
            "🔧 Đã xảy ra lỗi không mong muốn\n" +
            "📞 Vui lòng thử lại sau hoặc liên hệ Admin\n\n" +
            "━━━━━━━━━━━━━━━━━━━\n" +
            "💎 Professional Bot System",
            threadID,
            messageID
        );
    }
};

module.exports.splitMessage = function(text, maxLength) {
    const chunks = [];
    let currentChunk = '';
    const lines = text.split('\n');
    
    for (const line of lines) {
        if ((currentChunk + line + '\n').length > maxLength) {
            if (currentChunk) {
                chunks.push(currentChunk.trim());
                currentChunk = '';
            }
            
            if (line.length > maxLength) {
                // Chia từng từ nếu dòng quá dài
                const words = line.split(' ');
                for (const word of words) {
                    if ((currentChunk + word + ' ').length > maxLength) {
                        if (currentChunk) {
                            chunks.push(currentChunk.trim());
                            currentChunk = '';
                        }
                    }
                    currentChunk += word + ' ';
                }
            } else {
                currentChunk = line + '\n';
            }
        } else {
            currentChunk += line + '\n';
        }
    }
    
    if (currentChunk) {
        chunks.push(currentChunk.trim());
    }
    
    return chunks;
};
