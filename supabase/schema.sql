create table if not exists public.profiles (
  id text primary key,
  name text not null default 'Peter Warui',
  headline text not null default 'Computer Scientist | Full-Stack Developer',
  introduction text not null default '',
  about text not null default '',
  phone text not null default '+254143386763',
  email text not null default '',
  "profileImageUrl" text,
  "logoUrl" text,
  "cvUrl" text,
  "resumeUrl" text,
  "websiteTitle" text not null default 'Peter Warui | Portfolio',
  "websiteDescription" text not null default 'Professional portfolio of Peter Warui',
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);

create table if not exists public."ProjectCategory" (
  id text primary key,
  name text not null unique,
  slug text not null unique,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);

do $$ begin
  create type "ProjectStatus" as enum ('DRAFT', 'PUBLISHED');
exception
  when duplicate_object then null;
end $$;

create table if not exists public."Project" (
  id text primary key,
  title text not null,
  slug text not null unique,
  description text not null,
  "thumbnailUrl" text,
  "posterUrls" text[] not null default '{}',
  "screenshotUrls" text[] not null default '{}',
  technologies text[] not null default '{}',
  "liveUrl" text,
  "githubUrl" text,
  "apkUrl" text,
  "storeUrl" text,
  "documentationUrl" text,
  status "ProjectStatus" not null default 'DRAFT',
  "categoryId" text not null references public."ProjectCategory"(id) on delete restrict,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);

create table if not exists public."Skill" (
  id text primary key,
  name text not null,
  description text,
  icon text,
  category text not null default 'Skill',
  "sortOrder" integer not null default 0,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);

create table if not exists public."SocialLink" (
  id text primary key,
  platform text not null,
  label text not null,
  url text not null,
  icon text,
  "sortOrder" integer not null default 0,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now(),
  unique(platform)
);

create table if not exists public."ContactMessage" (
  id text primary key,
  "fullName" text not null,
  email text not null,
  subject text not null,
  message text not null,
  read boolean not null default false,
  "createdAt" timestamptz not null default now()
);

do $$ begin
  create type "DonationStatus" as enum ('PENDING', 'SUCCESS', 'FAILED', 'ABANDONED');
exception
  when duplicate_object then null;
end $$;

create table if not exists public."Donation" (
  id text primary key,
  "fullName" text not null,
  email text not null,
  "amountMinor" integer not null check ("amountMinor" >= 5000 and "amountMinor" <= 100000000),
  currency text not null default 'KES',
  reference text not null unique,
  "paystackTransactionId" text unique,
  channel text,
  status "DonationStatus" not null default 'PENDING',
  anonymous boolean not null default false,
  message text,
  "transactionDate" timestamptz,
  "verifiedAt" timestamptz,
  "paystackStatus" text,
  "gatewayResponse" text,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);

create index if not exists "Donation_status_createdAt_idx" on public."Donation"(status, "createdAt");
create index if not exists "Donation_email_idx" on public."Donation"(email);
create index if not exists "Donation_createdAt_idx" on public."Donation"("createdAt");

alter table public.profiles enable row level security;
alter table public."ProjectCategory" enable row level security;
alter table public."Project" enable row level security;
alter table public."Skill" enable row level security;
alter table public."SocialLink" enable row level security;
alter table public."ContactMessage" enable row level security;
alter table public."Donation" enable row level security;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from auth.users
    where auth.users.id = auth.uid()
      and coalesce(auth.users.raw_user_meta_data->>'role', '') = 'admin'
  );
$$;

drop policy if exists "public read profile" on public.profiles;
create policy "public read profile" on public.profiles for select using (true);

drop policy if exists "public read categories" on public."ProjectCategory";
create policy "public read categories" on public."ProjectCategory" for select using (true);

drop policy if exists "public read published projects" on public."Project";
create policy "public read published projects" on public."Project" for select using (status = 'PUBLISHED');

drop policy if exists "public read skills" on public."Skill";
create policy "public read skills" on public."Skill" for select using (true);

drop policy if exists "public read social links" on public."SocialLink";
create policy "public read social links" on public."SocialLink" for select using (true);

drop policy if exists "admin manage profile" on public.profiles;
create policy "admin manage profile" on public.profiles for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin manage categories" on public."ProjectCategory";
create policy "admin manage categories" on public."ProjectCategory" for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin manage projects" on public."Project";
create policy "admin manage projects" on public."Project" for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin manage skills" on public."Skill";
create policy "admin manage skills" on public."Skill" for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin manage social" on public."SocialLink";
create policy "admin manage social" on public."SocialLink" for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public insert contact messages" on public."ContactMessage";
create policy "public insert contact messages" on public."ContactMessage" for insert with check (true);

drop policy if exists "admin read contact messages" on public."ContactMessage";
create policy "admin read contact messages" on public."ContactMessage" for select using (public.is_admin());

drop policy if exists "admin update contact messages" on public."ContactMessage";
create policy "admin update contact messages" on public."ContactMessage" for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin delete contact messages" on public."ContactMessage";
create policy "admin delete contact messages" on public."ContactMessage" for delete using (public.is_admin());

insert into storage.buckets (id, name, public)
values ('portfolio', 'portfolio', true)
on conflict (id) do update set public = true;
