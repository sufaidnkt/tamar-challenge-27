const User = require('../models/User');

async function generateUniqueCode() {
  let code, exists;
  let attempts = 0;
  do {
    code = String(Math.floor(100000 + Math.random() * 900000));
    // Check plainCode uniqueness since volunteerCode is hashed
    exists = await User.findOne({ plainCode: code });
    attempts++;
    if (attempts > 100) throw new Error('Could not generate unique volunteer code');
  } while (exists);
  return code;
}

module.exports = { generateUniqueCode };
