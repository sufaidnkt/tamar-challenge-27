require('dotenv').config();
const path        = require('path');
const express     = require('express');
const compression = require('compression');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const methodOverride = require('method-override');
const flash = require('connect-flash');
const cookieParser = require('cookie-parser');
const { doubleCsrf } = require('csrf-csrf');

const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const volunteerRoutes = require('./routes/volunteer');
const publicRoutes = require('./routes/public');
const posterRoutes = require('./routes/poster');
const Config    = require('./models/Config');
const connectDB = require('./config/db');

const app = express();

// Gzip/Brotli compress all responses (60-80% size reduction)
app.use(compression());

// Trust Vercel/proxy X-Forwarded-For headers (required for rate limiting behind load balancer)
app.set('trust proxy', 1);

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Static files
// Cache static assets for 7 days (CSS, JS, images) — reduces repeat load times
app.use(express.static(path.join(__dirname, 'public'), {
  maxAge: '7d',
  immutable: true,
  etag: true,
  lastModified: true,
}));

// On Vercel, uploads go to /tmp — serve them under /uploads/
if (process.env.VERCEL === '1') {
  app.use('/uploads', express.static('/tmp'));
}

// Body parsing
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser(process.env.CSRF_SECRET));

// Method override — reads from body (urlencoded) AND query string (multipart forms)
app.use(methodOverride('_method'));
app.use(methodOverride((req) => req.query._method || null));

// Session
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({ mongoUrl: process.env.MONGO_URI }),
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    maxAge: 8 * 60 * 60 * 1000, // 8 hours
  },
}));

// Flash messages
app.use(flash());

// CSRF protection (skip for GET/HEAD/OPTIONS and PDF downloads)
const isProduction = process.env.NODE_ENV === 'production';
const { generateToken, doubleCsrfProtection } = doubleCsrf({
  getSecret: () => process.env.CSRF_SECRET,
  cookieName: isProduction ? '__Host-csrf-token' : 'csrf-token',
  cookieOptions: {
    sameSite: 'strict',
    secure: isProduction,
    signed: true,
    httpOnly: true,
  },
  ignoredMethods: ['GET', 'HEAD', 'OPTIONS'],
  // For multipart/form-data, body isn't parsed before CSRF runs — check query string too
  getTokenFromRequest: (req) => req.body._csrf || req.query._csrf || req.headers['x-csrf-token'],
});

app.use((req, res, next) => {
  // Skip CSRF for PDF report routes
  if (req.path.startsWith('/admin/reports/pdf')) return next();
  return doubleCsrfProtection(req, res, next);
});

// Ensure DB is connected on every request (critical for Vercel cold starts)
app.use(async (req, res, next) => {
  try { await connectDB(); } catch (e) { console.error('DB connect error:', e.message); }
  next();
});

// Global locals
app.use(async (req, res, next) => {
  res.locals.flash = { error: req.flash('error'), success: req.flash('success') };
  res.locals.session = req.session;
  res.locals.csrfToken = generateToken(req, res);
  try {
    res.locals.appConfig = await Config.getConfig();
  } catch (e) {
    res.locals.appConfig = { campaignTitle: 'KMCC Tamar Challenge', adminMobileNumber: '9946481640', boxPrice: 1200 };
  }
  next();
});

// EJS layout helper
app.use((req, res, next) => {
  const originalRender = res.render.bind(res);
  res.render = (view, options = {}, callback) => {
    const layout = options.layout !== undefined ? options.layout : 'main';
    if (!layout) return originalRender(view, options, callback);
    // Pass the absolute path so include() works from the layout's directory
    options._body = path.join(__dirname, 'views', view);
    originalRender(`layouts/${layout}`, options, callback);
  };
  next();
});

// Helper: format INR
app.locals.formatINR = (n) =>
  '₹' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

app.locals.formatDate = (d) => {
  if (!d) return '-';
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

// Routes
app.use('/auth', authRoutes);
app.use('/admin', adminRoutes);
app.use('/volunteer', volunteerRoutes);
app.use('/poster', posterRoutes);
app.use('/', publicRoutes);

// Root redirect
app.get('/login', (req, res) => res.redirect('/auth/login'));

// 404
app.use((req, res) => {
  res.status(404).render('errors/404', { title: 'Page Not Found', layout: 'plain' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  if (err.code === 'EBADCSRFTOKEN' || err.message?.includes('csrf')) {
    req.flash('error', 'Invalid form submission. Please try again.');
    return res.redirect('back');
  }
  if (err.message?.includes('Only image files')) {
    req.flash('error', err.message);
    return res.redirect('back');
  }
  res.status(500).render('errors/500', { title: 'Server Error', layout: 'plain' });
});

module.exports = app;
