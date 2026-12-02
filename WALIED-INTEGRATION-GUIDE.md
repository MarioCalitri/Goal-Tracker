# Walied's Goal-Tracker contribution

This package is based on the team's `feature-forms` project because that ZIP contains Maria's `WeightTrackerService` and the weight forms. The `main` ZIP supplied for comparison does not yet contain those files.

## Files added or updated

- `src/app/services/weight-tracker.service.ts` — added `getEntries()` and `deleteEntry()` and shared refresh notifications.
- `src/app/components/weight-history/weight-history.component.ts` — responsive history table, newest-first ordering, change from previous entry, refresh, and delete.
- `api/config/cors.php` — CORS settings for Angular at localhost:4200.
- `api/config/db.php` — PDO MySQL connection.
- `api/config/auth.php` — session authentication helpers.
- `api/target.php` — GET and PUT target weight.
- `api/entries.php` — GET, POST and DELETE weight entries, scoped to the logged-in user.
- `database/weight_tracker_migration.sql` — required database additions.

## 1. Put the PHP API in XAMPP

Copy the `api` folder into:

`C:\xampp\htdocs\goal-tracker\api\`

The expected URLs are:

- `http://localhost/goal-tracker/api/target.php`
- `http://localhost/goal-tracker/api/entries.php`

If your XAMPP htdocs folder or project folder has a different name, update `apiUrl` in `weight-tracker.service.ts`.

## 2. Configure MySQL

1. Start Apache and MySQL in XAMPP.
2. Open phpMyAdmin at `http://localhost/phpmyadmin`.
3. Select the `goal_tracker` database (or create it if the team's database has not been created).
4. Run `database/weight_tracker_migration.sql` in the SQL tab.
5. If the script reports that `target_unit` already exists, remove that ALTER TABLE statement and run the CREATE TABLE statement only.
6. Confirm that Mario's `users` table has `id` and `target_weight` columns.

If your MySQL database, username, or password differs from XAMPP defaults, edit `api/config/db.php` or set the DB_HOST, DB_NAME, DB_USER and DB_PASS environment variables.

## 3. Session contract with Mario

The endpoints require a logged-in PHP session. Mario's `login.php` must call `session_start()` and set:

`$_SESSION['user_id'] = (int) $user['id'];`

The API also accepts `$_SESSION['user']['id']`. His register/login/logout endpoints and this API must use the same session cookie and host (`localhost`, not a mixture of `localhost` and `127.0.0.1`).

## 4. History route

The package already adds the standalone history component to `src/app/app.routes.ts` at `/history`, protected by the existing `authGuard`. The history component needs no module declaration. When the team combines all branches, preserve this route while merging the dashboard and forms routes.

## 5. Test locally

From the Angular project folder:

```bash
npm install
ng serve
```

Open `http://localhost:4200`, log in, create a few entries, then visit `/history`. Verify that entries are newest-first, changes are calculated against the next older entry, and Delete removes only the selected user's entry.

## Important integration checks

- API JSON keys are `target_weight`, `unit`, `entries`, `id`, `weight`, `logged_date`, and `note`.
- This code expects `users.target_unit` and `users.target_weight`.
- The SQL foreign key assumes `users.id` is an integer compatible with `weight_entries.user_id`. If Mario's schema uses BIGINT or UNSIGNED, make `user_id` match that exact type before creating the foreign key.
- If Mario's login endpoint uses a different session key, update `requireUserId()` in `api/config/auth.php` to match it.
- This package does not claim the full team application is production-ready; it provides Walied's contribution and integration instructions.
