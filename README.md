# CaterPro Client

Frontend for **CaterPro**, a catering service management platform. Built from scratch with Next.js (App Router), JavaScript, Tailwind CSS, and DaisyUI.

## Tech stack

- [Next.js](https://nextjs.org/) (App Router)
- JavaScript
- [Tailwind CSS](https://tailwindcss.com/)
- [DaisyUI](https://daisyui.com/)

## Getting started

Requires Node.js 20.9 or newer.

```bash
npm install
```

Create a local environment file from the example:

```powershell
Copy-Item .env.example .env
```

On macOS or Linux, use `cp .env.example .env` instead.

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Environment variables

| Variable              | Description                          | Example                 |
| --------------------- | ------------------------------------ | ----------------------- |
| `NEXT_PUBLIC_API_URL` | Base URL of the CaterPro backend API | `http://localhost:5000` |

`.env` files are ignored by git. Only `.env.example` is tracked.

## Theme

The custom DaisyUI theme is named `caterpro` and is defined in `src/app/globals.css`. Its core palette is deep green (`#124734`) and cream (`#fbf5e6`).

## Scripts

| Command         | Description              |
| --------------- | ------------------------ |
| `npm run dev`   | Start the dev server     |
| `npm run build` | Build for production     |
| `npm start`     | Run the production build |
| `npm run lint`  | Run ESLint               |
