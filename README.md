# Peter Warui Portfolio

A full-stack Next.js portfolio using Supabase Auth, Supabase PostgreSQL, Prisma, Supabase Storage and RLS.

## Local setup

1. Install Node.js 20 or newer and npm.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and add your Supabase credentials.
4. Create the database objects in `supabase/schema.sql` in the Supabase SQL editor.
5. Run `npm run prisma:generate`.
6. Run `npm run prisma:migrate`.
7. Run `npm run prisma:seed`.
8. Run `npm run dev`.

## Supabase configuration

1. Create a Supabase project and copy its project URL and anon key.
2. In Project Settings > Database, set `DATABASE_URL` to the transaction pooler connection string and `DIRECT_URL` to the session pooler connection string. URL-encode reserved characters in the database password before inserting it into either value.
3. Run `supabase/schema.sql` in the Supabase SQL editor to create RLS policies and the public `portfolio` storage bucket.
4. Create the owner in Supabase Authentication and set the user's `role` app metadata to `admin`: `{"role":"admin"}`
5. Set `ADMIN_EMAILS` to the owner's email.
6. In Authentication > URL Configuration, allow the recovery callback URL
   `https://your-domain.example/auth/callback*` (and `http://localhost:3000/auth/callback*` for local testing).
7. Add Paystack test-mode keys from Paystack Dashboard > Settings > API Keys & Webhooks:
   `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` and `PAYSTACK_SECRET_KEY`. The secret key is server-only.
8. Configure the Paystack webhook URL as `https://your-domain.example/api/donations/webhook`.
   The integration initializes checkout on the server and verifies all successful payments with Paystack;
   payment channels are left to the channels enabled for your Paystack account.
9. Apply the `0002_donations` Prisma migration to the existing Supabase database with
   `npm run prisma:deploy`, or run the donation table additions from `supabase/schema.sql` if managing
   schema through the Supabase SQL editor. Do not create another Supabase project.

## Storage

Uploaded files use the public `portfolio` bucket in Supabase Storage. The upload route validates file type and size and requires an authenticated administrator.

## Vercel deployment

1. Push the project to GitHub or GitLab.
2. Import it in Vercel as one Next.js project.
3. Add every variable from `.env.example` to the Vercel project environment.
4. Set `DATABASE_URL` to the Supabase transaction pooler URL and `DIRECT_URL` to the session pooler URL. URL-encode reserved password characters such as `[` and `]` (percent-encode them as `%5B` and `%5D`).
5. Run `npm run prisma:deploy` against the production database.
6. Deploy and add a custom domain under Vercel > Settings > Domains.

Never place `SUPABASE_SERVICE_ROLE_KEY` in `NEXT_PUBLIC_*` variables or browser code.
