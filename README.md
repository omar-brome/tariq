# Tariq طريق — Share the road, Lebanon 🇱🇧

A full-stack carpooling app for Lebanese commuters, with **Saida ↔ Beirut** as the flagship route.

![Tariq demo — search, ride detail, booking with confetti](docs/media/demo.gif)

🎬 **[Watch the full demo video](docs/media/demo.mp4)** — landing → Arabic RTL → phone-OTP login → search → booking → dashboard → chat → admin.

📱 **[Watch the mobile + dark mode demo](docs/media/demo-mobile.mp4)** — light→dark toggle, mobile map, bottom-sheet booking, chat.

- **Frontend**: React + TypeScript + Tailwind CSS v4 + Framer Motion (all animations), Vite
- **Backend**: FastAPI + SQLAlchemy 2.0 (SQLite by default, PostgreSQL via `DATABASE_URL`)
- **Bilingual**: English / Lebanese Arabic with full RTL layout switching
- **Dark mode**: token-level theming with a navbar toggle, persisted + `prefers-color-scheme` aware

## Screenshots

| | |
|---|---|
| ![Landing](docs/media/01-landing.png) Landing — animated Saida→Beirut route ribbon | ![Search](docs/media/03-search.png) Search — filters, traffic warnings, map panel |
| ![Ride detail](docs/media/04-ride-detail.png) Ride detail — seat picker, waypoint timeline | ![Arabic RTL](docs/media/05-arabic-rtl.png) Arabic — Lebanese dialect, full RTL |
| ![Booking](docs/media/07-booking-modal.png) Booking — 4-step flow, cash/OMT/Whish | ![Dashboard](docs/media/06-dashboard.png) Dashboard — rides, posts, earnings, reviews |
| ![Messages](docs/media/08-messages.png) Chat — WhatsApp-style, read receipts | ![Admin](docs/media/10-admin.png) Admin — route heatmap, moderation |
| ![Dark search](docs/media/15-dark-search.png) Dark mode — search | ![Landing full](docs/media/02-landing-full.png) Landing — full page |

<p align="center">
  <img src="docs/media/11-mobile-landing.png" alt="Mobile landing" width="220" />
  &nbsp;
  <img src="docs/media/13-dark-mobile-landing.png" alt="Mobile landing, dark mode" width="220" />
  &nbsp;
  <img src="docs/media/14-dark-mobile-search.png" alt="Mobile search, dark mode" width="220" />
</p>

## Quick start (dev, zero setup)

Backend (Python 3.12+):

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --port 8000
```

On first start the SQLite database is created and seeded automatically:
50+ Lebanese locations, 10 users, 25 rides (Saida↔Beirut commute hours,
plus Tripoli/Jounieh/Zahle routes), bookings, reviews, and chat threads.

Frontend (Node 20+):

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 — the Vite dev server proxies `/api` to the backend.

### Demo login

Phone OTP is mocked (no SMS gateway): the code is shown on the login screen.

- **Demo account**: `+961 3 100 100` → logs in as **Rami Khoury** (admin, has rides,
  bookings, chats, and reviews seeded). Visit `/admin` for the admin panel.
- Any other `+961 X XXX XXXX` number creates a fresh account.

## Docker (PostgreSQL)

```bash
docker compose up
```

Runs Postgres 16 + backend (seeded on first boot) + frontend on the same ports.

## API

All routes under `/api` — interactive docs at http://localhost:8000/docs.

Highlights: `GET /api/rides/search`, `POST /api/rides`, `POST /api/rides/{id}/book`,
phone-OTP auth (`/api/auth/*`, JWT in an httpOnly cookie), per-ride chat
(`/api/conversations`, `/api/messages`), reviews with per-dimension rating
breakdown, `GET /api/routes/popular`, `GET /api/exchange-rate`, admin moderation.

## Lebanese context baked in

- Dual currency everywhere (USD + LBP at a configurable rate, `ل.ل` in Arabic mode)
- Khalde / Cola rush-hour delay warnings on affected rides
- Landmark-based pickups ("near Spinneys Saida"), fuel-cost share per seat
- Cash / OMT / Whish Money payment options, WhatsApp ride sharing
- Mutual-friends trust signal, AC / smoking / women-only filters
