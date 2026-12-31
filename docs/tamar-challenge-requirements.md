# Tamar Challenge Management Platform
## Product Requirements Document (PRD)

### 1. Project Overview

The Tamar Challenge Management Platform is a web application for KMCC to manage a local Tamar Challenge campaign. The platform will help administrators register and manage volunteers, track customer orders for date boxes, monitor payments, record income and expenses, manage sponsors, and publish a public campaign dashboard.

Volunteers will use the platform to collect customer orders during campaign activities and record them. The public viewer page will display campaign progress, volunteer contributions, and sponsor information.

### 2. Technology and Architecture

| Area | Requirement |
|---|---|
| Application type | Server-rendered web application |
| Runtime/framework | Node.js with Express.js |
| Architecture | Monolithic MVC (Model–View–Controller) |
| Database | MongoDB |
| ODM | Mongoose |
| View engine | EJS or Handlebars (HBS) |
| Frontend | Server-rendered HTML, CSS and JavaScript |
| Authentication | Role-based authentication |
| Image handling | Upload and store customer photos and sponsor logos |
| Reports | PDF export for order reports |

Keep frontend and backend in a single Node.js application. Do not create separate frontend and backend projects or a separate SPA unless explicitly requested.

### 3. User Roles

The application must support three roles:

1. **Admin** — manages volunteers, orders, payments, financial records, sponsors, configuration and reports.
2. **Volunteer** — creates and manages their own customer orders and records customer payments.
3. **Viewer** — accesses the public campaign page and can submit an order enquiry/request.

### 4. Authentication and Access Control

#### 4.1 Admin
- Admin can log in using the configured admin authentication method.
- Admin-only routes and actions must be protected by role-based middleware.

#### 4.2 Volunteer
- Admin can register multiple volunteers.
- Volunteer registration fields:
  - Name
  - Mobile number
  - Unique six-digit volunteer code (automatically generated)
  - Account status (active/inactive)
- Volunteer login uses:
  - Mobile number
  - Six-digit volunteer code
- Validate the mobile number and code before creating a session.
- Inactive volunteers must not be allowed to log in.
- Volunteer access must be restricted to their own orders and permitted payment actions.

#### 4.3 Viewer
- The public viewer page is accessible without login.
- Public routes must not expose private customer details, phone numbers, photos, internal notes or financial records.

### 5. Global Configuration

- Configure a single global date-box price.
- Default price: **₹1,200 per box**.
- All order totals must be calculated using this configuration:

  `Order Total = Number of Boxes × Configured Price Per Box`

- Do not hard-code ₹1,200 in multiple parts of the application.
- Admin should be able to update the global price through configuration.
- Preserve the applicable price on each order when it is created or updated, so historical order totals and financial reports remain consistent if the global price changes later. If the business instead wants all existing orders to use the latest price, that policy must be explicitly confirmed before implementation.

### 6. Volunteer Dashboard and Order Management

#### 6.1 Dashboard KPIs
Show relevant KPI cards, such as:
- Total orders created
- Total boxes ordered
- Total order value
- Amount received from customers
- Income and Expense
- Pending customer amount

Use clearly labelled amounts and consistent currency formatting.

#### 6.2 Create Order
A volunteer can create an order with these fields:

| Field | Required | Description |
|---|---:|---|
| Customer name | Yes | Name of the customer |
| Number of boxes | Yes | Positive integer |
| Volunteer code | Yes for volunteer order entry | Six-digit code associated with the volunteer; validate against the logged-in volunteer |
| Customer mobile number | No | Customer contact number |
| Notes | No | Additional order information |
| Customer photo | No | Optional customer image |

- Associate the order with the authenticated volunteer.
- Calculate the order total automatically using the configured box price.
- Validate the box count and all submitted data on the server.
- Do not rely on a volunteer code supplied by the browser as the sole authorization mechanism.

#### 6.3 Order List
- Volunteers can view only their own orders.
- Display orders in a table.
- Include pagination and search.
- Useful columns:
  - Order/reference number
  - Customer name
  - Customer mobile number (if available)
  - Number of boxes
  - Total amount
  - Payment status
  - Created date
  - Actions
- Support searching by customer name and order/reference number. Include mobile number search when available.

#### 6.4 Edit Order
- Volunteers can edit their own orders only.
- Editable fields:
  - Customer name
  - Number of boxes
  - Notes
- Customer mobile number and photo may also be editable if enabled by the implementation.
- Recalculate the order total when the box count changes.
- Record update timestamps and consider keeping an audit history for important changes.
- Prevent volunteers from editing another volunteer's order.

#### 6.5 Customer Payment Status
- Volunteer can mark an order as paid.
- Show received and pending amounts in dashboard KPIs and order rows.
- A simple paid/unpaid toggle is sufficint.
  - Unpaid
  - Paid

