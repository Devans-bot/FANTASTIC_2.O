# Fantastic 2.0 (`Fantastic_2.O-Admin`) — Application Documentation

## 1. What the App Does

**Fantastic 2.0** is a two-stage promotional order & review management web application built with **Next.js (App Router, Turbopack)**, **TypeScript**, **Tailwind CSS**, **Zod**, and **Supabase** (Postgres, Auth, Storage).

It supports two user roles:
1. **Admins** (authenticated via Supabase Auth):
   - Build and publish custom temporary order forms with configurable fields, required flags, static options, per-brand product/ASIN lists, restrictions, and submission limits.
   - Monitor form submission counters and status (`Open` vs `Full`).
   - Review incoming Stage 1 orders, inspect uploaded screenshots via short-lived signed URLs, and **Approve** or **Reject** orders.
2. **Respondents / Customers** (public, no login required):
   - Open a shareable form link (`/f/[formId]`) and submit **Stage 1** (initial order details + Order ID screenshot).
   - Receive a unique, secret **Order Reference Link** (`/f/[formId]/order/[token]`) to track approval status.
   - Once an admin approves the order, **Stage 2** (post-delivery proof & live review submission) unlocks automatically on that same link.

---

## 2. Tech Stack

- **Framework**: Next.js `16.4.6` (App Router) + React `19.3.1`
- **Language**: TypeScript `5.7.2`
- **Styling & Icons**: Tailwind CSS `3.4.17` + `lucide-react`
- **Validation**: Zod `3.24.2` (shared client + server validation)
- **Backend / Database / Auth / Storage**: Supabase (`@supabase/ssr`, `@supabase/supabase-js`)

---

## 3. Routes & File Structure

### Public / Respondent Routes
- **`/login`** — [app/login/page.tsx](app/login/page.tsx)
  - Email + password login using `supabase.auth.signInWithPassword`.
- **`/f/[formId]`** — [app/f/[formId]/page.tsx](app/f/[formId]/page.tsx) & [app/f/[formId]/actions.ts](app/f/[formId]/actions.ts)
  - Loads form metadata and `form_fields` config (falling back to the full Stage 1 catalog for legacy forms).
  - Displays `"Request full"` if `submitted_count >= submission_limit`.
  - Dynamically renders enabled Stage 1 fields, handles brand-dependent dropdown filtering (`product_ordered`, `product_wanted`, `asin`), validates client-side and server-side with `buildSubmissionSchema(config, 1)`, and submits atomically via the `submit_order` Postgres RPC.
- **`/f/[formId]/order/[token]`** — [app/f/[formId]/order/[token]/page.tsx](app/f/[formId]/order/[token]/page.tsx) & [app/f/[formId]/order/[token]/actions.ts](app/f/[formId]/order/[token]/actions.ts)
  - Looks up the order by `form_id` + `access_token`.
  - Shows a Stage 1 summary and current order status (`pending`, `approved`, or `rejected`).
  - Keeps Stage 2 locked until `order.status === "approved"` (enforced both in UI and server action).
  - When approved, renders enabled Stage 2 fields and validates submissions with `buildSubmissionSchema(config, 2)`.

### Admin Routes (Protected by Middleware)
- **`/`** — [app/page.tsx](app/page.tsx): Redirects to `/admin/dashboard`.
- **`/admin/dashboard`** — [app/admin/dashboard/page.tsx](app/admin/dashboard/page.tsx)
  - Lists all created forms, total count, search by name/ID, and sorting (date created, counter ascending, completed/full, pending/open).
- **`/admin/new-form`** — [app/admin/new-form/page.tsx](app/admin/new-form/page.tsx) & [app/admin/new-form/actions.ts](app/admin/new-form/actions.ts)
  - Three-part custom form builder:
    1. **Form Settings**: Form Name, Form ID (`SOAP_XX` auto-suggest, 3–32 chars `[a-zA-Z0-9_-]`), Submission Limit (`>= 1`), Stage 1 / Stage 2 toggles, and optional restrictions (allowed brands, platforms, deal types).
    2. **Field Picker & Options**: Grouped by section (`profile`, `product`, `order`, `post_delivery`) with per-field enable/disable toggles, `required` checkboxes (locked where `allowRequiredOverride` is `false`), inline option editors for static selects/checkboxes, and per-brand product/ASIN editors (`ordered`, `wanted`, `asin`).
    3. **Live Preview**: Interactive preview of the respondent form with a Stage 1 / Stage 2 switch.
- **`/admin/forms/[formId]`** — [app/admin/forms/[formId]/page.tsx](app/admin/forms/[formId]/page.tsx)
  - Admin detail view showing submission counter and public respondent link (`/f/[formId]`).
