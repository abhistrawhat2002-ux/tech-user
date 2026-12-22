# Tech Samprathi public application

The public and admin applications use the same Supabase project directly.
Events, participant accounts, registrations, profiles, and manual payment
references are stored in Supabase; the public site does not call the admin app.

## Configure shared Supabase

1. Apply `tech-admin/sql/supabase.sql` once to initialize the shared Supabase
   project. It now contains all non-seed SQL; `tech-admin/sql/seed-events.sql`
   remains separate for optional sample event data. The consolidated script
   includes legacy cleanup/backfill operations, so do not rerun it against a
   populated project without reviewing those operations first.
2. Configure both apps with the same Supabase project URL and publishable key
   in each app's `.env.local`:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
   ```

   Never put a Supabase secret/service-role key in the public app or expose it
   to the browser. Enable the Supabase Email provider/public signups and add
   `http://localhost:3000/auth/callback` and
   `https://your-domain.example/auth/callback` to Supabase's allowed redirect
   URLs. Replace the production example with each deployed app origin.
3. Start this app with `npm run dev`. The admin app does not need to be running
   for the public site to load or accept registrations.
4. In the admin application, add academic courses, create events, choose each
   event's registration format, and publish it. Draft events remain private.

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
registration list. Participants confirm before submitting and receive a unique
five-digit registration reference. Payment is manual UPI: for paid events,
participants open a QR for the event fee and submit their UTR with their
registration. The payment stays pending until an admin verifies it in the
admin portal. Set the same public `NEXT_PUBLIC_UPI_ID` and optional
`NEXT_PUBLIC_UPI_NAME` values in both apps to show payment instructions.
Supabase stores the registration, reference, and payment status; it does not
process payments.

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