#### 6.6 Shareable Customer Status Image — TODO
- After an order is created, provide an option to generate/download a shareable image using the customer's photo and a common campaign template.
- The downloaded image is intended for posting as a social-media status.
- **Pending input:** campaign template will be supplied by the project owner.
- Keep this feature marked as pending until the template and its required text/branding are provided.
- Do not invent or finalize the design before receiving the template.

### 7. Admin Module
#### Admin Account
seed the admin credentials in .env or database
  - uname : admin@kmcc.com
  - password : Admin@123

#### 7.1 Admin Dashboard
Provide campaign-wide KPIs, including:
- Total orders
- Total boxes
- Total order value
- Amount received from volunteer
- Volunteer balance pending
- Total sponsorship income
- Total donation income
- Total expenses
- Net balance / available funds

Clearly distinguish customer payments collected by volunteers from money actually remitted to the admin.

#### 7.2 Volunteer Management
Admin can:
- Register multiple volunteers.
- Automatically generate a unique six-digit code for each volunteer.
- View volunteer details.
- Edit volunteer name and mobile number.
- Activate or deactivate volunteer accounts.
- View each volunteer's:
  - Order count
  - Total order value
  - Amount remitted to admin
  - Remaining remittance balance

Ensure generated six-digit codes are unique. Do not expose volunteer codes in public pages or reports.

#### 7.3 Volunteer Remittance Tracking
- Admin can record money received from a volunteer.
- Each remittance entry must include:
  - Volunteer
  - Amount received
  - Date received
  - Optional notes/reference
  - notes
- Treat volunteer remittances as transfers/settlements of amounts already collected from customers, not as new campaign income, to avoid double-counting.
- Show remittance history and outstanding balance for each volunteer.
- Validate that remittance entries are consistent with the amount due from the volunteer, with a controlled adjustment process if needed.

#### 7.4 Income Management
Admin can record income entries under these main categories:
- Sponsorship
- Donation

The system should also record volunteer remittances separately as described above, so they are not double-counted as new income.

Suggested income fields:
- Category
- Amount
- Date
- Payer/source name (optional where appropriate)
- Description/notes
- Reference/receipt (optional)
- Created by

#### 7.5 Expense Management
Admin can create and manage expense entries.

Suggested fields:
- Expense title/category
- Amount
- Date
- Description/notes
- Payee/vendor (optional)
- Receipt attachment (optional)
- Created by

Provide expense listing, search/filtering and totals.

#### 7.6 Order Reports and PDF Export
- Admin can download a PDF containing all orders, including volunteer names.
- Admin can filter orders by volunteer and download a separate PDF for the selected volunteer.
- Include relevant order information, totals and payment status.
- Support useful filters such as volunteer, date range and payment status.
- Do not expose unnecessary customer personal data in reports unless required for campaign operations.

#### 7.7 Sponsor Management
Admin can:
- Add sponsors.
- Upload a sponsor logo.
- Enter sponsor name.
- Set sponsor display weight/priority.
- Edit and remove/deactivate sponsors.
- Control whether sponsors are displayed on the public page.

The meaning of `weight` should be implemented consistently. A suggested interpretation is display priority or relative logo size; confirm the intended behaviour before final UI implementation.

### 8. Public Viewer Page

Create a single public-facing campaign page.

#### 8.1 Banner and Campaign Overview
- Display a campaign banner/hero section.
- Show public campaign KPI cards, such as:
  - Total orders
  - Total boxes ordered
  - Total volunteers
- Display volunteer names and their contributions, such as order count or boxes contributed.
- Only publish information approved for public viewing.
- Do not show customer names, mobile numbers, photos, notes, volunteer login codes, or private financial details.

#### 8.2 Sponsor Section
- Display sponsor logos and names entered by the admin.
- Apply the configured sponsor weight/priority consistently.
- If no sponsors have been added or enabled, hide the sponsor section entirely rather than showing an empty section.

#### 8.3 Public Order Request
- Include a **Create Order** section/button.
- On click, open a modal containing:
  - A message asking the visitor to contact the admin.
  - The configured admin mobile number and a suitable contact action.
  - A public order request form.

Form fields:

| Field | Required |
|---|---:|
| Customer name | Yes |
| Number of boxes | Yes |
| Volunteer code | Yes |
| Customer photo | No |
| Notes | No |

- Validate and safely process public submissions.
-  validate the volunteer code and associate the request with the matching active volunteer according to the agreed workflow.

- Add spam protection/rate limiting and server-side validation.
- The admin contact number must be configurable and must not be hard-coded in the view.

### 9. Suggested Core Data Models

