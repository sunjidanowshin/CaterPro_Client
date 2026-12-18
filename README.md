# CaterPro Client

CaterPro is a catering service management platform where customers discover menus, book catering packages, track events, and leave reviews, while catering managers handle packages and bookings and administrators oversee the whole marketplace. This repository contains the Next.js client application.

**Live site:** [https://caterproclient.vercel.app](https://caterproclient.vercel.app)

## Tech stack and npm packages

- [Next.js](https://nextjs.org/) (`next`) with the App Router
- JavaScript and React (`react`, `react-dom`)
- [Tailwind CSS](https://tailwindcss.com/) (`tailwindcss`, `@tailwindcss/turbopack`)
- [DaisyUI](https://daisyui.com/) (`daisyui`) with a custom `caterpro` brown, gold, and ivory theme
- [BetterAuth](https://www.better-auth.com/) (`better-auth`, `@better-auth/mongo-adapter`, `mongodb`) with the JWT plugin for authentication
- `server-only` for server-side auth helpers
- [Framer Motion](https://motion.dev/) (`framer-motion`) for subtle reveal and hover animations
- [Sonner](https://sonner.emilkowal.ski/) (`sonner`) for toast notifications
- [ESLint](https://eslint.org/) (`eslint`, `eslint-config-next`) for linting

## Key features

### Public site

- Responsive landing page with animated hero, featured packages, categories, how-it-works steps, featured customer reviews from the API, and partner calls to action.
- Package browser with search, category filter, price range, sorting, pagination, total count, and clear filters.
- Package details with fixed-ratio images and fallbacks, manager/business info, menu items, average rating and review count, review list, and a login-gated booking form with server-validated totals.
- About and contact pages; the contact form posts to the backend contact endpoint with validation and toast feedback.
- Newsletter signup in the footer posting to the newsletter endpoint with toast feedback.
- Become a Catering Partner page with a login-required application form and success state.
- Custom 404 and unauthorized pages with home/dashboard navigation.
- SVG logo and icon used in the navbar, footer, dashboard sidebar, auth cards, and favicon.

### Customer dashboard

- Overview with booking stats, recent bookings, next event, and quick links.
- Searchable package browser, bookings list with filters, cancellation for pending bookings, and status tracking.
- Booking details with image fallbacks, issue reporting, and a star-rating review form shown only for completed and paid bookings without an existing review.
- Profile management form.

### Manager dashboard

- Overview with package and booking metrics and recent requests.
- Full package CRUD with nested menu items and show/hide/delete confirmations.
- Booking request accept/reject workflow, confirmed event progression, and issue reporting from booking views.
- Business profile management.

### Admin dashboard

- Overview with platform metrics, recent bookings, and shortcuts.
- Customers page with search, role tabs, and role updates.
- Managers page with business details, email, package and booking counts, add-manager modal by email, active status toggle, details link, and a partner-requests tab with approve/reject actions.
- Manager details page showing profile, packages, and bookings.
- Packages and categories management with image previews, filtering, and confirmations.
- All bookings table with filters, detail modal, and flag/unflag toggle.
- Reports page with status filters, admin notes, resolve/reopen actions, and issue descriptions.
- Messages page listing contact form submissions with search and reply links.

### Design and production details

- Consistent brown, gold, and warm ivory theme with dark brown text on gold buttons and badges.
- Shared button, card, input, radius, and shadow styling; smooth scrolling; equal-height cards; fixed image aspect ratios with `object-cover` and fallbacks.
- Responsive layouts and horizontally scrollable dashboard tables on mobile.
- Loading skeletons, empty states, retry actions, and Framer Motion entrance/hover animations.
- Authentication-check loading state and dynamic dashboard rendering so refreshing private routes keeps signed-in users signed in.
- No hardcoded API or auth host defaults; configuration comes from environment variables.

## Getting started

Requires Node.js 20.9 or newer.

```bash
npm install
```

Copy `.env.example` to `.env.local` and fill in your own deployment or local values:

```powershell
Copy-Item .env.example .env.local
```

On macOS or Linux, use `cp .env.example .env.local` instead.

Start the development server:

```bash
npm run dev
```

Open the local URL printed in the terminal (Next.js defaults to port 3000 when available).

For Google login, add this authorized redirect URI in Google Cloud Console using your app's base URL:

```text
<BETTER_AUTH_URL>/api/auth/callback/google
```

For the live site that is:

```text
https://caterproclient.vercel.app/api/auth/callback/google
```

## Environment variables

| Variable               | Description                                     | Example placeholder                                             |
| ---------------------- | ----------------------------------------------- | --------------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL`  | Base URL of the CaterPro backend API            | `https://your-api-domain.example.com`                           |
| `MONGODB_URI`          | MongoDB connection string used by BetterAuth    | `mongodb+srv://your-db-user:your-db-password@your-cluster...`   |
| `BETTER_AUTH_SECRET`   | Long random secret used to sign sessions/tokens | `replace-with-a-long-random-secret`                             |
| `BETTER_AUTH_URL`      | Public base URL of this app                     | `https://your-app-domain.example.com`                           |
| `GOOGLE_CLIENT_ID`     | Google OAuth client ID (optional)               | `your-google-client-id`                                         |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret (optional)           | `your-google-client-secret`                                     |

`.env` files are ignored by git. Only `.env.example` is tracked. Never commit real secrets.

## Authentication

- Email/password registration and login, plus optional Google login.
- Registration collects name, email, optional photo URL, and password. Passwords need at least 6 characters with one uppercase and one lowercase letter.
- New users always receive the `customer` role. Roles (`customer`, `manager`, `admin`) live on the user and are included in the BetterAuth JWT payload; clients cannot assign their own role.
- Auth routes: `/login`, `/register`, `/unauthorized`.
- Protected dashboards: `/dashboard/customer`, `/dashboard/manager`, `/dashboard/admin`. `/dashboard` redirects to the signed-in user's dashboard.
- Sessions are checked on the server for protected pages, with auth loading UI during navigation and refresh.

## Backend API integration

Client requests go through `src/lib/api.js`. `apiFetch` obtains the BetterAuth JWT with `authClient.token()` and sends it as `Authorization: Bearer <token>` on authenticated requests; public calls pass `auth: false`. The API base URL is read from `NEXT_PUBLIC_API_URL` with no hardcoded host fallback.

Responses are parsed flexibly in `src/lib/format.js` (`getItems`, `getEntity`, booking snapshot helpers, review helpers, status tones) and backend errors are shown with Sonner toasts and inline messages.

Main endpoints used:

- Auth: BetterAuth `/api/auth/*`
- Public: `/categories`, `/packages`, `/packages/:id`, `/reviews/featured`, `/reviews/package/:packageId`, `/contact`, `/newsletter`
- Customer: `/bookings`, `/bookings/:id`, `/bookings/:id/report`, `/reviews/booking/:bookingId`, `/reviews`
- Manager: `/manager/packages`, `/manager/bookings`, `/manager/profile`
- Partner: `/partner-requests`
- Admin: `/admin/users`, `/admin/managers`, `/admin/managers/:id`, `/admin/partner-requests`, `/admin/partner-requests/:id/approve`, `/admin/partner-requests/:id/reject`, `/admin/reports`, `/admin/reports/:id`, `/admin/bookings/:id/flag`, `/admin/messages`

## Scripts

| Command         | Description              |
| --------------- | ------------------------ |
| `npm run dev`   | Start the dev server     |
| `npm run build` | Build for production     |
| `npm start`     | Run the production build |
| `npm run lint`  | Run ESLint               |
