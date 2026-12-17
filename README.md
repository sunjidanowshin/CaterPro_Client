# CaterPro Client

Frontend for **CaterPro**, a catering service management platform. Built from scratch with Next.js (App Router), JavaScript, Tailwind CSS, DaisyUI, and BetterAuth.

## Tech stack

- [Next.js](https://nextjs.org/) (App Router)
- JavaScript
- [Tailwind CSS](https://tailwindcss.com/)
- [DaisyUI](https://daisyui.com/)
- [BetterAuth](https://www.better-auth.com/) with the MongoDB adapter and JWT plugin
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

## Theme

The custom DaisyUI theme is named `caterpro` and is defined in `src/app/globals.css`. Its palette is brown (`#6b4226`), gold (`#d4a017`), warm ivory (`#faf5ec`), and white.

## Scripts

| Command         | Description              |
| --------------- | ------------------------ |
| `npm run dev`   | Start the dev server     |
| `npm run build` | Build for production     |
| `npm start`     | Run the production build |
| `npm run lint`  | Run ESLint               |
