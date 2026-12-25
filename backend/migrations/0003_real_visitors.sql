-- Visitors used to be counted as soon as a page loaded, which let in robots that pass for ordinary browsers. The request logs show that
-- 15 of the first 22 came from data centres, loaded a page and left. They go; any the logs can't settle stay.
DELETE FROM visitors WHERE n IN (6, 9, 10) OR n BETWEEN 11 AND 22;

-- The total is the highest number given out, so whoever is left moves up to close the gaps, in the order they came.
-- In a new table, the next visitor also carries on from there.
CREATE TABLE real_visitors (n INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL UNIQUE, at INTEGER NOT NULL);
INSERT INTO real_visitors SELECT ROW_NUMBER() OVER (ORDER BY n), id, at FROM visitors;
DROP TABLE visitors;
ALTER TABLE real_visitors RENAME TO visitors;
