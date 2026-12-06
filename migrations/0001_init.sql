CREATE TABLE listings (
  id INTEGER PRIMARY KEY,
  source TEXT NOT NULL,            -- proradost, sreality, manual
  source_id TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL,            -- active, reserved, sold, hidden
  deal_type TEXT NOT NULL,         -- prodej, pronajem
  property_type TEXT NOT NULL,     -- byt, dum, pozemek, komercni
  layout TEXT,                     -- 2+kk, 3+1
  title TEXT NOT NULL,
  description_source TEXT,
  description_own TEXT,
  price INTEGER,
  price_note TEXT,
  area_m2 REAL,
  land_m2 REAL,
  city TEXT,
  district TEXT,
  street TEXT,
  lat REAL,
  lng REAL,
  energy_class TEXT,
  params_json TEXT,
  source_url TEXT,
  first_seen_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  sold_at TEXT,
  UNIQUE (source, source_id)
);

CREATE TABLE listing_photos (
  id INTEGER PRIMARY KEY,
  listing_id INTEGER NOT NULL REFERENCES listings(id),
  r2_key TEXT NOT NULL,
  position INTEGER NOT NULL,
  alt TEXT
);

CREATE TABLE leads (
  id INTEGER PRIMARY KEY,
  created_at TEXT NOT NULL,
  type TEXT NOT NULL,              -- odhad, poptavka, ebook, kontakt, chat
  name TEXT,
  email TEXT,
  phone TEXT,
  message TEXT,
  listing_id INTEGER REFERENCES listings(id),
  payload_json TEXT,               -- údaje z formuláře odhadu
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  utm_content TEXT,
  utm_term TEXT,
  referrer TEXT,
  landing_page TEXT,
  consent_marketing INTEGER NOT NULL DEFAULT 0,
  consent_text TEXT,
  crm_synced_at TEXT
);

CREATE TABLE testimonials (
  id INTEGER PRIMARY KEY,
  author TEXT NOT NULL,
  text TEXT NOT NULL,
  deal TEXT,
  position INTEGER,
  published INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE import_runs (
  id INTEGER PRIMARY KEY,
  started_at TEXT NOT NULL,
  source TEXT NOT NULL,
  found INTEGER,
  added INTEGER,
  changed INTEGER,
  removed INTEGER,
  error TEXT
);

CREATE TABLE metrics_daily (
  day TEXT NOT NULL,
  source TEXT NOT NULL,            -- ga4, gsc, sklik
  dimension TEXT NOT NULL,         -- kanál, dotaz, kampaň
  metric TEXT NOT NULL,
  value REAL NOT NULL,
  PRIMARY KEY (day, source, dimension, metric)
);
