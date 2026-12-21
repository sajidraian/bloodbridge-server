<div align="center">

# 🩸 BloodBridge API
### The backend service for a community-powered blood-donation platform.

A REST API built with **Node.js, Express, TypeScript, and MongoDB**. It provides authentication, donor profiles and discovery, donation-request workflows, role-based administration, ImgBB avatar uploads, funding, analytics, contact-message storage, and an optional Gemini-powered information assistant.

[🌐 Live Application](https://bloodbridge-client-ebon.vercel.app/) · [⚙️ API](https://bloodbridge-server-sfgo.onrender.com) · [🖥️ Frontend Repository](https://github.com/sajidraian/bloodbridge-client) · [🔧 Backend Repository](https://github.com/sajidraian/bloodbridge-server)

![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-5.x-000000?logo=express&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)
![Stripe](https://img.shields.io/badge/Stripe-Test_Mode-635BFF?logo=stripe&logoColor=white)

</div>

---

## Contents

- [Overview and live services](#-overview-and-live-services)
- [Complete feature set](#-complete-feature-set)
- [Architecture](#-architecture)
- [Technology stack](#-technology-stack)
- [Roles and authorization](#-roles-and-authorization)
- [Environment variables](#-environment-variables)
- [Local setup](#-local-setup)
- [API reference](#-api-reference)
- [Donation lifecycle and permissions](#-donation-lifecycle-and-permissions)
- [Donation analytics](#-donation-analytics)
- [ImgBB avatar uploads](#-imgbb-avatar-uploads)
- [Funding and Stripe test mode](#-funding-and-stripe-test-mode)
- [Gemini information assistant](#-gemini-information-assistant)
- [Contact messages](#-contact-messages)
- [Data models](#-data-models)
- [Security notes](#-security-notes)
- [Demo and evaluation account safety](#-demo-and-evaluation-account-safety)
- [Health checks, CI, and deployment](#-health-checks-ci-and-deployment)

## 🌐 Overview and live services

BloodBridge API powers the BloodBridge frontend and manages application data through MongoDB. It exposes REST endpoints for donor registration and authentication, profile management, public donor search, donation requests, role-based user administration, funding, donation-request analytics, contact messages, and general blood-donation information.

| Resource | URL |
| --- | --- |
| API root | [bloodbridge-server-sfgo.onrender.com](https://bloodbridge-server-sfgo.onrender.com) |
| Health check | [GET /api/health](https://bloodbridge-server-sfgo.onrender.com/api/health) |
| Frontend | [bloodbridge-client-ebon.vercel.app](https://bloodbridge-client-ebon.vercel.app/) |
| Backend source | [GitHub repository](https://github.com/sajidraian/bloodbridge-server) |
| Frontend source | [GitHub repository](https://github.com/sajidraian/bloodbridge-client) |

> **Payment note:** Funding is deliberately restricted to Stripe test mode. This is not live payment processing.

## ✨ Complete feature set

### Authentication and accounts

- Donor registration with name, email, password confirmation, blood group, district, upazila, and required ImgBB-hosted avatar URL.
- Password hashing and comparison with bcryptjs.
- Email/password login and signed JWT issuance.
- JWT lifetime is seven days.
- Protected routes require a Bearer token.
- Authentication middleware reads the current user from MongoDB for each protected request and rejects accounts that are missing or blocked.
- The current role is loaded from the database on each authenticated request, preventing stale token role values from granting previous permissions.
- New public registrations receive the default donor role.

### Profiles and donor search

- Retrieve and update the authenticated user's profile.
- Editable fields: name, avatar, blood group, district, and upazila.
- ImgBB avatar upload for JPG, PNG, and WebP files up to 5 MB.
- Server-side validation of the declared MIME type, base64 data, file size, and binary file signature.
- Profile avatar URLs are required to use HTTPS and the ImgBB host.
- Public search filters by blood group, district, and upazila.
- Search returns active donor accounts only, requires at least one filter, and returns at most 100 records.
- Public search exposes only name, avatar, blood group, district, and upazila.

### Donation request management

- Create requests from active donor accounts.
- Publicly browse pending requests.
- Retrieve details with relationship- and role-based visibility.
- Accept another user's pending request as a donor.
- Retrieve the authenticated user's own requests.
- Admins and volunteers can retrieve all requests and filter by status.
- Update or delete eligible pending requests, with ownership and role checks.
- Update in-progress request status under the lifecycle permission rules.
- Store requester and assigned donor references and display-name/email snapshots.
- Mongoose timestamps record request creation and updates.

### Administration and dashboard statistics

- Admin user listing with optional active/blocked filters.
- Change supported account roles: donor, volunteer, and admin.
- Block and unblock user accounts.
- Prevent an administrator from changing their own role or account status through the admin endpoints.
- Prevent the last active administrator from being blocked or demoted.
- Dashboard totals for users, donors, volunteers, donation requests, request statuses, and paid funding.
- Admin-only daily, weekly, and monthly donation-request time-series data.

### Funding

- Create Stripe Checkout sessions for authenticated active users.
- Accept integer BDT amounts from ৳10 to ৳500,000.
- Store pending and paid funding records in MongoDB.
- Verify Checkout Session payment status, metadata, currency, amount, and stored transaction/session ID before marking a funding record paid.
- Verify signed Stripe webhook payloads for checkout.session.completed.
- Retrieve paid funding history and the current user's funding records.

### AI-assisted website and donation information

- Optional Google Gemini integration for BloodBridge usage guidance and general blood-donation information.
- Bangla and English built-in guidance fallback when Gemini is not configured or temporarily unavailable.
- Public assistant status endpoint and public question endpoint.
- Questions are limited to 1,000 characters; up to eight recent conversation messages can be supplied for contextual follow-ups.
- Chat requests are rate limited to 20 requests per client IP in a rolling 10-minute window.
- Gemini requests have a 25-second timeout and the API key remains server-side.
- System guidance prevents the assistant from claiming it can perform account actions or contact donors; it must not diagnose, decide personal eligibility, prescribe or change medication, or determine transfusion compatibility.

### Contact messages and health

- Validate contact form name, email, subject, and message.
- Enforce email format and field-length limits.
- Store accepted contact messages in MongoDB.
- Root and health endpoints for service availability checks.

## 🏗️ Architecture

~~~mermaid
flowchart TD
    Browser[Next.js Frontend] -->|HTTPS / REST / JSON| API[Express + TypeScript API]
    API --> Auth[JWT Authentication]
    API --> Roles[Role and Record-Level Authorization]
    API --> DB[(MongoDB via Mongoose)]
    API --> ImgBB[ImgBB Image Hosting]
    API --> Stripe[Stripe Checkout Test Mode]
    Stripe -->|Signed Webhook| API
    API --> Gemini[Google Gemini - Optional]
    API --> Fallback[Built-in Donation Knowledge Base]
    API --> Contact[MongoDB Contact Messages]
~~~

The frontend communicates with the backend through the REST API. Database access and all private integration credentials remain on the backend.

## 🧰 Technology stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| Runtime | Node.js 22 | Server runtime and native Fetch API |
| API framework | Express 5.x | HTTP routing and middleware |
| Language | TypeScript 5.x | Backend types and compilation |
| Database | MongoDB | Persistent application data |
| ODM | Mongoose 9.x | Schemas, validation, queries, and aggregation |
| Authentication | jsonwebtoken 9.x | Signed Bearer tokens |
| Password security | bcryptjs 3.x | Password hashing and verification |
| Configuration | dotenv 18.x | Local environment configuration |
| CORS | cors 2.x | Frontend-origin allow-list |
| Image hosting | ImgBB REST API | Profile avatar storage |
| Payments | Stripe Checkout REST API | Test-mode funding |
| Webhook security | Node.js crypto | HMAC SHA-256 signature verification |
| AI integration | Google Gemini REST API | Optional information assistant |
| CI | GitHub Actions | TypeScript production build |
| Hosting | Render | Backend deployment |
| Development server | ts-node-dev 2.x | Restart TypeScript server during development |
| Type definitions | @types packages | Express, Node.js, JWT, CORS, and bcryptjs type support |

### Additional declared dependencies

The package manifest also declares cookie-parser 1.4.7 and sslcommerz-lts 1.2.0. The current server middleware does not mount cookie-parser, and the current funding routes use Stripe Checkout test mode; the SSLCommerz helper/dependency is not wired into the active funding API. The active Stripe, ImgBB, and Gemini integrations use Node.js Fetch/FormData APIs. Private integration credentials are never sent to the browser.

## 👥 Roles and authorization

BloodBridge defines three account roles:

| Role | Main permissions |
| --- | --- |
| **donor** | Manage own profile, search donors, create requests, accept another donor's pending request, manage own eligible pending requests, and participate in permitted request status updates |
| **volunteer** | View general dashboard statistics, browse/manage all requests, and update permitted in-progress request statuses |
| **admin** | Staff request-management permissions, user/role/account management, general dashboard statistics, and donation trend analytics |

### Permission matrix

| Action | Public | Donor | Volunteer | Admin |
| --- |:---:|:---:|:---:|:---:|
| Browse pending requests | ✅ | ✅ | ✅ | ✅ |
| Search active donor profiles | ✅ | ✅ | ✅ | ✅ |
| Register an account | ✅ | — | — | — |
| Create a donation request | — | ✅ | — | — |
| Accept another user's pending request | — | ✅ | — | — |
| View all managed requests | — | — | ✅ | ✅ |
| Edit/delete eligible pending requests | — | Own only | — | ✅ |
| Mark in-progress request done | — | Requester or assigned donor | ✅ | ✅ |
| Cancel in-progress request | — | Requester | ✅ | ✅ |
| Manage user roles and account status | — | — | — | ✅ |
| Read general dashboard statistics | — | — | ✅ | ✅ |
| Read donation trend analytics | — | — | — | ✅ |

Route-level authorization is combined with controller-level ownership, status, and relationship checks. Public donor search returns limited fields. Eligible donors viewing a pending request do not receive the requester's private email or full address before accepting the request.

## 🔐 Environment variables

Copy **.env.example** to **.env** and supply your own values:

| Variable | Required | Purpose |
| --- | --- | --- |
| PORT | No | API port; defaults to 5000 |
| MONGODB_URI | Yes | MongoDB connection string |
| JWT_SECRET | Yes | Secret used to sign and verify JWTs |
| FRONTEND_URL | Browser deployment | Comma-separated allowed frontend origins |
| BACKEND_URL | Recommended | Public backend origin for payment return URLs |
| IMGBB_API_KEY | Avatar uploads | Private ImgBB API key |
| STRIPE_SECRET_KEY | Funding | Stripe test key; must start with sk_test_ |
| STRIPE_WEBHOOK_SECRET | Webhook verification | Stripe webhook signing secret |
| GEMINI_API_KEY | Optional | Enables Gemini-powered answers |
| GEMINI_MODEL | Optional | Gemini model identifier; code default is gemini-2.5-flash |

Example:

~~~env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>/<database>
JWT_SECRET=replace-with-a-long-random-secret
FRONTEND_URL=http://localhost:3000
BACKEND_URL=http://localhost:5000

# ImgBB avatar uploads - backend only
IMGBB_API_KEY=replace-with-your-imgbb-api-key

# Stripe TEST MODE only
STRIPE_SECRET_KEY=sk_test_replace_me
STRIPE_WEBHOOK_SECRET=whsec_replace_me

# Optional Gemini assistant
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
~~~

Never commit real environment files or credentials. Configure production values in Render's Environment settings. Do not prefix server secrets with NEXT_PUBLIC_.

### CORS configuration

- Set FRONTEND_URL to the exact deployed frontend origin, without a trailing slash.
- Multiple allowed origins can be comma-separated.
- Local development automatically allows http://localhost:3000 when NODE_ENV is not production.
- The first configured frontend origin is used as the canonical frontend for Stripe return redirects.

## 🏁 Local setup

### Prerequisites

- Node.js 22 or later
- npm
- MongoDB database
- ImgBB key for avatar upload testing
- Stripe test credentials only if testing funding
- Gemini API key only if testing live Gemini responses

### 1. Clone the repository

~~~bash
git clone https://github.com/sajidraian/bloodbridge-server.git
cd bloodbridge-server
~~~

### 2. Install dependencies

~~~bash
npm ci
~~~

### 3. Configure environment

Copy .env.example to .env and fill in the values for the services you want to use.

### 4. Run in development

~~~bash
npm run dev
~~~

The API listens on http://localhost:5000 by default.

### 5. Build and run

~~~bash
npm run build
npm start
~~~

## 📡 API reference

Deployed base URL: https://bloodbridge-server-sfgo.onrender.com

Unless an endpoint is explicitly marked public or Stripe callback/webhook, protected routes require:

~~~http
Authorization: Bearer <JWT>
Content-Type: application/json
~~~

Most JSON responses contain a success property, a message, and endpoint-specific data.

### Authentication — /api/auth

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | /register | Public | Register a donor account |
| POST | /login | Public | Verify credentials and issue JWT |
| GET | /me | Authenticated | Return the current user |

Registration body:

~~~json
{
  "name": "Example Donor",
  "email": "donor@example.com",
  "password": "your-password",
  "confirm_password": "your-password",
  "bloodGroup": "A+",
  "district": "Dhaka",
  "upazila": "Dhanmondi",
  "avatar": "https://i.ibb.co/example/avatar.png"
}
~~~

Registration requires an HTTPS ImgBB image URL and creates the account with the donor role. Passwords must contain at least six characters. Duplicate email addresses are rejected.

Login body:

~~~json
{
  "email": "donor@example.com",
  "password": "your-password"
}
~~~

A successful login returns a signed JWT and basic account information. The token expires after seven days.

### Users and donor search — /api/users

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | /avatar/upload | Public | Validate and upload avatar to ImgBB |
| GET | /search | Public | Search active donor profiles |
| GET | /me | Authenticated | Get current user's profile |
| PATCH | /me | Authenticated | Update allowed profile fields |

Search query parameters:

| Parameter | Description |
| --- | --- |
| bloodGroup | Exact blood-group filter, e.g. A+ |
| district | Case-insensitive district match |
| upazila | Case-insensitive upazila match |

At least one filter is required. Search returns at most 100 active donor accounts with only name, avatar, bloodGroup, district, and upazila.

Profile updates accept one or more of name, avatar, bloodGroup, district, and upazila. Avatar URLs must use HTTPS and the i.ibb.co host.

### Donation requests — /api/donations

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | / | Public | List pending requests with public summary fields |
| GET | /manage/all | Admin / Volunteer | List all requests; optional ?status= filter |
| POST | / | Donor | Create a donation request |
| GET | /my | Authenticated | List requests created by current user |
| GET | /:id | Authenticated | Get request subject to visibility rules |
| PATCH | /:id/accept | Donor | Accept another user's pending request |
| PATCH | /:id/status | Authenticated | Mark an in-progress request done or canceled, subject to permissions |
| PATCH | /:id | Admin / Donor | Update an eligible pending request |
| DELETE | /:id | Admin / Donor | Delete an eligible pending request |

Create request body:

~~~json
{
  "recipientName": "Recipient name",
  "recipientDistrict": "Dhaka",
  "recipientUpazila": "Dhanmondi",
  "hospitalName": "Hospital name",
  "fullAddress": "Hospital address",
  "bloodGroup": "A+",
  "donationDate": "2027-01-15",
  "donationTime": "10:30",
  "requestMessage": "Optional information"
}
~~~

A new request is created as pending. Requester name and email are read from the authenticated donor account rather than trusted from the submitted form.

Accepting a request requires a donor account. Donors cannot accept their own request, and only a request still in pending status can be accepted.

Update status body:

~~~json
{
  "status": "done"
}
~~~

Only done and canceled are valid update values, and the request must currently be inprogress. The controller checks the user's relationship to the request and their role before writing the change.

### Administration — /api/admin

All routes in this group require an authenticated administrator.

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | /users | List users; optional ?status=active or ?status=blocked |
| PATCH | /users/:id/status | Set account status to active or blocked |
| PATCH | /users/:id/role | Set role to donor, volunteer, or admin |

An administrator cannot change their own role or account status through these endpoints. The last active administrator cannot be blocked or demoted.

### Dashboard statistics — /api/stats

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | / | Admin / Volunteer | User, donor, volunteer, request-status, and paid-funding totals |
| GET | /donation-trends | Admin only | Daily, weekly, and monthly request-creation series |

The general statistics response includes totalUsers, totalDonors, totalVolunteers, totalDonationRequests, pendingRequests, inProgressRequests, completedRequests, canceledRequests, totalFunding, and currency.

The trends response contains daily, weekly, and monthly arrays. Each point contains an ISO date, display label, and numeric count.

### Funding — /api/funding

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | / | Authenticated | List paid funding history |
| GET | /mine | Authenticated | List current user's funding records |
| POST | /checkout | Authenticated active user | Create Stripe test-mode Checkout session |
| GET | /success | Stripe return | Verify session and redirect to frontend |
| GET | /cancel | Stripe return | Redirect to frontend with canceled/failed status |
| POST | /webhook | Stripe signature | Receive and verify Stripe webhook events |

The webhook is mounted with the raw request body before JSON parsing so Stripe's signature can be checked. Completion handling supports checkout.session.completed.

Checkout body:

~~~json
{
  "amount": 500
}
~~~

The amount must be an integer from ৳10 to ৳500,000. The backend creates a pending funding record, starts a BDT Stripe Checkout session, and returns a checkout URL. A funding record is marked paid only after server-side verification of the payment session or a valid signed webhook.

### Avatar upload — POST /api/users/avatar/upload

This endpoint is public so a user can upload an avatar before registration. It accepts JSON:

~~~json
{
  "image": "<base64 image data>",
  "mimeType": "image/jpeg"
}
~~~

Accepted MIME types are image/jpeg, image/png, and image/webp. The decoded file must be no larger than 5 MB. The controller validates the MIME type, base64 payload, and binary file signature, then sends the image to ImgBB using the private IMGBB_API_KEY.

A successful response contains the hosted url and displayUrl. The ImgBB key is never returned to the frontend.

### BloodBridge AI chatbot — /api/chatbot

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | /status | Public | Report BloodBridge AI chatbot identity, provider configuration and service mode |
| POST | / | Public | Ask BloodBridge AI about website support and general blood-donation information |

Question body:

~~~json
{
  "question": "What should someone know before a planned blood donation?",
  "history": [
    { "role": "user", "text": "I am new to BloodBridge." },
    { "role": "assistant", "text": "I can explain how the platform works." }
  ]
}
~~~

The question must contain 1–1,000 characters. The optional history array accepts up to eight recent user/assistant messages to support follow-up questions. When GEMINI_API_KEY is configured, the controller calls the configured Gemini model; otherwise it returns built-in Bangla/English guidance. The POST endpoint allows 20 requests per client IP per 10 minutes and returns HTTP 429 with Retry-After when exceeded. The assistant is not a medical service and must not determine personal eligibility, recommend medication changes, diagnose symptoms, or decide transfusion compatibility.

### Contact messages — /api/contact

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | / | Public | Validate and store a contact message |

Request body:

~~~json
{
  "name": "Example Name",
  "email": "person@example.com",
  "subject": "A question",
  "message": "Message text"
}
~~~

All four fields are required. Email format and field-length limits are validated before the message is stored in MongoDB. This endpoint stores contact messages; it does not send email notifications.

### Health endpoints

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | / | Public | API welcome/status message |
| GET | /api/health | Public | JSON health-check response |

## 🔄 Donation lifecycle and permissions

~~~mermaid
stateDiagram-v2
    [*] --> pending
    pending --> inprogress: Donor accepts
    inprogress --> done: Requester / staff / assigned donor
    inprogress --> canceled: Requester / staff
~~~

| Status | Meaning |
| --- | --- |
| pending | Waiting for a donor |
| inprogress | A donor has accepted the request |
| done | Marked completed |
| canceled | Canceled |

Rules enforced by the API:

- Only donor accounts can create or accept requests.
- A donor cannot accept their own request.
- Only pending requests can be edited or deleted.
- Donors can edit/delete their own pending requests; admins can manage any pending request.
- Volunteers cannot edit or delete request details.
- Only in-progress requests can be marked done or canceled.
- The requester and staff can mark an in-progress request done or canceled.
- The assigned donor can mark their accepted request done, but cannot cancel it through the assigned-donor permission path.
- Ownership, role, and current status are checked before database updates.

## 📈 Donation analytics

GET /api/stats/donation-trends requires JWT authentication and the admin role.

| Series | Range | Bucket |
| --- | --- | --- |
| daily | Latest 7 calendar days, including today | One bucket per Dhaka calendar day |
| weekly | Latest 8 weeks, including the current week | Monday-to-Sunday weeks |
| monthly | Latest 12 calendar months, including this month | One bucket per Dhaka calendar month |

The aggregation groups Donation.createdAt, so it measures **new requests created in each period**, not completed donations. MongoDB $dateTrunc groups timestamps in the Asia/Dhaka time zone. Empty time buckets are returned with a count of zero.

## 🖼️ ImgBB avatar uploads

The ImgBB API key must be set on the backend as IMGBB_API_KEY.

1. The frontend reads the selected JPG, PNG, or WebP image.
2. The browser sends base64 data and MIME type to POST /api/users/avatar/upload.
3. The backend validates MIME type, base64 data, 5 MB limit, and file signature.
4. The backend uploads the image to ImgBB using its private key.
5. The API returns the hosted image URL.
6. Registration and profile updates store an HTTPS ImgBB-hosted URL in MongoDB.

Do not expose the ImgBB key through a NEXT_PUBLIC_ variable or commit it to Git.

## 💳 Funding and Stripe test mode

The integration uses Stripe Checkout in **test mode only**.

- Required variables: STRIPE_SECRET_KEY beginning with sk_test_ and STRIPE_WEBHOOK_SECRET.
- Currency: BDT.
- Amount: integer from ৳10 to ৳500,000.
- Payment method configuration: card.
- Checkout sessions are created by the backend.
- A pending funding document is stored before redirecting the user to Stripe.
- Session verification checks payment status, funding metadata, currency, amount, and the stored transaction/session ID.
- Webhook verification uses HMAC SHA-256 and a timestamp tolerance before processing checkout.session.completed.
- The funding document is marked paid only after server-side verification.

Configure the Stripe webhook destination:

~~~text
https://<your-backend-domain>/api/funding/webhook
~~~

Subscribe to checkout.session.completed. For local development, use a Stripe webhook forwarding tool and keep the signing secret private.

> This is a test-mode assignment integration, not production-ready live payment processing.

## 🤖 BloodBridge AI chatbot (Gemini provider)

**BloodBridge AI** is the official name and user-facing identity of the website chatbot. The API reports the assistant name and type (BloodBridge AI, AI chatbot) to the frontend so the floating widget, chat panel, and backend responses use consistent branding.

Set GEMINI_API_KEY in the backend environment to enable Gemini-powered answers. GEMINI_MODEL can select the model; when unset, the controller defaults to gemini-2.5-flash. The key must remain server-side and must never be added to a NEXT_PUBLIC_ frontend variable.

Without a key, GET /api/chatbot/status reports built-in guidance mode and questions receive built-in Bangla/English BloodBridge guidance. With a key, the API uses the configured Gemini model and falls back to the same guidance if the provider is unavailable or returns an unusable response. The status response includes assistantName, assistantType, description, mode, provider, and the configured model when applicable. Successful chat responses also identify BloodBridge AI and the selected response mode/provider.

The public POST /api/chatbot endpoint enforces a 1,000-character question limit, accepts at most eight recent user/assistant history entries, caps each history entry at 800 characters and the combined history at 4,800 characters, rate limits each client IP to 20 requests per 10 minutes, and applies a 25-second upstream timeout. Responses use Cache-Control: no-store. Conversation history is treated as untrusted context and is not saved as a chat transcript in MongoDB.

The chatbot provides general educational information only. It must not diagnose, determine personal donation eligibility, recommend medication changes, or decide transfusion compatibility. Personal and urgent medical questions must be referred to a qualified healthcare professional, licensed blood-bank team, treating hospital or local emergency service as appropriate.

## ✉️ Contact messages

The frontend contact form posts to POST /api/contact. The backend validates the name, email, subject, and message, applies maximum field lengths, and stores valid submissions in the ContactMessage MongoDB collection. No email-delivery provider is configured by this endpoint.

## 🗃️ Data models

| Model | Main fields and purpose |
| --- | --- |
| User | Name, unique email, password hash, avatar URL, blood group, district, upazila, role, account status, timestamps |
| Donation | Requester reference and snapshot, recipient and hospital details, location, blood group, donation schedule, message, status, assigned donor, timestamps |
| Funding | User reference/snapshot, amount, currency, payment status, gateway, transaction/session details, paid timestamp |
| ContactMessage | Sender name, email, subject, message, timestamps |

MongoDB is accessed through Mongoose models. The user schema excludes password hashes from ordinary query results with select: false.

## 🛡️ Security notes

- Keep private credentials only in the backend environment.
- Use a strong, random JWT_SECRET.
- Never send MongoDB credentials, Stripe secret keys, ImgBB keys, webhook secrets, or Gemini keys to the browser.
- All protected routes require a valid Bearer JWT.
- Authentication checks the current account status and role in MongoDB.
- Sensitive actions enforce role, ownership, relationship, and request-status rules.
- Avatar uploads validate the actual file signature and enforce a 5 MB limit.
- Stripe webhook requests are verified using their raw request body and signature.
- CORS permits configured frontend origins; configure the production origin accurately.
- Funding is restricted to Stripe test mode.


## 🧪 Demo and evaluation account safety

- Demo administrator credentials are **not stored in this public README or repository**. Share evaluator credentials only through the assignment's designated submission field or another private review channel.
- Use a dedicated demo account with non-production data. Do not use a real user's personal information for demonstrations.
- Do not change or remove the evaluator account while an assignment review is in progress unless the evaluator requests it.
- After evaluation, rotate or disable temporary demo credentials as appropriate.
- Keep Stripe in test mode for assignment demonstrations. Never publish private Stripe keys or webhook secrets.


## 🩺 Health checks, CI, and deployment

### Health checks

- GET / — API welcome/status message.
- GET /api/health — JSON health check with a success flag.

### Continuous integration

GitHub Actions uses Node.js 22 and runs:

1. npm ci
2. npm run build

Workflow: .github/workflows/ci.yml  
[Backend Actions](https://github.com/sajidraian/bloodbridge-server/actions)

### Render deployment

The backend is configured for Render:

1. Connect the bloodbridge-server GitHub repository.
2. Use the Node.js environment.
3. Install dependencies with npm ci.
4. Build with npm run build.
5. Start with npm start.
6. Configure required and optional variables in Render's Environment settings.
7. Set FRONTEND_URL to the exact Vercel frontend origin and BACKEND_URL to the public Render service URL.
8. Configure the Stripe webhook URL and secret if funding is enabled.
9. Add IMGBB_API_KEY for avatar uploads and optionally GEMINI_API_KEY for Gemini responses.

Deployed API: [https://bloodbridge-server-sfgo.onrender.com](https://bloodbridge-server-sfgo.onrender.com)

## 🔗 Related project

- [BloodBridge Frontend — Next.js and React](https://github.com/sajidraian/bloodbridge-client)
- [Live Application](https://bloodbridge-client-ebon.vercel.app/)
- [Backend Health Check](https://bloodbridge-server-sfgo.onrender.com/api/health)

---

<div align="center">

### 🩸 BloodBridge API
**Reliable workflows for a more connected blood-donation community.**

</div>
