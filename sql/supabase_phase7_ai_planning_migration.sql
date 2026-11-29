-- ============================================
-- TRIPTALLY PHASE 7 AI PLANNING MIGRATION
-- ============================================
-- Run this in Supabase SQL Editor
-- Adds AI plan persistence, refinement versions, generation cache,
-- travel style profiles, place interactions, and atomic trip saving.

-- 1) Shared updated_at trigger function
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 2) AI plans
CREATE TABLE IF NOT EXISTS ai_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  trip_id UUID REFERENCES trips(id) ON DELETE SET NULL,
  destination TEXT NOT NULL,
  request JSONB NOT NULL DEFAULT '{}'::jsonb,
  plan JSONB NOT NULL DEFAULT '{}'::jsonb,
  itinerary JSONB,
  transport JSONB,
  weather JSONB,
  hotels JSONB NOT NULL DEFAULT '[]'::jsonb,
  rentals JSONB NOT NULL DEFAULT '[]'::jsonb,
  currency TEXT NOT NULL DEFAULT 'INR',
  start_date DATE,
  end_date DATE,
  status TEXT NOT NULL DEFAULT 'generated'
    CHECK (status IN ('generated', 'refined', 'saved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_plans_user_created_at
  ON ai_plans (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_plans_trip_id ON ai_plans (trip_id);

ALTER TABLE ai_plans ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own AI plans" ON ai_plans;
CREATE POLICY "Users can read own AI plans" ON ai_plans
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own AI plans" ON ai_plans;
CREATE POLICY "Users can insert own AI plans" ON ai_plans
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own AI plans" ON ai_plans;
CREATE POLICY "Users can update own AI plans" ON ai_plans
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own AI plans" ON ai_plans;
CREATE POLICY "Users can delete own AI plans" ON ai_plans
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Service role full access to AI plans" ON ai_plans;
CREATE POLICY "Service role full access to AI plans" ON ai_plans
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP TRIGGER IF EXISTS set_updated_at_ai_plans ON ai_plans;
CREATE TRIGGER set_updated_at_ai_plans BEFORE UPDATE ON ai_plans
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 3) AI plan refinement versions
CREATE TABLE IF NOT EXISTS ai_plan_refinements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id UUID NOT NULL REFERENCES ai_plans(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL,
  instruction TEXT NOT NULL,
  plan JSONB NOT NULL,
  itinerary JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_plan_refinements_plan_version
  ON ai_plan_refinements (plan_id, version_number DESC);

ALTER TABLE ai_plan_refinements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own AI plan refinements" ON ai_plan_refinements;
CREATE POLICY "Users can read own AI plan refinements" ON ai_plan_refinements
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own AI plan refinements" ON ai_plan_refinements;
CREATE POLICY "Users can insert own AI plan refinements" ON ai_plan_refinements
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Service role full access to AI plan refinements" ON ai_plan_refinements;
CREATE POLICY "Service role full access to AI plan refinements" ON ai_plan_refinements
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- 4) AI generation cache
CREATE TABLE IF NOT EXISTS ai_generation_cache (
  cache_key TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  payload JSONB NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_generation_cache_expires_at
  ON ai_generation_cache (expires_at);

ALTER TABLE ai_generation_cache ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service role full access to AI generation cache" ON ai_generation_cache;
CREATE POLICY "Service role full access to AI generation cache" ON ai_generation_cache
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- 5) Travel style profiles
CREATE TABLE IF NOT EXISTS travel_style_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  vibes TEXT[] NOT NULL DEFAULT '{}',
  interests TEXT[] NOT NULL DEFAULT '{}',
  budget TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE travel_style_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own travel style profile" ON travel_style_profiles;
CREATE POLICY "Users can read own travel style profile" ON travel_style_profiles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own travel style profile" ON travel_style_profiles;
CREATE POLICY "Users can insert own travel style profile" ON travel_style_profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own travel style profile" ON travel_style_profiles;
CREATE POLICY "Users can update own travel style profile" ON travel_style_profiles
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Service role full access to travel style profiles" ON travel_style_profiles;
CREATE POLICY "Service role full access to travel style profiles" ON travel_style_profiles
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP TRIGGER IF EXISTS set_updated_at_travel_style_profiles ON travel_style_profiles;
CREATE TRIGGER set_updated_at_travel_style_profiles BEFORE UPDATE ON travel_style_profiles
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 6) Place interactions
CREATE TABLE IF NOT EXISTS place_interactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  place_name TEXT NOT NULL,
  interaction_type TEXT NOT NULL
    CHECK (interaction_type IN ('view', 'save', 'search', 'generate')),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_place_interactions_user_place
  ON place_interactions (user_id, place_name, created_at DESC);

ALTER TABLE place_interactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own place interactions" ON place_interactions;
CREATE POLICY "Users can read own place interactions" ON place_interactions
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own place interactions" ON place_interactions;
CREATE POLICY "Users can insert own place interactions" ON place_interactions
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Service role full access to place interactions" ON place_interactions;
CREATE POLICY "Service role full access to place interactions" ON place_interactions
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- 7) Extend places with source and season metadata
ALTER TABLE places
  ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'database',
  ADD COLUMN IF NOT EXISTS sustainability_score NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS season_scores JSONB NOT NULL DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_places_source ON places (source);

