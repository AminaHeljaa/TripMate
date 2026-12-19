-- Povećava kapacitet za fotografije na postojećoj bazi.
-- Postojeće vrijednosti ostaju sačuvane.
USE tripsquad;
ALTER TABLE trips MODIFY COLUMN cover_image LONGTEXT NULL;
