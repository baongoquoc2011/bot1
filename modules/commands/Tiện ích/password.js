
module.exports.config = {
    name: "password",
    version: "1.0.0", 
    hasPermssion: 0,
    credits: "Professional Bot",
    description: "Tạo mật khẩu mạnh - Bot 5 ⭐",
    commandCategory: "Tiện ích",
    usages: "[độ dài] [loại: normal/strong/super]",
    cooldowns: 2
};

module.exports.run = async ({ api, event, args }) => {
    const { threadID, messageID } = event;
    
    const length = parseInt(args[0]) || 12;
    const type = args[1] || "normal";
    
    if (length < 4 || length > 50) {
        return api.sendMessage("🔐 **Password Generator** ⭐⭐⭐⭐⭐\n\n❌ Độ dài mật khẩu phải từ 4-50 ký tự!\n\n📝 Ví dụ: .password 16 strong", threadID, messageID);
    }
    
    let chars = "";
    let description = "";
    
    switch(type.toLowerCase()) {
        case "normal":
            chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
            description = "Mật khẩu thông thường (chữ + số)";
            break;
        case "strong":
            chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*";
            description = "Mật khẩu mạnh (chữ + số + ký tự đặc biệt)";
            break;
        case "super":
            chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+-=[]{}|;:,.<>?";
            description = "Mật khẩu siêu mạnh (tất cả ký tự)";
            break;
        default:
            chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
            description = "Mật khẩu thông thường (chữ + số)";
    }
    
    let password = "";
    for (let i = 0; i < length; i++) {
        password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    
    // Đánh giá độ mạnh
    let strength = "Yếu";
    let strengthEmoji = "🔴";
    let score = 0;
    
    if (password.length >= 8) score += 1;
    if (/[a-z]/.test(password)) score += 1;
    if (/[A-Z]/.test(password)) score += 1;
    if (/[0-9]/.test(password)) score += 1;
    if (/[^a-zA-Z0-9]/.test(password)) score += 1;
    
    if (score >= 4) {
        strength = "Rất mạnh";
        strengthEmoji = "🟢";
    } else if (score >= 3) {
        strength = "Mạnh";
        strengthEmoji = "🟡";
    } else if (score >= 2) {
        strength = "Trung bình";
        strengthEmoji = "🟠";
    }
    
    const result = `🔐 **Password Generator** ⭐⭐⭐⭐⭐\n\n✅ Đã tạo mật khẩu thành công!\n\n🔑 **Mật khẩu:** \`${password}\`\n\n📊 **Thông tin:**\n• Độ dài: ${length} ký tự\n• Loại: ${description}\n• Độ mạnh: ${strengthEmoji} ${strength}\n• Điểm bảo mật: ${score}/5\n\n⚠️ **Lưu ý:** Hãy lưu mật khẩu ở nơi an toàn!\n\n━━━━━━━━━━━━━━━━━━━\n💎 Professional Security`;
    
    api.sendMessage(result, threadID, messageID);
};
