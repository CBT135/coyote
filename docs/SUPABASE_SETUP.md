# Supabase setup — Coyote Web V2

## 1. Create a Supabase project
Create a project in https://supabase.com/dashboard. Choose a region in the EU (for example Paris, Frankfurt or Ireland, depending on availability) and keep the database password private.

## 2. Apply the database migration
Install the Supabase CLI, link the project, then run:
```sh
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
```
The migration creates geospatial community reports, report votes, private trip history, RLS policies and the nearby-report RPC. PostGIS must be available in the project.

Alternatively, paste the SQL migration into Supabase Dashboard → SQL Editor and run it.

## 3. Deploy the road-speed lookup
```sh
supabase functions deploy road-speed-limit
```
The function queries OpenStreetMap Overpass for nearby road segments carrying a `maxspeed` tag. It returns an approximate candidate and may return null. It is not a reliable map-matching service; missing or stale OSM tags must never be treated as a legal speed limit. A production nationwide service needs a licensed, monitored and rate-limited road-data provider or a maintained national/regional extract.

## 4. Connect the web app
From Supabase Project Settings → API, copy:
- Project URL
- Publishable key (or legacy anon key)

Only the publishable/anon key may be placed in a browser app. Never put the secret/service_role key in GitHub Pages or JavaScript.

The current V1 app is not yet wired to these services. V2 frontend integration (sign-in, speed lookup, community reports and trip recording) follows after the project URL and publishable key are configured.

## 5. Data and privacy
- Reports expire by default after two hours; clients should refresh and respect `expires_at`.
- Report insertion and trip history require an authenticated user.
- Trip tracks are optional. Do not record or upload detailed location history unless the user explicitly enables it.
- Do not submit or expose precise radar positions. Community reports are for road hazards and legally compliant danger-zone notices, not pinpoint radar alerts.
- Review RLS policies and test them before inviting users. Keep database backups and configure abuse/rate controls before public launch.

## Current implementation boundary
This repository contains the V2 database and edge-function foundation. It does not yet provide a fully integrated community service or guaranteed nationwide speed-limit coverage. The Overpass endpoint is a public community service and must not be treated as a production SLA.
