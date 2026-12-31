require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const User = require('../models/User');
const Config = require('../models/Config');
const Counter = require('../models/Counter');

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB');

  // Admin
  const existingAdmin = await User.findOne({ email: 'admin@kmcc.com' });
  if (!existingAdmin) {
    const admin = new User({ name: 'KMCC Admin', email: 'admin@kmcc.com', role: 'admin', status: 'active' });
    await admin.setPassword('Admin@123');
    await admin.save();
    console.log('✅ Admin created: admin@kmcc.com / Admin@123');
  } else {
    console.log('⏭  Admin already exists');
  }

  // Global config
  await Config.findByIdAndUpdate('global', {
    boxPrice: 1200,
    adminMobileNumber: '9946481640',
    campaignTitle: 'Nellikuth KMCC Tamar Challenge - 2027',
  }, { upsert: true });
  console.log('✅ Global config seeded');

  // Sample volunteers
  const { generateUniqueCode } = require('../services/codeService');
  const sampleVolunteers = [
    { name: 'Ahmed Al-Rashid', mobileNumber: '9876543210' },
    { name: 'Mohammed Farook', mobileNumber: '9876543211' },
    { name: 'Ibrahim Siddiqui', mobileNumber: '9876543212' },
  ];

  for (const data of sampleVolunteers) {
    const exists = await User.findOne({ mobileNumber: data.mobileNumber });
    if (!exists) {
      const code = await generateUniqueCode();
      const vol = new User({ ...data, role: 'volunteer', status: 'active' });
      await vol.setVolunteerCode(code);
      await vol.save();
      console.log(`✅ Volunteer: ${data.name} | Mobile: ${data.mobileNumber} | Code: ${code}`);
    } else {
      console.log(`⏭  Volunteer ${data.name} already exists (code: ${exists.plainCode})`);
    }
  }

  await mongoose.disconnect();
  console.log('\n🌴 Seed complete!');
}

seed().catch(e => { console.error(e); process.exit(1); });
