-- =============================================================================
-- SchoolFinder — Initial Database Schema, Composite FKs, Indexes, Triggers,
--                RLS Policies & Least-Privilege Grants (Revisi Final Phase 4)
-- Target Project: schoolfinder
-- Catatan Keamanan:
--   - Seluruh skrip berjalan dalam satu transaksi atomik (BEGIN ... COMMIT).
--     Jika terjadi error, PostgreSQL membatalkan seluruh perubahan (ROLLBACK)
--     sehingga tidak ada perubahan parsial di database.
--   - Skrip ini aman dan idempoten (TIDAK menggunakan DROP atau TRUNCATE).
--   - Default is_published pada tabel schools adalah false.
--   - Kolom status, address, dan district pada schools bersifat nullable agar
--     data yang kosong saat import tetap dapat disimpan tanpa mengarang data.
--   - Konsistensi province_id & regency_id dijaga melalui composite foreign key.
--   - Hak akses anon & authenticated dibatasi dengan prinsip least privilege.
--   - Penetapan role admin hanya dilakukan melalui SQL Editor Supabase.
-- =============================================================================

begin;

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. TABEL MASTER WILAYAH: provinces & regencies
-- -----------------------------------------------------------------------------

create table if not exists public.provinces (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.regencies (
  id uuid primary key default gen_random_uuid(),
  province_id uuid not null references public.provinces(id) on delete restrict,
  name text not null,
  created_at timestamptz not null default now(),
  constraint regencies_province_name_unique unique (province_id, name),
  constraint regencies_province_id_id_unique unique (province_id, id)
);

-- -----------------------------------------------------------------------------
-- 2. TABEL UTAMA: schools
-- -----------------------------------------------------------------------------

create table if not exists public.schools (
  id uuid primary key default gen_random_uuid(),
  npsn varchar(8) not null unique,
  name text not null,
  status text,
  address text,
  province_id uuid not null references public.provinces(id) on delete restrict,
  regency_id uuid not null,
  district text,
  phone text,
  email text,
  website text,
  accreditation text,
  student_count integer,
  description text,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint schools_province_regency_fkey
    foreign key (province_id, regency_id)
    references public.regencies(province_id, id)
    on delete restrict,
  constraint schools_npsn_format_check check (npsn ~ '^[0-9]{8}$'),
  constraint schools_name_not_blank check (char_length(btrim(name)) > 0),
  constraint schools_status_check check (status is null or status in ('Negeri', 'Swasta')),
  constraint schools_student_count_check check (student_count is null or student_count >= 0)
);

-- -----------------------------------------------------------------------------
-- 3. TABEL PROFIL PENGGUNA: profiles
-- -----------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'user',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_role_check check (role in ('admin', 'user'))
);

-- -----------------------------------------------------------------------------
-- 4. TABEL RIWAYAT IMPORT: import_logs
-- -----------------------------------------------------------------------------

create table if not exists public.import_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles(id) on delete restrict,
  filename text not null,
  total_rows integer not null,
  success_rows integer not null,
  failed_rows integer not null,
  created_at timestamptz not null default now(),
  constraint import_logs_counts_check check (
    total_rows >= 0
    and success_rows >= 0
    and failed_rows >= 0
    and success_rows + failed_rows <= total_rows
  )
);

-- -----------------------------------------------------------------------------
-- 5. INDEX PENCARIAN & RELASI
-- -----------------------------------------------------------------------------

create index if not exists idx_regencies_province_id
  on public.regencies(province_id);

create index if not exists idx_schools_name
  on public.schools(name);

create index if not exists idx_schools_province_id
  on public.schools(province_id);

create index if not exists idx_schools_regency_id
  on public.schools(regency_id);

create index if not exists idx_schools_status
  on public.schools(status);

create index if not exists idx_schools_is_published
  on public.schools(is_published);

create index if not exists idx_schools_published_region
  on public.schools(is_published, province_id, regency_id);

create index if not exists idx_import_logs_admin_id
  on public.import_logs(admin_id);

create index if not exists idx_import_logs_created_at
  on public.import_logs(created_at desc);

-- -----------------------------------------------------------------------------
-- 6. FUNGSI & TRIGGER KEAMANAN / TIMESTAMP
-- -----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_schools_set_updated_at'
  ) then
    create trigger trg_schools_set_updated_at
      before update on public.schools
      for each row
      execute function public.set_updated_at();
  end if;

  if not exists (
    select 1 from pg_trigger where tgname = 'trg_profiles_set_updated_at'
  ) then
    create trigger trg_profiles_set_updated_at
      before update on public.profiles
      for each row
      execute function public.set_updated_at();
  end if;
end $$;

-- Otomatis membuat baris profil ber-role 'user' saat user baru terdaftar di auth.users.
-- Nilai role selalu dipaksa 'user' dan tidak pernah membaca role dari metadata klien.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    'user'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'on_auth_user_created'
  ) then
    create trigger on_auth_user_created
      after insert on auth.users
      for each row
      execute function public.handle_new_user();
  end if;
end $$;

-- Mencegah perubahan kolom role melalui API klien (anon/authenticated).
-- Perubahan role hanya dapat dilakukan oleh administrator database melalui SQL Editor.
create or replace function public.prevent_role_self_escalation()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  if new.role is distinct from old.role then
    if current_user in ('anon', 'authenticated') or auth.uid() is not null then
      raise exception 'Role pengguna tidak dapat diubah melalui client API. Gunakan SQL Editor Supabase.';
    end if;
  end if;
  return new;
end;
$$;

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_profiles_prevent_role_change'
  ) then
    create trigger trg_profiles_prevent_role_change
      before update on public.profiles
      for each row
      execute function public.prevent_role_self_escalation();
  end if;
