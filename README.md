# EthioDawi360 — Full-Stack Starter (No Docker)

A production-oriented foundation for an Ethiopian tourism marketplace and trip-planning platform.

## Stack
- React + Vite + TypeScript
- Node.js + Express REST API
- Prisma + PostgreSQL
- JWT authentication + Tourist / Provider / Admin roles
- OpenStreetMap + Leaflet for the interactive map
- OSRM public routing service for driving directions (replace with a managed routing provider for production)

## Run without Docker

### PostgreSQL
Create a PostgreSQL database named `ethiodawi360`, then configure `server/.env`:

```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/ethiodawi360?schema=public"
JWT_SECRET="change-this-in-production"
PORT=4000
CLIENT_URL="http://localhost:5173"
```

### Backend
```bash
cd server
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run seed
npm run dev
```

### Frontend
Open another terminal:
```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173`.

## Demo accounts
- Tourist: `tourist@ethiodawi360.com` / `Password123!`
- Provider: `guide@ethiodawi360.com` / `Password123!`
- Admin: `admin@ethiodawi360.com` / `Password123!`

## Real map
The map uses real OpenStreetMap tiles in the browser. It supports:
- destination markers from the PostgreSQL database
- browser geolocation / “You are here”
- destination search
- real driving route calculation through OSRM
- route distance and estimated driving time
- mobile-responsive map controls

A production deployment should use a managed tile/routing provider or self-host these services rather than relying on public demo infrastructure.

## Implemented product foundations
- Tourist discovery and destination details
- Favorites
- Persistent trips and itinerary stops
- Booking requests and provider responses
- Provider dashboard and verification state
- Reviews and ratings
- Notifications
- Admin statistics, provider verification and destination CRUD API
- Responsive mobile navigation

This remains a starter foundation: payment processing, production map infrastructure, advanced moderation, document uploads, full provider CRUD, multilingual content management, and deployment hardening are still appropriate next production phases.
