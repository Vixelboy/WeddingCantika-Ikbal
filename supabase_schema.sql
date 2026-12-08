-- ============================================================
-- SUPABASE SQL SCHEMA & ADMIN SEED
-- Undangan Digital Caca & Iqbal
-- Salin seluruh isi file ini dan jalankan di Supabase SQL Editor
-- ============================================================

-- 1. Aktifkan extension untuk UUID & hashing password (bcrypt)
create extension if not exists pgcrypto;

-- 2. Tabel tamu RSVP, ucapan, tiket QR, dan status check-in
create table if not exists public.rsvp_guests (
  id uuid primary key default gen_random_uuid(),
  ticket_code text not null unique,
  name text not null,
  whatsapp text not null,
  status text not null default 'hadir' check (status in ('hadir', 'tidak')),
  message text not null,
  checked_in boolean not null default false,
  checked_in_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_rsvp_guests_created_at
  on public.rsvp_guests (created_at desc);

create index if not exists idx_rsvp_guests_ticket_code
  on public.rsvp_guests (ticket_code);

-- 3. Tabel akun admin
create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  password_hash text not null,
  role text not null default 'admin',
  created_at timestamptz not null default now()
);

-- 4. Buat / perbarui akun admin default (ID: admin | Password: cniq123#)
insert into public.admin_users (username, password_hash, role)
values ('admin', crypt('cniq123#', gen_salt('bf')), 'admin')
on conflict (username)
do update set password_hash = excluded.password_hash;

-- 5. Fungsi verifikasi login admin (dipanggil aman oleh Vercel API)
create or replace function public.verify_admin_login(
  p_username text,
  p_password text
)
returns table (
  id uuid,
  username text,
  role text
)
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  return query
  select a.id, a.username, a.role
  from public.admin_users a
  where lower(a.username) = lower(trim(p_username))
    and a.password_hash = crypt(p_password, a.password_hash)
  limit 1;
end;
$$;

-- 6. Aktifkan Row Level Security (RLS)
-- Semua akses data dikontrol melalui Vercel Serverless API (Service Role Key)
-- agar nomor WhatsApp tamu & data admin tidak bisa diambil langsung oleh publik.
alter table public.rsvp_guests enable row level security;
alter table public.admin_users enable row level security;

grant usage on schema public to service_role;
grant all on table public.rsvp_guests to service_role;
grant all on table public.admin_users to service_role;

revoke all on function public.verify_admin_login(text, text) from public;
grant execute on function public.verify_admin_login(text, text) to service_role;
