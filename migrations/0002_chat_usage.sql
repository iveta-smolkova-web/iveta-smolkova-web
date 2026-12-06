-- Počítadlo zpráv asistentky po dnech. Hlídá denní strop na návštěvníka i celkem,
-- ať útrata za Claude API nemůže utéct. Klíč je otisk IP adresy (ne adresa sama) nebo 'all'.
CREATE TABLE IF NOT EXISTS chat_usage (
  day TEXT NOT NULL,
  key TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, key)
);
