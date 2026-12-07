# Frontend and backend integration

## Local services

1. Configure the backend's MySQL URL, username, password, JWT signing secret, and `FRONTEND_ORIGIN=http://localhost:5173` using backend environment configuration. Do not commit secrets.
2. Start the backend from `D:\TaskSync\backend` using its documented Maven command and wait for Flyway and Hibernate validation to complete.
3. Start the frontend from `D:\TaskSync\frontend` with `npm run dev`.
4. Use `http://localhost:5173`; the default REST and WebSocket destinations are `http://localhost:8080/api` and `ws://localhost:8080/ws`.

## Request and event flow

Login/register calls the existing auth routes. The bearer token is attached to REST requests and sent in the STOMP `CONNECT` Authorization header. Authenticated screens query REST resources. WebSocket notification and project events invalidate relevant TanStack Query caches; REST remains the source of truth for refreshed records.

## Contract references

- [API contract](API_CONTRACT.md)
- [WebSocket contract](WEBSOCKET_CONTRACT.md)
- [Database schema](DATABASE_SCHEMA.md)
- [OpenAPI document](openapi.json)

The app intentionally follows the existing backend route and DTO contract. If the backend's OpenAPI or DTOs change, update the API adapter and contract docs together. Keep any server-only secret out of `.env.local` and out of client-visible `VITE_*` variables.

## Current integration status

The frontend has not been exercised against a live backend in this work session because `http://localhost:8080/v3/api-docs` did not respond. Local rendering/build checks cannot establish successful login, authorization, persistence, CORS, or STOMP delivery. Run REST and WebSocket regression checks with the backend started before treating end-to-end integration as verified.
