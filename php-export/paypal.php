<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/mailer.php';

/**
 * EURS PayPal Orders v2 endpoint + Webhook receiver (PHP 8+ / PDO SQLite).
 *
 * Environment variables required for live payments:
 *   PAYPAL_CLIENT_ID
 *   PAYPAL_CLIENT_SECRET
 *   PAYPAL_MODE          ('sandbox' or 'live')
 *   PAYPAL_WEBHOOK_ID    (for signature verification on action=webhook)
 *   PAYMENT_SIGNING_SECRET (for HMAC-SHA256 receipt tokens)
 *
 * Endpoints:
 *   GET  paypal.php?action=config
 *   POST paypal.php?action=create-order       (requires signed-in session + X-CSRF-Token or csrf_token)
 *   POST paypal.php?action=capture-order      (requires signed-in session + X-CSRF-Token or csrf_token)
 *   POST paypal.php?action=verify-entitlement
 *   POST paypal.php?action=webhook            (PayPal server-to-server webhook)
 */

header('Content-Type: application/json; charset=UTF-8');

const EURS_PAYPAL_SKU_CATALOG = [
    'match_single' => ['amount' => '1.00', 'currency' => 'USD', 'duration_days' => 30, 'label' => 'Smart Job Match — Single Report'],
    'match_monthly' => ['amount' => '5.00', 'currency' => 'USD', 'duration_days' => 30, 'label' => 'Smart Job Match — Full Access Pass'],
    'featured_boost' => ['amount' => '199.00', 'currency' => 'EUR', 'duration_days' => 30, 'label' => 'Featured Job Boost (30 days)'],
    'hiring_suite' => ['amount' => '149.00', 'currency' => 'EUR', 'duration_days' => 30, 'label' => 'Hiring Suite Subscription'],
];

function pp_json(int $status, array $data): never
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function pp_base_url(): string
{
    $mode = strtolower(trim((string) getenv('PAYPAL_MODE')));
    return $mode === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';
}

function pp_signing_secret(): string
{
    $secret = trim((string) getenv('PAYMENT_SIGNING_SECRET'));
    if ($secret !== '') {
        return $secret;
    }
    return hash('sha256', __FILE__ . '|' . (string) getenv('PAYPAL_CLIENT_SECRET'));
}

function pp_sign_receipt(array $payload): string
{
    $encoded = rtrim(strtr(base64_encode((string) json_encode($payload)), '+/', '-_'), '=');
    $sig = rtrim(strtr(base64_encode(hash_hmac('sha256', $encoded, pp_signing_secret(), true)), '+/', '-_'), '=');
    return $encoded . '.' . $sig;
}

function pp_verify_receipt(string $token): ?array
{
    $parts = explode('.', $token);
    if (count($parts) !== 2) {
        return null;
    }
    [$encoded, $sig] = $parts;
    $expected = rtrim(strtr(base64_encode(hash_hmac('sha256', $encoded, pp_signing_secret(), true)), '+/', '-_'), '=');
    if (!hash_equals($expected, $sig)) {
        return null;
    }
    $decoded = json_decode((string) base64_decode(strtr($encoded, '-_', '+/')), true);
    return is_array($decoded) ? $decoded : null;
}

function pp_access_token(): ?string
{
    $clientId = trim((string) getenv('PAYPAL_CLIENT_ID'));
    $clientSecret = trim((string) getenv('PAYPAL_CLIENT_SECRET'));
    if ($clientId === '' || $clientSecret === '') {
        return null;
    }

    $url = pp_base_url() . '/v1/oauth2/token';
    $authHeader = 'Authorization: Basic ' . base64_encode($clientId . ':' . $clientSecret);
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_HTTPHEADER => [$authHeader, 'Content-Type: application/x-www-form-urlencoded'],
            CURLOPT_POSTFIELDS => 'grant_type=client_credentials',
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 12,
        ]);
        $raw = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        if ($raw === false || $status < 200 || $status >= 300) {
            return null;
        }
        $data = json_decode((string) $raw, true);
        return is_array($data) && !empty($data['access_token']) ? (string) $data['access_token'] : null;
    }
    return null;
}

