# WannaWatch Deployment and Setup Guide

This guide provides instructions to run **WannaWatch** locally and deploy it to production.

---

## 1. Prerequisites

Ensure you have the following installed:

* **Node.js**: v18.x or v20.x+
* **npm**: v9.x or v10.x+
* A **Supabase** account and project (for PostgreSQL database and Realtime)
* A **Google Cloud Console** account (for Google OAuth Client credentials)

---

## 2. Local Setup & Configuration

### Step A: Clone and Configure Environment Variables
Copy `.env.example` to a new file called `.env` in the root directory:
```bash
cp .env.example .env
```

Open `.env` and fill in the configuration values:

1. **Supabase Database Connection Strings**:
   * Get these from your Supabase Project Settings -> Database.
   * `DATABASE_URL`: Use the Connection Pooler URL (usually port `6543`) with `?pgbouncer=true&connection_limit=1`.
   * `DIRECT_URL`: Use the Direct Connection URL (usually port `5432`).
2. **Supabase Realtime API Keys**:
   * Get these from your Supabase Project Settings -> API.
   * `NEXT_PUBLIC_SUPABASE_URL`: Your Supabase project API endpoint.
   * `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Your project public anon key.
3. **Google OAuth Configuration (via Supabase)**:
   * Go to the [Google Cloud Console](https://console.cloud.google.com).
   * Create an OAuth 2.0 Client ID for Web applications.
   * Set **Authorized JavaScript Origins** to:
     * `http://localhost:3000` (for local development)
     * Your production Vercel app URL (e.g. `https://wanna-watch-kappa.vercel.app`)
   * Set **Authorized Redirect URIs** to:
     * `https://ebrpqjmowlgzniptyahq.supabase.co/auth/v1/callback` (replace with your project's custom Supabase URL)
   * Configure Supabase Auth:
     1. Go to your **Supabase Dashboard** under **Authentication -> Providers -> Google**.
     2. Enable the Google provider.
     3. Copy the **Client ID** and **Client Secret** from Google Cloud Console and paste them in.
     4. Go to **Authentication -> URL Configuration** in the Supabase Dashboard, set the Site URL to your production domain, and add `http://localhost:3000/auth/callback` and `https://wanna-watch-kappa.vercel.app/auth/callback` as allowed **Redirect URLs**.
4. **Gemini API Key (Optional)**:
   * Put your Gemini API Key in `GEMINI_API_KEY` for movie fallback queries if the primary search fails.
5. **OMDb API Key (Optional)**:
   * Put your OMDb API Key in `OMDB_API_KEY`.


---

### Step B: Database Migration and Seeding

1. **Run migrations** to create all the database tables in Supabase:
   ```bash
   npx prisma db push
   ```

2. **Enable Supabase Realtime Replication**:
   Run the SQL statements found in `prisma/enable_realtime.sql` in your **Supabase SQL Editor** (accessible via the Supabase Dashboard). This enables streaming database updates for Watchlists, Items, Votes, Comments, Activities, and Notifications.

3. **Seed the database** with initial mock users (Alice & Bob), watchlists, comments, votes, and activity entries:
   ```bash
   npx prisma db seed
   ```

---

### Step C: Run the Application Locally

Start the development server:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---


## 3. Production Deployment

### Option A: Deploying to Vercel (Recommended)

1. Connect your GitHub repository to **Vercel**.
2. Under Project Settings -> Environment Variables, add all variables defined in your `.env` file.
3. Configure the Build Command to run Prisma Client generation before building:
   * **Build Command**: `npx prisma generate && next build`
4. Deploy

### Option B: Supabase Production Settings
Ensure that row level security (RLS) is configured. The application creates tables that restrict operations:
* Users can only access/edit watchlists where they are members.
* Ensure database transactions are handled correctly by using the Connection Pooler URL on Vercel.
