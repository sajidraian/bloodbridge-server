# BloodBridge Server

Express + TypeScript + MongoDB API for the BloodBridge blood-donation platform.

## Requirements
- Node.js 22+
- MongoDB database
- SSLCommerz merchant credentials for online funding (sandbox for testing)

## Setup
1. Copy `.env.example` to `.env`.
2. Fill in MongoDB, JWT, frontend/backend URLs and SSLCommerz credentials.
3. Install dependencies: `npm ci`.
4. Run locally: `npm run dev`.
5. Create a production build: `npm run build`; start with `npm start`.

## Environment variables
- `PORT`: API port (default 5000).
- `MONGODB_URI`: MongoDB connection string.
- `JWT_SECRET`: long, random secret used to sign and verify login tokens.
- `FRONTEND_URL`: public frontend origin used by payment return redirects.
- `BACKEND_URL`: public API origin used for SSLCommerz callback URLs. It must be reachable by SSLCommerz over HTTPS in production.
- `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`: merchant credentials.
- `SSLCOMMERZ_IS_LIVE`: `false` for sandbox, `true` only after live merchant activation.
- `OPENAI_API_KEY`: optional; without it, the blood-donation assistant uses its built-in educational knowledge base.
- `OPENAI_MODEL`: optional model override; defaults to `gpt-4o-mini`.

## SSLCommerz funding setup
1. Start with SSLCommerz sandbox credentials and keep `SSLCOMMERZ_IS_LIVE=false`.
2. Set `BACKEND_URL` to the deployed API URL and `FRONTEND_URL` to the deployed Next.js URL.
3. Allow the callback routes `/api/funding/success`, `/api/funding/fail`, `/api/funding/cancel`, and `/api/funding/ipn`.
4. Only a server-side SSLCommerz validation response with a matching transaction ID, amount and BDT currency is recorded as paid. A browser redirect by itself never confirms payment.
5. Test a successful sandbox payment and a failed/cancelled payment before switching to live credentials.

Never commit real credentials or put SSLCommerz secrets in frontend environment variables.

## API health
- `GET /`
- `GET /api/health`

## CI
GitHub Actions runs `npm ci` and `npm run build` on pushes and pull requests to `main`.
