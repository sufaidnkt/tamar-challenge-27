const User = require('../models/User');
const Order = require('../models/Order');
const Remittance = require('../models/Remittance');
const Income = require('../models/Income');
const Expense = require('../models/Expense');
const Sponsor = require('../models/Sponsor');
const Config = require('../models/Config');
const { getAdminDashboardKPIs, getVolunteerRemittanceSummary } = require('../services/financialService');
const { generateUniqueCode } = require('../services/codeService');
const { recalcAllOrdersForNewPrice } = require('../services/orderService');
const { generateOrderReport } = require('../services/pdfService');
const { validationResult } = require('express-validator');
const mongoose = require('mongoose');

// DASHBOARD
exports.dashboard = async (req, res) => {
  const kpis = await getAdminDashboardKPIs();
  res.render('admin/dashboard', { title: 'Admin Dashboard', kpis });
};

// VOLUNTEERS
exports.volunteerIndex = async (req, res) => {
  const volunteers = await User.find({ role: 'volunteer' }).sort({ createdAt: -1 });
  const summaries = {};
  for (const v of volunteers) {
    summaries[v._id] = await getVolunteerRemittanceSummary(v._id);
  }
  res.render('admin/volunteers/index', { title: 'Volunteers', volunteers, summaries });
};

exports.volunteerNew = (req, res) => {
  res.render('admin/volunteers/new', { title: 'Add Volunteer' });
};

exports.volunteerCreate = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    req.flash('error', errors.array()[0].msg);
    return res.redirect('/admin/volunteers/new');
  }
  const { name, mobileNumber } = req.body;
  const code = await generateUniqueCode();
  const volunteer = new User({ name, mobileNumber, role: 'volunteer', status: 'active' });
  await volunteer.setVolunteerCode(code);
  await volunteer.save();
  req.flash('success', `Volunteer created. Code: ${code}`);
  res.redirect('/admin/volunteers');
};

exports.volunteerEdit = async (req, res) => {
  const volunteer = await User.findOne({ _id: req.params.id, role: 'volunteer' });
  if (!volunteer) { req.flash('error', 'Volunteer not found.'); return res.redirect('/admin/volunteers'); }
  res.render('admin/volunteers/edit', { title: 'Edit Volunteer', volunteer });
};

exports.volunteerUpdate = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    req.flash('error', errors.array()[0].msg);
    return res.redirect(`/admin/volunteers/${req.params.id}/edit`);
  }
  const { name, mobileNumber } = req.body;
  await User.findByIdAndUpdate(req.params.id, { name, mobileNumber });
  req.flash('success', 'Volunteer updated.');
  res.redirect('/admin/volunteers');
};

exports.volunteerToggleStatus = async (req, res) => {
  const vol = await User.findOne({ _id: req.params.id, role: 'volunteer' });
  if (!vol) { req.flash('error', 'Volunteer not found.'); return res.redirect('/admin/volunteers'); }
  vol.status = vol.status === 'active' ? 'inactive' : 'active';
  await vol.save();
  req.flash('success', `Volunteer ${vol.status === 'active' ? 'activated' : 'deactivated'}.`);
  res.redirect('/admin/volunteers');
};

// ORDERS (admin view)
exports.orderIndex = async (req, res) => {
  const { volunteerId, status, search, page = 1 } = req.query;
  const filter = {};
  if (volunteerId) filter.volunteerId = volunteerId;
  if (status) filter.paymentStatus = status;
  if (search) filter.$or = [
    { customerName: new RegExp(search, 'i') },
    { orderNumber: new RegExp(search, 'i') },
    { customerMobile: new RegExp(search, 'i') },
  ];

  const limit = 20;
  const skip = (Number(page) - 1) * limit;
  const [orders, total] = await Promise.all([
    Order.find(filter).populate('volunteerId', 'name').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments(filter),
  ]);
  const volunteers = await User.find({ role: 'volunteer' }, 'name').sort('name');
  res.render('admin/orders/index', {
    title: 'All Orders', orders, volunteers, total,
    pages: Math.ceil(total / limit), currentPage: Number(page),
    query: req.query,
  });
};

// REMITTANCES
exports.remittanceIndex = async (req, res) => {
  const volunteerId = req.query.volunteerId;
  const filter = volunteerId ? { volunteerId } : {};
  const remittances = await Remittance.find(filter)
    .populate('volunteerId', 'name')
    .populate('recordedBy', 'name')
    .sort({ receivedDate: -1 });
  const volunteers = await User.find({ role: 'volunteer' }, 'name').sort('name');
  const summaries = {};
  for (const v of volunteers) {
    summaries[v._id] = await getVolunteerRemittanceSummary(v._id);
  }
  res.render('admin/remittances/index', {
    title: 'Remittances', remittances, volunteers, summaries,
    selectedVolunteer: volunteerId,
  });
};

exports.remittanceCreate = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    req.flash('error', errors.array()[0].msg);
    return res.redirect('/admin/remittances');
  }
  const { volunteerId, amount, receivedDate, reference, notes } = req.body;
  await Remittance.create({
    volunteerId, amount: Number(amount),
    receivedDate: new Date(receivedDate),
    recordedBy: req.session.userId,
    reference, notes,
  });
  req.flash('success', 'Remittance recorded.');
  res.redirect('/admin/remittances');
};

exports.remittanceDelete = async (req, res) => {
  await Remittance.findByIdAndDelete(req.params.id);
  req.flash('success', 'Remittance deleted.');
  res.redirect('/admin/remittances');
};

