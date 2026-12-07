-- Fix: replace the partial unique index on user_allergens with a full unique
-- constraint so that ON CONFLICT (user_id, allergen_id) upserts (used by
-- /api/profile/allergens) have a valid conflict target.
--
-- The partial index in 001_initial_schema.sql (where allergen_id is not null)
-- does not satisfy the ON CONFLICT specification, causing upserts to fail with
-- "there is no unique or exclusion constraint matching the ON CONFLICT
-- specification".

drop index if exists user_allergens_unique_idx;

alter table public.user_allergens
  drop constraint if exists user_allergens_user_allergen_key;

alter table public.user_allergens
  add constraint user_allergens_user_allergen_key
  unique (user_id, allergen_id);