function pp_api_request(string $method, string $path, ?array $body, string $accessToken): array
{
    $url = pp_base_url() . $path;
    $headers = [
        'Authorization: Bearer ' . $accessToken,
        'Content-Type: application/json',
    ];
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        $opts = [
            CURLOPT_CUSTOMREQUEST => strtoupper($method),
            CURLOPT_HTTPHEADER => $headers,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 15,
        ];
        if ($body !== null) {
            $opts[CURLOPT_POSTFIELDS] = json_encode($body, JSON_UNESCAPED_SLASHES);
        }
        curl_setopt_array($ch, $opts);
        $raw = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        $decoded = is_string($raw) ? json_decode($raw, true) : null;
        return ['ok' => $status >= 200 && $status < 300, 'status' => $status, 'data' => is_array($decoded) ? $decoded : []];
    }
    return ['ok' => false, 'status' => 500, 'data' => ['error' => 'cURL extension unavailable']];
}

function pp_require_json_csrf(array $body): void
{
    $submitted = (string) ($_SERVER['HTTP_X_CSRF_TOKEN'] ?? $body['csrf_token'] ?? '');
    $expected = (string) ($_SESSION['csrf_token'] ?? '');
    if ($expected === '' || !hash_equals($expected, $submitted)) {
        pp_json(403, ['error' => 'Invalid or missing CSRF token.']);
    }
}

$action = (string) ($_GET['action'] ?? 'config');
$rawBody = (string) file_get_contents('php://input');
$body = json_decode($rawBody, true);
if (!is_array($body)) {
    $body = [];
}

if ($action === 'config') {
    $clientId = trim((string) getenv('PAYPAL_CLIENT_ID'));
    $clientSecret = trim((string) getenv('PAYPAL_CLIENT_SECRET'));
    $mode = strtolower(trim((string) getenv('PAYPAL_MODE'))) === 'live' ? 'live' : 'sandbox';
    $webhookId = trim((string) getenv('PAYPAL_WEBHOOK_ID'));
    pp_json(200, [
        'configured' => $clientId !== '' && $clientSecret !== '',
        'clientId' => $clientId !== '' ? $clientId : null,
        'mode' => $mode,
        'webhookConfigured' => $webhookId !== '',
    ]);
}

if ($action === 'create-order' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $user = current_user();
    if (!$user) {
        pp_json(401, ['error' => 'Authentication required.']);
    }
    pp_require_json_csrf($body);

    $sku = (string) ($body['sku'] ?? '');
    if (!isset(EURS_PAYPAL_SKU_CATALOG[$sku])) {
        pp_json(400, ['error' => 'Invalid product SKU.']);
    }
    $item = EURS_PAYPAL_SKU_CATALOG[$sku];
    $token = pp_access_token();
    if ($token === null) {
        pp_json(503, ['error' => 'PayPal credentials are not configured on this server.']);
    }

    $res = pp_api_request('POST', '/v2/checkout/orders', [
        'intent' => 'CAPTURE',
        'purchase_units' => [[
            'custom_id' => $sku,
            'description' => $item['label'],
            'amount' => [
                'currency_code' => $item['currency'],
                'value' => $item['amount'],
            ],
        ]],
    ], $token);

    if (!$res['ok'] || empty($res['data']['id'])) {
        pp_json(502, ['error' => 'Could not create PayPal order.']);
    }

    pp_json(200, [
        'orderId' => (string) $res['data']['id'],
        'sku' => $sku,
        'amount' => $item['amount'],
        'currency' => $item['currency'],
    ]);
}

