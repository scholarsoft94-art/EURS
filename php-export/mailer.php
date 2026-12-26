<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

/**
 * Determine active transactional email provider from server environment.
 * Set RESEND_API_KEY or BREVO_API_KEY and EMAIL_FROM in your server env.
 */
function eurs_email_provider(): string
{
    if (trim((string) getenv('RESEND_API_KEY')) !== '') {
        return 'resend';
    }
    if (trim((string) getenv('BREVO_API_KEY')) !== '') {
        return 'brevo';
    }
    return 'none';
}

function eurs_escape_email_html(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function eurs_build_email_html(string $subject, string $bodyText): string
{
    $safeSubject = eurs_escape_email_html($subject);
    $paragraphs = preg_split("/\r\n|\r|\n/", trim($bodyText)) ?: [];
    $bodyHtml = '';
    foreach ($paragraphs as $line) {
        $trimmed = trim($line);
        if ($trimmed === '') {
            continue;
        }
        $bodyHtml .= '<p style="margin:0 0 12px;color:#374151;font-size:14px;line-height:1.6;">'
            . eurs_escape_email_html($trimmed)
            . '</p>';
    }

    return '<!doctype html><html><body style="margin:0;padding:24px;background:#F8F9FB;font-family:Arial,sans-serif;">'
        . '<div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E4E7EC;border-radius:12px;padding:28px;">'
        . '<div style="font-size:18px;font-weight:700;color:#111827;margin-bottom:4px;">EURS</div>'
        . '<h1 style="font-size:20px;font-weight:600;color:#111827;margin:12px 0 16px;">' . $safeSubject . '</h1>'
        . $bodyHtml
        . '<hr style="border:0;border-top:1px solid #E4E7EC;margin:20px 0 12px;">'
        . '<p style="margin:0;color:#6B7280;font-size:12px;">You received this transactional alert from your EURS account.</p>'
        . '</div></body></html>';
}

function eurs_http_post_json(string $url, array $headers, array $payload): array
{
    $body = json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($body === false) {
        return ['ok' => false, 'status' => 0, 'body' => 'json_encode failed'];
    }

    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_HTTPHEADER => $headers,
            CURLOPT_POSTFIELDS => $body,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 12,
        ]);
        $response = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $error = curl_error($ch);
        curl_close($ch);
        if ($response === false) {
            return ['ok' => false, 'status' => 0, 'body' => $error];
        }
        return ['ok' => $status >= 200 && $status < 300, 'status' => $status, 'body' => (string) $response];
    }

    $context = stream_context_create([
        'http' => [
            'method' => 'POST',
            'header' => implode("\r\n", $headers),
            'content' => $body,
            'timeout' => 12,
            'ignore_errors' => true,
        ],
    ]);
    $response = @file_get_contents($url, false, $context);
    $status = 0;
    if (isset($http_response_header[0]) && preg_match('#\s(\d{3})\s#', $http_response_header[0], $m)) {
        $status = (int) $m[1];
    }
    return [
        'ok' => $response !== false && $status >= 200 && $status < 300,
        'status' => $status,
        'body' => $response === false ? 'stream request failed' : (string) $response,
    ];
}

/**
 * Send a transactional email via Resend or Brevo and record delivery status in SQLite.
 * Gracefully records `queued_no_provider` when no email API key is configured.
 */
function eurs_send_and_log_email(
    int $userId,
    string $type,
    string $toEmail,
    string $subject,
    string $summary,
    string $bodyText
): string {
    $cleanEmail = trim($toEmail);
    $cleanSubject = sanitize_text($subject, 160);
    $cleanSummary = sanitize_text($summary, 280);
    $cleanBody = sanitize_text($bodyText, 4000);
    $provider = eurs_email_provider();
    $deliveryStatus = 'queued_no_provider';
    $providerMessageId = '';

    if (filter_var($cleanEmail, FILTER_VALIDATE_EMAIL)) {
        $fromAddress = trim((string) getenv('EMAIL_FROM'));
        if ($fromAddress === '') {
            $fromAddress = 'EURS <notifications@eurs.local>';
        }
        $html = eurs_build_email_html($cleanSubject, $cleanBody);

        if ($provider === 'resend') {
            $apiKey = trim((string) getenv('RESEND_API_KEY'));
            $res = eurs_http_post_json(
                'https://api.resend.com/emails',
                [
                    'Authorization: Bearer ' . $apiKey,
                    'Content-Type: application/json',
                ],
                [
                    'from' => $fromAddress,
                    'to' => [$cleanEmail],
                    'subject' => $cleanSubject,
                    'html' => $html,
                    'text' => $cleanBody,
                ]
            );
            if ($res['ok']) {
                $deliveryStatus = 'sent';
                $decoded = json_decode($res['body'], true);
                if (is_array($decoded) && isset($decoded['id'])) {
                    $providerMessageId = sanitize_text((string) $decoded['id'], 120);
                }
            } else {
                $deliveryStatus = 'failed';
            }
        } elseif ($provider === 'brevo') {
            $apiKey = trim((string) getenv('BREVO_API_KEY'));
            $senderEmail = $fromAddress;
            if (preg_match('/<([^>]+)>/', $fromAddress, $m)) {
                $senderEmail = trim($m[1]);
            }
            $res = eurs_http_post_json(
                'https://api.brevo.com/v3/smtp/email',
                [
                    'api-key: ' . $apiKey,
                    'Content-Type: application/json',
                ],
                [
                    'sender' => ['name' => 'EURS', 'email' => $senderEmail],
                    'to' => [['email' => $cleanEmail]],
                    'subject' => $cleanSubject,
                    'htmlContent' => $html,
                    'textContent' => $cleanBody,
                ]
            );
            if ($res['ok']) {
                $deliveryStatus = 'sent';
                $decoded = json_decode($res['body'], true);
                if (is_array($decoded) && isset($decoded['messageId'])) {
                    $providerMessageId = sanitize_text((string) $decoded['messageId'], 120);
                }
            } else {
                $deliveryStatus = 'failed';
            }
        }
    } else {
        $deliveryStatus = 'failed';
    }

    log_notification(
        $userId,
        $type,
        $cleanEmail,
        $cleanSubject,
        $cleanSummary,
        $deliveryStatus,
        $provider,
        $providerMessageId
    );

    return $deliveryStatus;
}
