const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  category: { type: String, trim: true },
  amount: { type: Number, required: true, min: 0.01 },
  date: { type: Date, required: true },
  payee: { type: String, trim: true },
  description: { type: String, trim: true },
  receipt: { type: String },             // upload path
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

expenseSchema.index({ date: -1 });

module.exports = mongoose.model('Expense', expenseSchema);
