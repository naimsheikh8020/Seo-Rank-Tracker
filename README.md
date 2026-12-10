# SEO Rank Tracker

SEO Rank Tracker is a full-stack web app for auditing websites, reviewing SEO reports, and tracking Google keyword rankings over time. It includes account authentication, a dashboard and analysis history, and optional Pro subscriptions through SSLCommerz.

## Screenshots

<p align="center">
  <img src="./Client/src/assets/Home%20page.png" alt="SEO Rank Tracker home page" width="80%">
</p>

| How it works | SEO report details |
| --- | --- |
| <img src="./Client/src/assets/How%20it%20works%20.png" alt="How SEO analysis works" width="100%"> | <img src="./Client/src/assets/analysis%20Details.png" alt="SEO analysis details" width="100%"> |

| Dashboard | Keyword rank tracker |
| --- | --- |
| <img src="./Client/src/assets/Dashboard.png" alt="User dashboard" width="100%"> | <img src="./Client/src/assets/key%20word%20Rank%20tracker.png" alt="Keyword rank tracker" width="100%"> |

| Analysis history | Pricing |
| --- | --- |
| <img src="./Client/src/assets/Analysis%20History%20.png" alt="Analysis history" width="100%"> | <img src="./Client/src/assets/Price.png" alt="Subscription pricing" width="100%"> |

## Features

- Analyze a website and generate a detailed SEO report with scores, detected issues, and recommendations.
- Browse and manage previous analyses.
- Track keywords, view ranking history and competitor results, and refresh a tracked keyword.
- Use a dashboard to review account activity.
- Register, sign in, reset passwords, and maintain a session using HTTP-only cookies, refresh tokens, and CSRF protection.
- Choose Free or Pro plans and initiate subscription payments through SSLCommerz.
- Switch between light and dark themes.

## Technology

- **Client:** React 19, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Zustand.
- **Server:** Node.js, Express 5, MongoDB/Mongoose, JWT, cookie-based authentication.
- **SEO services:** Browserbase-hosted browser sessions and Google Gemini.
- **Email:** Resend.
- **Payments:** SSLCommerz.

## Requirements

