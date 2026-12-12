# Appointment Management System

Salon booking, run-the-day admin and deposit tracking: **Phase 1** of the two-phase feature plan.
Next.js 16 · MongoDB · MUI · Redux Toolkit Query · next-intl. Same architecture as `booking-management-system`.

## Setup

```bash
pnpm install
cp .env.example .env     # MongoDB, APP_SECRET, first Super-Admin
pnpm seed                # roles, salon template (services, stylists, Bangla texts), Super-Admin
pnpm dev
```

| URL | Who |
|---|---|
| `/` | Public booking link |
| `/my` | Customer's upcoming, past and cancelled bookings, and profile |
| `/m/<token>` | Manage a booking from the SMS link, no login |
| `/admin` | Staff panel (email + password + authenticator app) |

The first admin sign-in shows a QR code to enrol 2FA. In development, with no SMS/WhatsApp provider
configured, the login code is shown on screen and messages are printed to the server log.

## Languages

English and Bangla, switched from the header. The choice is kept in the `NEXT_LOCALE` cookie
(the browser's language is used on a first visit); URLs stay the same.

- Interface text lives in `messages/en.json` and `messages/bn.json`. `pnpm test` fails if their keys or
  placeholders differ.
- Dates, numbers and money are formatted by `lib/format.ts`.
- What the salon types itself shows in Bangla only if the Bangla field is filled: category and service
  names, tagline, cancellation policy and message texts. Stylist names, addresses and notes show as typed.

## Look and branding

- Logo, illustrations and icon are original SVG in `components/art/` and `app/icon.svg`; no stock images.
- The salon can upload its own logo and a cover photo under *Settings → Business & rules*.
- Colours, type and animations are in `components/common/theme.ts`. Animations switch off for users who
  ask their device for reduced motion.

## Images (Cloudinary)

Every logo, cover photo and profile photo is uploaded to Cloudinary and shown from there, resized and
compressed by Cloudinary for each place it appears. Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`
and `CLOUDINARY_API_SECRET` in `.env`; `CLOUDINARY_UPLOAD_FOLDER` is the folder they go into
(default `salon`, then `/logo`, `/cover`, `/stylist` or `/avatar`). The browser uploads straight to Cloudinary with a one-time
signature from `POST /api/admin/upload`, so the secret never leaves the server and files don't pass
through it. Only the URL is stored, and the server accepts only URLs from your own Cloudinary account.
Without the keys, uploading shows a clear "not set up yet" message and the app otherwise works.
Replaced photos are not deleted from Cloudinary; clear them there if you need to.

## Stylist sign-ins and accounts

1. *Users & roles → New account*: pick the **Stylist** role and *Linked stylist*, add a photo if wanted.
2. They sign in at `/admin` like other staff (password + authenticator app).
3. They see **My schedule** (their own day and week, and can block their own time), their own
   appointments (and can move them along: start, complete), and **My account**: photo, name,
   password, recent sign-ins and an **earnings statement** for any date range (completed visits,
   services value, tips). This is enforced on the server, not just hidden: other stylists' bookings
   and all money screens return 404/403 to a stylist account.

Anyone can open *My account* to change their own photo, name and password.

## Printing and PDF

*Print / Save as PDF* is on the dashboard, appointments, calendar, daily report, invoice and the earnings
statement. It opens the browser's print dialog, where "Save as PDF" is a destination; that keeps Bangla
text correct. Menus and buttons are hidden on paper and a salon letterhead is added.

## How the key rules work

- **No double booking:** every occupied 5-minute unit of a stylist is a document whose `_id` is unique.
  Bookings, 10-minute holds and blocked time all share it. No replica set or transactions needed.
- **Policy snapshot:** price, deposit, cancellation window and reschedule rules are copied onto the booking.
- **Refunds:** cancelling creates a *due* refund record; staff mark it paid with method and TrxID.
  Salon cancellations and approved overrides refund everything.
- **Customer reschedule** closes with the cancellation window, so it can't be used to avoid losing a deposit.
- **Deposit bookings** stay *Pending* (and keep their slot) until staff record the deposit or cancel.
- Times are stored in UTC (salon time zone Asia/Dhaka), money in paisa.

## Before going live

- Set `APP_URL` to the real https address (manage links use it) and a fresh `APP_SECRET`.
  Changing the secret later breaks sent links, 2FA enrolments and saved provider keys.
- Add SMS and/or WhatsApp credentials under *Settings → WhatsApp / SMS*. WhatsApp needs an approved OTP
  template; other notices go by SMS first, because Meta drops free text outside its 24-hour window.
  The SMS adapter posts `api_key, senderid, number, message`: check your gateway uses those names.
- Add Turnstile keys; the built-in sum is only a basic bot filter.
- Google sign-in needs the `FIREBASE_*` and `NEXT_PUBLIC_FIREBASE_*` values.
- Run behind a proxy that sets `X-Forwarded-For` itself, since rate limits use it.
- **Daily backups:** install MongoDB Database Tools and schedule `scripts/backup.sh` (see the file).
- On serverless hosting, call `GET /api/cron/tick` every minute with `Authorization: Bearer $CRON_SECRET`.
  A normal Node server sends due messages by itself.

## Tests

```bash
pnpm test                                    # pricing, refund, slot, TOTP rules, translation parity
pnpm dev:e2e                                 # dev server on the "<db>_e2e" database; then, in another terminal:
pnpm test:e2e                                # full flows; drops that database first
```

## Not included

Everything in Phase 2 of the plan (online gateway, packages, marketing, monthly reports, audit viewer…).
The audit log is recorded in the `audit` collection.
