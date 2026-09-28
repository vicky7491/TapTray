# TapTray Project Guide

Instructions for work in this repository. Read the relevant existing files before changing behavior and preserve unrelated working-tree changes.

## Purpose and stack

TapTray is a QR-based ordering SaaS for cafes and food shops. Customers scan a table or counter QR, order from a mobile web menu, and track their order; owners manage the shop, menu, QR points, and orders in a dashboard.

- JavaScript ES modules throughout; Node.js `>=22.12.0`.
- `client/`: React 19 single-page app built with Vite 8 and React Router 7. Uses Axios, Socket.IO client, React Hook Form, Zod, Lucide icons, Tailwind CSS 4/Vite plugin.
- `server/`: Express 5 API and Socket.IO server, MongoDB via Mongoose 9, Zod validation, JWT sessions, bcrypt password hashing, Razorpay Route integration, and Web Push.

## Architecture and folders

- `client/src/main.jsx`: app entry, BrowserRouter, AuthProvider, global styles and production service-worker registration.
- `client/src/App.jsx`: lazy-loaded routes. `/dashboard/*` routes sit behind `ProtectedRoute`; `/q/:slug/:code` and `/track/:publicId` are customer routes.
- `client/src/pages/`: home, auth, owner dashboard/menu/QR/orders, public ordering and order tracking screens.
- `client/src/components/`: shared brand, dashboard frame, form field and route guard; `components/ui/` has local Button and Input primitives.
- `client/src/context/`, `hooks/`, `api/`: session state, business selection, Axios API client and Socket.IO origin helpers.
- `client/src/index.css`, `feature.css`, `landing.css`: global base/tokens and feature/landing styles. `client/public/`: app icon, web manifest and service worker.
- `server/src/server.js`, `app.js`: startup, middleware, route mounting, database and Socket.IO setup.
- `server/src/routes/`, `controllers/`, `services/`, `schemas/`, `middleware/`: HTTP routes, request handlers, business logic, Zod schemas and cross-cutting checks.
- `server/src/models/`: Mongoose User, Business, Category, Product, Table and Order models. `config/` holds environment, database and socket setup; `utils/` holds HTTP errors and response helpers.
- `client/vercel.json`: catch-all SPA rewrite to `index.html`. `README.md` describes running the API separately in production. No backend platform config, CI config, test suite or lint script was found.

## Coding and component conventions

- Follow nearby JavaScript/JSX style: ES modules, functional React components and hooks, two-space indentation, semicolons and double-quoted strings. No formatter or linter configuration is present.
- Keep HTTP handlers thin; put domain operations in `server/src/services/`. Validate request bodies with schemas in `server/src/schemas/` and existing validation middleware.
- Reuse `Brand`, `DashboardFrame`, `FormField`/`TextInput`, `ProtectedRoute`, and local `components/ui/Button` and `Input` where they fit. Add shared components only for genuinely shared behavior; avoid duplicating existing primitives.
- Route/API changes must be reflected in the client and server together. Existing success responses use `{ success: true, data }`; errors are normalized by `errorHandler`.

## UI, design system and responsive behavior

- Preserve the TapTray visual language and use `desgin-reference.png` as the repository's available visual reference when relevant.
- Global CSS tokens in `index.css` include `--paper`, `--ink`, `--muted`, `--line`, `--green`, `--green-dark`, and `--orange`; landing styles define their own scoped `--landing-*` palette. The base font stack starts with Inter/system sans-serif. Most application styling is authored CSS; Tailwind is available and used in the local UI primitives.
- Keep customer ordering and owner workflows clear on narrow screens. Existing styles use max-width breakpoints around 1120/960/900/700/600/400/370px; follow the nearest relevant rules rather than adding conflicting breakpoint systems. Ensure touch targets, readable text, no horizontal overflow, and account for safe-area insets on mobile.
- Use semantic controls, visible focus states, and status announcements for asynchronous/live updates. Respect `prefers-reduced-motion` for animation. Keep customer-facing screens phone-first without making desktop owner workflows regress.

## API, database and security rules

- `server/src/app.js` mounts `/api/auth`, `/api/businesses`, `/api/businesses/:businessId/menu`, `/tables`, `/orders`, `/api/public`, and the Razorpay webhook. `GET /api/health` is the health endpoint.
- Owner routes require `requireAuth`; business services must continue to verify ownership. Public order tracking uses a tracking token sent in `X-Order-Tracking-Token`; do not expose it in API responses or logs. Socket.IO business rooms require an authenticated owner, and order rooms require the tracking token.
- Keep Zod validation, object-ID checks, allowed-origin checks for browser writes, rate limiting, Helmet, and normalized errors in place. Do not put server credentials in client code or log them.
- MongoDB persistence is defined by Mongoose models and indexes. Preserve owner/business relationships, unique indexes, order sequence/status semantics, and server-calculated order totals. Coordinate schema changes with existing data and a migration/backward-compatibility plan; never perform destructive production database changes as an incidental implementation step.
- Passwords are bcrypt-hashed. Owner sessions are JWTs in the HTTP-only `taptray_session` cookie; production cookies are secure and use `SameSite=None`. Payment verification/webhooks use server-side Razorpay secrets and signature checks.

## Environment and deployment

- `server/src/config/env.js` is the source of truth. It loads `server/.env` first, then the repository-root `.env`. `MONGO_URI` is required; `JWT_SECRET` must be at least 32 characters. Other server variables are `NODE_ENV`, `PORT`, `FRONTEND_URL`, `CORS_ORIGINS`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `WEB_PUSH_PUBLIC_KEY`, `WEB_PUSH_PRIVATE_KEY`, and `WEB_PUSH_SUBJECT`.
- Client variables are `VITE_API_BASE_URL` and `VITE_SOCKET_URL`. Vite development proxy settings use `VITE_DEV_API_PROXY_TARGET` or `API_PORT` (default API port 4000). Anything prefixed `VITE_` is public in the browser bundle: never place secrets there.
- `.env` and `.env.*` are ignored by Git (with `.env.example` exceptions), but no `.env.example` files are present in this checkout; do not assume the README's referenced samples exist. Never read, copy into documentation, or commit local `.env` values.
- The Vercel config is for the client SPA only. The documented production shape is a separately hosted Node API plus an HTTPS frontend with `/api` and `/socket.io` routed to that API. No Cloudflare Workers or backend deployment configuration is checked in; do not describe one as already supported/configured.

## Commands and Git

- Install workspaces from the repository root: `npm install`.
- Run API and frontend together: `npm run dev`; separately use `npm run dev:api` or `npm run dev:web`.
- Build the frontend: `npm run build` (equivalent to `npm run build --workspace=client`). Preview it with `npm run preview --workspace=client`. Start the API with `npm start`.
- No test or lint command is defined in the package manifests, and no test files were found. Do not claim tests ran unless a suitable verification is added and executed.
- Keep `.env`, dependencies and generated `dist/` output out of commits per `.gitignore`. No commit-message convention is configured. Preserve existing changes; do not reset, commit, push, or change branches unless asked.

## Changes requiring explicit permission

Do not silently change product scope or branding, payment provider/fees/merchant settlement, authentication or origin protections, public order/tracking privacy, required environment-variable names, deployment targets, or persistent data/status semantics. Ask before removing major customer or owner flows, changing payment settlement behavior, weakening a security boundary, or making destructive data changes.
