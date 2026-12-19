-- TripSquad: početna struktura baze za MySQL 8.
-- Ponovno pokretanje čuva postojeće tabele i podatke.
CREATE DATABASE IF NOT EXISTS tripsquad
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE tripsquad;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  email VARCHAR(254) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  avatar_color VARCHAR(32) NULL,
  avatar_url TEXT NULL,
  cover_image TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS trips (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  destination VARCHAR(200) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  planned_budget DECIMAL(12,2) NOT NULL DEFAULT 0,
  invite_code VARCHAR(32) NOT NULL UNIQUE,
  created_by INT UNSIGNED NOT NULL,
  cover_image LONGTEXT NULL,
  cover_author VARCHAR(255) NULL,
  cover_license VARCHAR(100) NULL,
  cover_source_url TEXT NULL,
  CONSTRAINT fk_trips_creator FOREIGN KEY (created_by) REFERENCES users(id),
  CONSTRAINT chk_trips_dates CHECK (end_date >= start_date),
  CONSTRAINT chk_trips_budget CHECK (planned_budget >= 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS trip_members (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  trip_id INT UNSIGNED NOT NULL,
  user_id INT UNSIGNED NOT NULL,
  joined_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_trip_members (trip_id, user_id),
  CONSTRAINT fk_members_trip FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE,
  CONSTRAINT fk_members_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS trip_expenses (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  trip_id INT UNSIGNED NOT NULL,
  title VARCHAR(200) NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  category ENUM('Smještaj','Prevoz','Hrana','Aktivnosti','Ostalo') NOT NULL,
  expense_date DATE NOT NULL,
  paid_by_user_id INT UNSIGNED NOT NULL,
  is_settled BOOLEAN NOT NULL DEFAULT FALSE,
  CONSTRAINT fk_expenses_trip FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE,
  CONSTRAINT fk_expenses_payer FOREIGN KEY (paid_by_user_id) REFERENCES users(id),
  CONSTRAINT chk_expenses_amount CHECK (amount >= 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS itinerary_items (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  trip_id INT UNSIGNED NOT NULL,
  day_number INT UNSIGNED NOT NULL,
  activity_time TIME NOT NULL,
  title VARCHAR(200) NOT NULL,
  location VARCHAR(255) NOT NULL,
  estimated_cost DECIMAL(12,2) NOT NULL DEFAULT 0,
  status ENUM('Planirano','Posjećeno') NOT NULL DEFAULT 'Planirano',
  CONSTRAINT fk_itinerary_trip FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE,
  CONSTRAINT chk_itinerary_day CHECK (day_number >= 1),
  CONSTRAINT chk_itinerary_cost CHECK (estimated_cost >= 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS packing_tasks (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  trip_id INT UNSIGNED NOT NULL,
  title VARCHAR(200) NOT NULL,
  item_type ENUM('Oprema','Zadatak') NOT NULL,
  assigned_user_id INT UNSIGNED NULL,
  status ENUM('Čeka','Spremno') NOT NULL DEFAULT 'Čeka',
  CONSTRAINT fk_packing_trip FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE,
  CONSTRAINT fk_packing_assignee FOREIGN KEY (assigned_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;
