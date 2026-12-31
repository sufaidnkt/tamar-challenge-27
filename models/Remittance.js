const mongoose = require('mongoose');

const remittanceSchema = new mongoose.Schema({
  volunteerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  amount: { type: Number, required: true, min: 0.01 },
  receivedDate: { type: Date, required: true },
  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  reference: { type: String, trim: true },
  notes: { type: String, trim: true },
}, { timestamps: true });

remittanceSchema.index({ volunteerId: 1 });
remittanceSchema.index({ receivedDate: -1 });

module.exports = mongoose.model('Remittance', remittanceSchema);
