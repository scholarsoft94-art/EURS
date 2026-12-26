<?php
declare(strict_types=1);

if (session_status() === PHP_SESSION_NONE) {
    $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (isset($_SERVER['SERVER_PORT']) && (int) $_SERVER['SERVER_PORT'] === 443);

    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'httponly' => true,
        'samesite' => 'Lax',
        'secure' => $isHttps,
    ]);
    session_start();
}

const EURS_DEPARTMENTS = ['Engineering', 'Design', 'Product', 'Data', 'Marketing', 'Operations', 'Finance', 'Sales'];
const EURS_WORK_MODES = ['Remote', 'Hybrid', 'On-site'];
const EURS_EMPLOYMENT_TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship'];
const EURS_EXPERIENCE_LEVELS = ['Entry', 'Mid', 'Senior', 'Staff', 'Lead'];
const EURS_CURRENCIES = ['USD', 'EUR', 'GBP', 'CAD'];
const EURS_APPLICATION_STATUSES = ['Applied', 'Screening', 'Interviewing', 'Offer', 'Withdrawn'];
const EURS_LISTING_PLANS = ['standard', 'featured', 'success'];
const EURS_EMPLOYER_PRICING = [
    'featured_boost_eur' => 199,
    'featured_boost_days' => 30,
    'hiring_suite_eur' => 149,
    'success_fee_percent' => 12,
];
const EURS_CANDIDATE_MATCH_PRICING = [
    'single_usd' => 1,
    'monthly_usd' => 5,
    'duration_days' => 30,
];

function db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $dbDir = __DIR__ . '/database';
    if (!is_dir($dbDir)) {
        mkdir($dbDir, 0775, true);
    }

    $dbPath = $dbDir . '/eurs.sqlite';
    $pdo = new PDO('sqlite:' . $dbPath, null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);

    $pdo->exec('PRAGMA foreign_keys = ON');
    $pdo->exec('PRAGMA journal_mode = WAL');

    require_once __DIR__ . '/seed.php';
    ensure_schema_and_seed($pdo);

    return $pdo;
}

