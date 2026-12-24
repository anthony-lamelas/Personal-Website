-- Marks get a second colour, a pattern and something behind them, and the wall goes from 14 by 5 small spots to 10 by 5 bigger ones.
-- The defaults let the old version of the backend carry on until the new one replaces it.
CREATE TABLE wall (spot INTEGER PRIMARY KEY, stamp TEXT NOT NULL, paint TEXT NOT NULL, blend TEXT NOT NULL DEFAULT 'white', fill TEXT NOT NULL DEFAULT 'plain', back TEXT NOT NULL DEFAULT 'none', initials TEXT NOT NULL, visitor TEXT NOT NULL UNIQUE, at INTEGER NOT NULL);

-- Each mark stays about where it was. Where two would land on one spot, the older one gets it...
INSERT OR IGNORE INTO wall SELECT (spot / 14) * 10 + (spot % 14) * 10 / 14, stamp, paint, paint, 'plain', 'none', initials, visitor, at FROM marks ORDER BY at;

-- ...and the other goes to the first empty one.
WITH RECURSIVE every(spot) AS (SELECT 0 UNION ALL SELECT spot + 1 FROM every WHERE spot < 49),
  empty AS (SELECT spot, ROW_NUMBER() OVER (ORDER BY spot) AS turn FROM every WHERE spot NOT IN (SELECT spot FROM wall)),
  homeless AS (SELECT *, ROW_NUMBER() OVER (ORDER BY at) AS turn FROM marks WHERE visitor NOT IN (SELECT visitor FROM wall))
INSERT INTO wall SELECT empty.spot, stamp, paint, paint, 'plain', 'none', initials, visitor, at FROM homeless JOIN empty USING (turn);

DROP TABLE marks;
ALTER TABLE wall RENAME TO marks;

-- The rocket is no longer one of the stamps.
UPDATE marks SET stamp = 'ufo' WHERE stamp = 'rocket';