- **`/admin/orders`** — [app/admin/orders/page.tsx](app/admin/orders/page.tsx)
  - Orders approval queue with status filtering (`all`, `pending`, `approved`, `rejected`), mobile cards + desktop table, and a review modal showing Stage 1 answers, securely loaded Stage 1 screenshots, Stage 2 details, and **Approve** / **Reject** actions.

### API Routes
- **`POST /api/upload`** — [app/api/upload/route.ts](app/api/upload/route.ts)
  - Accepts `multipart/form-data` (`file`, `fieldKey`, `formId`).
  - Validates MIME type (`image/jpeg`, `image/png`, `image/webp`, `video/mp4`, `video/quicktime`) and size (`10MB` max for images, `50MB` max for videos).
  - Uploads via `createAdminClient()` (service role) to Supabase Storage bucket `orders` at `orders/pending-<formId>/<fieldKey>-<uuid>.<ext>` and returns `storagePath`.
- **`POST /api/admin/signed-url`** — [app/api/admin/signed-url/route.ts](app/api/admin/signed-url/route.ts)
  - Requires an authenticated admin user.
  - Generates a 10-minute (`600` seconds) signed URL from the private `orders` storage bucket for a given `storagePath`.

---

## 4. Authentication & Route Protection

Handled in [middleware.ts](middleware.ts) using `@supabase/ssr`:
- Any request to `/admin/*` without an authenticated Supabase user is redirected to `/login`.
- Any authenticated user visiting `/login` is redirected to `/admin/dashboard`.

---

## 5. Database Schema & Atomic Submissions

Defined in [supabase/migrations/001_initial_schema.sql](supabase/migrations/001_initial_schema.sql):

- **`template_fields`**: Default catalog of 18 fields (14 Stage 1, 4 Stage 2).
- **`brands` & `brand_options`**: Seeded brands (`Brand A`, `Brand B`, `Brand C`) and their `ordered`, `wanted`, and `asin` options.
- **`forms`**: Stores `id`, `name`, `submission_limit`, `submitted_count` (with `check (submitted_count <= submission_limit)`), `created_by`, `created_at`.
- **`form_fields`**: Stores per-form enabled field rows plus a `__config__` metadata row (`stage = 0`, `section = 'meta'`, `options = <FormConfig JSON>`) so custom form configurations persist without altering the `forms` table schema.
- **`orders`**: Stores `form_id`, `access_token` (48-char hex from `gen_random_bytes(24)`), `status` (`pending` | `approved` | `rejected`), `answers` (Stage 1 JSONB), and `stage2` (Stage 2 JSONB).
- **`order_files`**: Tracks uploaded file metadata (`order_id`, `field_key`, `storage_path`, `mime_type`, `size_bytes`).
- **`submit_order(p_form_id, p_answers)` RPC**:
  - Locks the `forms` row with `FOR UPDATE`.
  - Returns `not_found` if missing, or `full` if `submitted_count >= submission_limit`.
  - Generates a random `access_token`, inserts into `orders`, increments `submitted_count`, and returns `{ status: 'ok', order_id, token }`.

---

## 6. Shared Field Catalog & Dynamic Validation

- **[lib/form-catalog.ts](lib/form-catalog.ts)**: Single source of truth (`FORM_FIELD_CATALOG`) for all 18 fields:
  - **Stage 1 — Profile**: `mail_confirm` (checkbox), `your_name` (short_text, locked required), `profile_name` (short_text, locked required), `brand` (select).
  - **Stage 1 — Product**: `product_ordered`, `product_wanted`, `asin` (brand-dependent selects), `platform` (select), `deal_type` (select), `order_amount` (positive number).
  - **Stage 1 — Order & Manager**: `manager` (select), `contact_number` (10–15 digit phone), `order_link` (`https://` URL), `order_id_screenshot` (file).
  - **Stage 2 — Post-Delivery**: `delivered_screenshot` (file), `live_review_screenshot` (file), `live_review_link` (`https://` URL), `seller_feedback_screenshot` (file).
- **[lib/validation.ts](lib/validation.ts)**:
  - `formConfigSchema`: Validates admin form builder payloads.
  - `buildSubmissionSchema(config, stage)`: Dynamically builds a Zod schema containing only enabled fields for the given stage, enforcing required flags, static/restricted option lists, and brand-to-product/ASIN consistency.
  - `extractFormConfig(form, formFields)`: Reads the `__config__` row or falls back to `getLegacyFallbackConfig(form)` so older forms continue working.

---

## 7. Environment Variables & Local Setup

Required in `.env.local`:
```env
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<publishable-or-anon-key>
SUPABASE_SERVICE_ROLE_KEY=<secret-or-service-role-key>
NEXT_PUBLIC_APP_URL=http://localhost:4009
```

Run locally:
```bash
npm install
./node_modules/.bin/next dev -p 4009
```