function e(?string $value): string
{
    return htmlspecialchars($value ?? '', ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function csrf_token(): string
{
    if (empty($_SESSION['csrf_token']) || !is_string($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function csrf_field(): string
{
    return '<input type="hidden" name="csrf_token" value="' . e(csrf_token()) . '">';
}

function verify_csrf(): void
{
    $submitted = $_POST['csrf_token'] ?? '';
    $expected = $_SESSION['csrf_token'] ?? '';
    if (!is_string($submitted) || !is_string($expected) || $expected === '' || !hash_equals($expected, $submitted)) {
        http_response_code(403);
        flash('error', 'Security token expired. Please try submitting again.');
        redirect($_SERVER['HTTP_REFERER'] ?? 'index.php');
    }
}

function flash(string $tone, string $message): void
{
    $_SESSION['flash'] = ['tone' => $tone, 'message' => $message];
}

function consume_flash(): ?array
{
    if (!isset($_SESSION['flash']) || !is_array($_SESSION['flash'])) {
        return null;
    }
    $flash = $_SESSION['flash'];
    unset($_SESSION['flash']);
    return $flash;
}

function redirect(string $path): never
{
    // Prevent open redirects — allow only relative paths inside this app
    if (preg_match('#^https?://#i', $path)) {
        $parsedHost = parse_url($path, PHP_URL_HOST);
        $currentHost = $_SERVER['HTTP_HOST'] ?? '';
        if ($parsedHost !== null && strcasecmp($parsedHost, explode(':', $currentHost)[0]) !== 0) {
            $path = 'index.php';
        }
    }
    header('Location: ' . $path);
    exit;
}

function current_user(): ?array
{
    if (empty($_SESSION['user_id'])) {
        return null;
    }
    $stmt = db()->prepare(
        'SELECT id, name, email, headline, location, portfolio_url, linkedin_url, resume_url, bio, created_at FROM users WHERE id = :id LIMIT 1'
    );
    $stmt->execute([':id' => (int) $_SESSION['user_id']]);
    $user = $stmt->fetch();
    if (!$user) {
        unset($_SESSION['user_id']);
        return null;
    }
    return $user;
}

function require_auth(): array
{
    $user = current_user();
    if (!$user) {
        flash('error', 'Please sign in to access this page.');
        redirect('auth.php');
    }
    return $user;
}

function sanitize_text(string $value, int $maxLength): string
{
    $trimmed = trim($value);
    if (function_exists('mb_substr')) {
        return mb_substr($trimmed, 0, $maxLength, 'UTF-8');
    }
    return substr($trimmed, 0, $maxLength);
}

function sanitize_url(string $value, int $maxLength = 400): string
{
    $trimmed = sanitize_text($value, $maxLength);
    if ($trimmed === '') {
        return '';
    }
    if (!preg_match('#^https?://#i', $trimmed)) {
        $trimmed = 'https://' . $trimmed;
    }
    $filtered = filter_var($trimmed, FILTER_VALIDATE_URL);
    if ($filtered === false) {
        return '';
    }
    $scheme = strtolower((string) parse_url($filtered, PHP_URL_SCHEME));
    if ($scheme !== 'http' && $scheme !== 'https') {
        return '';
    }
    return sanitize_text($filtered, $maxLength);
}

function parse_lines(string $raw, int $maxItems, int $maxItemLen = 240): array
{
    $lines = preg_split('/\r\n|\r|\n/', $raw) ?: [];
    $result = [];
    foreach ($lines as $line) {
        $clean = preg_replace('/^[-*•]\s*/u', '', trim($line)) ?? '';
        if ($clean !== '') {
            $result[] = sanitize_text($clean, $maxItemLen);
        }
        if (count($result) >= $maxItems) {
            break;
        }
    }
    return $result;
}

function make_initials(string $company): string
{
    $parts = preg_split('/\s+/', trim($company)) ?: [];
    $parts = array_values(array_filter($parts, static fn(string $p): bool => $p !== ''));
    if (count($parts) === 0) {
        return 'CO';
    }
    if (count($parts) === 1) {
        return strtoupper(substr($parts[0], 0, 2));
    }
    return strtoupper(substr($parts[0], 0, 1) . substr($parts[1], 0, 1));
}

function make_slug(string $company): string
{
    $slug = strtolower(trim($company));
    $slug = preg_replace('/[^a-z0-9]+/', '-', $slug) ?? 'company';
    return trim($slug, '-') ?: 'company';
}

function pick_company_color(string $company): string
{
    $palette = ['#1E3A5F', '#334155', '#0F4C5C', '#1E40AF', '#374151', '#1F2937'];
    $hash = abs(crc32($company));
    return $palette[$hash % count($palette)];
}

function format_salary(int $min, int $max, string $currency): string
{
    $symbols = ['USD' => '$', 'EUR' => '€', 'GBP' => '£', 'CAD' => 'CA$'];
    $sym = $symbols[$currency] ?? '$';
    $fmt = static function (int $n) use ($sym): string {
        if ($n >= 1000) {
            return $sym . (int) round($n / 1000) . 'k';
        }
        return $sym . number_format($n);
    };
    if ($min === $max) {
        return $fmt($min) . ' / yr';
    }
    return $fmt($min) . ' – ' . $fmt($max);
}

function format_usd(int $amount): string
{
    return '$' . number_format($amount);
}

function relative_date(string $isoDate): string
{
    $ts = strtotime($isoDate);
    if ($ts === false) {
        return 'Recently';
    }
    $diff = max(0, time() - $ts);
    if ($diff < 120) {
        return 'Just now';
    }
    if ($diff < 3600) {
        return (int) floor($diff / 60) . 'm ago';
    }
    if ($diff < 86400) {
        return (int) floor($diff / 3600) . 'h ago';
    }
    $days = (int) floor($diff / 86400);
    if ($days === 1) {
        return 'Yesterday';
    }
    if ($days < 30) {
        return $days . 'd ago';
    }
    return (int) floor($days / 30) . 'mo ago';
}

function short_date(string $isoDate): string
{
    $ts = strtotime($isoDate);
    return $ts !== false ? date('M j, Y', $ts) : $isoDate;
}

function tracker_counts(int $userId): array
{
    $savedStmt = db()->prepare('SELECT COUNT(*) FROM saved_jobs WHERE user_id = :uid');
    $savedStmt->execute([':uid' => $userId]);
    $appStmt = db()->prepare('SELECT COUNT(*) FROM applications WHERE user_id = :uid');
    $appStmt->execute([':uid' => $userId]);
    return [
        'saved' => (int) $savedStmt->fetchColumn(),
        'applications' => (int) $appStmt->fetchColumn(),
    ];
}

function active_match_pass(int $userId): ?array
{
    $nowMs = time() * 1000;
    $stmt = db()->prepare(
        "SELECT * FROM match_passes
         WHERE user_id = :uid AND status = 'active' AND expires_at_ms > :now
         ORDER BY expires_at_ms DESC LIMIT 1"
    );
    $stmt->execute([':uid' => $userId, ':now' => $nowMs]);
    $pass = $stmt->fetch();
    return is_array($pass) ? $pass : null;
}

function log_notification(
    int $userId,
    string $type,
    string $toEmail,
    string $subject,
    string $summary,
    string $deliveryStatus,
    string $provider = 'none',
    string $providerMessageId = ''
): void {
    $stmt = db()->prepare(
        'INSERT INTO email_notifications (user_id, type, to_email, subject, summary, delivery_status, provider, provider_message_id, created_at)
         VALUES (:uid, :type, :to_email, :subject, :summary, :delivery_status, :provider, :provider_message_id, :created_at)'
    );
    $stmt->execute([
        ':uid' => $userId,
        ':type' => sanitize_text($type, 40),
        ':to_email' => sanitize_text($toEmail, 160),
        ':subject' => sanitize_text($subject, 160),
        ':summary' => sanitize_text($summary, 280),
        ':delivery_status' => sanitize_text($deliveryStatus, 40),
        ':provider' => sanitize_text($provider, 30),
        ':provider_message_id' => sanitize_text($providerMessageId, 120),
        ':created_at' => gmdate('c'),
    ]);
}

