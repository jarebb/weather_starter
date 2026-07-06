# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm install          # Install all workspace dependencies
npm run dev          # Start Express + Vite through Portless (http://weather-starter.localhost:1355)
npm run build        # Build frontend and compile backend TypeScript
npm run start        # Run the compiled production server
npm test             # Run backend API tests (vitest)
npm run test:watch   # Run tests in watch mode
npm run doctor       # Verify /health and /api/locations are responding
npm run reset        # Delete backend/weather.db
npm run db:generate  # Generate Drizzle migrations after schema changes
npm run db:migrate   # Apply migrations to backend/weather.db
```

To run a single test file: `npx vitest run backend/src/routes/locations.test.ts`

## Architecture

This is an npm workspace (`frontend/`, `backend/`) with a single Node process in development. Express serves `/api/*` and Vite middleware serves the React SPA — no cross-origin configuration needed since the frontend uses relative `/api` paths.

**Backend** (`backend/src/`):
- `server.ts` — Express app factory (`createApp`). Accepts a `weatherClient` option used by tests to inject a mock. In dev/prod, Vite middleware or static files are added here.
- `routes/locations.ts` — all location endpoints; exports `createLocationsRouter` and the `WeatherClient` interface.
- `weather.ts` — calls `api-open.data.gov.sg`. No API key required, but `WEATHER_API_KEY` env var is forwarded if set.
- `schema.ts` — Drizzle table definitions. `WeatherSnapshot` interface mirrors the flattened columns. `forecastPeriods` and `dailyForecast` are JSON columns.
- `db.ts` — SQLite connection and data-access helpers via Drizzle ORM. Database lives at `backend/weather.db`.

**Frontend** (`frontend/src/`):
- State is managed by two React contexts: `StoreProvider` (`state/store.tsx`) owns locations data and all CRUD actions; `ThemeProvider` (`state/themeContext.tsx`) owns the active theme.
- `api.ts` — thin wrappers over `fetch` for all backend endpoints, plus `logInteraction` which posts to `POST /api/logs`.
- Theming: CSS custom properties driven by a `data-theme` attribute on `<html>`. Theme names are defined in `themes.ts`; styles live in `index.css`.
- `components/MapCard.tsx` uses React Leaflet to show all saved locations as pins.

**Data flow** (snapshot pattern): creating a location immediately triggers a weather refresh, so the card is never empty. Manual refresh calls the external API again and overwrites the stored snapshot.

**Testing**: Vitest runs only `backend/src/**/*.test.ts` in a `node` environment. Tests use `supertest` against the Express app created with `weatherClient` mocked — no real HTTP calls, no database side-effects by default.

## External API

All requests go to `https://api-open.data.gov.sg`. The 2-hour forecast endpoint (`/v2/real-time/api/two-hr-forecast`) is the primary one; its response includes `area_metadata` with area names and coordinates. Other endpoints (temperature, humidity, rainfall, wind, 24-hour, 4-day) follow the same base URL pattern documented in the README.

## Schema changes

After editing `backend/src/schema.ts`, run `npm run db:generate` then `npm run db:migrate`. Migration SQL lands in `backend/drizzle/`.
