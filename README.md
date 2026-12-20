<!--
  BloodBridge — Server
  API documentation and architecture overview.
-->

<div align="center">

# 🩸 BloodBridge API
### The engine behind a community-powered blood donation platform.

A REST API built with **Node.js, Express, TypeScript, and MongoDB** to support authentication, donation workflows, role-based access, funding, and donation information assistance.

<br />

[🌐 Live Application](https://bloodbridge-client-ebon.vercel.app/) · [⚙️ API](https://bloodbridge-server-sfgo.onrender.com) · [🖥️ Frontend Repository](https://github.com/sajidraian/bloodbridge-client) · [🔧 Backend Repository](https://github.com/sajidraian/bloodbridge-server)

<br />

![Node.js](https://img.shields.io/badge/Node.js-Runtime-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-API-000000?logo=express&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-Typed-3178C6?logo=typescript&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Database-47A248?logo=mongodb&logoColor=white)
![Stripe](https://img.shields.io/badge/Stripe-Test_Mode-635BFF?logo=stripe&logoColor=white)

</div>

---

## 📌 Project overview

BloodBridge API powers a blood-donation platform where users can discover donation requests, coordinate donor responses, and track request progress. The API also provides role-aware management features, funding workflows through Stripe Checkout test mode, and an optional Gemini-powered educational assistant.

The codebase uses **Express + TypeScript** with MongoDB for persistence and JWT-based authentication.

## 🌐 Service status & links

| Resource | URL |
| --- | --- |
| ⚙️ API root | [bloodbridge-server-sfgo.onrender.com](https://bloodbridge-server-sfgo.onrender.com) |
| ❤️ Health check | [ /api/health ](https://bloodbridge-server-sfgo.onrender.com/api/health) |
| 🌐 Frontend | [bloodbridge-client-ebon.vercel.app](https://bloodbridge-client-ebon.vercel.app/) |
| 💻 Backend source | [GitHub repository](https://github.com/sajidraian/bloodbridge-server) |
| 🖥️ Frontend source | [GitHub repository](https://github.com/sajidraian/bloodbridge-client) |

## 🧩 Core capabilities

- 🔐 **Authentication & authorization** — JWT-protected endpoints and role-aware access.
- 🩸 **Donation management** — create, view, accept, update, and manage donation requests.
- 👥 **Role-based workflows** — donor, volunteer, and administrator permissions.
- 🔎 **Request discovery** — public access to pending donation requests.
- 📋 **Status lifecycle** — track requests through pending, in-progress, completed, or canceled states.
- 💳 **Funding workflow** — Stripe Checkout sessions and signed webhook handling in test mode.
- 🤖 **AI-assisted information** — Google Gemini integration with a built-in educational fallback.
- ❤️ **Health endpoints** — lightweight API availability checks.

## 🏗️ Architecture at a glance

```mermaid
flowchart TD
    UI[Next.js Client] -->|HTTPS / REST| API[Express + TypeScript API]
    API --> AUTH[JWT Authentication & Role Checks]
    API --> DB[(MongoDB)]
    API --> PAY[Stripe Checkout]
    PAY -->|Signed webhook| API
    API --> AI[Gemini / Built-in fallback]
```

## 🔐 Roles & donation permissions

| Action | Public | Donor | Volunteer | Admin |
| --- |:---:|:---:|:---:|:---:|
| Browse pending requests | ✅ | ✅ | ✅ | ✅ |
| Create a donation request | — | ✅ | — | — |
| View all managed requests | — | — | ✅ | ✅ |
| Accept a pending request | — | ✅ | — | — |
| Edit/delete eligible pending requests | — | Own only | — | ✅ |
| Update in-progress request status | — | Own request | ✅ | ✅ |
| Assigned donor marks request done | — | ✅ | — | — |

**Status lifecycle:** `pending` → `inprogress` → `done` / `canceled`

Access is enforced by protected routes and controller-level checks. The API also checks the current user record when authenticating requests, so authorization is not based only on a role value stored in an old token.

## 📡 Donation API reference

Base path: `/api/donations`

| Method | Endpoint | Access |
| --- | --- | --- |
| `GET` | `/` | 🌍 Public — pending requests |
| `GET` | `/manage/all` | 🛡️ Admin, Volunteer |
| `POST` | `/` | 👤 Authenticated donor |
| `GET` | `/my` | 🔐 Authenticated user |
| `GET` | `/:id` | 🔐 Authenticated; visibility is relationship/role-dependent |
| `PATCH` | `/:id/accept` | 🩸 Authenticated donor |
| `PATCH` | `/:id/status` | 🔐 Authenticated; controller checks role and relationship |
| `PATCH` | `/:id` | 🛡️ Admin or donor; ownership and pending status are enforced |
| `DELETE` | `/:id` | 🛡️ Admin or donor; ownership and pending status are enforced |

### Request statuses

| Status | Meaning |
| --- | --- |
| `pending` | Waiting for a donor |
| `inprogress` | A donor has accepted the request |
| `done` | Donation request marked completed |
| `canceled` | Request canceled |

Only in-progress requests can be marked done or canceled. Request creators can update their own in-progress requests; the assigned donor can mark the request done; admins and volunteers can manage in-progress request status.

## 💳 Funding API & Stripe test mode

| Method | Endpoint | Access |
| --- | --- | --- |
| `GET` | `/api/funding` | 🔐 Authenticated |
| `GET` | `/api/funding/mine` | 🔐 Authenticated |
| `POST` | `/api/funding/checkout` | 🔐 Authenticated |
| `GET` | `/api/funding/success` | Stripe return / session verification |
| `GET` | `/api/funding/cancel` | Stripe cancel return |
| `POST` | `/api/funding/webhook` | Stripe signature verification |

The funding integration is configured for **Stripe TEST MODE**:

- Creates a Stripe Checkout Session from the backend.
- Verifies completed checkout sessions with Stripe and checks payment details against the pending funding record.
- Handles `checkout.session.completed` through a signed webhook.
- Keeps secret credentials on the server.

### Test configuration

Use Stripe test credentials only:

- `STRIPE_SECRET_KEY` — must be a test-mode key (starts with `sk_test_`).
- `STRIPE_WEBHOOK_SECRET` — signing secret for the webhook endpoint.
- Configure the webhook destination as `/api/funding/webhook` and subscribe to `checkout.session.completed`.

Do not enable live payments or treat this sandbox integration as production payment processing. Payment availability and supported currencies depend on Stripe account eligibility and configuration.

## 🤖 AI information assistant

When `GEMINI_API_KEY` is configured, the chatbot uses Google Gemini. If the key is missing or the service is unavailable, the API can return built-in blood-donation educational guidance instead.

> The assistant provides general educational information and is not a substitute for professional medical advice.

## ⚙️ Tech stack

| Layer | Technology |
| --- | --- |
| Runtime | Node.js |
| API framework | Express |
| Language | TypeScript |
| Database | MongoDB |
| Authentication | JSON Web Token |
| Payments | Stripe Checkout (test mode) |
| AI integration | Google Gemini (optional) |
| CI | GitHub Actions |

## 🏁 Getting started

### Prerequisites

- Node.js 22+
- npm
- MongoDB database
- Stripe test credentials (only if testing funding)
- Gemini API key (optional)

### 1. Clone the repository

```bash
git clone https://github.com/sajidraian/bloodbridge-server.git
cd bloodbridge-server
```

### 2. Install dependencies

```bash
npm ci
```

### 3. Configure environment variables

Copy `.env.example` to `.env` and provide the required values:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
FRONTEND_URL=http://localhost:3000
BACKEND_URL=http://localhost:5000

# Stripe TEST MODE only
STRIPE_SECRET_KEY=sk_test_your_test_secret
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret

# Optional Gemini assistant
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=your_model_name
```

Never commit real credentials. Keep `.env` out of source control.

### 4. Run in development

```bash
npm run dev
```

### 5. Build and run

```bash
npm run build
npm start
```

## 🩺 Health checks

- `GET /` — API welcome/status message.
- `GET /api/health` — health-check response.

## 🚦 CI & deployment

GitHub Actions is configured to run backend checks on repository updates. Check the [Actions tab](https://github.com/sajidraian/bloodbridge-server/actions) for the latest workflow result.

- **Backend:** [Render deployment](https://bloodbridge-server-sfgo.onrender.com)
- **Frontend:** [Vercel deployment](https://bloodbridge-client-ebon.vercel.app/)

Set environment variables in the hosting provider dashboard. Do not store production secrets in the repository.

For the deployed Render service, set `FRONTEND_URL=https://bloodbridge-client-ebon.vercel.app` (the exact deployed Vercel origin, without a trailing slash). If you intentionally serve the same backend from more than one frontend origin, provide comma-separated origins; Stripe success/cancel redirects use the first origin as the canonical frontend. Keep `BACKEND_URL` set to the Render service URL.

## 🔗 Related repository

👉 [BloodBridge Client — Next.js Frontend](https://github.com/sajidraian/bloodbridge-client)

---

<div align="center">

### 🩸 BloodBridge API
**Reliable workflows for a more connected blood-donation community.**

</div>


## 📦 npm packages

The following packages are declared in the current `package.json`. This list reflects the repository manifest, not a claim that every package is used by every route.

**Dependencies**

| Package | Purpose |
| --- | --- |
| `express` | HTTP API framework |
| `mongoose` | MongoDB object modelling |
| `jsonwebtoken` | JWT creation and verification |
| `bcryptjs` | Password hashing |
| `cors` | Cross-origin request configuration |
| `cookie-parser` | Cookie parsing middleware |
| `dotenv` | Environment variable loading |
| `sslcommerz-lts` | Declared payment-related dependency; current documented checkout flow uses Stripe |

**Development dependencies**

| Package | Purpose |
| --- | --- |
| `typescript` | TypeScript compiler |
| `ts-node-dev` | Development server with TypeScript restart support |
| `@types/bcryptjs`, `@types/cookie-parser`, `@types/cors`, `@types/express`, `@types/jsonwebtoken`, `@types/node` | TypeScript type definitions |

**Available npm scripts:** `npm run dev`, `npm run build`, and `npm start`.

> Dependency maintenance note: `sslcommerz-lts` remains declared in the current manifest, while the implemented and documented funding workflow is Stripe Checkout test mode. Review and remove the unused dependency only together with a verified lockfile update.

## 🧾 Assignment submission checklist

This checklist describes repository evidence; it does not replace a final live-site test on the examiner's device.

- [x] Project name, purpose, live frontend URL, and key backend features documented.
- [x] Frontend and backend repository links documented.
- [x] Declared npm dependencies and development dependencies listed above.
- [x] API routes, role permissions, environment variables, and local setup documented.
- [x] MongoDB, JWT, Stripe, and optional Gemini configuration documented without publishing real credentials.
- [ ] Before submission, manually verify production CORS, health/API responses, private-route reload/session persistence, and every role-specific workflow against the assignment PDF.
