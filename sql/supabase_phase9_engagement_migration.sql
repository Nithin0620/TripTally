-- ============================================
-- Migration: Phase 9 - Notifications, Templates & Ratings
-- Run after the notification, template, and places migrations.
-- ============================================

-- --------------------------------------------
-- Notifications: new event types
-- --------------------------------------------
ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE notifications ADD CONSTRAINT notifications_type_check
  CHECK (type IN (
    'trip_invite',
    'expense_added',
    'activity_added',
    'settlement_updated',
    'payment_reminder',
    'member_joined',
    'trip_updated',
    'chat_mention',
    'rating_received',
    'system'
  ));

-- --------------------------------------------
-- Templates: richer blueprint content
-- --------------------------------------------
ALTER TABLE templates ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE templates ADD COLUMN IF NOT EXISTS cover_image TEXT;
ALTER TABLE templates ADD COLUMN IF NOT EXISTS itinerary JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE templates ADD COLUMN IF NOT EXISTS use_count INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_templates_location ON templates(location);

-- --------------------------------------------
-- Ratings & reviews (trips, templates, places)
-- --------------------------------------------
CREATE TABLE IF NOT EXISTS ratings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating SMALLINT NOT NULL,
  review TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT ratings_target_type_check CHECK (target_type IN ('trip', 'template', 'place')),
  CONSTRAINT ratings_rating_check CHECK (rating BETWEEN 1 AND 5),
  CONSTRAINT ratings_target_user_unique UNIQUE (target_type, target_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_ratings_target ON ratings(target_type, target_id);
CREATE INDEX IF NOT EXISTS idx_ratings_user_id ON ratings(user_id);
CREATE INDEX IF NOT EXISTS idx_ratings_created_at ON ratings(created_at DESC);

ALTER TABLE ratings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Ratings are publicly readable" ON ratings;
CREATE POLICY "Ratings are publicly readable"
  ON ratings FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Users can write own ratings" ON ratings;
CREATE POLICY "Users can write own ratings"
  ON ratings FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own ratings" ON ratings;
CREATE POLICY "Users can update own ratings"
  ON ratings FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own ratings" ON ratings;
CREATE POLICY "Users can delete own ratings"
  ON ratings FOR DELETE
  USING (auth.uid() = user_id);

-- --------------------------------------------
-- Seeded blueprints
-- --------------------------------------------
INSERT INTO templates (title, location, days, budget_range, is_public, description, cover_image, itinerary)
SELECT
  '5 Days in Goa: Beaches & Heritage',
  'Goa',
  5,
  '₹25,000 - ₹45,000',
  true,
  'A balanced Goa blueprint mixing North Goa beaches, Portuguese heritage, local food, and a slow South Goa finale.',
  'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&q=80',
  '[
    {"day":1,"title":"Arrive in North Goa","location":"North Goa","category":"Sightseeing","notes":"Check in, ease into the beach vibe, and catch sunset at Baga Beach."},
    {"day":2,"title":"Old Goa heritage walk","location":"Old Goa","category":"Sightseeing","notes":"Explore the Basilica of Bom Jesus, Se Cathedral, and Fontainhas lanes."},
    {"day":3,"title":"Water sports & beach hopping","location":"Calangute","category":"Adventure","notes":"Parasailing, jet skiing, and a relaxed afternoon at Anjuna."},
    {"day":4,"title":"South Goa slow day","location":"Palolem","category":"Relaxation","notes":"Transfer south, unwind at Palolem Beach, and take a sunset kayak."},
    {"day":5,"title":"Markets & departure","location":"Panjim","category":"Food & Dining","notes":"Pick up local spices and sweets before heading to the airport."}
  ]'::jsonb
WHERE NOT EXISTS (
  SELECT 1 FROM templates WHERE title = '5 Days in Goa: Beaches & Heritage'
);

