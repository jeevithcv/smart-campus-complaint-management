# SMART CAMPUS architecture and workflow guide

This guide explains how the browser UI, Express API, and MongoDB work together. For installation commands and demo credentials, see the root [README](../README.md).

## How a request moves through the application

```text
React page
  -> apps/web/src/lib/api.js adds the saved JWT
  -> Vite forwards /api requests to Express on port 4000
  -> Express route checks sign-in and role
  -> controller validates input and applies workflow rules
  -> Mongoose reads/writes MongoDB
  -> JSON response updates the React page
```

In development, the browser opens `http://localhost:5173`. Vite serves the frontend and proxies `/api` to `http://localhost:4000`. The API connects to the database named in `MONGODB_URI`; it does not connect directly from the browser.

## Frontend map

| Location | Responsibility |
|---|---|
| `apps/web/src/App.jsx` | Declares public and protected pages, and limits some routes by role |
| `apps/web/src/context/AuthContext.jsx` | Login, student registration, current session, profile update, and logout |
| `apps/web/src/context/ThemeContext.jsx` | Light/dark theme state and saved browser preference |
| `apps/web/src/components/AppShell.jsx` | Signed-in sidebar, header, navigation, and notification count |
| `apps/web/src/components/ThemeToggle.jsx` | Shared light/dark switch |
| `apps/web/src/pages/PublicPages.jsx` | Landing page, sign-in, and student registration |
| `apps/web/src/pages/DashboardPage.jsx` | Role-scoped metrics, charts, recent requests, and admin CSV export |
| `apps/web/src/pages/ComplaintPages.jsx` | Complaint list/search, new request form, details, timeline, updates, assignment, and feedback |
| `apps/web/src/pages/UtilityPages.jsx` | Notifications, user administration, and profile |
| `apps/web/src/lib/api.js` | Fetch wrapper; adds `Authorization: Bearer <token>` and surfaces API errors |
| `apps/web/src/styles.css` | Responsive visual styles, including both themes |

Use the moon/sun button in the header, landing-page navigation, or sign-in/register page to switch between **Dark** and **Light**. The selected theme is saved in browser local storage as `smart-campus-theme`.

## Backend map

| Location | Responsibility |
|---|---|
| `apps/api/src/server.js` | Loads environment settings, connects MongoDB, starts overdue escalation, and listens on the API port |
| `apps/api/src/app.js` | CORS, JSON parsing, health check, API routes, and error responses |
| `apps/api/src/routes/` | Maps REST endpoints to authentication, role checks, and controllers |
| `apps/api/src/middleware/auth.js` | Verifies JWT and restricts endpoints by role |
| `apps/api/src/controllers/` | Validates request data, scopes records, and returns JSON |
| `apps/api/src/models/` | Mongoose schemas for users, departments, categories, complaints, history, notifications, and feedback |
| `apps/api/src/services/` | Mongo-backed notifications, optional SMTP email, Cloudinary uploads, and overdue escalation |
| `apps/api/src/seed.js` | Idempotently creates the demo departments and administrator, faculty, and student accounts |

## Role and complaint lifecycle

1. Public registration always creates a **student**. Faculty and admin accounts are provisioned by the seed/admin process; the browser cannot select a privileged role during registration.
2. The student submits a title, description, category, priority, and location. An image is optional and requires Cloudinary settings.
3. The API maps the category to a department and, if active faculty are available in that department, assigns the request to the least-loaded person. It creates a unique `SC-year-code` ID and an initial history record.
4. Students can only list and open their own requests. Faculty can only list and open requests assigned to them. Admin APIs are role-protected.
5. Students, assigned faculty, and administrators can post comments on a complaint they are authorized to access. Comments are kept in the complaint history and notify the other relevant party.
6. Faculty move assigned work to **In Progress**, then **Resolved**. Admins can assign work, change priority/status, or reject it with a reason. Admins can also provision faculty accounts and manage departments and category-to-department routing on the Campus setup page.
7. Every status change/comment is written to complaint history and creates a recipient-scoped in-app notification. Students can leave one rating after resolution or reopen a resolved request.
8. Active complaints without updates for the configured hours (72 by default) are escalated once to active admins. The dashboard, complaint list/details, and notifications poll for updates every 30 seconds.

The database links `Complaint.reporter` and `Complaint.assignedTo` to `User`, `Complaint.department` and `Category.department` to `Department`, and complaint history/feedback/notifications back to their complaint. Passwords are bcrypt-hashed; complaint and notification authorization is enforced in API queries, not just hidden in the UI.

## Useful local checks

From the project root:

```powershell
npm run build
npm audit
```

Check that the API is listening:

```powershell
Invoke-RestMethod http://localhost:4000/api/health
```

The expected response includes `status: ok`. To view the application end-to-end, use the demo accounts in the root README and try submitting a student request, moving it through the faculty workflow, and checking the admin dashboard.

## Troubleshooting

- **API startup says MongoDB connection failed:** start the MongoDB service and check `MONGODB_URI` in `apps/api/.env`.
- **Login returns email/password incorrect:** run `npm run seed -w @smart-campus/api` and use the exact demo login listed in the README.
- **Browser shows a network/API error:** start both processes with `npm run dev` from the root and check `http://localhost:4000/api/health`.
- **Complaint image upload is not configured:** add all three Cloudinary values to `apps/api/.env`, or submit the complaint without an image.
- **Email did not arrive:** in-app notifications do not require SMTP. Email is only attempted when SMTP settings are configured and valid.
- **Dark/light choice reset:** the preference is browser-local; check that browser local storage is enabled.
