# Goal-Tracker PHP API

Copy this folder to `C:\\xampp\\htdocs\\goal-tracker\\api`. Configure MySQL in `config/db.php`, run `../database/weight_tracker_migration.sql`, and ensure the login endpoint sets `$_SESSION['user_id']`.

Endpoints:
- `GET /target.php`
- `PUT /target.php`
- `GET /entries.php`
- `POST /entries.php`
- `DELETE /entries.php?id=ENTRY_ID`

All endpoints require the authenticated PHP session.