- Node.js 20.19+ or 22.12+ and npm.
- MongoDB 4.0+ configured as a replica set (or MongoDB 4.2+ sharded cluster). Payment fulfillment uses database transactions; MongoDB Atlas is a convenient option.
- API credentials for the external features you want to use. See [Environment variables](#environment-variables).

## Run locally

The client and server are separate npm projects. Run each in its own terminal.

### 1. Configure the server

```powershell
cd server
npm ci
```

Create `server/.env` using the [server configuration](#server-configuration) below. At a minimum, configure `MONGODB_URI`, `JWT_ACCESS_SECRET`, `CSRF_SECRET`, and `FRONTEND_URL`. Add provider keys to enable SEO analysis, rank tracking, password-reset email, or payments.

### 2. Configure and run the client

In another terminal:

```powershell
cd Client
npm ci
```

Create `Client/.env`:

```dotenv
VITE_API_URL=http://localhost:5000
```

Start Vite:

```powershell
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

### 3. Start the server

In the server terminal:

```powershell
npm run dev
```

The API listens on port `5000` by default. Check that it is running by opening `http://localhost:5000/`; it should return a JSON response with `"success": true`.

For a non-development server process, use:

```powershell
npm start
```

## Environment variables

Keep credentials in local `.env` files or your hosting provider's secret manager. Do not commit real API keys, database credentials, signing secrets, or payment passwords. Both project `.gitignore` files exclude `.env` files.

### Client configuration

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_URL` | Yes | Backend origin or API base URL. Set to `http://localhost:5000` for local development. The client adds `/api` unless the value already ends with `/api`. |

Example `Client/.env`:

```dotenv
VITE_API_URL=http://localhost:5000
```

### Server configuration

Create `server/.env`. The values below are examples/placeholders, not production credentials.

```dotenv
# Required for database-backed API startup
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/seo_rank_tracker?replicaSet=rs0
FRONTEND_URL=http://localhost:5173

# Required for authentication and CSRF protection
JWT_ACCESS_SECRET=replace-with-a-long-random-secret
CSRF_SECRET=replace-with-a-different-long-random-secret

# SEO analysis and keyword rank tracking
BROWSERBASE_API_KEY=your-browserbase-api-key
GEMINI_API_KEY=your-google-gemini-api-key

# Password reset email
RESEND_API_KEY=your-resend-api-key
EMAIL_FROM=SEO Rank Tracker <no-reply@your-verified-domain.example>

# SSLCommerz payments (optional; use sandbox credentials during development)
SSLCOMMERZ_STORE_ID=your-store-id
SSLCOMMERZ_STORE_PASSWD=your-store-password
SSLCOMMERZ_IS_LIVE=false
BACKEND_URL=http://localhost:5000

# Optional authentication settings
NODE_ENV=development
JWT_ACCESS_EXPIRES_IN=15m
REFRESH_TOKEN_EXPIRES_DAYS=7
ACCESS_TOKEN_COOKIE_MAX_AGE=900000

# Optional rank-tracking localization/proxy settings
GOOGLE_GL=us
GOOGLE_HL=en
BROWSERBASE_PROXIES_ENABLED=false
# BROWSERBASE_PROXY_COUNTRY=us
```

#### Variable details

| Variable | Required | Purpose / default |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB connection string. Use a replica-set or sharded deployment; payment setup checks for transaction support when the server starts. |
| `JWT_ACCESS_SECRET` | Yes for authentication | Signs short-lived access tokens. Use a strong, private value. |
| `CSRF_SECRET` | Yes for protected browser requests | Signs CSRF tokens. Use a different strong, private value from `JWT_ACCESS_SECRET`. |
| `FRONTEND_URL` | Yes for browser requests | Exact client origin used for CORS, origin checks, and cookie behavior, e.g. `http://localhost:5173`. In production, set this to the deployed HTTPS client origin. |
| `PORT` | No | HTTP server port; defaults to `5000`. |
| `NODE_ENV` | No | Set to `production` in production to enable production cookie/error behavior. |
| `JWT_ACCESS_EXPIRES_IN` | No | JWT access-token lifetime; defaults to `15m`. |
| `REFRESH_TOKEN_EXPIRES_DAYS` | No | Refresh-token lifetime in days; defaults to `7`. |
| `ACCESS_TOKEN_COOKIE_MAX_AGE` | No | Access-cookie lifetime in milliseconds; defaults to `900000` (15 minutes). |
| `BROWSERBASE_API_KEY` | For analysis and rank tracking | Browserbase API key used to create remote browser sessions. |
| `GEMINI_API_KEY` | For AI SEO analysis | Google Gemini API key used by the SEO analysis service. |
| `GOOGLE_GL` | No | Google search country/region code for rank checks. If omitted, the server derives a country from the target domain when possible; otherwise it uses `us`. |
| `GOOGLE_HL` | No | Google search interface language; defaults to `en`. |
| `BROWSERBASE_PROXIES_ENABLED` | No | Set to `true` to enable Browserbase proxies for rank checks; otherwise proxies are disabled. |
| `BROWSERBASE_PROXY_COUNTRY` | No | Optional Browserbase proxy region, used only when proxies are enabled. |
| `RESEND_API_KEY` | For password-reset email | Resend API key. |
| `EMAIL_FROM` | For password-reset email | Sender address configured and verified with Resend. |
| `SSLCOMMERZ_STORE_ID` | For payments | SSLCommerz store ID. |
| `SSLCOMMERZ_STORE_PASSWD` | For payments | SSLCommerz store password. |
| `SSLCOMMERZ_IS_LIVE` | For payments | Set to `true` for the live gateway; any other value uses SSLCommerz sandbox. |
| `BACKEND_URL` | For payment callbacks | Public backend base URL used for gateway callbacks; defaults to `http://localhost:5000`. Set it to the deployed backend URL outside local development. |

Generate a random secret locally with Node.js (run once per secret):

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

For local MongoDB Community, the URI above assumes a replica set named `rs0`. Start MongoDB with replica-set mode enabled, then initialize the set once:

```powershell
mongod --replSet rs0 --dbpath C:\data\db
```

In a second terminal:

```powershell
mongosh --eval "rs.initiate()"
```

Create `C:\data\db` first if it does not exist. Alternatively, use a MongoDB Atlas replica-set URI. A standalone MongoDB server does not support the transactions required by payment fulfillment and the server's payment infrastructure check.

## Available commands

### Client (`Client/`)

| Command | Description |
| --- | --- |
| `npm run dev` | Run the Vite development server. |
| `npm run build` | Type-check and create the production client bundle in `Client/dist/`. |
| `npm run preview` | Preview the production bundle locally. |
| `npm run lint` | Run ESLint. |

### Server (`server/`)

| Command | Description |
| --- | --- |
| `npm run dev` | Run the API with Nodemon. |
| `npm start` | Run the API with Node.js. |
| `npm test` | Run the server's Node.js test suite. |
| `npm run build` | Run a Node.js syntax check on `server.js`. |

Example validation:

```powershell
# From Client/
npm run lint
npm run build

# From server/
npm test
npm run build
```

## API overview

The server mounts its API under `/api`:

| Prefix | Purpose |
| --- | --- |
| `/api/auth` | CSRF token, registration, login, logout, session refresh, current user, and password reset. |
| `/api/analysis` | Create, list, retrieve, and delete SEO analyses. |
| `/api/rank` | Add/list/retrieve tracked keywords, refresh rankings, toggle tracking, and delete a tracked keyword. |
| `/api/dashboard` | Dashboard data. |
| `/api/payment` | Start payments, retrieve payment history, and receive SSLCommerz callbacks. |

Most account-specific API operations require authentication. The client uses credentialed requests and the server applies CSRF protection to relevant state-changing requests.

## Project layout

```text
Client/
  src/
    api/          Client API functions
    assets/       UI screenshots and frontend assets
    components/   Shared and feature-specific UI
    context/      React context providers
    hooks/        React Query and feature hooks
    lib/          Axios client and shared utilities
    pages/        Application routes/pages
    stores/       Client state stores
    types/        TypeScript types
server/
  config/         Database configuration
  controllers/    HTTP request handlers
  cron/           Scheduled rank and payment jobs
  middleware/     Authentication, CSRF, validation, and error handling
  models/         Mongoose models
  routes/         Express route definitions
  scripts/        Payment maintenance scripts
  services/       Analysis, auth, payment, and rank-tracking logic
  test/           Node.js tests
```

## Deployment notes

- Deploy the client and server as separate services, and set `VITE_API_URL` to the public backend origin (or its `/api` URL) before building the client.
- Set the server's `FRONTEND_URL` to the exact public client origin and `BACKEND_URL` to the public server origin.
- Use HTTPS for deployed client and server so cross-site authentication cookies work in production.
- Configure MongoDB with transaction support and allow the server to connect to it.
- Set provider credentials through the hosting platform's environment/secrets settings. Keep `SSLCOMMERZ_IS_LIVE=false` until live payment processing is intentionally enabled.
- The rank-tracking job runs daily at 6:00 AM Asia/Dhaka. Payment reconciliation and subscription jobs are also scheduled by the server.
