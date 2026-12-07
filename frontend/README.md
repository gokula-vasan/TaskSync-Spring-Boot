# TaskSync frontend

TaskSync's React application lives in this directory. It uses Vite, React, React Router, TanStack Query, Axios, React Hook Form, Zod, STOMP, Recharts, dnd-kit, Vitest, and Playwright.

## Run locally

Requirements: Node.js 24 or newer and npm. Copy `.env.example` to `.env.local` and set `VITE_API_BASE_URL` and `VITE_WS_URL` for your backend. The frontend has no embedded API host fallback and reports a configuration error if the REST URL is missing. Do not put server credentials or JWT signing secrets in a `VITE_*` variable; Vite exposes those values to browsers.

```powershell
npm install
npm run dev
```

Vite serves the app at `http://localhost:5173`. The backend must allow that origin through its `FRONTEND_ORIGIN` configuration. Start the backend separately and ensure MySQL migrations have been applied.

## Quality checks

```powershell
npm run lint
npm run test
npm run build
npx playwright install chromium
npm run test:e2e
```

The E2E tests cover public login and registration screen behavior; they do not substitute for testing against an authenticated live backend. See [the integration guide](../docs/INTEGRATION_GUIDE.md) and [frontend test report](../docs/FRONTEND_TEST_REPORT.md).

## Authentication and API

The app uses the backend's existing `/api` REST routes and `/ws` STOMP endpoint. Access tokens are stored in browser local storage because the current backend contract returns a bearer token and does not expose an HTTP-only-cookie or refresh-token flow. The API client clears an expired session on a 401. See [API contract](../docs/API_CONTRACT.md) and [WebSocket contract](../docs/WEBSOCKET_CONTRACT.md) for backend details.
