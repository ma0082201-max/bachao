# Bachao — Disaster & Flood Relief Coordination Platform

**Bachao** (বাঁচাও — "save") is a MERN web platform that coordinates disaster relief
during floods and cyclones in Bangladesh. It connects affected citizens, volunteers,
donors, NGOs and an admin around one live relief map.

Built for **CSE470 (Software Engineering)** with a clean **MVC** backend.

---

## Quick start (zero database setup required)

You need **Node.js 18+**. MongoDB is **not** required to install separately — if you
don't provide a connection string, the app launches a self-contained MongoDB
(`mongodb-memory-server`) that stores data on disk in `server/.mongo-data/`.

```bash
# 1. Install both apps (from the project root)
npm run install:all          # or: cd server && npm i   then   cd client && npm i

# 2. (Optional but recommended) seed demo data
npm run seed                 # creates demo users, requests, campaigns, shelters…

# 3a. Run both together (needs the root dev dep):
npm install                  # installs "concurrently" at the root
npm run dev

# 3b. …or run them in two terminals:
npm run server               # backend  -> http://localhost:5000
npm run client               # frontend -> http://localhost:5173
```

Open **http://localhost:5173**.

### Demo logins (after `npm run seed`) — password `password123`
| Role | Email |
|------|-------|
| Admin | `admin@bachao.org` |
| Citizen | `karim@example.com` |
| Volunteer | `hasan@example.com` |
| Donor | `tareq@example.com` |
| NGO / org admin | `lima@example.com` |

### Using a real MongoDB (Atlas or local) instead
Put a connection string in `server/.env`:
```
MONGODB_URI=mongodb+srv://user:pass@cluster/bachao
```

---

## MVC architecture (graded)

```
View (React)  ->  Routes  ->  Controllers  ->  Models  ->  MongoDB
client/           server/routes  server/controllers  server/models
```

- **Model** — `server/models/*.js` (Mongoose schemas). Shape of data; no HTTP, no business logic.
- **Controller** — `server/controllers/*.js`. Validates input, decides what happens, calls the Model.
- **Routes** — `server/routes/*.js`. One-line URL → controller mapping. No logic.
- **View** — `client/`. Renders data and captures input; talks only to the API (`client/src/services/api.js`).

The React app never touches the database — it calls the Express API, which is the only
layer that talks to MongoDB through the Models.

---

## Folder structure

```
bachao/
├── server/                  # Backend — Model + Controller
│   ├── config/db.js         # DB connection (self-contained or Atlas)
│   ├── models/              # (M) 12 Mongoose schemas
│   ├── controllers/         # (C) business logic
│   ├── routes/              # thin URL -> controller mapping
│   ├── middleware/          # auth (JWT + roles), error handler
│   ├── utils/               # asyncHandler, token, notify
│   ├── seed.js              # demo data
│   └── server.js            # entry point
└── client/                  # Frontend — View (React + Vite)
    └── src/
        ├── components/      # Navbar, MapView, RequestCard, ProtectedRoute
        ├── pages/           # one page per feature area
        ├── context/         # AuthContext, LangContext (EN/বাংলা)
        ├── services/api.js  # all axios calls
        └── App.jsx
```

---

## Feature checklist (24 + bonus)

**Sprint 1 — Core request + map:** post request · one-tap SOS · live map · filters · my-requests status.
**Sprint 2 — Volunteer loop:** claim request · volunteer dashboard · full lifecycle (open→claimed→fulfilled→closed) · distribution log · confirm + rate · unmet-needs heatmap.
**Sprint 3 — Donations, shelters, people:** campaigns + donations ledger · transparency tracker (chart) · needs↔donations matching · shelter directory · occupancy update · missing-persons board.
**Sprint 4 — Orgs, trust, polish:** verified NGO directory · org inventory (auto-decrement) · notification feed · report/flag · admin verification dashboard · Bangla/English toggle · area-wise impact dashboard · resource-need board.

---

## Tech stack
MongoDB + Mongoose · Node + Express (MVC) · React (Vite) · Leaflet + react-leaflet (map/heatmap) ·
Recharts (charts) · JWT auth. The "major feature" — the coordinated live relief map and
request lifecycle — is built in-house; libraries only render maps/charts.
