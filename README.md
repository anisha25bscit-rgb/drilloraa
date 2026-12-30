# Drillora

Disaster management and community resilience platform for incident reporting, emergency shelters, relief supplies, response teams and preparedness training.

The full-stack application lives in [`Common-Template/`](./Common-Template). See [`Common-Template/README.md`](./Common-Template/README.md) for features, demo accounts, environment variables, API overview and project structure.

## Quick start

```bash
cd Common-Template
npm install
npm run dev
```

- Frontend: `http://localhost:5173`
- API: `http://localhost:5000`

Demo Admin: `admin@drillora.app` / `Drillora@2026`  
Demo Citizen: `citizen@drillora.app` / `Drillora@2026`

If no MongoDB server is available, the API starts an automatic in-memory database with seeded demo data. Data resets when the server stops.
