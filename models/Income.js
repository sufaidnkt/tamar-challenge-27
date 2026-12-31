const mongoose = require('mongoose');

const incomeSchema = new mongoose.Schema({
  category: { type: String, enum: ['sponsorship', 'donation', 'other'], required: true },
  amount: { type: Number, required: true, min: 0.01 },
  date: { type: Date, required: true },
  sourceName: { type: String, trim: true },
  description: { type: String, trim: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

incomeSchema.index({ category: 1 });
incomeSchema.index({ date: -1 });

module.exports = mongoose.model('Income', incomeSchema);
