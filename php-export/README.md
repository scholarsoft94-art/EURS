# EURS — Standalone PHP Edition

This folder contains a complete, dependency-free **PHP 8+** version of the **EURS** job searching and commission-based placement platform. It uses **PDO + SQLite** out of the box (no Composer packages or external database server required).

## Requirements

- PHP 8.0 or newer
- `pdo_sqlite` extension enabled (enabled by default in most PHP builds)
- Optional: Apache (`.htaccess` included) or Nginx

## Quick Start (Local)

```bash
cd php-export
php -S localhost:8000
```

Then open **http://localhost:8000** in your browser. On the first request, `seed.php` automatically creates `database/eurs.sqlite` and populates the initial hiring companies and open jobs.

## What's Included

- **`index.php`** — Conversion-focused home page with live job search, quick categories, featured high-compensation jobs, interactive commission calculator (Candidate 2% / Employer 12%), comparison table, and FAQ accordion.
- **`jobs.php`** — Split-pane job board pinned by `featured DESC` with filters, Smart Job Match preview (3 free matches + PayPal unlock panel), bookmarking, and direct application submission.
- **`companies.php`** — Hiring company directory with workspace photography and open jobs per company.
- **`applications.php`** — Private workspace with Applications (status lock on `Withdrawn`), Saved Jobs, Alerts (digest emails + delivery log), and Billing (employer statements + active Match Pass).
- **`post-job.php`** — Employer job posting form with `Standard €0`, `Featured €199`, and `Success-Fee 12%` plans, Featured badge display, and inline PayPal boost button.
- **`legal.php`** — Privacy Policy, Terms of Service, Refund Policy, and EU Hiring Rules.
- **`paypal.php`** — PayPal Orders v2 JSON endpoint (`config`, `create-order`, `capture-order`, `verify-entitlement`, and signature-verified `webhook` receiver).
- **`mailer.php`** — Transactional email helper supporting Resend (`RESEND_API_KEY`) or Brevo (`BREVO_API_KEY`) with SQLite delivery logging.
- **`profile.php`** — Candidate profile editor used to pre-fill job applications.
- **`auth.php`** — Registration, sign-in (`password_hash` / `password_verify`), and sign-out with CSRF protection and session regeneration.
- **`actions.php`** — Centralized CSRF-protected POST controller using PDO prepared statements.

## Optional Environment Variables (Live Payments & Email)

```env
PAYPAL_CLIENT_ID=
PAYPAL_CLIENT_SECRET=
PAYPAL_MODE=sandbox
PAYPAL_WEBHOOK_ID=
PAYMENT_SIGNING_SECRET=
RESEND_API_KEY=
BREVO_API_KEY=
EMAIL_FROM=EURS <notifications@yourdomain.com>
```

Without email keys set, notifications are still logged in SQLite with status `queued_no_provider`. Without PayPal keys set, checkout stays safely disabled and jobs remain free to browse and apply.

## Security Features

- All SQL queries use PDO prepared statements (zero raw interpolation).
- All user output is HTML-escaped via `e()` (`htmlspecialchars` with `ENT_QUOTES | ENT_SUBSTITUTE`).
- Every state-changing POST request requires a valid session CSRF token verified via `hash_equals()`.
- Passwords use `password_hash(..., PASSWORD_DEFAULT)` with `session_regenerate_id(true)` on login/registration.
- Session cookies use `HttpOnly` and `SameSite=Lax`.
- Application `Withdrawn` status is locked server-side so it cannot be changed back to active/Offer stages.
- PayPal orders are validated against the server SKU catalog and webhook events are verified against PayPal's official signature API.

## Switching to MySQL / MariaDB (Optional)

In `config.php`, replace the SQLite `PDO` DSN with your MySQL credentials:

```php
$pdo = new PDO(
    'mysql:host=127.0.0.1;dbname=eurs;charset=utf8mb4',
    'db_user',
    'db_password',
    [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]
);
```

And adjust the `CREATE TABLE` syntax in `seed.php` (`INTEGER PRIMARY KEY AUTOINCREMENT` → `INT AUTO_INCREMENT PRIMARY KEY`).

## Deploying to Production

1. Upload the contents of `php-export/` to your web root (e.g. `public_html/`).
2. Ensure the `database/` directory is writable by the web server user (`chmod 775 database`).
3. Keep `.htaccess` enabled on Apache (or deny `/database/`, `/partials/`, `/config.php`, `/seed.php`, and `/mailer.php` in your Nginx config).
4. Serve over HTTPS so session cookies remain protected in transit.
