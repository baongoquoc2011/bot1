const axios = require('axios');
const fs = require('fs');

module.exports.config = {
    name: "vd",
    version: "1.0.0",
    hasPermssion: 1,
    credits: "Niio-team (Vtuan) đã cướp cre của DC-nam", // =))  thay cre t chặt buồi từng thằng ok
    description: "Gửi video supper víp",
    commandCategory: "Nhóm",
    usages: "",
    cooldowns: 0
};

const stream_url = async function (url) {
    try {
        const response = await axios.get(url, {
            timeout: 10000,
            responseType: 'stream'
        });
        return response.data;
    } catch (error) {
        if (error.response && error.response.status === 429) {
            console.log('Rate limit hit, waiting before retry...');
            await new Promise(resolve => setTimeout(resolve, 10000));
            throw new Error('Rate limit exceeded, please try again later');
        }
        console.error('Stream URL error:', error.message);
        return null;
    }
};
global.anime = [];
global.girl = [];
global.trai = [];
module.exports.onLoad = async function (api) {
    const _v = {
        anime: JSON.parse(fs.readFileSync('./includes/listapi/video/api.json', 'utf-8')),
        girl: JSON.parse(fs.readFileSync('./includes/listapi/video/vdgai.json', 'utf-8')),
        trai: JSON.parse(fs.readFileSync('./includes/listapi/video/trai.json', 'utf-8')),
    };
    ['anime', 'girl', 'trai'].forEach((type, idx) => {
        const _status = `status${idx + 1}`;
        const _gl = `Vtuancuti${idx + 1}`;
        const mảng = global[type];
        if (!global[_gl]) {
            global[_gl] = setInterval(async () => {
                if (global[_status] || mảng.length > 5) return;
                global[_status] = true;

                Promise.all([...Array(3)].map(async () => {
                    const url = _v[type][Math.floor(Math.random() * _v[type].length)];
                    return await upload(url, api);
                })).then(res => {
                    const validRes = res.filter(item => item !== null);
                    if (validRes.length > 0) {
                        mảng.push(...validRes);
                    }
                    global[_status] = false;
                });
            }, 1000 * 45);
        }
    });
};

const upload = async (url, api) => {
    try {
        const streamData = await stream_url(url);
        if (!streamData) return null;

        const form = { upload_1024: streamData };
        const res = await api.postFormData('https://upload.facebook.com/ajax/mercury/upload.php', form);
        const parsed = JSON.parse(res.body.replace('for (;;);', ''));
        return Object.entries(parsed.payload?.metadata?.[0] || {})[0] || null;
    } catch (error) {
        console.error('Upload error:', error.message);
        return null;
    }
};

module.exports.run = async function (o) {
    const send = msg => new Promise(r => o.api.sendMessage(msg, o.event.threadID, (err, res) => r(res || err), o.event.messageID));
    const videoTypes = {
        anime: global.anime,
        gái: global.girl,
        trai: global.trai
    };
    const videoUrl = videoTypes[o.args[0]] ? videoTypes[o.args[0]].splice(0, 1)[0] : null;
    const platform = o.args[0] ? o.args[0].charAt(0).toUpperCase() + o.args[0].slice(1) : 'Unknown';

    if (!videoUrl) {
        return send('Vui lòng nhập "anime", "gái", hoặc "trai" để nhận video tương ứng.');
    }

    try {
        const attachment = await global.utils.getStreamFromURL(videoUrl);
        return api.sendMessage({
            body: `📹 Video được gửi từ: ${platform}`,
            attachment: attachment
        }, event.threadID, event.messageID);
    } catch (uploadError) {
        console.log(`Upload error: ${uploadError.message}`);
        return api.sendMessage(
            `❌ Không thể tải video: ${uploadError.message}\n🔗 Link: ${videoUrl}`,
            event.threadID,
            event.messageID
        );
    }
};