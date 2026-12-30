# Drillora

Drillora is a disaster management and community resilience web app for monitoring incidents, finding emergency shelters, coordinating response teams, managing relief supplies, and preparing for emergencies.

## Features

- Role-based login and registration for community members and volunteers, with seeded admin and responder demo accounts.
- Live operations dashboard with incident activity, shelter capacity, team readiness, and supply status.
- Incident reporting and status tracking.
- Shelter availability, reservations, and occupancy management.
- Relief inventory and resource requests.
- Response team coordination.
- Preparedness checklists and emergency drills.
- Responsive layouts for desktop and mobile.

## Technology

- React 18, TypeScript, Vite, and Tailwind CSS
- Express and Node.js REST API
- MongoDB with Mongoose
- JWT authentication and bcrypt password hashing

## Requirements

- Node.js 20 or newer
- npm

## Run locally

From this directory:

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

The frontend is served at `http://localhost:5173` and the API at `http://localhost:5000`. The development server uses the configured `MONGODB_URI` when reachable; otherwise it starts an in-memory MongoDB instance. In-memory data is reset when the server stops.

Set `MONGODB_URI` in `.env` to a MongoDB database for persistent data. Set `JWT_SECRET` to a long, unique secret before deploying. Do not use the example secret in production.

## Demo accounts

The API seeds sample data on startup when the database is empty. All seeded demo accounts use the password `Drillora@2026`.

| Role | Email |
| --- | --- |
| Admin | `admin@drillora.app` |
| Responder | `responder@drillora.app` |
| Volunteer | `volunteer@drillora.app` |
| Community member | `citizen@drillora.app` |

The login page also provides one-click admin and community-member demo sign-in.

To seed a database manually, run `npm run seed`. Use `npm run build` to type-check and create the production frontend bundle; `npm start` serves the API and, after a build, the frontend.