end $$;

-- Helper verifikasi admin dari tabel profiles (menghindari rekursi RLS)
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = pg_catalog, public
stable
as $$
  select auth.uid() is not null
    and exists (
      select 1
      from public.profiles
      where id = auth.uid()
        and role = 'admin'
    );
$$;

-- -----------------------------------------------------------------------------
-- 7. ROW LEVEL SECURITY (RLS) & POLICIES
-- -----------------------------------------------------------------------------

alter table public.provinces enable row level security;
alter table public.regencies enable row level security;
alter table public.schools enable row level security;
alter table public.profiles enable row level security;
alter table public.import_logs enable row level security;

do $$
begin
  -- Policies: provinces
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'provinces' and policyname = 'Public can view provinces'
  ) then
    create policy "Public can view provinces"
      on public.provinces for select
      to anon, authenticated
      using (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'provinces' and policyname = 'Admins can insert provinces'
  ) then
    create policy "Admins can insert provinces"
      on public.provinces for insert
      to authenticated
      with check (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'provinces' and policyname = 'Admins can update provinces'
  ) then
    create policy "Admins can update provinces"
      on public.provinces for update
      to authenticated
      using (public.is_admin())
      with check (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'provinces' and policyname = 'Admins can delete provinces'
  ) then
    create policy "Admins can delete provinces"
      on public.provinces for delete
      to authenticated
      using (public.is_admin());
  end if;

  -- Policies: regencies
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'regencies' and policyname = 'Public can view regencies'
  ) then
    create policy "Public can view regencies"
      on public.regencies for select
      to anon, authenticated
      using (true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'regencies' and policyname = 'Admins can insert regencies'
  ) then
    create policy "Admins can insert regencies"
      on public.regencies for insert
      to authenticated
      with check (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'regencies' and policyname = 'Admins can update regencies'
  ) then
    create policy "Admins can update regencies"
      on public.regencies for update
      to authenticated
      using (public.is_admin())
      with check (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'regencies' and policyname = 'Admins can delete regencies'
  ) then
    create policy "Admins can delete regencies"
      on public.regencies for delete
      to authenticated
      using (public.is_admin());
  end if;

  -- Policies: schools
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'schools' and policyname = 'Public can view published schools'
  ) then
    create policy "Public can view published schools"
      on public.schools for select
      to anon, authenticated
      using (is_published = true);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'schools' and policyname = 'Admins can view all schools'
  ) then
    create policy "Admins can view all schools"
      on public.schools for select
      to authenticated
      using (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'schools' and policyname = 'Admins can insert schools'
  ) then
    create policy "Admins can insert schools"
      on public.schools for insert
      to authenticated
      with check (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'schools' and policyname = 'Admins can update schools'
  ) then
    create policy "Admins can update schools"
      on public.schools for update
      to authenticated
      using (public.is_admin())
      with check (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'schools' and policyname = 'Admins can delete schools'
  ) then
    create policy "Admins can delete schools"
      on public.schools for delete
      to authenticated
      using (public.is_admin());
  end if;

  -- Policies: profiles
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'profiles' and policyname = 'Users can view own profile'
  ) then
    create policy "Users can view own profile"
      on public.profiles for select
      to authenticated
      using (auth.uid() = id);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'profiles' and policyname = 'Admins can view all profiles'
  ) then
    create policy "Admins can view all profiles"
      on public.profiles for select
      to authenticated
      using (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'profiles' and policyname = 'Users can update own profile'
  ) then
    create policy "Users can update own profile"
      on public.profiles for update
      to authenticated
      using (auth.uid() = id)
      with check (auth.uid() = id);
  end if;

  -- Policies: import_logs
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'import_logs' and policyname = 'Admins can view import logs'
  ) then
    create policy "Admins can view import logs"
      on public.import_logs for select
      to authenticated
      using (public.is_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'import_logs' and policyname = 'Admins can insert import logs'
  ) then
    create policy "Admins can insert import logs"
      on public.import_logs for insert
      to authenticated
      with check (public.is_admin() and admin_id = auth.uid());
  end if;
end $$;

-- -----------------------------------------------------------------------------
-- 8. PRINSIP LEAST PRIVILEGE (GRANT / REVOKE PER TABEL & FUNGSI)
-- -----------------------------------------------------------------------------

grant usage on schema public to anon, authenticated;

-- provinces: publik hanya SELECT; authenticated admin bisa CRUD via RLS
revoke all on table public.provinces from public, anon, authenticated;
grant select on table public.provinces to anon, authenticated;
grant insert, update, delete on table public.provinces to authenticated;

-- regencies: publik hanya SELECT; authenticated admin bisa CRUD via RLS
revoke all on table public.regencies from public, anon, authenticated;
grant select on table public.regencies to anon, authenticated;
grant insert, update, delete on table public.regencies to authenticated;

-- schools: publik hanya SELECT (baris is_published = true via RLS); authenticated admin bisa CRUD via RLS
revoke all on table public.schools from public, anon, authenticated;
grant select on table public.schools to anon, authenticated;
grant insert, update, delete on table public.schools to authenticated;

-- profiles: anon tanpa akses sama sekali; authenticated hanya SELECT & UPDATE(full_name)
revoke all on table public.profiles from public, anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (full_name) on table public.profiles to authenticated;

-- import_logs: anon tanpa akses sama sekali; authenticated admin hanya SELECT & INSERT (append-only)
revoke all on table public.import_logs from public, anon, authenticated;
grant select, insert on table public.import_logs to authenticated;

-- Hak eksekusi fungsi: fungsi trigger tidak dapat dipanggil langsung oleh klien
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.prevent_role_self_escalation() from public, anon, authenticated;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

commit;
