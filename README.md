# CaterPro Client

Frontend for **CaterPro**, a catering service management platform. Built from scratch with Next.js (App Router), JavaScript, Tailwind CSS, DaisyUI, and BetterAuth.

## Tech stack

- [Next.js](https://nextjs.org/) (App Router)
- JavaScript
- [Tailwind CSS](https://tailwindcss.com/)
- [DaisyUI](https://daisyui.com/)
- [BetterAuth](https://www.better-auth.com/) with the MongoDB adapter and JWT plugin
- [Framer Motion](https://motion.dev/) for page and section animations
- [Sonner](https://sonner.emilkowal.ski/) for toast notifications

## Getting started

Requires Node.js 20.9 or newer.

```bash
npm install
```

Create a local environment file from the example:

```powershell
Copy-Item .env.example .env.local
```

On macOS or Linux, use `cp .env.example .env.local` instead.

Fill in the values in `.env.local` (see the table below), then start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

For Google login, add this authorized redirect URI in Google Cloud Console:

```text
http://localhost:3000/api/auth/callback/google
```

## Environment variables

| Variable               | Description                                      | Example                              |
| ---------------------- | ------------------------------------------------ | ------------------------------------ |
| `NEXT_PUBLIC_API_URL`  | Base URL of the CaterPro backend API             | `http://localhost:5000`              |
| `MONGODB_URI`          | MongoDB connection string used by BetterAuth     | `mongodb://localhost:27017/caterpro` |
| `BETTER_AUTH_SECRET`   | Long random secret used to sign sessions/tokens  | `replace-with-a-long-random-secret`  |
| `BETTER_AUTH_URL`      | Public base URL of this app                      | `http://localhost:3000`              |
| `GOOGLE_CLIENT_ID`     | Google OAuth client ID                           | `your-google-client-id`              |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret                       | `your-google-client-secret`          |

`.env` files are ignored by git. Only `.env.example` is tracked. Never commit real secrets.

## Authentication

- Email/password registration and login, plus Google login.
- Registration collects name, email, optional photo URL, and password. Passwords need at least 6 characters with one uppercase and one lowercase letter.
- New users always get the `customer` role. Roles (`customer`, `manager`, `admin`) are stored on the user and included in the BetterAuth JWT payload; clients cannot assign their own role.
- Auth routes: `/login`, `/register`, `/unauthorized`.
- Role-protected dashboards: `/dashboard/customer`, `/dashboard/manager`, `/dashboard/admin`. `/dashboard` redirects to the dashboard for the signed-in user's role.
- Sessions are checked on the server for protected pages, so refreshing a private page keeps a logged-in user signed in.

## Backend API integration

Client requests go through `src/lib/api.js`. The `apiFetch` helper obtains the BetterAuth JWT with `authClient.token()` and sends it as `Authorization: Bearer <token>` on authenticated requests. Public calls can pass `auth: false`. The API base URL is read from `NEXT_PUBLIC_API_URL` (defaults to `http://localhost:5000`).

API responses are parsed flexibly in `src/lib/format.js` (`getItems`, `getEntity`, booking snapshot helpers) and backend errors are shown with Sonner toasts. Dynamic content, including home sections, the packages browser, booking details, and dashboard tables, uses loading skeletons, empty states, and retry actions.

## Pages and features

### Public pages

- `/` — animated hero with two calls to action, featured packages, how it works in four steps, popular categories, why choose CaterPro, testimonials, and a partner call to action.
- `/packages` — backend-driven search, category filter, price range, sorting, pagination, total count, and clear filters.
- `/packages/[id]` — full package details, menu items, catering manager/business info, and a login-gated booking form with validation. The estimated total is `pricePerPerson × guests`.
- `/about` and `/contact` — information pages with a contact form interface.
- `/catering-services` — redirects to `/packages`.
- Custom not-found page, site footer with logo, links, contact details, X logo, and newsletter UI.

### Customer dashboard

- `/dashboard/customer` — overview cards (total, pending, confirmed, completed, total paid), recent bookings, next event, and quick links.
- `/dashboard/customer/packages` — searchable public package browser inside the dashboard.
- `/dashboard/customer/bookings` — bookings list with status filters, cancel pending bookings with confirmation, and a status tracker.
- `/dashboard/customer/bookings/[id]` — full booking details.
- `/dashboard/customer/profile` — profile update form.

### Manager dashboard

- `/dashboard/manager` — overview cards for packages, booking requests, confirmed bookings, completed events, revenue, and recent requests.
- `/dashboard/manager/packages` — package CRUD with nested menu-item add/edit/remove and hide/delete confirmations.
- `/dashboard/manager/bookings` — booking requests with accept/reject actions and confirmation dialogs.
- `/dashboard/manager/events` — confirmed event workflow (`confirmed → preparation → in_progress → completed`).
- `/dashboard/manager/profile` — business profile update form.

### Admin dashboard

- `/dashboard/admin` — platform overview with summary cards, recent bookings, and management shortcuts.
- `/dashboard/admin/customers` — user search, role tabs, and role changes.
- `/dashboard/admin/managers` — manager search, activate/deactivate, and promote a customer to manager.
- `/dashboard/admin/packages` — package search/filter/sort, view, edit, feature, hide/publish, and delete.
- `/dashboard/admin/categories` — category CRUD with image preview and delete confirmation.
- `/dashboard/admin/bookings` — all bookings with search, booking status, payment status, event date filters, and detail modal.

Payment buttons, charts, transactions, and AI chat are intentionally left out for a later iteration.

## Theme

The custom DaisyUI theme is named `caterpro` and is defined in `src/app/globals.css`. Its palette is brown (`#6b4226`), gold (`#d4a017`), warm ivory (`#faf5ec`), and white.

## Scripts

| Command         | Description              |
| --------------- | ------------------------ |
| `npm run dev`   | Start the dev server     |
| `npm run build` | Build for production     |
| `npm start`     | Run the production build |
| `npm run lint`  | Run ESLint               |