-- 8) Atomic AI plan save: trip, owner membership, activities, and plan record
CREATE OR REPLACE FUNCTION create_ai_plan_trip(
  p_user_id UUID,
  p_plan_id UUID,
  p_title TEXT,
  p_description TEXT,
  p_destination TEXT,
  p_start_date DATE,
  p_end_date DATE,
  p_currency TEXT,
  p_budget_limit NUMERIC,
  p_activities JSONB,
  p_plan JSONB,
  p_itinerary JSONB,
  p_transport JSONB,
  p_weather JSONB
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_trip_id UUID;
  v_plan_id UUID;
  v_activity_count INTEGER;
BEGIN
  v_plan_id := COALESCE(p_plan_id, gen_random_uuid());

  IF EXISTS (
    SELECT 1 FROM ai_plans WHERE id = v_plan_id AND user_id <> p_user_id
  ) THEN
    RAISE EXCEPTION 'Plan id is already in use';
  END IF;

  INSERT INTO trips (
    title, description, destination, start_date, end_date,
    currency, budget_limit, created_by
  ) VALUES (
    p_title, p_description, p_destination, p_start_date, p_end_date,
    COALESCE(p_currency, 'INR'), p_budget_limit, p_user_id
  ) RETURNING id INTO v_trip_id;

  INSERT INTO trip_members (trip_id, user_id, role)
  VALUES (v_trip_id, p_user_id, 'owner');

  INSERT INTO activities (
    trip_id, title, notes, activity_date, location, order_index
  )
  SELECT
    v_trip_id,
    COALESCE(item->>'title', 'Untitled activity'),
    COALESCE(item->>'description', ''),
    COALESCE((item->>'activity_date')::date, p_start_date),
    item->>'location',
    (item->>'order_index')::integer
  FROM jsonb_array_elements(COALESCE(p_activities, '[]'::jsonb)) AS item;
  GET DIAGNOSTICS v_activity_count = ROW_COUNT;

  INSERT INTO ai_plans (
    id, user_id, trip_id, destination, request, plan, itinerary,
    transport, weather, currency, start_date, end_date, status
  ) VALUES (
    v_plan_id, p_user_id, v_trip_id, p_destination, '{}'::jsonb,
    COALESCE(p_plan, '{}'::jsonb), p_itinerary, p_transport, p_weather,
    COALESCE(p_currency, 'INR'), p_start_date, p_end_date, 'saved'
  )
  ON CONFLICT (id) DO UPDATE SET
    trip_id = EXCLUDED.trip_id,
    plan = EXCLUDED.plan,
    itinerary = EXCLUDED.itinerary,
    transport = EXCLUDED.transport,
    weather = EXCLUDED.weather,
    currency = EXCLUDED.currency,
    start_date = EXCLUDED.start_date,
    end_date = EXCLUDED.end_date,
    status = 'saved',
    updated_at = now();

  RETURN jsonb_build_object(
    'trip_id', v_trip_id,
    'plan_id', v_plan_id,
    'activity_count', v_activity_count
  );
END;
$$;

REVOKE ALL ON FUNCTION create_ai_plan_trip(
  UUID, UUID, TEXT, TEXT, TEXT, DATE, DATE, TEXT, NUMERIC,
  JSONB, JSONB, JSONB, JSONB, JSONB
) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION create_ai_plan_trip(
  UUID, UUID, TEXT, TEXT, TEXT, DATE, DATE, TEXT, NUMERIC,
  JSONB, JSONB, JSONB, JSONB, JSONB
) TO service_role;