if ($action === 'capture-order' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $user = current_user();
    if (!$user) {
        pp_json(401, ['error' => 'Authentication required.']);
    }
    pp_require_json_csrf($body);

    $orderId = sanitize_text((string) ($body['orderId'] ?? ''), 64);
    $expectedSku = (string) ($body['expectedSku'] ?? '');
    if ($orderId === '' || !isset(EURS_PAYPAL_SKU_CATALOG[$expectedSku])) {
        pp_json(400, ['error' => 'Order ID and valid SKU are required.']);
    }
    $item = EURS_PAYPAL_SKU_CATALOG[$expectedSku];
    $token = pp_access_token();
    if ($token === null) {
        pp_json(503, ['error' => 'PayPal credentials are not configured on this server.']);
    }

    $res = pp_api_request('POST', '/v2/checkout/orders/' . rawurlencode($orderId) . '/capture', new stdClass(), $token);
    if (!$res['ok'] || ($res['data']['status'] ?? '') !== 'COMPLETED') {
        pp_json(502, ['error' => 'PayPal capture was not completed.']);
    }

    $pu = $res['data']['purchase_units'][0] ?? [];
    $capture = $pu['payments']['captures'][0] ?? [];
    $paidAmount = (string) ($capture['amount']['value'] ?? '');
    $paidCurrency = (string) ($capture['amount']['currency_code'] ?? '');
    if ($paidAmount !== $item['amount'] || strtoupper($paidCurrency) !== $item['currency']) {
        pp_json(400, ['error' => 'Captured amount does not match server catalog pricing.']);
    }

    $captureId = (string) ($capture['id'] ?? $orderId);
    $expiresAtMs = (time() + ((int) $item['duration_days'] * 86400)) * 1000;
    $receiptToken = pp_sign_receipt([
        'orderId' => $orderId,
        'captureId' => $captureId,
        'sku' => $expectedSku,
        'uid' => (int) $user['id'],
        'amount' => $paidAmount,
        'currency' => $paidCurrency,
        'expiresAtMs' => $expiresAtMs,
    ]);

    $pdo = db();
    if ($expectedSku === 'match_single' || $expectedSku === 'match_monthly') {
        $tier = $expectedSku === 'match_monthly' ? 'monthly' : 'single';
        $ins = $pdo->prepare(
            'INSERT INTO match_passes (user_id, tier, order_id, capture_id, receipt_token, price_usd, expires_at_ms, status, unlocked_at)
             VALUES (:uid, :tier, :oid, :cid, :tok, :price, :exp, :status, :now)'
        );
        $ins->execute([
            ':uid' => (int) $user['id'],
            ':tier' => $tier,
            ':oid' => $orderId,
            ':cid' => $captureId,
            ':tok' => $receiptToken,
            ':price' => (float) $paidAmount,
            ':exp' => $expiresAtMs,
            ':status' => 'active',
            ':now' => gmdate('c'),
        ]);
        eurs_send_and_log_email(
            (int) $user['id'],
            'payment_receipt',
            (string) $user['email'],
            'EURS payment receipt — ' . $item['label'],
            'Verified PayPal receipt ' . $orderId . ' (' . $paidCurrency . ' ' . $paidAmount . ').',
            "Your Smart Job Match access is now active.\n\nOrder ID: {$orderId}\nPlan: {$item['label']}\nAmount: {$paidCurrency} {$paidAmount}\n\nThank you for using EURS."
        );
    } elseif ($expectedSku === 'featured_boost' && !empty($body['jobId'])) {
        $jobId = (int) $body['jobId'];
        $featuredUntil = gmdate('Y-m-d', time() + 30 * 86400);
        $upd = $pdo->prepare(
            "UPDATE jobs SET featured = 1, listing_plan = 'featured', featured_order_id = :oid, featured_until = :until, updated_at = :now
             WHERE id = :jid AND owner_id = :uid"
        );
        $upd->execute([
            ':oid' => $orderId,
            ':until' => $featuredUntil,
            ':now' => gmdate('c'),
            ':jid' => $jobId,
            ':uid' => (int) $user['id'],
        ]);
    }

    pp_json(200, [
        'status' => 'COMPLETED',
        'orderId' => $orderId,
        'captureId' => $captureId,
        'sku' => $expectedSku,
        'amount' => $paidAmount,
        'currency' => $paidCurrency,
        'expiresAtMs' => $expiresAtMs,
        'receiptToken' => $receiptToken,
    ]);
}

