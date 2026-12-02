-- Base database required before running weight_tracker_migration.sql.
CREATE DATABASE IF NOT EXISTS goal_tracker
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE goal_tracker;

-- Signed INT matches weight_entries.user_id in the existing migration.
CREATE TABLE IF NOT EXISTS users (
    id INT NOT NULL AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(254) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    target_weight DECIMAL(7,2) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;