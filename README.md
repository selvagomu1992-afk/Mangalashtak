# Mangalashtak — Maharashtra Matrimony

Full-stack matrimony application tailored for Maharashtrian brides, grooms, and families across all 35 districts of Maharashtra.

## Stack
- **Frontend (`Client/`)**: React 18, TypeScript, Vite, Tailwind CSS v4, React Router, `@clerk/react`
- **Backend (`Server/`)**: Node.js (ESM), Express, `@clerk/express`, `@neondatabase/serverless`
- **Authentication**: Clerk
- **Database**: Neon Serverless PostgreSQL

## Setup

### 1. Configure Neon & Clerk Environment Variables

Copy the example environment files and fill in your credentials:

```bash
cp Server/.env.example Server/.env
cp Client/.env.example Client/.env
```

- **Server/.env**:
  - `DATABASE_URL`: Your Neon PostgreSQL connection string (`postgresql://...?sslmode=require`)
  - `CLERK_PUBLISHABLE_KEY` & `CLERK_SECRET_KEY`: From [Clerk Dashboard](https://dashboard.clerk.com)
- **Client/.env**:
  - `VITE_CLERK_PUBLISHABLE_KEY`: Your Clerk publishable key (`pk_test_...`)

### 2. Initialize & Seed Neon Database

```bash
cd Server
npm install
npm run db:init
npm run db:seed
```

*(The server also auto-initializes the schema and seeds 10 sample Maharashtra profiles if the `profiles` table is empty on startup.)*

### 3. Run Backend & Frontend

Terminal 1 (Backend on `http://localhost:5000`):
```bash
cd Server
npm run dev
```

Terminal 2 (Frontend on `http://localhost:5173`):
```bash
cd Client
npm install
npm run dev
```

### Deploy to Render

Use the repository root as the service root directory. The `render.yaml` build command installs the server dependencies and builds the frontend; the start command runs the API, which serves the built frontend and its `/api` endpoints from the same origin. If configuring the service manually, use:

- **Build Command:** `npm install --prefix Server && npm run build`
- **Start Command:** `npm --prefix Server start`

The client uses same-origin `/api` requests by default. If hosting the frontend separately, set `CLIENT_URL` on the server to its origin (comma-separated for multiple origins).

## Admin Console Access

The admin console (`/admin`) is protected by a single fixed username + password login — independent of Clerk sign-in.

Configure them on the server (Render service `mangalashtak`, or `Server/.env` locally) via:

```
ADMIN_USERS=admin:1234
```

- Only the first configured entry is honored; additional entries are ignored.
- Leave `ADMIN_USERS` empty to disable the admin console entirely.
- The page shows a username/password sign-in form; credentials are kept in the browser tab's `sessionStorage` and sent as HTTP Basic authentication over HTTPS. Signing out clears them.
- Use the **Membership Control** tab to edit plan names, pricing, duration, features, and availability. Changes are saved in Neon and immediately used by the public Membership page and checkout.
