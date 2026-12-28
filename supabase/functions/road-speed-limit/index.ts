// Supabase Edge Function: road-speed-limit
// Approximate OSM lookup around a GPS fix. This is not a map-matching engine.
// Deploy with: supabase functions deploy road-speed-limit
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};

function parseMaxspeed(value: unknown): number | null {
  if (typeof value !== "string") return null;
  const match = value.trim().match(/^(\d{1,3})(?:\s*(km\/h|kmh|mph))?$/i);
  if (!match) return null;
  const n = Number(match[1]);
  const unit = (match[2] || "km/h").toLowerCase();
  const kmh = unit === "mph" ? Math.round(n * 1.60934) : n;
  return kmh >= 10 && kmh <= 'alternate' ? null : (kmh >= 10 && kmh <= 200 ? kmh : null);
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const url = new URL(req.url);
  const lat = Number(url.searchParams.get("lat"));
  const lon = Number(url.searchParams.get("lon"));
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    return Response.json({ error: "lat and lon must be valid coordinates" }, { status: 400, headers: cors });
  }

  const d = 0.0015; // approximately 150 m north/south
  const bbox = [lat - d, lon - d, lat + d, lon + d].join(",");
  const query = `[out:json][timeout:8];way["highway"]["maxspeed"](${bbox});out tags center;`;
  try {
    const response = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8", "User-Agent": "CoyoteWeb/2.0 (road speed lookup)" },
      body: "data=" + encodeURIComponent(query),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error(`Overpass returned ${response.status}`);
    const data = await response.json();
    const candidates = (data.elements || []).map((way: any) => {
      const center = way.center;
      if (!center || !way.tags?.maxspeed) return null;
      const speed = parseMaxspeed(way.tags.maxspeed);
      if (!speed) return null;
      const dy = (center.lat - lat) * 111320;
      const dx = (center.lon - lon) * 111320 * Math.cos(lat * Math.PI / 180);
      return { speed_kmh: speed, distance_m: Math.round(Math.hypot(dx, dy)), highway: way.tags.highway, name: way.tags.name || null };
    }).filter(Boolean).sort((a: any, b: any) => a.distance_m - b.distance_m);
    const nearest = candidates.find((x: any) => x.distance_m <= 120) || null;
    return Response.json({
      speed_limit_kmh: nearest?.speed_kmh ?? null,
      distance_m: nearest?.distance_m ?? null,
      road_name: nearest?.name ?? null,
      source: "OpenStreetMap",
      confidence: nearest ? "approximate" : "unknown",
      note: "OSM data may be incomplete or out of date. This result is an aid only; road signs and the Highway Code prevail.",
    }, { headers: { ...cors, "Cache-Control": "public, max-age=60" } });
  } catch (error) {
    return Response.json({ error: "Road data temporarily unavailable", detail: String(error) }, { status: 503, headers: cors });
  }
});
