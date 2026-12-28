# Coyote Web V2 — scope and delivery plan

## Agreed product decisions
- Backend: Supabase.
- Initial geographic scope: France entière.
- Client: existing mobile PWA, retaining GitHub Pages.
- Map and base road data: OpenStreetMap, subject to data completeness and provider usage policies.

## V2 foundation committed
- PostGIS schema for geolocated community reports.
- Report confirmation/resolution votes.
- Per-user trip records with optional track data.
- Row Level Security for reports, votes and trips.
- RPC to retrieve active reports within a radius.
- Edge Function prototype for nearby OSM `maxspeed` lookup.

## Remaining implementation milestones
1. Create Supabase project in an EU region and apply migrations.
2. Add project URL and publishable key to a runtime configuration (never commit secret keys).
3. Integrate authentication and session management.
4. Integrate speed lookup with conservative matching, stale-data handling and a visible unknown state.
5. Add community reporting UI, confirmation flow, expiry and realtime updates.
6. Add spoken alerts with user-controlled permissions and settings.
7. Add trip start/stop, summaries, opt-in track storage and export/delete controls.
8. Add automated RLS tests, rate limiting, moderation, monitoring and load tests.

## Safety and legal design
- Do not publish pinpoint locations of speed cameras or enforcement equipment.
- Present legally compliant danger-zone information rather than exact radar locations.
- A map-derived speed limit is advisory; roadside signs and applicable rules prevail.
- The app must never encourage interaction while driving. Voice-first use and parked-only reporting are preferred.
- Browser geolocation on iOS may be suspended in background or with the screen locked; a PWA cannot promise native-app background tracking.

## Nationwide coverage caveat
A France-wide product requires a reliable and legally usable national road-speed dataset, quality scoring, map matching and an update process. OpenStreetMap `maxspeed` tags are useful but incomplete and community-maintained. The current edge function is a proof-of-concept lookup, not a certified or guaranteed national speed-limit service.
