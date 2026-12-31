const mongoose = require('mongoose');
const Order = require('../models/Order');
const Counter = require('../models/Counter');

async function getNextOrderNumber() {
  const seq = await Counter.nextSeq('order');
  return `ORD-${String(seq).padStart(4, '0')}`;
}

function buildOrderTotals(boxCount, pricePerBox) {
  return {
    pricePerBoxSnapshot: pricePerBox,
    totalAmount: boxCount * pricePerBox,
  };
}

async function recalcAllOrdersForNewPrice(newPrice) {
  await Order.updateMany(
    {},
    [{ $set: {
      pricePerBoxSnapshot: newPrice,
      totalAmount: { $multiply: ['$boxCount', newPrice] },
    }}]
  );
}

async function getVolunteerOrderSummary(volunteerId) {
  const oid = new mongoose.Types.ObjectId(volunteerId.toString());
  const result = await Order.aggregate([
    { $match: { volunteerId: oid } },
    { $group: {
      _id: null,
      totalOrders: { $sum: 1 },
      totalBoxes: { $sum: '$boxCount' },
      totalValue: { $sum: '$totalAmount' },
      paidOrders: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, 1, 0] } },
      paidAmount: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$totalAmount', 0] } },
    }},
  ]);
  return result[0] || { totalOrders: 0, totalBoxes: 0, totalValue: 0, paidOrders: 0, paidAmount: 0 };
}

module.exports = { getNextOrderNumber, buildOrderTotals, recalcAllOrdersForNewPrice, getVolunteerOrderSummary };
