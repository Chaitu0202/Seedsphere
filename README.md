# SeedSphere

SeedSphere is an agricultural biodiversity and seed-intelligence platform focused on India. It brings regional seed-variety information together with climate and soil insights, crop exploration, recommendations, research references, and a marketplace-style interface.

## Features

- Explore Indian regions, districts, crop layers, and traditional seed varieties.
- View seed profiles, compare varieties, and browse region-aware recommendations.
- Inspect climate and soil data, including live NASA POWER climate and ISRIC SoilGrids lookups.
- Explore satellite views, an India telemetry map, a knowledge graph, and a 3D crop simulation.
- Browse research records and sample marketplace listings.
- Ask Sia, the agricultural assistant, questions in English, Telugu, Hindi, or Tamil.

## Technology

- React 19 and TypeScript
- Vite 8, Tailwind CSS 4, and Motion
- Express 4 API server
- Google Gemini API for Sia
- NASA POWER, ISRIC SoilGrids, and OpenStreetMap Nominatim data services
- MapLibre GL, Three.js, and Recharts

## Getting started

### Requirements

- [Bun](https://bun.sh/) for dependency installation and running the included scripts
- A Gemini API key to use Sia (the rest of the app can be explored without it)

### Install and run

```bash
bun install
cp .env.example .env
```

Set `GEMINI_API_KEY` in `.env` to your Gemini API key to enable Sia. The server does not currently require `APP_URL`; it is included in the example for hosting environments that provide it.

Start the development server:

```bash
bun run dev
```

The app and API are served together at [http://localhost:3000](http://localhost:3000).

### Production build

```bash
bun run build
```

Set `NODE_ENV=production` in the environment, then start the server:

```bash
bun run start
```

The production server serves the Vite build from `dist`. Set `PORT` to change the server port (defaults to `3000`).

## Available scripts

| Command | Description |
| --- | --- |
| `bun run dev` | Start Express with the Vite development middleware |
| `bun run build` | Create the production frontend build |
| `bun run start` | Start the server; set `NODE_ENV=production` to serve the production build |
| `bun run preview` | Preview the Vite production build |
| `bun run lint` | Run the TypeScript compiler without emitting files |

## API endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Server health and Gemini configuration status |
| `GET` | `/api/climate/nasa-power?lat={lat}&lng={lng}` | Monthly climate climatology for coordinates |
| `GET` | `/api/nasa/india-telemetry` | NASA POWER telemetry for supported Indian state stations |
| `GET` | `/api/soil/soilgrids?lat={lat}&lng={lng}` | Soil properties from ISRIC SoilGrids |
| `GET` | `/api/geo/reverse?lat={lat}&lng={lng}` | Reverse geocoding through OpenStreetMap Nominatim |
| `POST` | `/api/sia/chat` | Gemini-backed agricultural assistant |

## Data and limitations

Regional profiles, climate summaries, soil descriptions, research records, seed varieties, and marketplace listings are included in the repository as application data. Some regional information is explicitly presented as a demonstrative synthesis; values and listings should not be treated as authoritative or as a substitute for local agronomic advice. Live endpoint results depend on the availability and terms of the corresponding external services. Sia requires a configured Gemini API key.

## Development

The frontend entry point is `src/main.tsx`; screens, components, shared state, and locally maintained data are under `src/`. `server.ts` contains the Express API and development/production server setup. TypeScript checking is available with `bun run lint`.
