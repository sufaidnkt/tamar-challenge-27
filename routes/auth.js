const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { redirectIfLoggedIn } = require('../middleware/auth');
const { loginLimiter } = require('../middleware/rateLimiter');
const { body } = require('express-validator');

// Choose login type
router.get('/login', redirectIfLoggedIn, authController.showLoginRedirect);

// Admin login
router.get('/admin/login', redirectIfLoggedIn, authController.showAdminLogin);
router.post('/admin/login', loginLimiter, [
  body('email').isEmail().withMessage('Valid email required.'),
  body('password').notEmpty().withMessage('Password required.'),
], authController.adminLogin);

// Volunteer login
router.get('/volunteer/login', redirectIfLoggedIn, authController.showVolunteerLogin);
router.post('/volunteer/login', loginLimiter, [
  body('mobileNumber').notEmpty().withMessage('Mobile number required.'),
  body('volunteerCode').isLength({ min: 6, max: 6 }).isNumeric().withMessage('Enter your 6-digit code.'),
], authController.volunteerLogin);

// Logout
router.post('/logout', authController.logout);

module.exports = router;
