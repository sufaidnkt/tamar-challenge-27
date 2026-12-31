const mongoose = require('mongoose');

const auditEntrySchema = new mongoose.Schema({
  action: String,
  by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  at: { type: Date, default: Date.now },
  detail: String,
}, { _id: false });

const orderSchema = new mongoose.Schema({
  orderNumber: { type: String, unique: true },
  customerName: { type: String, required: true, trim: true },
  customerMobile: { type: String, trim: true },
  boxCount: { type: Number, required: true, min: 1 },
  pricePerBoxSnapshot: { type: Number, required: true },
  totalAmount: { type: Number, required: true },
  paymentStatus: { type: String, enum: ['unpaid', 'paid'], default: 'unpaid' },
  volunteerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  customerPhoto: { type: String },      // relative upload path
  notes: { type: String, trim: true },
  source: { type: String, enum: ['volunteer', 'public_request'], default: 'volunteer' },
  auditLog: [auditEntrySchema],
}, { timestamps: true });

orderSchema.index({ volunteerId: 1 });
orderSchema.index({ paymentStatus: 1 });
orderSchema.index({ createdAt: -1 });
orderSchema.index({ customerName: 'text', orderNumber: 'text' });

module.exports = mongoose.model('Order', orderSchema);
