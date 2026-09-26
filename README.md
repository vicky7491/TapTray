# TapTray

TapTray turns a table or food counter into a QR ordering point. Customers scan a code, browse the menu in their browser, and follow their order without creating an account. The business manages its profile, menu, tables, and orders from a responsive dashboard.

## Stack

- `client/`: React 19, Vite 8, React Router, Tailwind CSS 4, source-owned shadcn-style UI primitives, React Hook Form, Zod, Axios, Socket.IO client
- `server/`: Node.js, Express 5, MongoDB/Mongoose, JWT in an HTTP-only cookie, Socket.IO
- JavaScript throughout

## Run locally

1. Install Node.js 22.12 or newer and MongoDB, or prepare a MongoDB connection string.
2. Copy `server/.env.example` to `server/.env`. Set `MONGO_URI` and a random `JWT_SECRET` with at least 32 characters. Keep the file private.
3. Install dependencies from the repository root with `npm install`.
4. Start the API and web app with `npm run dev`.
5. Open `http://localhost:5173`.

The API listens on `http://localhost:4000`; its health check is `/api/health`. Vite proxies API and Socket.IO traffic locally. `client/.env.example` shows the optional API and socket origins for a separate deployment.

For production, provide the server variables in the server runtime, build the web app with `npm run build`, serve `client/dist` over HTTPS, route `/api` and `/socket.io` to the API, and configure SPA rewrites for `/q/*` and `/track/*`. Keep the app and API on the same site when possible so the customer menu can use its safe offline cache. Set `FRONTEND_URL` and `CORS_ORIGINS` to the exact trusted origins.

### Online payments and phone alerts

- Razorpay online checkout uses the TapTray platform's Razorpay Route account. Enable Route, create/onboard each shop as a linked account, and set that shop's `acc_…` linked account ID in its business profile. Online orders are INR-only and route the full order total to that shop. Configure Razorpay test keys first; never put the Key Secret in the client.
- Set the Razorpay webhook URL to `https://<your-api-host>/api/payments/razorpay/webhook` and subscribe to `payment.captured` and `payment.failed`. Put the webhook secret in `RAZORPAY_WEBHOOK_SECRET`.
- Generate VAPID keys with `npx web-push generate-vapid-keys --json` and set both `WEB_PUSH_PUBLIC_KEY` and `WEB_PUSH_PRIVATE_KEY` in the server environment. Use a real `mailto:` contact in `WEB_PUSH_SUBJECT`. Customers must tap “Notify me when it’s ready” and allow browser notifications. Production push requires HTTPS; iOS customers must add the site to their Home Screen.

## MVP flows included

- Owner signup and login with an HTTP-only session cookie
- Create and edit business profiles, public slugs, theme color, logo URL, and cover image URL
- Add, edit, and remove menu categories and products; toggle product availability
- Create table or no-table counter ordering points with human-readable public codes
- Preview, download, print, disable, re-enable, and regenerate QR codes
- Customer menu, category browsing, search, cart, cash/UPI-at-counter checkout, Razorpay online checkout, and private order tracking
- Sequential pickup tokens, verified counter payment status, and Web Push ready alerts
- Owner order board with live new-order and status updates
- Installable customer PWA with an offline shell and network-first cache for public menus only

Images use public HTTP(S) URLs for this MVP; there is no file-storage provider configured. Staff accounts, analytics, subscriptions, and PDF QR downloads are not part of this first build.

## API map

Owner APIs require the session cookie. All private business operations verify both the authenticated owner and the business ID.

- `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET /api/businesses`, `POST /api/businesses`, `GET /api/businesses/:businessId`, `PATCH /api/businesses/:businessId`
- `GET /api/businesses/:businessId/menu`
- `POST /api/businesses/:businessId/menu/categories`; `PATCH` and `DELETE /categories/:categoryId`
- `POST /api/businesses/:businessId/menu/products`; `PATCH` and `DELETE /products/:productId`
- `GET` and `POST /api/businesses/:businessId/tables`; `PATCH`, `DELETE`, and `POST /:tableId/regenerate-qr`
- `GET /api/businesses/:businessId/orders`; `PATCH /:orderId/status`
- `GET /api/public/business/:slug/:code` and `POST /api/public/business/:slug/:code/orders`
- `GET /api/public/orders/:publicId` with the tracking token in `X-Order-Tracking-Token`

The customer tracking token stays in the URL fragment and is sent in a request header, so it does not appear in server request logs. Public responses omit owner and staff records. Order totals and availability are recalculated by the API at checkout.

Socket.IO events are scoped to an owned business room or an order room protected by its tracking token. Browser writes must include an allowed `Origin`; server secrets and MongoDB URIs are read from environment variables.
