const User = require('../models/User');
const { validationResult } = require('express-validator');

exports.showAdminLogin = (req, res) => {
  res.render('auth/admin-login', { title: 'Admin Login', layout: 'plain' });
};

exports.adminLogin = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    req.flash('error', errors.array()[0].msg);
    return res.redirect('/auth/login');
  }
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase(), role: 'admin' });
  if (!user || !(await user.checkPassword(password))) {
    req.flash('error', 'Invalid email or password.');
    return res.redirect('/auth/login');
  }
  if (user.status !== 'active') {
    req.flash('error', 'Account is inactive.');
    return res.redirect('/auth/login');
  }
  req.session.userId = user._id.toString();
  req.session.role = 'admin';
  req.session.name = user.name;
  return res.redirect('/admin/dashboard');
};

exports.showVolunteerLogin = (req, res) => {
  res.render('auth/volunteer-login', { title: 'Volunteer Login', layout: 'plain' });
};

exports.volunteerLogin = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    req.flash('error', errors.array()[0].msg);
    return res.redirect('/auth/volunteer/login');
  }
  const { mobileNumber, volunteerCode } = req.body;
  const user = await User.findOne({ mobileNumber, role: 'volunteer' });
  if (!user || !(await user.checkVolunteerCode(volunteerCode))) {
    req.flash('error', 'Invalid mobile number or volunteer code.');
    return res.redirect('/auth/volunteer/login');
  }
  if (user.status !== 'active') {
    req.flash('error', 'Your account has been deactivated. Please contact admin.');
    return res.redirect('/auth/volunteer/login');
  }
  req.session.userId = user._id.toString();
  req.session.role = 'volunteer';
  req.session.name = user.name;
  return res.redirect('/volunteer/dashboard');
};

exports.logout = (req, res) => {
  const role = req.session.role;
  req.session.destroy(() => {
    res.clearCookie('connect.sid');
    if (role === 'volunteer') return res.redirect('/auth/volunteer/login');
    return res.redirect('/auth/login');
  });
};

exports.showLoginRedirect = (req, res) => {
  res.render('auth/choose-login', { title: 'Login', layout: 'plain' });
};
