-- Goal-Tracker: database additions required by the Weight History / CRUD feature.
-- Select the goal_tracker database before running this script.
-- Mario's users table must already exist and contain id and target_weight.

-- Add this column to users so the target's unit is saved with the target weight.
ALTER TABLE users
    ADD COLUMN target_unit ENUM('kg', 'lbs') NOT NULL DEFAULT 'lbs';

CREATE TABLE IF NOT EXISTS weight_entries (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id INT NOT NULL,
    weight DECIMAL(7,2) NOT NULL,
    unit ENUM('kg', 'lbs') NOT NULL DEFAULT 'lbs',
    logged_date DATE NOT NULL,
    note VARCHAR(1000) NOT NULL DEFAULT '',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX idx_weight_entries_user_date (user_id, logged_date, id),
    CONSTRAINT fk_weight_entries_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- If your users table does not yet contain target_weight, run this once:
-- ALTER TABLE users ADD COLUMN target_weight DECIMAL(7,2) NULL;
