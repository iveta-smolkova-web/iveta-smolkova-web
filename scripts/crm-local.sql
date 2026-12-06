-- Jen pro lokální testy: nejmenší část schématu puls-crm, do které web zapisuje.
-- Ostré schéma spravuje projekt puls-crm, tenhle soubor se na něj nikdy nepouští.
CREATE TABLE IF NOT EXISTS pipelines (id INTEGER PRIMARY KEY, name TEXT NOT NULL, deal_type TEXT, active INTEGER DEFAULT 1, sort_order INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS stages (id INTEGER PRIMARY KEY, pipeline_id INTEGER NOT NULL REFERENCES pipelines(id), name TEXT NOT NULL, sort_order INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS entities (id TEXT PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS contacts (id INTEGER PRIMARY KEY AUTOINCREMENT, pipedrive_id INTEGER UNIQUE, name TEXT NOT NULL, phone TEXT, phone2 TEXT, email TEXT, source TEXT, gdpr_consent_at TEXT, notes TEXT, created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS deals (id INTEGER PRIMARY KEY AUTOINCREMENT, pipedrive_id INTEGER UNIQUE, title TEXT NOT NULL, pipeline_id INTEGER REFERENCES pipelines(id), stage_id INTEGER REFERENCES stages(id), contact_id INTEGER REFERENCES contacts(id), status TEXT DEFAULT 'open' CHECK(status IN ('open','won','lost')), source TEXT, stage_changed_at TEXT, notes TEXT, created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')), lead_source TEXT, case_type TEXT, acting_entity TEXT REFERENCES entities(id));
CREATE TABLE IF NOT EXISTS demands (id INTEGER PRIMARY KEY AUTOINCREMENT, contact_id INTEGER NOT NULL REFERENCES contacts(id), deal_type TEXT CHECK(deal_type IN ('prodej','pronajem')), property_type TEXT, dispositions TEXT, localities TEXT, active INTEGER DEFAULT 1, notes TEXT, created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY AUTOINCREMENT, pipedrive_id INTEGER UNIQUE, deal_id INTEGER REFERENCES deals(id), contact_id INTEGER REFERENCES contacts(id), content TEXT NOT NULL, created_at TEXT DEFAULT (datetime('now')));
INSERT OR IGNORE INTO pipelines (id, name) VALUES (3, 'Prodej nemovitostí'), (6, 'Web — Pronájem bytu'), (7, 'Web — Prodej nemovitosti');
INSERT OR IGNORE INTO stages (id, pipeline_id, name) VALUES (37, 3, 'Odeslaný e-book - prodej'), (39, 6, 'Nový lead (z quizu)'), (45, 7, 'Nový lead (z quizu)');
INSERT OR IGNORE INTO entities (id, name) VALUES ('iveta_smolkova', 'Mgr. Iveta Smolková');
INSERT OR IGNORE INTO contacts (id, name, phone, email, source) VALUES (1, 'Stávající Kontakt', '+420 601 111 222', NULL, 'crm-api');
