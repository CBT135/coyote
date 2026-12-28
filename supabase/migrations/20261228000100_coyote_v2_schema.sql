-- Coyote Web V2 — Supabase schema
-- Run with Supabase CLI: supabase db push
-- PostGIS stores geographic points; precise report coordinates are only returned
-- to clients through the nearby RPC and should be treated as sensitive location data.

create extension if not exists postgis with schema extensions;

create table if not exists public.community_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null check (event_type in (
    'accident', 'stopped_vehicle', 'obstacle', 'congestion',
    'roadworks', 'hazard', 'danger_zone'
  )),
  description text check (char_length(description) <= 240),
  location extensions.geography(point, 4326) not null,
  status text not null default 'active' check (status in ('active','confirmed','resolved','rejected')),
  confirmations integer not null default 0 check (confirmations >= 0),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '2 hours'),
  updated_at timestamptz not null default now()
);

create index if not exists community_reports_location_gix
  on public.community_reports using gist (location);
create index if not exists community_reports_active_expiry_idx
  on public.community_reports (expires_at)
  where status in ('active','confirmed');
create index if not exists community_reports_reporter_idx
  on public.community_reports (reporter_id, created_at desc);

create table if not exists public.report_votes (
  report_id uuid not null references public.community_reports(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  vote text not null check (vote in ('confirm','resolve')),
  created_at timestamptz not null default now(),
  primary key (report_id, user_id)
);

create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  started_at timestamptz not null,
  ended_at timestamptz,
  distance_m integer not null default 0 check (distance_m >= 0),
  duration_s integer not null default 0 check (duration_s >= 0),
  average_speed_kmh numeric(5,1),
  max_speed_kmh numeric(5,1),
  -- Optional simplified track. Do not store raw location history without user consent.
  track_geojson jsonb,
  created_at timestamptz not null default now()
);

create index if not exists trips_user_started_idx
  on public.trips (user_id, started_at desc);

alter table public.community_reports enable row level security;
alter table public.report_votes enable row level security;
alter table public.trips enable row level security;

revoke all on public.community_reports, public.report_votes, public.trips from anon, authenticated;
grant select on public.community_reports to anon, authenticated;
grant insert, update, delete on public.community_reports to authenticated;
grant select, insert, update, delete on public.report_votes to authenticated;
grant select, insert, update, delete on public.trips to authenticated;

drop policy if exists "Read unexpired public reports" on public.community_reports;
create policy "Read unexpired public reports"
on public.community_reports for select
to anon, authenticated
using (status in ('active','confirmed') and expires_at > now());

drop policy if exists "Users create own reports" on public.community_reports;
create policy "Users create own reports"
on public.community_reports for insert
to authenticated
with check (reporter_id = (select auth.uid()));

drop policy if exists "Owners update own reports" on public.community_reports;
create policy "Owners update own reports"
on public.community_reports for update
to authenticated
using (reporter_id = (select auth.uid()))
with check (reporter_id = (select auth.uid()));

drop policy if exists "Owners delete own reports" on public.community_reports;
create policy "Owners delete own reports"
on public.community_reports for delete
to authenticated
using (reporter_id = (select auth.uid()));

drop policy if exists "Read votes on visible reports" on public.report_votes;
create policy "Read votes on visible reports"
on public.report_votes for select
to authenticated
using (exists (
  select 1 from public.community_reports r
  where r.id = report_id and r.status in ('active','confirmed') and r.expires_at > now()
));

drop policy if exists "Users vote once as themselves" on public.report_votes;
create policy "Users vote once as themselves"
on public.report_votes for insert
to authenticated
with check (user_id = (select auth.uid()));

drop policy if exists "Users change own vote" on public.report_votes;
create policy "Users change own vote"
on public.report_votes for update
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists "Users delete own vote" on public.report_votes;
create policy "Users delete own vote"
on public.report_votes for delete
to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Users read own trips" on public.trips;
create policy "Users read own trips"
on public.trips for select
to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Users create own trips" on public.trips;
create policy "Users create own trips"
on public.trips for insert
to authenticated
with check (user_id = (select auth.uid()));

drop policy if exists "Users update own trips" on public.trips;
create policy "Users update own trips"
on public.trips for update
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists "Users delete own trips" on public.trips;
create policy "Users delete own trips"
on public.trips for delete
to authenticated
using (user_id = (select auth.uid()));

create or replace function public.get_nearby_reports(
  p_lat double precision,
  p_lng double precision,
  p_radius_m integer default 5000
)
returns table (
  id uuid,
  event_type text,
  description text,
  latitude double precision,
  longitude double precision,
  status text,
  confirmations integer,
  created_at timestamptz,
  expires_at timestamptz,
  distance_m double precision
)
language sql
stable
security invoker
set search_path = ''
as $$
  select r.id, r.event_type, r.description,
         extensions.st_y(r.location::extensions.geometry) as latitude,
         extensions.st_x(r.location::extensions.geometry) as longitude,
         r.status, r.confirmations, r.created_at, r.expires_at,
         extensions.st_distance(
           r.location,
           extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography
         ) as distance_m
  from public.community_reports r
  where p_lat between -90 and 90
    and p_lng between -180 and 180
    and p_radius_m between 100 and 20000
    and r.status in ('active','confirmed')
    and r.expires_at > now()
    and extensions.st_dwithin(
      r.location,
      extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography,
      p_radius_m
    )
  order by distance_m
  limit 200;
$$;

revoke all on function public.get_nearby_reports(double precision,double precision,integer) from public;
grant execute on function public.get_nearby_reports(double precision,double precision,integer) to anon, authenticated;

-- Realtime: the browser can subscribe to report inserts/updates after migration.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'community_reports'
  ) then
    alter publication supabase_realtime add table public.community_reports;
  end if;
end $$;
