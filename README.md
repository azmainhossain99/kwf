# 🎪 Khaleque Winter Festival — Registration System

A full-stack event registration system with QR-based food tracking, admin dashboard, and manual payment confirmation via bKash/Nagad.

---

## Stack

- **Frontend + Backend:** Next.js 14 (App Router)
- **Database:** NeonDB (PostgreSQL serverless)
- **Hosting:** Vercel
- **QR Scanning:** html5-qrcode (camera-based, no app needed)
- **Payment:** Manual bKash / Nagad confirmation

---

## Features

| Module | What it does |
|---|---|
| 🎫 Public Registration | Attendees pick a ticket, fill details, submit bKash/Nagad TrxID |
| 📱 QR Ticket | Unique QR generated instantly on registration |
| 🛠 Admin Dashboard | Revenue stats, ticket breakdown, payment confirmation |
| 📋 Registrations List | Search, filter by status, confirm/reject payments |
| 📷 Food Scanner | Phone camera scans QR → shows food portions → serve partial or all |

---

## Setup Instructions

### 1. Create NeonDB Database

1. Go to [neon.tech](https://neon.tech) → Create a new project
2. Name it `kwf` or anything you like
3. Copy the **connection string** (looks like `postgresql://user:pass@host/db?sslmode=require`)
4. Open the **SQL Editor** in Neon and paste + run the contents of `schema.sql`

### 2. Deploy to Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# In the project folder:
vercel

# Follow the prompts, then add environment variables:
vercel env add DATABASE_URL
# Paste your NeonDB connection string
```

Or deploy via Vercel dashboard:
1. Push this project to a GitHub repo
2. Import it at [vercel.com/new](https://vercel.com/new)
3. Add `DATABASE_URL` in Environment Variables
4. Deploy

### 3. Local Development

```bash
# Install dependencies
npm install

# Create .env.local
cp .env.example .env.local
# Edit .env.local and add your DATABASE_URL

# Run locally
npm run dev
```

---

## URL Structure

| URL | Purpose |
|---|---|
| `/` | Public landing page |
| `/register` | Public registration form |
| `/admin` | Admin dashboard (stats + payment confirmation) |
| `/scanner` | Food scanner (open on phone) |
| `/scanner/verify/[token]` | Deep link from QR code → redirects to scanner |

---

## Ticket Types (Default)

Edit these in NeonDB directly or add a ticket management UI later.

| Ticket | Price | Food Portions |
|---|---|---|
| Solo Pass | ৳500 | 1 |
| Duo Pack | ৳900 | 2 |
| Family Pack | ৳1,500 | 3 |
| VIP Pass | ৳2,500 | 2 |

---

## Payment Flow

1. Attendee fills form → submits bKash/Nagad TrxID
2. Registration created with status `pending`
3. Admin checks `/admin` → sees pending registrations
4. Admin manually verifies TrxID → clicks **Confirm**
5. Registration status becomes `confirmed`
6. Attendee's QR code is now valid for entry and food

---

## Food Scanner Flow

1. Volunteer opens `/scanner` on phone
2. Taps "Scan QR" → camera opens
3. Scans attendee's QR
4. Screen shows: name, ticket type, food portions (visual grid)
5. Volunteer picks how many portions to give now (e.g. 2 of 3)
6. Taps **Serve** → logged to database
7. Attendee can come back later for remaining portions
8. QR shows updated count on next scan

---

## Update Payment Numbers

In `/app/register/page.tsx`, search for:
```
bKash: 01XXXXXXXXX | Nagad: 01XXXXXXXXX
```
Replace with your actual merchant numbers.

---

## Future Upgrades (not included yet)

- [ ] Admin login with password protection
- [ ] Email/SMS ticket delivery
- [ ] bKash/Nagad API auto-verification
- [ ] Ticket type management UI
- [ ] Export registrations to CSV
- [ ] Event day check-in separate from food serving
