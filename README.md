# ArchiveGet

A minimal exposure-lookup site. Enter an email, username, IP, domain, or other
identifier and see whether it appears in public exposure indexes, powered by the
[Kryptonite API](https://www.kryptonite.wtf/docs).

Credential material (passwords, tokens, cookies, hashes) is never displayed —
results show where an identifier appears and what kinds of data were exposed.

## Setup

1. Get an API key from Kryptonite.
2. Copy `.env.example` to `.env.local` and set `KRYPTONITE_API_KEY`.
3. Run:

```bash
npm install
npm run dev
```

The key is only used server-side (`app/api/search`, `app/api/me`) and is never
sent to the browser.

## Deploy (Vercel)

1. Import this repo into Vercel.
2. Add `KRYPTONITE_API_KEY` under Project Settings → Environment Variables.
3. Deploy. No build settings needed — it's a standard Next.js app.

> **Note:** never commit your API key to GitHub. Keep it in `.env.local`
> (gitignored) for local dev and in Vercel's environment variables for
> production. If your key is IP-locked, requests from Vercel's servers may be
> rejected — check with Kryptonite support which IPs are allowed, or run the
> app on a machine with an allowed IP.

## Lookup types

Email, username, password, IP, domain, phone, name, footprint, Telegram,
Roblox, and Minecraft — mapped to the corresponding Kryptonite API endpoints.