INSERT INTO templates (title, location, days, budget_range, is_public, description, cover_image, itinerary)
SELECT
  'Manali Adventure Weekend',
  'Manali',
  4,
  '₹18,000 - ₹30,000',
  true,
  'A compact Himalayan escape with mountain views, adventure sports, and Old Manali cafe time.',
  'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=1200&q=80',
  '[
    {"day":1,"title":"Arrive & explore Old Manali","location":"Old Manali","category":"Sightseeing","notes":"Walk the riverside, visit local cafes, and acclimatize."},
    {"day":2,"title":"Solang Valley adventures","location":"Solang Valley","category":"Adventure","notes":"Paragliding, zorbing, and mountain viewpoints."},
    {"day":3,"title":"Hadimba Temple & Jogini Falls","location":"Manali","category":"Sightseeing","notes":"Morning temple visit followed by a short waterfall trek."},
    {"day":4,"title":"Cafe morning & departure","location":"Manali","category":"Food & Dining","notes":"Slow breakfast and souvenir shopping before the return journey."}
  ]'::jsonb
WHERE NOT EXISTS (
  SELECT 1 FROM templates WHERE title = 'Manali Adventure Weekend'
);

INSERT INTO templates (title, location, days, budget_range, is_public, description, cover_image, itinerary)
SELECT
  'Jaipur Royal Heritage Trail',
  'Jaipur',
  3,
  '₹15,000 - ₹28,000',
  true,
  'A heritage-first Jaipur plan covering forts, palaces, bazaars, and Rajasthani food.',
  'https://images.unsplash.com/photo-1477587458883-47145ed94245?w=1200&q=80',
  '[
    {"day":1,"title":"City Palace & Hawa Mahal","location":"Jaipur","category":"Sightseeing","notes":"Start with the royal quarter, then photograph Hawa Mahal at golden hour."},
    {"day":2,"title":"Amber Fort & Jantar Mantar","location":"Amber","category":"Sightseeing","notes":"Early fort visit, Sheesh Mahal, then the astronomical instruments."},
    {"day":3,"title":"Bazaars & Rajasthani food","location":"Johari Bazaar","category":"Food & Dining","notes":"Shop textiles and jewellery, then try dal baati churma and ghewar."}
  ]'::jsonb
WHERE NOT EXISTS (
  SELECT 1 FROM templates WHERE title = 'Jaipur Royal Heritage Trail'
);

INSERT INTO templates (title, location, days, budget_range, is_public, description, cover_image, itinerary)
SELECT
  'Spiritual Rishikesh Reset',
  'Rishikesh',
  3,
  '₹10,000 - ₹20,000',
  true,
  'A calm riverside blueprint with yoga, Ganga aarti, and gentle adventure.',
  'https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?w=1200&q=80',
  '[
    {"day":1,"title":"Arrive & Ganga aarti","location":"Rishikesh","category":"Spiritual","notes":"Check in near the river and attend the evening aarti at Triveni Ghat."},
    {"day":2,"title":"Yoga & rafting","location":"Shivpuri","category":"Adventure","notes":"Sunrise yoga, then a guided white-water rafting stretch."},
    {"day":3,"title":"Temples & cafes","location":"Rishikesh","category":"Relaxation","notes":"Visit Laxman Jhula, browse cafes, and depart refreshed."}
  ]'::jsonb
WHERE NOT EXISTS (
  SELECT 1 FROM templates WHERE title = 'Spiritual Rishikesh Reset'
);

-- --------------------------------------------
-- Seed place feedback without touching AI code
-- --------------------------------------------
-- The places content itself is owned by supabase_places_migration.sql.
-- This keeps sample reviews idempotent and tied to existing seeded rows.
INSERT INTO ratings (target_type, target_id, user_id, rating, review)
SELECT 'place', p.id::text, u.id, 5, 'A beautifully balanced destination with plenty to do and eat.'
FROM places p
JOIN LATERAL (
  SELECT id FROM users ORDER BY created_at ASC LIMIT 1
) u ON true
WHERE p.name = 'Goa'
  AND NOT EXISTS (
    SELECT 1 FROM ratings r
    WHERE r.target_type = 'place' AND r.target_id = p.id::text AND r.user_id = u.id
  );
