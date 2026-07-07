-- Adds parcel boundary polygons to fields (JSON array of [lat, lng] pairs).
-- Run this once in the Supabase SQL editor if you created the schema before
-- the map polygon update.

alter table public.fields add column if not exists boundary jsonb;
