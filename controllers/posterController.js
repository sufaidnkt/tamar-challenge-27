const User = require('../models/User');
const Config = require('../models/Config');
const Order = require('../models/Order');
const { generatePoster } = require('../services/posterService');
const { validationResult } = require('express-validator');

// Standalone poster generator form — volunteers only
exports.showForm = async (req, res) => {
  const config = await Config.getConfig();
  const volunteer = await User.findById(req.session.userId, 'name mobileNumber plainCode');
  res.render('poster/index', {
    title: 'Generate Participation Poster',
    layout: 'plain',
    config,
    volunteer,
    flash: res.locals.flash,
  });
};

// Poster result page — shown after order creation (volunteer + public)
exports.showResult = async (req, res) => {
  const { orderNumber, customerName, volunteerCode, photoKey } = req.query;
  res.render('poster/result', {
    title: 'Your Participation Poster',
    layout: false,
    orderNumber: orderNumber || '',
    customerName: customerName || '',
    volunteerCode: volunteerCode || '',
    photoKey: photoKey || '',
  });
};

exports.generate = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ error: errors.array()[0].msg });
  }

  const { customerName, volunteerCode, photoKey } = req.body;

  // Priority:
  // 1. Direct upload (from /poster standalone form) → in-memory buffer
  // 2. Session key (from order creation flow) → read from MongoDB session
  // No disk I/O, works on Vercel across function instances
  let photoDataUri = '';
  if (req.file?.buffer) {
    const mime = req.file.mimetype || 'image/jpeg';
    photoDataUri = `data:${mime};base64,${req.file.buffer.toString('base64')}`;
  } else if (photoKey && req.session[photoKey]) {
    photoDataUri = req.session[photoKey];
    // Clean up session after reading (housekeeping)
    delete req.session[photoKey];
    req.session.save?.();
  }

  // Lookup volunteer by code
  let volunteerName = '';
  let volunteerMobile = '';
  if (volunteerCode && volunteerCode.trim()) {
    const volunteers = await User.find({ role: 'volunteer', status: 'active' });
    for (const v of volunteers) {
      if (v.plainCode === volunteerCode.trim()) {
        volunteerName = v.name;
        volunteerMobile = v.mobileNumber;
        break;
      }
    }
    if (!volunteerName) {
      return res.status(400).json({ error: 'Invalid volunteer code. Please check and try again.' });
    }
  }

  // If logged in as volunteer, use their own info
  if (req.session.role === 'volunteer' && !volunteerCode) {
    const vol = await User.findById(req.session.userId);
    if (vol) { volunteerName = vol.name; volunteerMobile = vol.mobileNumber; }
  }

  const config = await Config.getConfig();

  const imageBuffer = await generatePoster({
    customerName,
    customerPhotoDataUri: photoDataUri,   // data URI in memory — no path needed
    volunteerName,
    volunteerMobile,
    adminMobile: config.adminMobileNumber,
  });

  const safeName = (customerName || 'poster').replace(/[^a-zA-Z0-9]/g, '_');
  res.setHeader('Content-Type', 'image/jpeg');
  res.setHeader('Content-Disposition', `attachment; filename="KMCC_Tamar_${safeName}.jpg"`);
  res.send(imageBuffer);
};
