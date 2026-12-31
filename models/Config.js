const mongoose = require('mongoose');

const configSchema = new mongoose.Schema({
  _id: { type: String, default: 'global' },
  boxPrice: { type: Number, default: 1200, min: 1 },
  adminMobileNumber: { type: String, default: '9946481640', trim: true },
  campaignTitle: { type: String, default: 'Nellikuth KMCC Tamar Challenge - 2027', trim: true },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

configSchema.statics.getConfig = async function () {
  let cfg = await this.findById('global');
  if (!cfg) {
    cfg = await this.create({ _id: 'global' });
  }
  return cfg;
};

module.exports = mongoose.model('Config', configSchema);
