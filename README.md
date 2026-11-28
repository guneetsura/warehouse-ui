# warehouse-ui

React + TypeScript UI for the warehouse management system.

Status: Phase 0 scaffold (P0.7). Application features (U1-U9), Playwright suite (T1-T2) and the
full README/DESIGN/AI_USAGE documentation (D1, D2, D6) are still to come.

## Requirements

- Node.js 24 LTS or newer (see `engines` in package.json)

## Commands

```bash
npm install
npm start          # Vite dev server, honours HOST and PORT
npm run build      # tsc -b && vite build
npm run lint
npm run typecheck
```

## Environment

Copy `.env.example` to `.env`. The app reads `VITE_API_BASE_URL` or `REACT_APP_API_BASE_URL`
(both are in Vite's `envPrefix`).
