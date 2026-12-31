const express = require('express');
const router = express.Router();
const posterController = require('../controllers/posterController');
const { isVolunteer } = require('../middleware/auth');
const { uploadPosterPhoto } = require('../middleware/upload');
const { publicOrderLimiter } = require('../middleware/rateLimiter');
const { body } = require('express-validator');
const User = require('../models/User');

// Main form — volunteers only
router.get('/', isVolunteer, posterController.showForm);

// Result page — after order creation (volunteer or public with query params)
router.get('/result', posterController.showResult);

// Volunteer lookup by code (for live preview in form)
router.get('/lookup-vol', async (req, res) => {
  const { code } = req.query;
  if (!code || code.length !== 6) return res.json({});
  const volunteers = await User.find({ role: 'volunteer', status: 'active' });
  for (const v of volunteers) {
    if (v.plainCode === code) {
      return res.json({ name: v.name, mobile: v.mobileNumber });
    }
  }
  return res.json({});
});

router.post('/generate',
  publicOrderLimiter,
  uploadPosterPhoto.single('customerPhoto'),  // memory storage — no disk write
  [body('customerName').trim().notEmpty().withMessage('Customer name is required.')],
  posterController.generate
);

module.exports = router;
