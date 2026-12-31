const express = require('express');
const router = express.Router();
const publicController = require('../controllers/publicController');
const { publicOrderLimiter } = require('../middleware/rateLimiter');
const { uploadPosterPhoto } = require('../middleware/upload');
const { body } = require('express-validator');

router.get('/', publicController.index);
router.post('/public/order-request', publicOrderLimiter, uploadPosterPhoto.single('customerPhoto'), [
  body('customerName').trim().notEmpty().withMessage('Customer name is required.'),
  body('boxCount').isInt({ min: 1 }).withMessage('Enter at least 1 box.'),
  body('volunteerCode').isLength({ min: 6, max: 6 }).isNumeric().withMessage('Enter a valid 6-digit volunteer code.'),
], publicController.submitPublicRequest);

module.exports = router;
