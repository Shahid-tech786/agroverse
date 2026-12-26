# AGROVERSE — Smart Agriculture. Connected Future.

AGROVERSE is an integrated smart agriculture ecosystem connecting farmers, business buyers, consumers, and public visitors with role-based authentication, smart irrigation planning, and Farm-to-Family QR traceability.

## Portals & Routes

| Portal | Entry Route | Description |
| --- | --- | --- |
| **Portal Selection** | `/` | Main landing page with navigation to all portals |
| **Explore as Guest** | `/explore` | Read-only public portal with farm directory (`/explore/farms`), approved produce explorer (`/explore/produce`), QR traceability lookup (`/explore/traceability`), batch journey timeline (`/explore/batches/:batchId`), and ecosystem overview (`/explore/about`) |
| **Public Farm Traceability** | `/traceability/:farmPublicId` | Permanent public QR traceability page for farmer-approved farms |
| **Farmer Portal** | `/farmer/login` → `/farmer/dashboard` | Farm, zone, and crop management, smart irrigation, buyer discovery, and QR traceability approval |
| **Business Buyer Portal** | `/buyer/login` → `/buyer/dashboard` | Buyer overview with transaction KPIs, orders & transactions, available produce, public farms, and business profile |
| **Consumer Portal** | `/consumer/login` → `/consumer/dashboard` | Consumer overview with approved produce discovery, public farm origins, QR traceability links, and editable preferred location |

## Tech Stack

- **Backend**: Node.js, Express, TypeScript, Prisma ORM, SQLite, Zod, Vitest (`backend/`)
- **Frontend**: React 18, TypeScript, Vite, React Router, Tailwind CSS, Lucide Icons (`frontend/`)

## Getting Started

### Prerequisites

- Node.js 20+ and npm

### 1. Install Dependencies

```bash
npm --prefix backend install
npm --prefix frontend install
```

### 2. Generate Prisma Client

```bash
npm --prefix backend run prisma:generate
```

### 3. Run in Development Mode

Start the backend (`http://localhost:4000`) and frontend (`http://localhost:5173`) in separate terminals:

```bash
# Terminal 1 — Backend
npm run dev:backend

# Terminal 2 — Frontend
npm run dev:frontend
```

### 4. Build for Production

```bash
npm --prefix backend run build
npm --prefix frontend run build
```

### 5. Run Backend Tests

```bash
npm run test:backend
```

## Key API Endpoints

- **Health**: `GET /api/health`
- **Auth**: `/api/auth/*` (login, register, logout, onboarding, password reset, email verification)
- **Public Guest (Read-Only)**:
  - `GET /api/public/overview`
  - `GET /api/public/farms` (supports `q`, `location`, `crop`, `page`, `limit`)
  - `GET /api/public/farms/:farmPublicId`
  - `GET /api/public/batches` (supports `q`, `crop`, `location`, `status`, `sort`, `page`, `limit`)
  - `GET /api/public/batches/:batchId`
  - `GET /api/public/search?q=...`
- **Farmer (`requireRole('FARMER')`)**: `/api/farmer/*`
- **Business Buyer (`requireRole('BUYER')`)**:
  - `GET /api/buyer/dashboard`
  - `GET /api/buyer/overview`
- **Consumer (`requireRole('CONSUMER')`)**:
  - `GET /api/consumer/dashboard`
  - `GET /api/consumer/overview`
  - `PUT /api/consumer/profile`

## Project Structure

```text
├── backend/
│   ├── prisma/schema.prisma
│   └── src/
│       ├── app.ts
│       ├── server.ts
│       └── routes/
│           ├── auth.routes.ts
│           ├── buyer.routes.ts
│           ├── consumer.routes.ts
│           ├── guest.routes.ts
│           ├── irrigation.routes.ts
│           └── portal.routes.ts
└── frontend/
    └── src/
        ├── api/
        │   ├── client.ts
        │   └── guestApi.ts
        ├── pages/
        │   ├── buyer/BuyerDashboard.tsx
        │   ├── consumer/ConsumerDashboard.tsx
        │   ├── guest/
        │   │   ├── GuestAboutPage.tsx
        │   │   ├── GuestBatchDetailsPage.tsx
        │   │   ├── GuestFarmsPage.tsx
        │   │   ├── GuestLayout.tsx
        │   │   ├── GuestProducePage.tsx
        │   │   └── GuestQrTraceabilityPage.tsx
        │   ├── Dashboards.tsx
        │   ├── GuestExplorePage.tsx
        │   ├── OnboardingPage.tsx
        │   ├── PortalAuthPage.tsx
        │   ├── PublicFarmTraceability.tsx
        │   └── WelcomePage.tsx
        └── styles/
            ├── farmer-dashboard.css
            ├── farmer-irrigation.css
            └── guest-portal.css
```

## Security & Privacy

- Guest endpoints are strictly read-only and use explicit Prisma `select` projections.
- Only farms with `traceabilityPublic = true` and crop batches with `publiclyApproved = true` are exposed publicly.
- Private fields (emails, phone numbers, password hashes, transactions, and irrigation plans) are never exposed in public responses.
- All protected portal routes enforce server-side authentication and role-based access control (`requireAuth`, `requireRole`).
