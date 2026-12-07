# Frontend setup

## Prerequisites

- Node.js 24 or later and npm.
- The TaskSync backend running at `http://localhost:8080` with MySQL configured and migrations applied.
- Backend CORS configured to allow `http://localhost:5173`.

## Configure and start

From `D:\TaskSync\frontend` in PowerShell:

```powershell
Copy-Item .env.example .env.local
npm install
npm run dev
```

The default API URL is `http://localhost:8080/api` and the default WebSocket URL is `ws://localhost:8080/ws`. Override them in `.env.local` with `VITE_API_BASE_URL` and `VITE_WS_URL`. These settings are public client configuration. Never place `JWT_SECRET`, MySQL credentials, or other server-only secrets in a Vite environment variable.

Open `http://localhost:5173`. Register or sign in using the backend. The backend's `FRONTEND_ORIGIN` must match the browser origin exactly, including port.

## Validate a change

```powershell
npm run lint
npm run test
npm run build
npx playwright install chromium
npm run test:e2e
```

See [FRONTEND_TEST_REPORT.md](FRONTEND_TEST_REPORT.md) for the latest observed verification and known limits.
