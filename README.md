# Tech Samprathi public application

The participant site and organizer dashboard share one Supabase project.
Events, departments, registrations, participant profiles, analytics inputs, and
payment records live in that shared database; the participant site does not
depend on the admin app being online.

## Configure shared Supabase

1. For a fresh project, apply `tech-admin/sql/schema.sql` to create the event
   backend. It creates the initial `CSE` department. Optionally apply
   `tech-admin/sql/seed.sql` for 30 starter events and fake admin preview data.
   Use seed data only in a non-production project.
   To replace an existing public database, back it up, verify the project ref,
   run `tech-admin/sql/reset.sql`, then apply `schema.sql`.
   The reset is destructive: it removes all application tables/data and
   routines in the Supabase `public` schema, including unrelated tables, while
   preserving extension-owned objects. Reset is not required for normal setup
   or upgrades.
2. Configure both apps with the same Supabase project URL and publishable key
   in each app's `.env.local`:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
   ```

   Use the same Supabase URL and publishable key in both apps. The server-only
   `SUPABASE_SECRET_KEY` is required by admin and Cashfree API routes; never
   expose it to browser code or use it as the public key. Enable the Supabase
   Email provider/public signups and add
   `http://localhost:3000/auth/callback` and
   `https://your-domain.example/auth/callback` to Supabase's allowed redirect
   URLs. Replace the production example with each deployed app origin.
3. Start this app with `npm run dev`. The admin app does not need to be running
   for the public site to load or accept registrations.
4. In the admin application, manage departments and coordinators, create
   department-linked events, choose each event's registration format, and
   publish it. Draft events remain private. Admin analytics and payment reports
   are computed from the shared event, registration, and payment tables.

Participants create an account with their name, email, and password using
Supabase Auth, then continue to `/home` to browse published events. The
dashboard links to `/payments` for payment status and UPI-reference submission,
and `/profile` for participant details. Participant forms do not ask for a
college name. Additional team members are optional; if provided, their name and
roll number are required. Database RLS binds
registrations and payments to the signed-in user; triggers continue to enforce
event publication, deadline, and capacity.

Supabase sessions are stored in cookies for server-side rendering. The Next.js
Proxy refreshes sessions, `/auth/callback` exchanges email-confirmation and
recovery codes, and `/forgot-password` starts password recovery.

Each team is one registration, with its member details available in the admin
list. Participants confirm before submitting and receive a unique five-digit
registration reference. Paid event registrations can be paid through Cashfree:
configure `CASHFREE_APP_ID`, `CASHFREE_SECRET_KEY`, and `CASHFREE_ENV` (`sandbox`
or `production`) in `tech-main`, and register
`https://<tech-main-host>/api/payments/cashfree/webhook` in Cashfree. Cashfree
orders are created server-side and payment status is confirmed by the signed
webhook or return-page verification. Manual UPI records remain available for
admin review; set public `NEXT_PUBLIC_UPI_ID` and optional `NEXT_PUBLIC_UPI_NAME`
in the app that displays the UPI instructions.

## Getting Started

Install dependencies if needed, then run:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
