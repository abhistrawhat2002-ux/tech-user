# EventDesk Agent Context

This is the organizer dashboard for managing college events. The companion
`tech-main` application is the participant-facing site; both apps connect
directly to the same Supabase project.

## Current implementation

- Next.js App Router, TypeScript, Tailwind CSS, and Supabase Auth for organizer
  sign-in. Admin APIs authenticate the bearer token and verify the admin role
  server-side; the Supabase secret key is used only on the server.
- Admin routes live under `app/admin`. Event creation and editing use dedicated
  pages at `/admin/events/new` and `/admin/events/[eventId]/edit`.
- Departments, events, registrations, payments, scores, and winners use the
  event tables through server-side admin APIs. Coordinators are Supabase Auth
  accounts linked to departments through `public.coordinators`; passwords are
  never stored in the profile table, and coordinator accounts are not admins.
- The public site reads published event details from a safe Supabase RPC.
  Draft events and unpublished winners are not exposed to participants.
- Organizer-managed event detail-page content is stored in
  `events.display_details` and returned by `get_public_event_catalog()`. Both
  are part of the consolidated `sql/schema.sql`.
- Public event registrations allow one active registration per authenticated
  user and event. Participants can retry payment for the existing registration
  but cannot create another entry after it is submitted. Team metadata and
  member details are stored with each registration and appear in the admin
  registration list. Participants must authenticate; RLS binds registrations
  and payment history to their Supabase user. Database triggers enforce event
  format, publication, deadlines, capacity, and duplicate registration checks.
- Admins can create registrations manually, review payment history with
  pagination/search/filters and CSV export, and manually record payment
  verification. Registration creation creates a corresponding payment record
  in the database.
- The participant app collects event fees through Cashfree Payment Gateway.
  `tech-main` creates the Cashfree order server-side (`/api/payments/cashfree/order`),
  opens Cashfree checkout, reconciles the returned order
  (`/api/payments/cashfree/verify`), and confirms payments from the
  signature-verified webhook (`/api/payments/cashfree/webhook`). The webhook
  marks `event_payments` successful with the Cashfree payment id and method.
- Cashfree requires server-only `CASHFREE_APP_ID`, `CASHFREE_SECRET_KEY`, and
  `CASHFREE_ENV` (`sandbox` or `production`) in `tech-main`. The webhook and
  verify routes also need `SUPABASE_SECRET_KEY` (server-only) in `tech-main`.
  Register the webhook URL `https://<tech-main-host>/api/payments/cashfree/webhook`
  in the Cashfree dashboard.
- Winners can be chosen from eligible paid registrations, saved as drafts, and
  published from the admin dashboard. Judges can enter scores per participant;
  the dashboard totals all judges, ranks by descending total, shares tied ranks,
  and only includes active registrations with successful or waived payments.
- Overview now loads event and registration totals and recent records from the
  Supabase-backed admin APIs. Analytics and payment reports read the shared
  event, registration, and payment tables through authenticated admin APIs.
- The admin scope is event operations: registrations, payments, departments,
  coordinator accounts, analytics, scores, and winners.
- Dark mode uses black surfaces with blue primary and chart accents.

## Data and integration boundary

- `sql/schema.sql` creates the fresh shared event schema, RLS policies,
  constraints, triggers, and admin access policies; it also creates the initial
  CSE department. It is the only core schema file and applies transactionally.
  `sql/seed.sql` inserts 30 starter events using stable participant catalog IDs
  plus deterministic fake registrations, payment states, judge scores, and
  draft winners for non-production previews.
  `sql/reset.sql` is explicitly destructive and drops all
  public-schema tables/data and non-extension routines. Back up the project
  before running it. These scripts have not been run against the live project.
- Cashfree payments are confirmed automatically by webhook and return-page
  reconciliation. Manual UPI payments are still confirmed by an admin.
- Participants can submit manual UPI transaction references during event registration;
  a restricted database function only permits updates to their own pending
  payment. The admin portal continues to verify payments.
- Configure `NEXT_PUBLIC_SUPABASE_URL` and
  `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in both apps for the same project.
  Keep the server-only `SUPABASE_SECRET_KEY` configured only in server
  environments for admin APIs and Cashfree reconciliation.
  The admin bootstrap also requires server-only `ADMIN_EMAIL` and
  `ADMIN_PASSWORD` (`ADMIN_NAME` is optional); it creates the configured
  organizer's `admins` row on the first successful admin sign-in.
  `tech-main` does not call this application's HTTP APIs, and this app does
  not need to run for participant reads or registration submissions.
- Cashfree order creation, signature-verified webhook, and return-page
  reconciliation live in `tech-main`; the admin app reads the resulting
  `event_payments` rows through its existing admin API.
- Apply `sql/schema.sql` when initializing a fresh project; the Cashfree
  fields and `event_payment_orders` mapping table are part of the initial
  schema.
- Keep all Supabase secret keys server-only. The browser uses the configured
  publishable key.

## Development

- Run `npm run lint` for ESLint.
- Run `npm run build` for the production build and Next.js type validation.
- Read the installed Next.js guides in `node_modules/next/dist/docs/` before
  changing routing, rendering, or data APIs.