// INCOME
exports.incomeIndex = async (req, res) => {
  const incomes = await Income.find().populate('createdBy', 'name').sort({ date: -1 });
  const [totals] = await Income.aggregate([
    { $group: { _id: '$category', total: { $sum: '$amount' } } },
  ]);
  const totalsByCategory = {};
  (await Income.aggregate([{ $group: { _id: '$category', total: { $sum: '$amount' } } }]))
    .forEach(r => { totalsByCategory[r._id] = r.total; });
  res.render('admin/income/index', { title: 'Income', incomes, totalsByCategory });
};

exports.incomeCreate = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    req.flash('error', errors.array()[0].msg);
    return res.redirect('/admin/income');
  }
  const { category, amount, date, sourceName, description } = req.body;
  await Income.create({
    category, amount: Number(amount), date: new Date(date),
    sourceName, description, createdBy: req.session.userId,
  });
  req.flash('success', 'Income recorded.');
  res.redirect('/admin/income');
};

exports.incomeDelete = async (req, res) => {
  await Income.findByIdAndDelete(req.params.id);
  req.flash('success', 'Income entry deleted.');
  res.redirect('/admin/income');
};

// EXPENSES
exports.expenseIndex = async (req, res) => {
  const expenses = await Expense.find().populate('createdBy', 'name').sort({ date: -1 });
  const [expTotals] = await Expense.aggregate([{ $group: { _id: null, total: { $sum: '$amount' } } }]);
  res.render('admin/expenses/index', { title: 'Expenses', expenses, totalExpenses: expTotals?.total || 0 });
};

exports.expenseCreate = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    req.flash('error', errors.array()[0].msg);
    return res.redirect('/admin/expenses');
  }
  const { title, category, amount, date, payee, description } = req.body;
  const receipt = req.file ? `/uploads/receipts/${req.file.filename}` : undefined;
  await Expense.create({
    title, category, amount: Number(amount), date: new Date(date),
    payee, description, receipt, createdBy: req.session.userId,
  });
  req.flash('success', 'Expense recorded.');
  res.redirect('/admin/expenses');
};

exports.expenseDelete = async (req, res) => {
  await Expense.findByIdAndDelete(req.params.id);
  req.flash('success', 'Expense deleted.');
  res.redirect('/admin/expenses');
};

// SPONSORS
exports.sponsorIndex = async (req, res) => {
  const sponsors = await Sponsor.find().sort({ weight: -1 });
  res.render('admin/sponsors/index', { title: 'Sponsors', sponsors });
};

exports.sponsorNew = (req, res) => {
  res.render('admin/sponsors/new', { title: 'Add Sponsor' });
};

exports.sponsorCreate = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    req.flash('error', errors.array()[0].msg);
    return res.redirect('/admin/sponsors/new');
  }
  const { name, weight, isActive, website } = req.body;
  const logo = req.file ? `/uploads/logos/${req.file.filename}` : undefined;
  await Sponsor.create({ name, logo, website: website?.trim() || '', weight: Number(weight) || 50, isActive: isActive === 'on' });
  req.flash('success', 'Sponsor added.');
  res.redirect('/admin/sponsors');
};

exports.sponsorEdit = async (req, res) => {
  const sponsor = await Sponsor.findById(req.params.id);
  if (!sponsor) { req.flash('error', 'Sponsor not found.'); return res.redirect('/admin/sponsors'); }
  res.render('admin/sponsors/edit', { title: 'Edit Sponsor', sponsor });
};

exports.sponsorUpdate = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    req.flash('error', errors.array()[0].msg);
    return res.redirect(`/admin/sponsors/${req.params.id}/edit`);
  }
  const { name, weight, isActive, website } = req.body;
  const update = { name, website: website?.trim() || '', weight: Number(weight) || 50, isActive: isActive === 'on' };
  if (req.file) update.logo = `/uploads/logos/${req.file.filename}`;
  await Sponsor.findByIdAndUpdate(req.params.id, update);
  req.flash('success', 'Sponsor updated.');
  res.redirect('/admin/sponsors');
};

exports.sponsorDelete = async (req, res) => {
  await Sponsor.findByIdAndDelete(req.params.id);
  req.flash('success', 'Sponsor removed.');
  res.redirect('/admin/sponsors');
};

// CONFIG
exports.configShow = async (req, res) => {
  const config = await Config.getConfig();
  res.render('admin/config/index', { title: 'Configuration', config });
};

exports.configUpdate = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    req.flash('error', errors.array()[0].msg);
    return res.redirect('/admin/config');
  }
  const { boxPrice, adminMobileNumber, campaignTitle } = req.body;
  const newPrice = Number(boxPrice);
  await Config.findByIdAndUpdate('global', {
    boxPrice: newPrice, adminMobileNumber, campaignTitle,
    updatedBy: req.session.userId,
  }, { upsert: true });
  await recalcAllOrdersForNewPrice(newPrice);
  req.flash('success', 'Configuration updated and all order totals recalculated.');
  res.redirect('/admin/config');
};

// PDF REPORTS
exports.allOrdersPdf = async (req, res) => {
  const { volunteerId } = req.query;
  const filter = {};
  if (volunteerId) filter.volunteerId = volunteerId;

  const orders = await Order.find(filter).populate('volunteerId', 'name').sort({ createdAt: -1 });
  const summary = {
    totalOrders: orders.length,
    totalBoxes:  orders.reduce((s, o) => s + o.boxCount, 0),
    totalValue:  orders.reduce((s, o) => s + o.totalAmount, 0),
  };
  let title = 'All Orders Report';
  if (volunteerId) {
    const vol = await User.findById(volunteerId);
    if (vol) title = `Orders - ${vol.name}`;
  }
  generateOrderReport(res, orders, title, summary);
};
