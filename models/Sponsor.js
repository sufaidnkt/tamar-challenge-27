const mongoose = require('mongoose');

const sponsorSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  logo: { type: String },
  website: { type: String, trim: true },  // optional — opens in new tab on public page
  weight: { type: Number, default: 50, min: 1, max: 100 },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

sponsorSchema.index({ isActive: 1, weight: -1 });

module.exports = mongoose.model('Sponsor', sponsorSchema);
