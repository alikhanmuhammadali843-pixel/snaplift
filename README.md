# SnapLift — Extract Text from Screenshots

Free online OCR tool. Upload up to 6 screenshots, extract English text, copy, share (WhatsApp / LinkedIn / Gmail), or export as PDF.

Built with **Next.js 16**, **Supabase**, and **Tesseract.js**.

## Features

- Upload PNG, JPG, or WebP images (up to 10 MB each)
- OCR extraction via Tesseract.js (runs in-browser, no external API)
- Merge or separate extraction modes
- Multiple output formats: plain text, paragraph, preserve lines, bullet list
- One-click copy, WhatsApp / LinkedIn / Gmail sharing
- PDF export (client-side via jsPDF)
- Admin panel with dashboard, image library, and website content editor
- Dark mode support

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router, Turbopack) |
| Database / Storage | Supabase (Postgres + Storage, with JSON file fallback) |
| OCR | Tesseract.js |
| Auth | HMAC-signed session cookies, scrypt password hashing |
| Styling | Tailwind CSS v4 |
| Fonts | Geist (Vercel) |
| Deployment | Vercel |

## Getting Started

```bash
npm install
cp .env.example .env.local  # fill in your Supabase + admin credentials
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment Variables

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon/public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key |
| `ADMIN_EMAIL` | Fixed admin email for login |
| `ADMIN_PASSWORD` | Fixed admin password (hashed at runtime via scrypt) |
| `ADMIN_SECRET` | HMAC signing secret for session tokens |
| `NEXT_PUBLIC_SITE_URL` | Production site URL for OG metadata |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | (Optional) Google OAuth client ID for Gmail sharing |

## Admin Panel

Login at `/admin/login` with the credentials set in environment variables.

- **Dashboard** — upload/extraction statistics, recent activity
- **Image Library** — search, paginate, view, and delete uploads
- **Website Content** — edit homepage text, feature cards, and footer info

## Deployment

Deploy to Vercel:

```bash
npm run build
```

Set all environment variables in your Vercel project dashboard.
