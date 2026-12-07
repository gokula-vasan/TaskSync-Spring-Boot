# Frontend architecture

## Application layers

- `src/api`: Axios client and domain-specific calls. Responses unwrap the backend `{ success, message, data }` envelope.
- `src/context`: authentication, theme, and STOMP connection state.
- `src/routes`: protected route boundary and route-level error handling.
- `src/pages`: lazy-loaded screens for auth, dashboard, teams, projects, tasks, notifications, activity, profile, and settings.
- `src/components`: shared layout, form controls, task table/Kanban, task details, and activity presentation.
- `src/styles`: responsive light/dark design tokens and application styles.

TanStack Query owns server state and cache invalidation. React Hook Form and Zod validate forms at the client boundary; server validation remains authoritative. The STOMP client authenticates in CONNECT headers using the existing bearer token, subscribes to the signed-in user's notification queue, and project subscriptions are created only for authorized project views. Event reception invalidates relevant queries so displayed data is reloaded from REST.

## Routes and capabilities

Public routes provide login and registration. Authenticated routes provide dashboard analytics, personal tasks, team and project management, project task board/table, task comments and history, notifications, profile, and appearance settings. Team and project controls are conditionally exposed using roles returned by the backend; backend authorization remains the security boundary.

Task records use the backend `version` field for update/status/assignee conflict detection. Drag-and-drop status changes use the same versioned status endpoint as the task detail controls.

## Contract limits

No unsupported refresh-token, password-reset, avatar-upload, global activity-feed, or deadline-reminder REST endpoint is assumed. Activity views aggregate the existing per-task activity routes for a bounded set of recently updated tasks. Reminder scheduling and delivery remain backend responsibilities. WebSocket behavior must be verified with the running backend, not inferred from the STOMP client mock tests.