The following are logical model suggestions. Final schemas can be refined during implementation.

#### 9.1 User / Volunteer
- `name`
- `mobileNumber`
- `volunteerCode` (unique, six digits; store securely where feasible)
- `role` (`admin` or `volunteer`)
- `status` (`active` or `inactive`)
- `createdAt`
- `updatedAt`

#### 9.2 Order
- `orderNumber`
- `customerName`
- `customerMobile`
- `boxCount`
- `pricePerBoxSnapshot`
- `totalAmount`
- `paymentStatus`
- `volunteerId` 
- `customerPhoto`
- `notes`
- `source` (`volunteer`)
- `createdAt`
- `updatedAt`


#### 9.4 Volunteer Remittance
- `volunteerId`
- `amount`
- `receivedDate`
- `recordedBy`
- `reference`
- `notes`

#### 9.5 Income
- `category` (`sponsorship`, `donation`, `other`)
- `amount`
- `date`
- `sourceName`
- `description`
- `createdBy`

#### 9.6 Expense
- `title`
- `category`
- `amount`
- `date`
- `payee`
- `description`
- `receipt`
- `createdBy`

#### 9.7 Sponsor
- `name`
- `logo`
- `weight`
- `isActive`
- `createdAt`
- `updatedAt`

#### 9.8 Configuration
- `boxPrice` (default `1200`)
- `adminMobileNumber`
- Other campaign display/configuration values as required.

### 10. Security and Validation Requirements

- Use secure session-based authentication for the server-rendered application.
- Hash authentication secrets where appropriate; do not store volunteer codes as plain text if they are used as login credentials.
- Protect all admin and volunteer routes with authentication and role middleware.
- Enforce ownership checks on every volunteer order read/update/payment action.
- Validate and sanitize all input on the server.
- Use CSRF protection for state-changing form submissions.
- Apply rate limits to login and public order submissions.
- Validate image type, size and upload content; generate safe file names.
- Store uploads outside public executable paths or use a suitable object-storage service.
- Avoid exposing private customer data on the public page.
- Maintain audit records for financial entries, remittances and important order changes.
- Use MongoDB indexes for unique volunteer codes, mobile numbers as appropriate, order references and common search/filter fields.
- Use environment variables for secrets and deployment configuration.

### 11. UI/UX Requirements

- Responsive design for desktop, tablet and mobile. mainly the application used in mobile phone.. so the mobile view is very important
- use a dark theme with light green
- Separate dashboard layouts/navigation for admin and volunteer roles.
- Clear KPI cards and readable tables.
- Pagination and search for order lists.
- Consistent currency display in INR (₹).
- Clear badges for paid, partially paid, unpaid, active and inactive statuses.
- Confirmation prompts for destructive or financially significant actions.
- Friendly validation and error messages.
- Accessible labels and usable form controls.

### 12. Items to Confirm / Pending

1. **Campaign template:** The owner will provide the image template for generating customer status images.

3. **Price changes:** if change the price, it will affect the all orders.

6. **Volunteer code on order form:** Confirm whether volunteers should enter their own code manually or the application should automatically associate the logged-in volunteer. Recommended: automatic association for logged-in volunteers; 
7. **Sponsor weight:** Confirm whether weight controls logo size, display priority, or both. : need both
8. **Admin contact number:** Provide the number to display in the public order modal. : 9946481640
9. **Campaign banner and branding:** Provide campaign title, dates, logo, banner and any public-facing content. : you can create that the title is 
  - Nellikuth KMCC Tamar Challenge - 2027
    Box price is 1200
    you can create a good banner image including the dates and palm tree and Ramzan related things
10. **Financial definitions:** Confirm how challenge income should be reconciled with order payments and volunteer remittances to prevent double counting.

### 13. Acceptance Criteria

- Admin can create, edit, activate and deactivate volunteers.
- Every volunteer receives a unique six-digit code.
- Active volunteers can log in using mobile number and code.
- Volunteers can create, search, paginate and edit only their own orders.
- Order totals use the configured global box price and are calculated correctly.
- Volunteers can record customer payments and view received/pending totals.
- Admin can view volunteer-wise order and remittance summaries.
- Admin can record sponsorship, donation and challenge income, as well as expenses.
- Admin can record volunteer remittances without double-counting income.
- Admin can export all orders or volunteer-filtered orders as PDF.
- Admin can manage sponsors and their logos/weights.
- Public page shows approved campaign KPIs, volunteer contributions and sponsors.
- Sponsor section is hidden when no active sponsors exist.
- Public order form validates required fields and handles optional volunteer code, photo and notes.
- Role permissions, order ownership and customer privacy are enforced.
- Customer status image generation remains pending until the supplied template is available.
