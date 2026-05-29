# CargoLink Pro - Enterprise Air Cargo Partner Management System

CargoLink Pro is a production-ready, SaaS enterprise platform designed for air cargo networks to manage airline partnerships, ground handling agents, trucking vendors, contract agreements, tariff weight slabs, and active communication logs from a single dashboard.

It incorporates role-based authorization scopes, responsive data visualizations, a global search engine, and AI features (PDF Contract Analyzer, Partner Recommendations, Pricing Optimizations) with built-in rule-based fallback routines for zero-setup local testing.

---

## 🛠️ Technology Stack

### Backend
* **Runtime**: Node.js & Express.js (TypeScript)
* **Databases**: SQLite (Development) / PostgreSQL (Production)
* **Authentications**: JWT Access Tokens, Hash encryption (bcrypt)
* **File Storage**: Local uploads / Supabase Storage integrations
* **AI engine**: OpenAI Chat Completions API with heuristic local fallbacks

### Frontend
* **UI Core**: React.js with TypeScript & Vite
* **Styling**: Tailwind CSS
* **Routing**: React Router (v6)
* **State Management**: React Query (TanStack Query)
* **Data Visualization**: Recharts
* **Vector Graphics**: Lucide React icons

---

## 💻 Local Quick Start Guide

CargoLink Pro is configured to run out-of-the-box **without** needing an active PostgreSQL database or OpenAI API key. It auto-creates a local SQLite database (`cargolink.db`) and seeds it with realistic logistics datasets on startup.

### Prerequisites
* **Node.js**: v18+ (Node v24 verified)
* **NPM**: v9+

---

### Step 1: Initialize the Backend
1. Open a terminal and navigate to the `backend` folder:
   ```bash
   cd backend
   ```
2. Install node packages:
   ```bash
   npm install
   ```
3. Copy environment variables file:
   ```bash
   copy .env.example .env
   ```
4. Start the backend in watch development mode:
   ```bash
   npm run dev
   ```
   *The backend will boot up at `http://localhost:5000` and automatically create/seed `cargolink.db` in the workspace.*

---

### Step 2: Initialize the Frontend
1. Open a new terminal and navigate to the `frontend` folder:
   ```bash
   cd ../frontend
   ```
2. Install node packages:
   ```bash
   npm install --legacy-peer-deps
   ```
3. Boot the Vite React development server:
   ```bash
   npm run dev
   ```
4. Open your browser and navigate to the port output (usually `http://localhost:5173`).

---

## 🔑 Default Seed Credentials (Local Testing)

For ease of testing, the login panel contains a **Quick Selectors** widget to automatically fill out credentials for the following seeded user roles:

| Role Name | Email Address | Password | Clearance Scope |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin@cargolink.com` | `admin123` | Level 1: Full System CRUD & Audits |
| **Operations Manager** | `ops@cargolink.com` | `ops123` | Level 2: Partners, Agreements & Contracts CRUD |
| **Regional Manager** | `regional@cargolink.com` | `regional123` | Level 3: Regional Hub updates only (APAC scope) |
| **Partner User** | `partner@cargolink.com` | `partner123` | Read-only agreements viewer |
| **Viewer** | `viewer@cargolink.com` | `viewer123` | Read-only access dashboard |

---

## 🚀 Key Modules Walkthrough

1. **Dashboard & Metrics**: Visualizes monthly cargo tonnages, carrier shares, regional performance SLAs, and live operational KPIs.
2. **Partners Directory**: Directory tabs for Airlines (belly space & capacities), Airport Handling Agents (operating hours & TSA details), and Transport Trucking (fleet sizes & zones). Contains an **Interaction Center** timeline logger on details screens to record calls, emails, and follow-up alerts.
3. **Rate Agreements & Slabs**: Matrix of route tariffs. Includes a progressive slab editor (Min, +100kg, +300kg, +500kg, +1000kg pricing tables).
4. **Interactive Rate Comparison**: Input route (e.g. `DXB-FRA`) to rank carrier agreements by cheapest total rate per kg.
5. **AI Pricing Assistant**: Launches a drawer highlighting pricing optimization channels and leverage points for contract negotiations.
6. **Contract Hub & PDF Uploads**: Track contract lifespans. Upload a PDF agreement (sample drafts included in `backend/uploads`) to invoke the **AI Contract Analyzer**, extracting obligations, liabilities, clauses, and summaries.
7. **Service Regions**: Manage airport codes and coverage grids.
8. **Compliance alerts**: In-app notifications warnings flagged dynamically for expiries (contracts under 90 days, rate sheets under 60 days) and missing files.
9. **Global Search**: Unified search engine in the layout header querying across carriers, handling hubs, routes, and serial numbers.

---

## 🛰️ Production Deployment

### Database (PostgreSQL)
1. Instantiate a Postgres instance on **Supabase** or **Railway**.
2. Run the `database_schema.sql` script located in the root of this workspace.
3. In the backend `.env` file, populate:
   ```env
   DATABASE_URL=postgresql://postgres:yourpassword@yourhost:5432/postgres
   ```
   *The server will instantly route requests to Postgres instead of SQLite.*

### File Storage (Supabase Storage)
1. Create a public bucket named `contracts` in Supabase.
2. Populate the environment parameters:
   ```env
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_KEY=your-supabase-service-role-key
   ```
   *Uploaded PDFs will write directly to Supabase instead of local files.*

### AI Integrations (OpenAI GPT Models)
1. Populate your API key:
   ```env
   OPENAI_API_KEY=sk-proj-xxxxxxx
   ```
   *PDF extraction and recommendation queries will call `gpt-4o-mini` instead of rule-based fallbacks.*

### Server (Render/Railway)
1. Build the production build: `npm run build` (outputs compilation to `/dist`).
2. Deploy the backend folder to Railway. Configure environment variables.
3. Set node startup script: `npm start`.

### Web Client (Vercel)
1. Update `API_URL` in `frontend/src/services/api.ts` to target your deployed backend server.
2. Deploy the `frontend` folder to Vercel (framework preset: `Vite`).
