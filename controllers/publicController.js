const Order = require('../models/Order');
const User = require('../models/User');
const Sponsor = require('../models/Sponsor');
const Config = require('../models/Config');
const { getPublicKPIs, getVolunteerPublicContributions } = require('../services/financialService');
const { getNextOrderNumber, buildOrderTotals } = require('../services/orderService');
const { validationResult } = require('express-validator');

exports.index = async (req, res) => {
  const [kpis, contributions, sponsors, config] = await Promise.all([
    getPublicKPIs(),
    getVolunteerPublicContributions(),
    Sponsor.find({ isActive: true }).sort({ weight: -1 }),
    Config.getConfig(),
  ]);
  res.render('public/index', {
    title: config.campaignTitle,
    kpis, contributions, sponsors, config,
    layout: false,
    query: {},
  });
};

exports.submitPublicRequest = async (req, res) => {
  const { customerName, boxCount, volunteerCode, notes, customerMobile } = req.body;

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ error: errors.array()[0].msg });
  }

  // Validate volunteer code
  const volunteers = await User.find({ role: 'volunteer', status: 'active' });
  let matchedVolunteer = null;
  for (const v of volunteers) {
    if (v.plainCode === volunteerCode) { matchedVolunteer = v; break; }
  }
  if (!matchedVolunteer) {
    return res.status(400).json({
      error: 'Invalid volunteer code. Please check the code with your volunteer and try again.',
      field: 'volunteerCode',
    });
  }

  const config = await Config.getConfig();
  const orderNumber = await getNextOrderNumber();
  const { pricePerBoxSnapshot, totalAmount } = await buildOrderTotals(Number(boxCount), config.boxPrice);
  const customerPhoto = req.file ? `/uploads/photos/${req.file.filename}` : undefined;

  await Order.create({
    orderNumber, customerName, boxCount: Number(boxCount),
    pricePerBoxSnapshot, totalAmount,
    customerMobile, notes, customerPhoto,
    volunteerId: matchedVolunteer._id,
    source: 'public_request',
    auditLog: [{ action: 'created', detail: 'Public order request' }],
  });

  const params = new URLSearchParams({
    orderNumber,
    customerName,
    volunteerCode,
    ...(customerPhoto ? { customerPhotoPath: customerPhoto } : {}),
  });

  return res.json({
    success: true,
    orderNumber,
    posterUrl: `/poster/result?${params.toString()}`,
    message: `Order ${orderNumber} placed successfully!`,
  });
};
