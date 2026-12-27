-- Evidencija stvarnih uplata između članova radi trajnog obračuna dugovanja.
USE tripsquad;

CREATE TABLE IF NOT EXISTS trip_settlements (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  trip_id INT UNSIGNED NOT NULL,
  from_user_id INT UNSIGNED NOT NULL,
  to_user_id INT UNSIGNED NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  settled_by_user_id INT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_settlements_trip FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE,
  CONSTRAINT fk_settlements_from_user FOREIGN KEY (from_user_id) REFERENCES users(id),
  CONSTRAINT fk_settlements_to_user FOREIGN KEY (to_user_id) REFERENCES users(id),
  CONSTRAINT fk_settlements_actor FOREIGN KEY (settled_by_user_id) REFERENCES users(id),
  CONSTRAINT chk_settlements_amount CHECK (amount > 0),
  CONSTRAINT chk_settlements_different_users CHECK (from_user_id <> to_user_id)
) ENGINE=InnoDB;