if ($action === 'verify-entitlement' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $orderId = sanitize_text((string) ($body['orderId'] ?? ''), 64);
    $receiptToken = (string) ($body['receiptToken'] ?? '');
    if ($orderId === '') {
        pp_json(400, ['valid' => false, 'error' => 'orderId is required.']);
    }

    $pdo = db();
    $revStmt = $pdo->prepare('SELECT reason FROM paypal_revocations WHERE order_id = :oid LIMIT 1');
    $revStmt->execute([':oid' => $orderId]);
    if ($rev = $revStmt->fetch()) {
        pp_json(200, ['valid' => false, 'revoked' => true, 'reason' => (string) $rev['reason']]);
    }

    if ($receiptToken !== '') {
        $claims = pp_verify_receipt($receiptToken);
        if ($claims !== null && ($claims['orderId'] ?? '') === $orderId) {
            $active = ((int) ($claims['expiresAtMs'] ?? 0)) > (time() * 1000);
            pp_json(200, [
                'valid' => $active,
                'revoked' => false,
                'orderId' => $orderId,
                'sku' => (string) ($claims['sku'] ?? ''),
                'expiresAtMs' => (int) ($claims['expiresAtMs'] ?? 0),
            ]);
        }
    }

    $token = pp_access_token();
    if ($token === null) {
        pp_json(200, ['valid' => false, 'revoked' => false, 'error' => 'Verification unavailable without PayPal credentials.']);
    }

    $res = pp_api_request('GET', '/v2/checkout/orders/' . rawurlencode($orderId), null, $token);
    $isValid = $res['ok'] && ($res['data']['status'] ?? '') === 'COMPLETED';
    pp_json(200, ['valid' => $isValid, 'revoked' => false, 'orderId' => $orderId]);
}

if ($action === 'webhook' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $webhookId = trim((string) getenv('PAYPAL_WEBHOOK_ID'));
    if ($webhookId === '') {
        pp_json(503, ['error' => 'PAYPAL_WEBHOOK_ID is not configured on this server.']);
    }
    $token = pp_access_token();
    if ($token === null) {
        pp_json(503, ['error' => 'PayPal credentials are not configured.']);
    }

    $verifyPayload = [
        'auth_algo' => (string) ($_SERVER['HTTP_PAYPAL_AUTH_ALGO'] ?? ''),
        'cert_url' => (string) ($_SERVER['HTTP_PAYPAL_CERT_URL'] ?? ''),
        'transmission_id' => (string) ($_SERVER['HTTP_PAYPAL_TRANSMISSION_ID'] ?? ''),
        'transmission_sig' => (string) ($_SERVER['HTTP_PAYPAL_TRANSMISSION_SIG'] ?? ''),
        'transmission_time' => (string) ($_SERVER['HTTP_PAYPAL_TRANSMISSION_TIME'] ?? ''),
        'webhook_id' => $webhookId,
        'webhook_event' => $body,
    ];
    $verify = pp_api_request('POST', '/v1/notifications/verify-webhook-signature', $verifyPayload, $token);
    if (!$verify['ok'] || ($verify['data']['verification_status'] ?? '') !== 'SUCCESS') {
        pp_json(400, ['error' => 'Webhook signature verification failed.']);
    }

    $eventType = (string) ($body['event_type'] ?? '');
    $resource = is_array($body['resource'] ?? null) ? $body['resource'] : [];
    $orderId = (string) ($resource['supplementary_data']['related_ids']['order_id'] ?? $resource['id'] ?? '');
    $revokedEvents = ['PAYMENT.CAPTURE.REFUNDED', 'PAYMENT.CAPTURE.REVERSED', 'PAYMENT.CAPTURE.DENIED'];

    if ($orderId !== '' && in_array($eventType, $revokedEvents, true)) {
        $pdo = db();
        $ins = $pdo->prepare(
            'INSERT OR REPLACE INTO paypal_revocations (order_id, reason, revoked_at) VALUES (:oid, :reason, :at)'
        );
        $ins->execute([':oid' => $orderId, ':reason' => $eventType, ':at' => gmdate('c')]);
        $pdo->prepare("UPDATE match_passes SET status = 'refunded' WHERE order_id = :oid")
            ->execute([':oid' => $orderId]);
        $pdo->prepare("UPDATE jobs SET featured = 0 WHERE featured_order_id = :oid")
            ->execute([':oid' => $orderId]);
    }

    pp_json(200, ['received' => true, 'event_type' => $eventType]);
}

pp_json(400, ['error' => 'Unsupported action.']);
