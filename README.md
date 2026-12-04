# SMART CAMPUS

Intelligent Campus Complaint Management System

## Project overview

SMART CAMPUS will be built as a JavaScript monorepo with a React/Vite client and an Express/Mongoose REST API:

- `apps/web` — responsive React interface, with role-specific student, faculty, and administrator workflows.
- `apps/api` — Express API, JWT authentication and authorization, complaint workflow, MongoDB models, uploads, and email notifications.
- `docs` — setup, architecture, workflow, and API documentation.

The browser calls the API over HTTP. The API validates input, enforces access by role and record ownership/assignment, and persists data in MongoDB. Cloudinary uploads and Nodemailer email are handled by server-side services; their credentials stay out of the browser.

## Folder guide

```text
smart-campus-complaint-management/
├── apps/
│   ├── web/
│   │   ├── public/                 # Static files served as-is by Vite
│   │   └── src/
│   │       ├── assets/             # Images, logos, and other imported assets
│       │   ├── components/
│       │   │   ├── layout/         # App shell, navigation, and responsive layouts
│       │   │   ├── ui/             # Reusable buttons, fields, dialogs, and cards
│       │   │   └── ThemeToggle.jsx # Shared persisted light/dark switch
│   │       ├── context/            # Shared React providers, such as authentication
│   │       ├── features/
│   │       │   ├── auth/           # Login, registration, and session UI
│   │       │   ├── complaints/     # Complaint submission, lists, and details
│   │       │   ├── dashboard/      # Role dashboards and analytics visualizations
│   │       │   ├── notifications/  # Notification views and interactions
│   │       │   └── users/          # Profile and user-management UI
│   │       ├── hooks/              # Shared React hooks
│   │       ├── lib/                # API client and other browser-side utilities
│   │       ├── pages/              # Route-level page composition
│   │       └── styles/             # Tailwind entry point and global styles
│   └── api/
│       ├── src/
│       │   ├── config/             # Database and environment configuration
│       │   ├── controllers/        # HTTP request/response handlers
│       │   ├── middleware/         # Authentication, authorization, and error handling
│       │   ├── models/             # Mongoose schemas and relationships
│       │   ├── routes/             # REST endpoint definitions
│       │   ├── services/           # Complaint rules, assignment, email, and uploads
│       │   ├── utils/              # Shared server helpers
│       │   └── validators/         # Request input validation
│       └── tests/                  # API and business-rule tests
├── docs/                           # Setup guide, API reference, and design notes
└── README.md                       # Project blueprint and getting-started guide
```

## Project status

The initial implementation is in place: the React/Vite interface, role-aware Express API, Mongoose models, MongoDB setup, demo seed accounts, complaint workflow, analytics, notifications, feedback, and optional Cloudinary/SMTP integrations are connected. Follow the setup below to run it and test the demo role workflows.

## Run the application locally

### Prerequisites

- Node.js 20 or newer and npm.
- MongoDB running locally on `mongodb://127.0.0.1:27017`, or a MongoDB connection URI.

### First-time setup (PowerShell)

Run these commands from the project root:

```powershell
Copy-Item apps\api\.env.example apps\api\.env
npm install
npm run seed -w @smart-campus/api
npm run dev
```

Open **http://localhost:5173**. The API runs at **http://localhost:4000** and its health check is **http://localhost:4000/api/health**. Keep the terminal running while you use the application.

The provided MongoDB service is expected to be running before the seed command. If your MongoDB server uses a different address, edit `MONGODB_URI` in `apps\api\.env` before seeding or starting the API.

### Demo accounts

The seed command creates these local demonstration accounts:

| Role | Email | Password |
|---|---|---|
| Administrator | `admin@smartcampus.local` | `Admin@123` |
| Faculty | `faculty@smartcampus.local` | `Faculty@123` |
| Faculty | `faculty2@smartcampus.local` | `Faculty2@123` |
| Student | `student@smartcampus.local` | `Student@123` |

Student registration is open in the app. Faculty and administrator accounts are intentionally provisioned by the campus administrator/seed process; public registration cannot grant privileged roles.

### Stop and restart

Stop the development servers with **Ctrl+C**. Start them again from the project root with:

```powershell
npm run dev
```

To run a production frontend build:

```powershell
npm run build
```

The frontend is served by Vite in development. The Express API serves JSON at `/api`; Vite proxies those requests to port 4000.

## Local service configuration

- **MongoDB** is required. The API exits with an explicit startup error if it cannot connect.
- **Image uploads** require `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in `apps\api\.env`. Without them, complaint creation works without an image and image upload returns a clear configuration error.
- **Email notifications** are optional. Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and `MAIL_FROM` to enable email. In-app notifications are stored in MongoDB regardless.
- Replace the development `JWT_SECRET` in `apps\api\.env` with a unique, long random secret before deployment. Never commit `.env` or production credentials.

## Implemented role workflows

- **Students:** create accounts, submit and search/filter their own requests, attach configured image evidence, follow progress/history, communicate with the campus team, reopen a resolved issue, and leave one rating after resolution.
- **Faculty:** view only assigned requests, post updates, move assigned work to progress, and resolve it.
- **Administrators:** view/manage all requests, assign faculty, change request priority/status, reject with a reason, provision faculty accounts, manage departments and complaint categories, manage account availability, and export a CSV report.
- **All roles:** dashboard metrics and trends, notifications, profile updates, saved light/dark appearance, and role-protected routes/API endpoints. Dashboards, complaint lists/details, and notifications refresh automatically every 30 seconds.
- **Appearance:** use the header, landing-page, or sign-in theme button to switch between dark and light mode; the choice persists in the browser.
- Requests are assigned to a category-mapped department and, when available, the least-loaded active faculty member in that department. Requests without a matching faculty member remain visible to administrators for assignment.
- Active requests with no update for 72 hours are escalated once and notify active administrators. Set `ESCALATION_AFTER_HOURS` in the API environment to change the local threshold.

## API overview

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/register` | Public; creates a student |
| POST | `/api/auth/login` | Public |
| GET / PATCH | `/api/auth/me`, `/api/auth/profile` | Signed-in user |
| GET | `/api/complaints` | Signed-in user; scoped to role |
| POST | `/api/complaints` | Student |
| GET | `/api/complaints/:id` | Owner, assigned faculty, or administrator |
| POST | `/api/complaints/:id/assign` | Administrator |
| POST | `/api/complaints/:id/update` | Assigned faculty or administrator |
| POST | `/api/complaints/:id/comments` | Owner, assigned faculty, or administrator |
| POST | `/api/complaints/:id/reopen`, `/api/complaints/:id/feedback` | Complaint owner |
| GET | `/api/analytics/dashboard` | Signed-in user; scoped to role |
| GET | `/api/notifications` | Signed-in user; scoped to recipient |
| POST | `/api/notifications/read-all` | Signed-in user |
| GET / PATCH | `/api/users`, `/api/users/:id` | Administrator |
| POST | `/api/users/faculty` | Administrator |
| GET | `/api/categories` | Signed-in user; active categories |
| POST / PATCH | `/api/categories`, `/api/categories/:id` | Administrator |
| GET / POST / PATCH | `/api/departments`, `/api/departments/:id` | Administrator |

Complaint history is retained as individual records. Protected API access uses a JWT bearer token, and student/faculty list and detail queries are scoped on the server rather than relying on frontend filtering.

For a step-by-step explanation of the frontend/backend flow, file responsibilities, complaint lifecycle, and troubleshooting, see the [architecture and workflow guide](docs/architecture-and-workflows.md).
