const express = require('express');
const router = express.Router();
const volunteerController = require('../controllers/volunteerController');
const { isVolunteer } = require('../middleware/auth');
const { uploadPosterPhoto } = require('../middleware/upload');
const { body } = require('express-validator');

router.use(isVolunteer);

router.get('/dashboard', volunteerController.dashboard);
router.get('/', (req, res) => res.redirect('/volunteer/dashboard'));

router.get('/orders', volunteerController.orderIndex);
router.get('/orders/new', volunteerController.orderNew);
router.post('/orders', uploadPosterPhoto.single('customerPhoto'), [
  body('customerName').trim().notEmpty().withMessage('Customer name is required.'),
  body('boxCount').isInt({ min: 1 }).withMessage('Enter at least 1 box.'),
], volunteerController.orderCreate);
router.get('/orders/:id/edit', volunteerController.orderEdit);
router.put('/orders/:id', uploadPosterPhoto.single('customerPhoto'), [
  body('customerName').trim().notEmpty().withMessage('Customer name is required.'),
  body('boxCount').isInt({ min: 1 }).withMessage('Enter at least 1 box.'),
], volunteerController.orderUpdate);
router.patch('/orders/:id/payment', volunteerController.togglePayment);

module.exports = router;
