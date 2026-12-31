# Nellikuth KMCC Tamar Challenge — Management Platform

A production-grade, mobile-first web application for managing the KMCC local Tamar (Date) Challenge campaign. Handles volunteer orders, customer payments, financial tracking, sponsor management and a public campaign dashboard.

## Tech Stack

- **Runtime:** Node.js (Express.js)
- **Database:** MongoDB (Mongoose)
- **Views:** EJS with custom layout system
- **Auth:** express-session + bcrypt
- **Security:** csrf-csrf, express-rate-limit, express-validator, multer with file validation
- **PDFs:** pdfkit

---

## Installation

### 1. Prerequisites

- Node.js 18+
- MongoDB 6+ running locally or a MongoDB Atlas URI

### 2. Clone and install

```bash
git clone <repo-url>
cd kmcc-tamar-challenge
npm install
```

### 3. Configure environment

```bash
cp .env.example .env
```

Edit `.env`:

```
NODE_ENV=development
PORT=3000
MONGO_URI=mongodb://localhost:27017/kmcc_tamar
SESSION_SECRET=<long-random-string>
CSRF_SECRET=<another-long-random-string>
```

### 4. Seed the database

```bash
npm run seed
```

This creates:
- Admin account: `admin@kmcc.com` / `Admin@123`
- Global config (box price ₹1,200, admin mobile 9946481640)
- 3 sample volunteers (codes printed to console)

### 5. Start the application

```bash
# Development (auto-restart)
npm run dev

# Production
npm start
```

Visit `http://localhost:3000`

---

## User Roles

| Role | Login URL | Credentials |
|---|---|---|
| Admin | `/auth/login` | admin@kmcc.com / Admin@123 |
| Volunteer | `/auth/volunteer/login` | Mobile + 6-digit code |
| Public Viewer | `/` | No login required |

---

## Project Structure

```
├── app.js              # Express app setup
├── server.js           # Server entry point
├── config/
│   └── db.js           # MongoDB connection
├── models/             # Mongoose schemas
│   ├── User.js         # Admin + volunteer accounts
│   ├── Order.js        # Date box orders
│   ├── Remittance.js   # Volunteer → admin money transfers
│   ├── Income.js       # Sponsorship/donation income
│   ├── Expense.js      # Campaign expenses
│   ├── Sponsor.js      # Public sponsors
│   ├── Config.js       # Global config (box price, etc.)
│   └── Counter.js      # Order number sequence
├── middleware/
│   ├── auth.js         # Role-based guards
│   ├── upload.js       # Multer file upload config
│   └── rateLimiter.js  # Login + public form rate limits
├── controllers/        # Thin controllers, logic in services
│   ├── authController.js
│   ├── adminController.js
│   ├── volunteerController.js
│   └── publicController.js
├── services/           # Business logic
│   ├── codeService.js      # Unique 6-digit code generator
│   ├── orderService.js     # Order totals, bulk recalc
│   ├── financialService.js # Dashboard KPIs, reconciliation
│   └── pdfService.js       # PDF report generation
├── routes/
│   ├── auth.js, admin.js, volunteer.js, public.js
├── views/
│   ├── layouts/        # main, plain, public
│   ├── partials/       # alerts, pagination, sidebars
│   ├── auth/           # Login pages
│   ├── admin/          # All admin views
│   ├── volunteer/      # Volunteer views
│   └── public/         # Public campaign page
├── public/
│   ├── css/style.css   # Dark theme + light green
│   ├── js/main.js      # Client-side interactions
│   └── uploads/        # Photos, logos, receipts
└── seeds/seed.js       # Dev seed script
```

---

## Key Business Rules

- **Box price** is stored globally in `Config`. Changing it recalculates ALL order totals immediately.
- **Order totals** = `boxCount × pricePerBoxSnapshot` stored on creation.
- **Volunteer codes** are bcrypt-hashed. The plain code is kept for admin display only.
- **Remittances** (volunteer → admin transfers) are NOT added to income totals — they're reconciliation entries to avoid double-counting.
- **Net balance** = Remitted amounts + direct income (sponsorship/donation) − expenses.
- **Public orders** are linked to an active volunteer via their 6-digit code.
- Volunteers can only access their own orders (enforced server-side).

---

## Financial Reconciliation

```
Volunteer collects ₹X from customers (paymentStatus = paid)
     ↓
Volunteer remits amount to admin (Remittance record)
     ↓
Admin dashboard shows:
  • Collected from customers (paid orders total)
  • Remitted to admin (remittances total)
  • Volunteer balance due (collected − remitted)
  • Net balance = Remittances + Sponsorship + Donations − Expenses
```

Remittances are never counted as income — they're transfers of already-counted customer payments.

---

## PDF Reports

Admin can export:
- **All orders PDF**: `/admin/reports/pdf`
- **Filtered by volunteer**: `/admin/reports/pdf?volunteerId=<id>`
- **By status**: `/admin/reports/pdf?status=paid`

---

## Pending Features

- **Customer Status Image**: Requires campaign template from project owner. Marked as TODO in volunteer order creation flow.

---

## Deployment Notes

- Set `NODE_ENV=production` and use HTTPS to enable secure cookies.
- Use a process manager (PM2, systemd) for the Node.js process.
- Store `public/uploads/` on persistent storage (not ephemeral).
- Configure MongoDB Atlas or a managed database for production.
- Use strong random values for `SESSION_SECRET` and `CSRF_SECRET`.
