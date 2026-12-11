-- Nabídkové ceny za m² podle typu nemovitosti a okresu, pro okamžitý odhad na /odhad-ceny.
-- Plní ho noční skript scripts/irmonitor-ceny/sber_cen.py z IRmonitoru (Mac Mini), čte worker/odhad.ts.
-- Obsahuje jen souhrnná čísla, žádné jednotlivé inzeráty ani kontakty.
CREATE TABLE price_index (
  property_type TEXT NOT NULL,     -- byt, dum, pozemek
  district_id INTEGER NOT NULL,    -- kód okresu (DistrictId v IRmonitoru, číselník ČSÚ)
  district_name TEXT NOT NULL,
  n INTEGER NOT NULL,              -- počet nabídek ve vzorku
  q_json TEXT NOT NULL,            -- decily nabídkové ceny za m² v Kč: [p10, p20, …, p90]
  sample_from TEXT NOT NULL,       -- nejstarší a nejnovější inzerát ve vzorku (YYYY-MM-DD)
  sample_to TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (property_type, district_id)
);
