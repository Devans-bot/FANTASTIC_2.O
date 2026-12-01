# Form Management App (Order Submission Portal)

A single web application built with Next.js (App Router), TypeScript, Tailwind CSS, and Supabase (Auth, Postgres, Storage, RPC).

## Features

- **Admin Portal (`/admin/*`)**:
  - Secure email/password login (authenticated via Supabase Auth).
  - **Dashboard**: Total forms count, live search (by name or form ID), advanced sorting (counter ascending, date created, completed, pending), status badges (Open/Full), and direct navigation.
  - **New Form**: Create temporary forms copied from the fixed template (`ADMIN_FORM`), auto-suggested unique Form IDs (`PREFIX_NN`), submission limits, link copying, and sharing.
  - **Admin Form Client View**: Exact respondent UI preview with an "Admin view" banner and disabled submissions.
  - **Orders & Approval Queue**: Review submitted orders, inspect Stage 1 answers and screenshots via secure time-limited signed URLs, and Approve or Reject orders. Approving an order unlocks Stage 2 for the respondent.
- **Respondent Portal (`/f/[formId]`)**:
  - No login required.
  - Two-stage order submission.
  - **Stage 1**: Profile Information, Product Details (brand-dependent options for ordered product, wanted product, ASIN), Order & Manager Information, file uploads for order screenshots with client/server validation.
  - **Server-Enforced Concurrency & Limits**: Atomic Postgres RPC function (`submit_order`) using `SELECT ... FOR UPDATE` guarantees submission limits cannot be exceeded under concurrent requests.
  - **Stage 2 (Post-Delivery)**: Locked until order approval. Accessible securely via a random 128+ bit token (`/f/[formId]/order/[token]`). Once approved, respondents submit post-delivery screenshots and live review links.

---

## Getting Started

### 1. Environment Variables

Copy `.env.example` to `.env.local` and configure your Supabase project keys and app URL:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 2. Database Setup & Migration

Run the SQL migration script located in `supabase/migrations/001_initial_schema.sql` in your Supabase project SQL Editor. This sets up all required tables (`template_fields`, `brands`, `brand_options`, `forms`, `form_fields`, `orders`, `order_files`), seed data, RLS policies, and the atomic `submit_order` RPC function.

### 3. Create an Admin User

Create an admin user in your Supabase Dashboard under **Authentication > Users** (email and password).

### 4. Run Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.
# FANTASTIC_2.O
