function isAuthenticated(req, res, next) {
  if (req.session && req.session.userId) return next();
  req.flash('error', 'Please log in to continue.');
  return res.redirect('/auth/login');
}

function isAdmin(req, res, next) {
  if (req.session && req.session.role === 'admin') return next();
  if (!req.session?.userId) {
    req.flash('error', 'Please log in to continue.');
    return res.redirect('/auth/login');
  }
  req.flash('error', 'Access denied.');
  return res.redirect('/volunteer/dashboard');
}

function isVolunteer(req, res, next) {
  if (req.session && req.session.role === 'volunteer') return next();
  if (!req.session?.userId) {
    req.flash('error', 'Please log in to continue.');
    return res.redirect('/auth/volunteer/login');
  }
  req.flash('error', 'Access denied.');
  return res.redirect('/admin/dashboard');
}

function redirectIfLoggedIn(req, res, next) {
  if (!req.session?.userId) return next();
  if (req.session.role === 'admin') return res.redirect('/admin/dashboard');
  return res.redirect('/volunteer/dashboard');
}

module.exports = { isAuthenticated, isAdmin, isVolunteer, redirectIfLoggedIn };
