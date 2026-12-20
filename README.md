# BloodBridge Server

Express + TypeScript + MongoDB API for the BloodBridge blood-donation platform.

## Requirements
- Node.js 22+
- MongoDB database
- Stripe test-mode credentials for sandbox checkout
- Google Gemini API key for the AI chatbot (optional)

## Setup
1. Copy `.env.example` to `.env`.
2. Set your MongoDB URI, a strong JWT secret, frontend/backend URLs, and the optional Gemini key.
3. For payment testing only, configure Stripe TEST MODE values for `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`. Never commit real credentials.
4. Install dependencies: `npm ci`.
5. Run locally: `npm run dev`.
6. Create a production build: `npm run build`; start with `npm start`.

## Environment variables
- `PORT`: API port (default 5000).
- `MONGODB_URI`: MongoDB connection string.
- `JWT_SECRET`: long, random secret used to sign and verify login tokens.
- `FRONTEND_URL`: deployed frontend origin used for payment return redirects.
- `BACKEND_URL`: deployed API origin used to construct Stripe callback URLs.
- `STRIPE_SECRET_KEY`: Stripe TEST MODE secret key (must begin with `sk_test_` in this implementation).
- `STRIPE_WEBHOOK_SECRET`: signing secret for the Stripe webhook endpoint.
- `GEMINI_API_KEY`: optional Google Gemini API key for the AI chatbot.
- `GEMINI_MODEL`: optional Gemini model override.

## Stripe test-mode funding
This project is configured for sandbox/testing only. The backend creates a Checkout Session, then confirms a completed checkout by retrieving the session from Stripe and checking its payment status, currency, amount, and pending funding record. The webhook endpoint also handles `checkout.session.completed` with signature verification.

1. Use Stripe TEST MODE credentials only.
2. Set `BACKEND_URL` and `FRONTEND_URL` to the deployed API and frontend origins.
3. Configure the Stripe webhook destination as `/api/funding/webhook` and subscribe only to `checkout.session.completed`.
4. Test successful, cancelled, and failed checkout flows in test mode.
5. Do not enable live payments or treat this assignment sandbox integration as production payment processing. Payment availability and supported presentment currencies depend on Stripe account eligibility and configuration.

Never commit secrets or expose payment credentials in frontend environment variables.

## Funding API
- `GET /api/funding`: public funding history.
- `GET /api/funding/mine`: authenticated user's funding history.
- `POST /api/funding/checkout`: create a test-mode checkout session.
- `GET /api/funding/success`: verify the returned checkout session.
- `GET /api/funding/cancel`: cancel return route.
- `POST /api/funding/webhook`: Stripe signed webhook endpoint.

## API health
- `GET /`
- `GET /api/health`

## CI
GitHub Actions runs `npm ci` and `npm run build` on pushes and pull requests to `main`.
