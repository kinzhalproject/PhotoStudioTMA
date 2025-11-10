// services/telegram.service.js
const Generation = require('../models/Generation');
const User = require('../models/User');

const MAX_RETRIES = 7;
const BASE_DELAY = 15_000;

// lazy bot loader to avoid circular require
const getBot = () => require('../telegram-bot');

async function sendTelegramResult(userId, outputUrl, attempt = 1) {
    let gen = null;
    let caption = '';

    try {
        gen = await Generation.findOne({ userId, outputUrl, notified: false }).sort({ createdAt: -1 });
        if (!gen) return; // nothing to send

        const user = await User.findById(userId);
        if (!user?.telegramId) return;

        caption = `Ваш результат готов!\n\n${gen.prompt || ''}\n\nСкачать: ${outputUrl}`;
        const bot = getBot();

        // Try to send video first
        await bot.sendVideo(user.telegramId, outputUrl, {
            caption,
            parse_mode: 'HTML',
            reply_markup: {
                inline_keyboard: [[{ text: 'Скачать', url: outputUrl }]]
            }
        });

        await Generation.updateOne({ _id: gen._id }, { notified: true });
        console.log(`✅ Result sent to ${user.telegramId} (attempt ${attempt})`);

    } catch (error) {
        console.error(`⚠️ sendTelegramResult attempt ${attempt} error:`, error.message || error);

        if (attempt < MAX_RETRIES) {
            const delay = BASE_DELAY * Math.pow(2, attempt - 1);
            setTimeout(() => sendTelegramResult(userId, outputUrl, attempt + 1), delay);
            return;
        }

        // Final fallback: try sending as document
        try {
            if (!gen) gen = await Generation.findOne({ userId, outputUrl }).sort({ createdAt: -1 });
            const user = await User.findById(userId);
            if (!gen || !user?.telegramId) return;

            const bot = getBot();
            await bot.sendDocument(user.telegramId, outputUrl, {
                caption: (caption || '') + '\n\n(отправлено как файл)',
                parse_mode: 'HTML'
            });

            await Generation.updateOne({ _id: gen._id }, { notified: true });
            console.log(`✅ Fallback: document sent to ${user.telegramId}`);
        } catch (finalErr) {
            console.error('❌ Final fallback failed:', finalErr.message || finalErr);
        }
    }
}

async function sendPendingResults(telegramId) {
    const user = await User.findOne({ telegramId });
    if (!user) return;

    const pending = await Generation.find({
        userId: user._id,
        status: 'success',
        outputUrl: { $exists: true },
        notified: false
    }).sort({ completedAt: -1 }).limit(50);

    for (const gen of pending) {
        await sendTelegramResult(gen.userId, gen.outputUrl);
    }
}

async function sendAllPendingResults(limit = 200) {
    const pending = await Generation.find({
        status: 'success',
        outputUrl: { $exists: true },
        notified: false
    }).sort({ completedAt: 1 }).limit(limit);

    for (const gen of pending) {
        await sendTelegramResult(gen.userId, gen.outputUrl);
        // small pause to avoid rate spikes
        await new Promise(r => setTimeout(r, 400));
    }
}

module.exports = { sendTelegramResult, sendPendingResults, sendAllPendingResults };