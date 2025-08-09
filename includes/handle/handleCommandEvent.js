module.exports = function({ api, Threads, Users, Currencies }) {
    return async function(event) {
        try {
            // Handler for command events
            const { threadID, senderID, body, messageID } = event;

            // Basic validation
            if (!body || !threadID || !senderID) return;

            // Log command events if needed
            // console.log('Command event handled:', { threadID, senderID, body: body.substring(0, 50) });

            return true;
        } catch (error) {
            console.error('Error in handleCommandEvent:', error);
            return false;
        }
    };
};