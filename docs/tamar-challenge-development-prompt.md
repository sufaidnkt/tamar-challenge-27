# Application Development Prompt — Tamar Challenge Management Platform

Act as a senior Node.js architect and full-stack developer. Build a production-minded, responsive web application for KMCC to manage its local Tamar Challenge campaign.

Use the accompanying Product Requirements Document (`tamar-challenge-requirements.md`) as the source of truth. Read it fully before implementation.

## Mandatory Technology and Architecture

- Node.js and Express.js.
- MongoDB with Mongoose.
- EJS or Handlebars (HBS) as the server-side view engine.
- A single monolithic application using MVC architecture.
- Do not create a separate frontend application or backend API project.
- Use server-rendered pages, with client-side JavaScript only where useful for interactions.
- Organize code into routes, controllers, models, services, middleware, views, public assets and configuration.
- Use environment variables for secrets and deployment-specific settings.

## Roles and Permissions

Implement exactly these application roles:

1. **Admin**
   - Manage volunteers and their accounts.
   - Manage campaign configuration, orders, remittances, income, expenses and sponsors.
   - View dashboards and export PDF reports.
2. **Volunteer**
   - Log in using mobile number and a unique six-digit code.
   - Create and manage only their own orders.
   - Record customer payments for their own orders.
   - View their own dashboard and order history.
3. **Viewer**
   - Access the public campaign page without logging in.
   - View approved campaign KPIs, volunteer contributions and active sponsors.
   - Submit a public order request.

Enforce permissions on the server. Never rely only on hiding buttons or links in the UI.

## Key Business Rules

- Default date-box price is ₹1,200.
- Store the box price as one global configuration value; do not scatter hard-coded values throughout the application.
- Calculate order totals from box count and the applicable box price.
- Store a price snapshot on each order so historical orders do not silently change when the global price is updated.
- Generate unique six-digit volunteer codes and prevent duplicate codes.
- Inactive volunteers cannot log in.
- A volunteer can access and update only their own orders.
- Distinguish customer payments collected by volunteers from remittances received by the admin. A remittance is a settlement/transfer, not new income; avoid double-counting.
- Support unpaid, partially paid and paid orders if partial payments are enabled.
- Keep public customer requests separate from confirmed orders if admin approval is required.
- Do not expose customer personal data, private notes, photos, volunteer codes or private financial details on the public page.

## Main Features

### Admin
- Dashboard with campaign-wide order, box, payment, remittance, income and expense KPIs.
- Volunteer CRUD, unique code generation, activation/deactivation and volunteer-wise summaries.
- Record volunteer remittances and view outstanding balances.
- Record income in sponsorship, donation and challenge categories.
- Record and manage expenses.
- Manage sponsors with name, logo, active status and display weight/priority.
- Export all orders to PDF and export PDF reports filtered by volunteer.
- Configure box price and public admin contact number.

### Volunteer
- Dashboard KPI cards.
- Create orders with customer name, box count, optional mobile, notes and customer photo.
- Associate orders with the authenticated volunteer.
- View own orders in a searchable, paginated table.
- Edit own order name, box count and notes.
- Record customer payments and see received/balance amounts.
- Show each order's total using the configured price.

### Public Viewer
- Responsive campaign banner and public KPI cards.
- Show volunteer names and public contribution metrics.
- Show active sponsor logos using the configured display weight.
- Hide the sponsor section when there are no active sponsors.
- Provide a Create Order action that opens a modal with admin contact details and a public order request form.
- Required form fields: customer name and number of boxes.
- Optional fields: volunteer code, customer photo and notes.
- Validate public submissions, apply rate limiting/spam protection, and use the configured admin mobile number.

### Customer Status Image — Pending
After an order is created, the intended feature is to generate a downloadable social-media status image using the customer's photo and a common campaign template. Do not invent the design. Implement this only after the owner supplies the template; until then, leave a clearly marked TODO or a disabled placeholder.

## Engineering Expectations

- Follow clean MVC separation and keep controllers thin.
- Put business calculations and financial reconciliation in service modules.
- Use Mongoose schemas with validation, timestamps and appropriate indexes.
- Use secure session authentication, password/credential hashing as appropriate, CSRF protection, login rate limiting and server-side validation.
- Validate uploaded image type and size. Use safe file names and a suitable upload/storage strategy.
- Use transactions where supported and needed for multi-document financial updates.
- Add audit information for important financial and order changes.
- Use reusable EJS/HBS partials for navigation, forms, tables, alerts, KPI cards and pagination.
- Build a consistent, mobile-responsive UI with clear status indicators and INR formatting.
- Include loading, empty, success, validation and error states.
- Avoid duplicated calculations and duplicated view markup.
- Do not seed real personal data or hard-code credentials.

## Deliverables

1. A working Node.js application with a clear MVC folder structure.
2. Mongoose models and indexes.
3. Authentication and role-based authorization middleware.
4. Routes and controllers for admin, volunteer and public viewer flows.
5. Service-layer logic for order totals, payment balances, volunteer remittances and financial summaries.
6. EJS/HBS views and reusable partials.
7. Upload handling for customer photos and sponsor logos.
8. PDF order reporting with all-orders and volunteer-filtered options.
9. `.env.example` with required environment variable names (no real secrets).
10. Database seed script for a development admin and sample data, using safe setup instructions.
11. README with installation, configuration, run, seed and deployment instructions.
12. Basic automated tests for authentication, role permissions, order ownership, pricing, payments, remittances and public submission validation.

## Implementation Process

Work in phases:

1. Review the PRD and identify unresolved decisions.
2. Propose the MVC folder structure, data models, route map and permission matrix.
3. Implement database models and authentication.
4. Implement admin and volunteer workflows.
5. Implement public viewer and public order request workflows.
6. Implement financial summaries and PDF exports.
7. Add responsive UI polish and reusable components.
8. Add tests, seed data and documentation.

Before making assumptions about unresolved items, list them clearly. Use the recommended defaults in the PRD where appropriate, and keep genuinely pending features (especially the customer status image template) unimplemented until the required input is supplied.

## Definition of Done

The application is complete only when all core role workflows work end-to-end, financial totals reconcile without double-counting, volunteers cannot access other volunteers' records, public pages protect customer privacy, and the documented setup instructions work from a clean environment.
