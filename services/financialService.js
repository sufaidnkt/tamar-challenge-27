const mongoose = require('mongoose');
const Order = require('../models/Order');
const Remittance = require('../models/Remittance');
const Income = require('../models/Income');
const Expense = require('../models/Expense');
const User = require('../models/User');

async function getAdminDashboardKPIs() {
  const [orderStats] = await Order.aggregate([
    { $group: {
      _id: null,
      totalOrders: { $sum: 1 },
      totalBoxes: { $sum: '$boxCount' },
      totalOrderValue: { $sum: '$totalAmount' },
      paidOrderValue: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$totalAmount', 0] } },
    }},
  ]);

  const [remittanceStats] = await Remittance.aggregate([
    { $group: { _id: null, totalRemitted: { $sum: '$amount' } } },
  ]);

  const incomeByCategory = {};
  (await Income.aggregate([{ $group: { _id: '$category', total: { $sum: '$amount' } } }]))
    .forEach(r => { incomeByCategory[r._id] = r.total; });

  const [expenseStats] = await Expense.aggregate([
    { $group: { _id: null, totalExpenses: { $sum: '$amount' } } },
  ]);

  const totalOrderValue = orderStats?.totalOrderValue || 0;
  const paidOrderValue = orderStats?.paidOrderValue || 0;
  const totalRemitted = remittanceStats?.totalRemitted || 0;
  const totalSponsorship = incomeByCategory.sponsorship || 0;
  const totalDonation = incomeByCategory.donation || 0;
  const totalOtherIncome = incomeByCategory.other || 0;
  const totalExpenses = expenseStats?.totalExpenses || 0;
  const netBalance = totalSponsorship + totalDonation + totalOtherIncome + totalRemitted - totalExpenses;

  return {
    totalOrders: orderStats?.totalOrders || 0,
    totalBoxes: orderStats?.totalBoxes || 0,
    totalOrderValue,
    paidOrderValue,
    pendingOrderValue: totalOrderValue - paidOrderValue,
    totalRemitted,
    volunteerBalancePending: paidOrderValue - totalRemitted,
    totalSponsorship,
    totalDonation,
    totalOtherIncome,
    totalExpenses,
    netBalance,
  };
}

async function getVolunteerRemittanceSummary(volunteerId) {
  const oid = new mongoose.Types.ObjectId(volunteerId.toString());

  const [orderStats] = await Order.aggregate([
    { $match: { volunteerId: oid } },
    { $group: {
      _id: null,
      totalOrders: { $sum: 1 },
      totalBoxes: { $sum: '$boxCount' },
      totalValue: { $sum: '$totalAmount' },
    }},
  ]);

  const [remStats] = await Remittance.aggregate([
    { $match: { volunteerId: oid } },
    { $group: { _id: null, totalPaid: { $sum: '$amount' } } },
  ]);

  const totalValue = orderStats?.totalValue || 0;
  const totalPaid  = remStats?.totalPaid    || 0;

  return {
    totalOrders: orderStats?.totalOrders || 0,
    totalBoxes:  orderStats?.totalBoxes  || 0,
    totalValue,
    totalPaid,
    balance: totalValue - totalPaid,
  };
}

async function getVolunteerDashboardKPIs(volunteerId) {
  const oid = new mongoose.Types.ObjectId(volunteerId.toString());

  const [stats] = await Order.aggregate([
    { $match: { volunteerId: oid } },
    { $group: {
      _id: null,
      totalOrders: { $sum: 1 },
      totalBoxes: { $sum: '$boxCount' },
      totalValue: { $sum: '$totalAmount' },
      paidValue: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$totalAmount', 0] } },
    }},
  ]);

  const [remStats] = await Remittance.aggregate([
    { $match: { volunteerId: oid } },
    { $group: { _id: null, totalPaidToAdmin: { $sum: '$amount' } } },
  ]);

  const totalValue   = stats?.totalValue    || 0;
  const paidValue    = stats?.paidValue     || 0;
  const paidToAdmin  = remStats?.totalPaidToAdmin || 0;

  return {
    totalOrders:    stats?.totalOrders || 0,
    totalBoxes:     stats?.totalBoxes  || 0,
    totalValue,
    paidValue,
    pendingValue:   totalValue - paidValue,
    paidToAdmin,
    balanceWithAdmin: paidValue - paidToAdmin,
  };
}

async function getPublicKPIs() {
  const [orderStats] = await Order.aggregate([
    { $group: {
      _id: null,
      totalOrders: { $sum: 1 },
      totalBoxes: { $sum: '$boxCount' },
    }},
  ]);

  const volunteerCount = await User.countDocuments({ role: 'volunteer', status: 'active' });

  return {
    totalOrders: orderStats?.totalOrders || 0,
    totalBoxes: orderStats?.totalBoxes || 0,
    totalVolunteers: volunteerCount,
  };
}

async function getVolunteerPublicContributions() {
  return Order.aggregate([
    { $group: {
      _id: '$volunteerId',
      orderCount: { $sum: 1 },
      boxCount: { $sum: '$boxCount' },
    }},
    { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'volunteer' } },
    { $unwind: '$volunteer' },
    { $match: { 'volunteer.role': 'volunteer', 'volunteer.status': 'active' } },
    { $project: { name: '$volunteer.name', orderCount: 1, boxCount: 1 } },
    { $sort: { boxCount: -1 } },
  ]);
}

module.exports = {
  getAdminDashboardKPIs,
  getVolunteerRemittanceSummary,
  getVolunteerDashboardKPIs,
  getPublicKPIs,
  getVolunteerPublicContributions,
};
