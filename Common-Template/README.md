# Drillora — Disaster Management & Community Resilience Platform

Drillora is a full-stack disaster readiness and response workspace for communities and emergency coordinators. It brings incident reporting, emergency shelter availability, relief-supply logistics, response teams and preparedness training into one calm, mobile-friendly command centre.

> Drillora is a demonstration platform. In a real emergency, always call **112** first and follow instructions from local authorities.

## Features

| Module | What it does |
| --- | --- |
| **Dashboard** | Live command overview with active incidents, open shelter beds, team readiness, relief-stock health, resilience score, operations map, incident mix, shelter occupancy and recent activity. |
| **Incidents** | Report emergencies with location, severity and affected population; search and filter the board; update status and severity; dispatch/release assigned teams; delete records as a coordinator. |
| **Shelters** | Browse open shelters with capacity and occupancy, reserve beds for a household and cancel reservations. Coordinators can add, edit and remove shelters. |
| **Relief Supplies** | Track stock by category and zone with low-stock thresholds. Community members request supplies; coordinators approve or decline requests, with stock decremented on approval. Requesters can cancel their own pending requests. |
| **Response Teams** | View rescue, medical, fire, engineering, logistics and volunteer crews. Coordinators can add, edit or remove teams, dispatch available crews to active incidents and recall deployed teams. |
| **Preparedness** | Join or leave community drills, view safety guides, track a personal readiness checklist and add or remove custom tasks. Coordinators can schedule and remove drills. |
| **Emergency SOS** | An emergency sheet with national and local helpline shortcuts and one-tap access to report an incident or find a shelter. |
| **Profile & session** | Update display name, phone and area, and choose whether the login session persists on the device. |

The interface is responsive across desktop, tablet and mobile, including a mobile navigation drawer.

## Roles and demo accounts

| Role | How it is created | Capabilities |
| --- | --- | --- |
| **Admin** | Provisioned in the database / seed | Full management of incidents, shelters, supply stock, relief requests, teams and drills. |
| **Responder** | Provisioned in the database / seed | Same coordinator privileges as Admin. |
| **Volunteer** | Self-registration | Report incidents, reserve shelter beds, request relief supplies, join drills and manage a personal checklist. |
| **Citizen** | Self-registration | Report incidents, reserve shelter beds, request relief supplies, join drills and manage a personal checklist. |

All seeded accounts use the password `Drillora@2026`:

| Role | Email |
| --- | --- |
| Admin | `admin@drillora.app` |
| Responder | `responder@drillora.app` |
| Volunteer | `volunteer@drillora.app` |
| Citizen | `citizen@drillora.app` |

The login screen also includes one-click demo buttons for the Admin and Citizen accounts. Password resets are not self-service; the login screen directs users to the administrator.

## Tech stack

- **Frontend:** React 18, TypeScript, Vite 6, React Router 6, Tailwind CSS, Lucide icons, Recharts
- **Backend:** Node.js, Express 4, Mongoose, JWT authentication, bcrypt password hashing
- **Security and delivery middleware:** Helmet, compression, CORS allowlist, rate limiting on login and registration
- **Database:** MongoDB, with an automatic in-memory MongoDB fallback for local development

## Getting started

### Prerequisites

- Node.js 20 or newer (tested with Node 26)
- npm 9 or newer
- Optional: a local or hosted MongoDB instance

### Install and run in development

```bash
cd Common-Template
npm install
npm run dev
```

`npm run dev` starts:

- API server at `http://localhost:5000`
- Vite frontend at `http://localhost:5173`

Open `http://localhost:5173` in your browser.

### Environment configuration

Copy `.env.example` to `.env` and adjust as needed:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/drillora
JWT_SECRET=change-this-to-a-long-random-secret
CLIENT_ORIGIN=http://localhost:5173
```

| Variable | Purpose |
| --- | --- |
| `PORT` | API server port. Defaults to `5000`. |
| `MONGODB_URI` | MongoDB connection string. If it cannot be reached, Drillora starts an in-memory MongoDB instance instead. |
| `JWT_SECRET` | Secret used to sign login tokens. Change this for any non-local deployment. |
| `CLIENT_ORIGIN` | Comma-separated list of allowed browser origins for cross-origin API access. Localhost origins are always allowed for local development. |

If no `.env` file is present, the server uses the development defaults and the in-memory database fallback. In-memory data resets whenever the server stops. When the database is empty, the server seeds the demo users and sample data automatically on startup.

### Production-style run

```bash
npm run build
npm start
```

`npm run build` type-checks and bundles the frontend into `dist/`. `npm start` serves the API and the built frontend from `http://localhost:5000`.

### Seeding

Demo data is seeded automatically when the server starts against an empty database. To reset a persistent database to the demo state:

```bash
npm run seed -- --force
```

The standalone seed command needs a reachable persistent `MONGODB_URI`; using the temporary in-memory database from a separate process does not change the data of another running server.

## Available scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Run the API (with watch mode) and Vite dev server together. |
| `npm run dev:client` | Run Vite only. |
| `npm run dev:server` | Run the API only with Node watch mode. |
| `npm run build` | Type-check with TypeScript and build the production frontend. |
| `npm start` | Serve the API and built frontend with Node. |
| `npm run preview` | Preview the Vite production build. |
| `npm run seed` | Run the standalone seed script (`-- --force` to reset). |

## API overview

All endpoints return JSON. Protected routes expect `Authorization: Bearer <token>`.

| Prefix | Purpose |
| --- | --- |
| `GET /api/health` | Service and database health. |
| `/api/auth` | Registration, login, current profile, profile updates and personal checklist management. |
| `/api/dashboard` | Aggregated command-centre metrics, chart data and activity. |
| `/api/incidents` | Incident listing, reporting, updates and deletion. |
| `/api/shelters` | Shelter listing and coordinator CRUD, plus bed reservations. |
| `/api/reservations` | Cancel a user's shelter reservation. |
| `/api/resources` | Relief stock listing, coordinator CRUD and supply requests. |
| `/api/resource-requests` | List, approve, decline or cancel supply requests. |
| `/api/teams` | Team roster CRUD, dispatch to an incident and recall. |
| `/api/drills` | Drill calendar, coordinator scheduling/deletion and join/leave. |
| `/api/activity` | Recent activity feed. |

## Project structure

```text
Common-Template/
├── server/
│   ├── config/          # Database connection with in-memory fallback
│   ├── middleware/      # JWT auth, role checks and error handling
│   ├── models/          # Mongoose schemas
│   ├── routes/          # REST API routes
│   ├── seed/            # Demo data seeding
│   ├── utils/           # Shared helpers and constants
│   ├── app.js           # Express app setup
│   └── index.js         # Server entry point
├── src/
│   ├── components/      # Brand, domain, illustrations, layout and UI primitives
│   ├── context/         # Authentication and toast providers
│   ├── data/            # Zone options and safety guides
│   ├── lib/             # API client, formatting and helpers
│   ├── pages/           # Auth, dashboard, incidents, shelters, resources, teams, preparedness
│   ├── types/           # Shared TypeScript types
│   └── index.css        # Tailwind layers and design-system styles
├── .env.example
├── index.html
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
```

## Security notes

- Passwords are hashed with bcrypt before storage.
- Sessions use signed JWTs; the browser client stores them in `localStorage` when "Keep me signed in" is enabled, otherwise in `sessionStorage`.
- Coordinator-only operations are enforced on the server, not just hidden in the UI.
- Login and registration endpoints are rate limited.
- Set a strong `JWT_SECRET` and restrict `CLIENT_ORIGIN` for any deployment beyond local development.
