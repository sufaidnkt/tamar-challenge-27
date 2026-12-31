const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  role: { type: String, enum: ['admin', 'volunteer'], required: true },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' },

  // Admin-only
  email: {
    type: String,
    trim: true,
    lowercase: true,
  },
  passwordHash: { type: String },

  // Volunteer-only
  mobileNumber: { type: String, trim: true },
  volunteerCode: { type: String },        // bcrypt hash of the 6-digit code
  plainCode: { type: String },            // shown once at creation, then cleared? No – stored for admin view only; secured via app-level access
}, { timestamps: true });

userSchema.index({ email: 1 }, { unique: true, sparse: true });
userSchema.index({ mobileNumber: 1 }, { sparse: true });

// Admin login helpers
userSchema.methods.setPassword = async function (password) {
  this.passwordHash = await bcrypt.hash(password, 12);
};
userSchema.methods.checkPassword = function (password) {
  return bcrypt.compare(password, this.passwordHash);
};

// Volunteer login helpers
userSchema.methods.setVolunteerCode = async function (code) {
  this.volunteerCode = await bcrypt.hash(code, 10);
  this.plainCode = code; // keep plain text for admin display
};
userSchema.methods.checkVolunteerCode = function (code) {
  return bcrypt.compare(code, this.volunteerCode);
};

module.exports = mongoose.model('User', userSchema);
