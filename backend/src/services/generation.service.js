// services/generation.service.js
const Generation = require('../models/Generation');
const genApiService = require('./genapi.service');
const { sendTelegramResult } = require('./telegram.service');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs').promises;
const path = require('path');

async function startGeneration(userId, prompt, type, files = [], options = {}) {
    const requestId = uuidv4();
    const gen = await Generation.create({
        requestId,
        userId,
        prompt,
        type,
        status: 'processing',
        options,
        active: true // mark active to prevent concurrent tasks
    });

    // Async processing — pass original multer file objects to service
    processGeneration(gen, files, options).catch(err => {
      console.error('processGeneration uncaught error:', err);
    });

    return gen;
}

async function processGeneration(gen, files = [], options = {}) {
    try {
        console.log('🚀 processGeneration started for', gen.requestId);

        // normalize to paths (multer file objects or string paths)
        const filePaths = Array.isArray(files) ? files.map(f => f.path || f) : [];

        let result;
        if (gen.type === 'kling-elements') {
            result = await genApiService.klingElements(filePaths, gen.prompt, gen.options || options);
        } else if (gen.type === 'flux-kontext') {
            result = await genApiService.fluxKontext(filePaths, gen.prompt, gen.options || options);
        } else if (gen.type === 'real-esrgan') {
            result = await genApiService.realESRGAN(filePaths[0], gen.options || options);
        } else {
            throw new Error('Unknown generation type: ' + gen.type);
        }

        const outputUrl = result?.output || result?.fullResponse?.[0]?.url || result?.result || null;

        await Generation.updateOne(
            { _id: gen._id },
            {
                status: 'success',
                outputUrl,
                completedAt: new Date(),
                active: false // clear active on success
            }
        );

        console.log('✅ Generation saved, calling sendTelegramResult for', gen.requestId);

        if (outputUrl) {
          await sendTelegramResult(gen.userId, outputUrl);
        }

        // Удаляем временные файлы только после завершения обработки (успех/ошибка)
        for (const p of filePaths) {
          try {
            if (typeof p === 'string' && p.startsWith(path.resolve('.'))) {
              await fs.unlink(p).catch(()=>{});
            } else {
              await fs.unlink(p).catch(()=>{});
            }
          } catch (e) {
            // ignore deletion errors
            console.warn('file deletion warning', p, e.message || e);
          }
        }

    } catch (err) {
        console.error('❌ processGeneration error for', gen.requestId, err.message || err);

        const status = (err.message || '').toLowerCase().includes('network') ? 'network_error' : 'failed';

        try {
          await Generation.updateOne(
              { _id: gen._id },
              { status, error: err.message, completedAt: new Date(), active: false } // clear active on error
          );
        } catch (uErr) {
          console.error('Failed updating generation on error:', uErr);
        }

        // try to remove temp files on error as well
        const filePaths = Array.isArray(files) ? files.map(f => f.path || f) : [];
        for (const p of filePaths) {
          try { await fs.unlink(p).catch(()=>{}); } catch(e){/*ignore*/ }
        }
    }
}

async function checkStatus(requestId) {
    return await Generation.findOne({ requestId });
}

module.exports = { startGeneration, checkStatus };
