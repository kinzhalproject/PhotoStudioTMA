// models/Generation.js
const mongoose = require('mongoose');

const generationSchema = new mongoose.Schema({
    requestId: { type: String, unique: true },
    userId: { type: String, required: true },
    prompt: String,
    type: { type: String },
    status: {
        type: String,
        enum: ['pending', 'processing', 'success', 'failed', 'network_error'],
        default: 'pending'
    },
    outputUrl: String,
    error: String,
    createdAt: { type: Date, default: Date.now },
    completedAt: Date,
    notified: { type: Boolean, default: false },

    // NEW: active flag — true while generation is running
    active: { type: Boolean, default: false }
});

// UNIQUE partial index: one active generation per user
generationSchema.index({ userId: 1 }, { unique: true, partialFilterExpression: { active: true } });

module.exports = mongoose.model('Generation', generationSchema);