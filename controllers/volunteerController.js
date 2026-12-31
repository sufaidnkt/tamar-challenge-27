const Order = require('../models/Order');
const Config = require('../models/Config');
const { getVolunteerDashboardKPIs } = require('../services/financialService');
const { getNextOrderNumber, buildOrderTotals } = require('../services/orderService');
const { validationResult } = require('express-validator');
const mongoose = require('mongoose');

exports.dashboard = async (req, res) => {
  const kpis = await getVolunteerDashboardKPIs(req.session.userId);
  const recentOrders = await Order.find({ volunteerId: req.session.userId })
    .sort({ createdAt: -1 }).limit(5);
  res.render('volunteer/dashboard', { title: 'My Dashboard', kpis, recentOrders });
};

exports.orderIndex = async (req, res) => {
  const { search, status, page = 1 } = req.query;
  const filter = { volunteerId: req.session.userId };
  if (status) filter.paymentStatus = status;
  if (search) filter.$or = [
    { customerName: new RegExp(search, 'i') },
    { orderNumber: new RegExp(search, 'i') },
    { customerMobile: new RegExp(search, 'i') },
  ];
  const limit = 15;
  const skip = (Number(page) - 1) * limit;
  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments(filter),
  ]);
  res.render('volunteer/orders/index', {
    title: 'My Orders', orders, total,
    pages: Math.ceil(total / limit), currentPage: Number(page),
    query: req.query,
  });
};

exports.orderNew = async (req, res) => {
  const config = await Config.getConfig();
  res.render('volunteer/orders/new', { title: 'New Order', boxPrice: config.boxPrice });
};

exports.orderCreate = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    req.flash('error', errors.array()[0].msg);
    return res.redirect('/volunteer/orders/new');
  }
  const { customerName, boxCount, customerMobile, notes } = req.body;
  const config = await Config.getConfig();
  const orderNumber = await getNextOrderNumber();
  const { pricePerBoxSnapshot, totalAmount } = await buildOrderTotals(Number(boxCount), config.boxPrice);

  // Convert uploaded photo to data URI in memory (no disk write, works on Vercel)
  let photoDataUri = '';
  if (req.file?.buffer) {
    const mime = req.file.mimetype || 'image/jpeg';
    photoDataUri = `data:${mime};base64,${req.file.buffer.toString('base64')}`;
    // Store in session (MongoDB-backed) so it persists across serverless instances
    req.session[`photo_${orderNumber}`] = photoDataUri;
  }

  const volunteer = await require('../models/User').findById(req.session.userId, 'plainCode');
  await Order.create({
    orderNumber, customerName, boxCount: Number(boxCount),
    pricePerBoxSnapshot, totalAmount,
    customerMobile, notes,
    volunteerId: req.session.userId,
    source: 'volunteer',
    auditLog: [{ action: 'created', by: req.session.userId, detail: `Order created by volunteer` }],
  });

  // Redirect to poster result page — pass session key instead of file path
  const params = new URLSearchParams({
    orderNumber,
    customerName,
    volunteerCode: volunteer?.plainCode || '',
    ...(photoDataUri ? { photoKey: `photo_${orderNumber}` } : {}),
  });
  res.redirect(`/poster/result?${params.toString()}`);
};

exports.orderEdit = async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, volunteerId: req.session.userId });
  if (!order) { req.flash('error', 'Order not found.'); return res.redirect('/volunteer/orders'); }
  const config = await Config.getConfig();
  res.render('volunteer/orders/edit', { title: 'Edit Order', order, boxPrice: config.boxPrice });
};

exports.orderUpdate = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    req.flash('error', errors.array()[0].msg);
    return res.redirect(`/volunteer/orders/${req.params.id}/edit`);
  }
  const order = await Order.findOne({ _id: req.params.id, volunteerId: req.session.userId });
  if (!order) { req.flash('error', 'Order not found.'); return res.redirect('/volunteer/orders'); }

  const config = await Config.getConfig();
  const newBoxCount = Number(req.body.boxCount);
  const { pricePerBoxSnapshot, totalAmount } = await buildOrderTotals(newBoxCount, config.boxPrice);

  order.customerName = req.body.customerName;
  order.boxCount = newBoxCount;
  order.pricePerBoxSnapshot = pricePerBoxSnapshot;
  order.totalAmount = totalAmount;
  order.notes = req.body.notes;
  if (req.body.customerMobile !== undefined) order.customerMobile = req.body.customerMobile;
  if (req.file) order.customerPhoto = `/uploads/photos/${req.file.filename}`;
  order.auditLog.push({ action: 'updated', by: req.session.userId, detail: `Updated by volunteer` });
  await order.save();

  req.flash('success', 'Order updated.');
  res.redirect('/volunteer/orders');
};

exports.togglePayment = async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, volunteerId: req.session.userId });
  if (!order) return res.status(404).json({ error: 'Order not found' });
  order.paymentStatus = order.paymentStatus === 'paid' ? 'unpaid' : 'paid';
  order.auditLog.push({ action: 'payment_toggle', by: req.session.userId, detail: `Status set to ${order.paymentStatus}` });
  await order.save();
  req.flash('success', `Order marked as ${order.paymentStatus}.`);
  res.redirect('/volunteer/orders');
};
