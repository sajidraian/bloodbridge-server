# BloodBridge Server

Express + TypeScript + MongoDB API for the BloodBridge blood-donation platform.

## Requirements

- Node.js 22+
- MongoDB database
- Stripe test-mode credentials for sandbox checkout
- Google Gemini API key for the AI chatbot (optional)

## Setup

1. Copy `.env.example` to `.env`.
2. Set your MongoDB URI, a strong JWT secret, frontend/backend URLs, and optional Gemini configuration.
3. For payment testing only, configure Stripe TEST MODE values for `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`. Never commit real credentials.
4. Install dependencies: `npm ci`.
5. Run locally: `npm run dev`.
6. Create a production build with `npm run build`; start it with `npm start`.

## Environment variables

- `PORT`: API port (default 5000).
- `MONGODB_URI`: MongoDB connection string.
- `JWT_SECRET`: long, random secret used to sign and verify login tokens.
- `FRONTEND_URL`: frontend origin used for payment return redirects.
- `BACKEND_URL`: API origin used to construct Stripe callback URLs.
- `STRIPE_SECRET_KEY`: Stripe TEST MODE secret key (must begin with `sk_test_`).
- `STRIPE_WEBHOOK_SECRET`: signing secret for the Stripe webhook endpoint.
- `GEMINI_API_KEY`: optional Google Gemini API key for the AI chatbot.
- `GEMINI_MODEL`: optional Gemini model override.

## Donation API overview

| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/donations` | Public pending requests |
| GET | `/api/donations/manage/all` | Admin and volunteer |
| POST | `/api/donations` | Authenticated donor |
| GET | `/api/donations/my` | Authenticated user; returns their requests |
| GET | `/api/donations/:id` | Authenticated; visibility depends on role and relationship |
| PATCH | `/api/donations/:id/accept` | Authenticated donor |
| PATCH | `/api/donations/:id/status` | Authenticated; permission depends on role and relationship |
| PATCH | `/api/donations/:id` | Admin or donor; controller enforces ownership and pending status |
| DELETE | `/api/donations/:id` | Admin or donor; controller enforces ownership and pending status |

Donation statuses are `pending`, `inprogress`, `done`, and `canceled`. Only in-progress requests can be marked done or canceled. Admins and volunteers can update status; request creators can update their own in-progress requests; the assigned donor can mark a request done.

## Stripe test-mode funding

This project is configured for sandbox/testing only. The backend creates a Stripe Checkout Session, then verifies a completed checkout by retrieving the session from Stripe and checking its payment status, currency, amount, and pending funding record. The webhook endpoint also handles `checkout.session.completed` with signature verification.

1. Use Stripe TEST MODE credentials only.
2. Set `BACKEND_URL` and `FRONTEND_URL` to the deployed API and frontend origins.
3. Configure the Stripe webhook destination as `/api/funding/webhook` and subscribe to `checkout.session.completed`.
4. Test successful, canceled, and failed checkout flows in test mode.
5. Do not enable live payments or treat this assignment sandbox integration as production payment processing. Payment availability and supported presentment currencies depend on Stripe account eligibility and configuration.

Never commit secrets or expose payment credentials in frontend environment variables.

## Funding API

- `GET /api/funding`: authenticated funding history.
- `GET /api/funding/mine`: authenticated user's funding history.
- `POST /api/funding/checkout`: create a test-mode checkout session (authenticated).
- `GET /api/funding/success`: verify the returned checkout session.
- `GET /api/funding/cancel`: payment-cancel return route.
- `POST /api/funding/webhook`: Stripe signed webhook endpoint.

## AI assistant

The chatbot uses Google Gemini when `GEMINI_API_KEY` is configured. If the key is absent or Gemini is unavailable, the API returns built-in blood-donation educational guidance. The assistant is not a substitute for professional medical advice.

## API health

- `GET /`
- `GET /api/health`

## Deployment

- Backend API: https://bloodbridge-server-sfgo.onrender.com
- Frontend: https://bloodbridge-client-ebon.vercel.app/

Set production environment variables in the hosting provider dashboard. Do not store secrets in source control.

## CI

GitHub Actions runs `npm ci` and `npm run build` on pushes and pull requests to `main`.
