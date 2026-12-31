const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { isAdmin } = require('../middleware/auth');
const { uploadLogo, uploadReceipt } = require('../middleware/upload');
const { body } = require('express-validator');

router.use(isAdmin);

// Dashboard
router.get('/dashboard', adminController.dashboard);
router.get('/', (req, res) => res.redirect('/admin/dashboard'));

// Volunteers
router.get('/volunteers', adminController.volunteerIndex);
router.get('/volunteers/new', adminController.volunteerNew);
router.post('/volunteers', [
  body('name').trim().notEmpty().withMessage('Name is required.'),
  body('mobileNumber').trim().notEmpty().withMessage('Mobile number is required.'),
], adminController.volunteerCreate);
router.get('/volunteers/:id/edit', adminController.volunteerEdit);
router.put('/volunteers/:id', [
  body('name').trim().notEmpty().withMessage('Name is required.'),
  body('mobileNumber').trim().notEmpty().withMessage('Mobile number is required.'),
], adminController.volunteerUpdate);
router.patch('/volunteers/:id/toggle', adminController.volunteerToggleStatus);

// Orders
router.get('/orders', adminController.orderIndex);

// Remittances
router.get('/remittances', adminController.remittanceIndex);
router.post('/remittances', [
  body('volunteerId').notEmpty().withMessage('Select a volunteer.'),
  body('amount').isFloat({ min: 0.01 }).withMessage('Enter a valid amount.'),
  body('receivedDate').isDate().withMessage('Enter a valid date.'),
], adminController.remittanceCreate);
router.delete('/remittances/:id', adminController.remittanceDelete);

// Income
router.get('/income', adminController.incomeIndex);
router.post('/income', [
  body('category').isIn(['sponsorship', 'donation', 'other']).withMessage('Select a valid category.'),
  body('amount').isFloat({ min: 0.01 }).withMessage('Enter a valid amount.'),
  body('date').isDate().withMessage('Enter a valid date.'),
], adminController.incomeCreate);
router.delete('/income/:id', adminController.incomeDelete);

// Expenses
router.get('/expenses', adminController.expenseIndex);
router.post('/expenses', uploadReceipt.single('receipt'), [
  body('title').trim().notEmpty().withMessage('Title is required.'),
  body('amount').isFloat({ min: 0.01 }).withMessage('Enter a valid amount.'),
  body('date').isDate().withMessage('Enter a valid date.'),
], adminController.expenseCreate);
router.delete('/expenses/:id', adminController.expenseDelete);

// Sponsors
router.get('/sponsors', adminController.sponsorIndex);
router.get('/sponsors/new', adminController.sponsorNew);
router.post('/sponsors', uploadLogo.single('logo'), [
  body('name').trim().notEmpty().withMessage('Sponsor name is required.'),
  body('weight').isInt({ min: 1, max: 100 }).withMessage('Weight must be 1–100.'),
], adminController.sponsorCreate);
router.get('/sponsors/:id/edit', adminController.sponsorEdit);
router.put('/sponsors/:id', uploadLogo.single('logo'), [
  body('name').trim().notEmpty().withMessage('Sponsor name is required.'),
  body('weight').isInt({ min: 1, max: 100 }).withMessage('Weight must be 1–100.'),
], adminController.sponsorUpdate);
router.delete('/sponsors/:id', adminController.sponsorDelete);

// Config
router.get('/config', adminController.configShow);
router.put('/config', [
  body('boxPrice').isFloat({ min: 1 }).withMessage('Enter a valid box price.'),
  body('adminMobileNumber').notEmpty().withMessage('Admin mobile number is required.'),
], adminController.configUpdate);

// PDF Reports
router.get('/reports/pdf', adminController.allOrdersPdf);

module.exports = router;
