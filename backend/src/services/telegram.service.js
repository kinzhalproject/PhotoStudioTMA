// services/telegram.service.js
const Generation = require('../models/Generation');
const User = require('../models/User');
const genApiService = require('./genapi.service'); // добавлено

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
                inline_keyboard: [[{ text: 'Скачать', url: outputUrl }]
                ]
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
    // Берём и успехи, и network_error (чтобы перепроверить GenAPI)
    const pending = await Generation.find({
        status: { $in: ['success', 'network_error'] },
        notified: false
    }).sort({ completedAt: 1 }).limit(limit);

    for (const gen of pending) {
        // Если network_error и нет outputUrl, попробуем дозвониться до GenAPI по genApiRequestId
        if (gen.status === 'network_error' && !gen.outputUrl && gen.genApiRequestId) {
            try {
                const genApiStatus = await genApiService.checkStatus(gen.genApiRequestId);
                if (genApiStatus && genApiStatus.status === 'success') {
                    const output = genApiStatus.result?.[0] || genApiStatus.output || genApiStatus.full_response?.[0]?.url;
                    if (output) {
                        await Generation.updateOne({ _id: gen._id }, { status: 'success', outputUrl: output, completedAt: new Date() });
                        gen.outputUrl = output;
                        gen.status = 'success';
                    }
                } else if (genApiStatus && (genApiStatus.status === 'processing' || genApiStatus.status === 'starting')) {
                    // ещё в работе — пропускаем
                    continue;
                } else if (genApiStatus && (genApiStatus.status === 'failed' || genApiStatus.status === 'error')) {
                    await Generation.updateOne({ _id: gen._id }, { status: 'failed', error: genApiStatus.error || 'GenAPI failed' });
                    continue;
                }
            } catch (e) {
                console.warn('GenAPI checkStatus failed for', gen.genApiRequestId, e.message || e);
                // не ломаем цикл — попробуем отправить/проверить другие записи
            }
        }

        if (gen.outputUrl) {
            await sendTelegramResult(gen.userId, gen.outputUrl);
        }
        // небольшая пауза
        await new Promise(r => setTimeout(r, 400));
    }
}

module.exports = { sendTelegramResult, sendPendingResults, sendAllPendingResults };