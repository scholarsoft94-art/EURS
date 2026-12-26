import 'dotenv/config';
import crypto from 'crypto';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const PAYPAL_CLIENT_ID = (process.env.PAYPAL_CLIENT_ID || '').trim();
const PAYPAL_CLIENT_SECRET = (process.env.PAYPAL_CLIENT_SECRET || '').trim();
const PAYPAL_WEBHOOK_ID = (process.env.PAYPAL_WEBHOOK_ID || '').trim();
const PAYPAL_MODE = process.env.PAYPAL_MODE === 'live' ? 'live' : 'sandbox';
const PAYPAL_BASE_URL =
  PAYPAL_MODE === 'live'
    ? 'https://api-m.paypal.com'
    : 'https://api-m.sandbox.paypal.com';

// In-memory CSPRNG fallback for local preview when PAYMENT_SIGNING_SECRET is not set
const PAYMENT_SIGNING_SECRET =
  (process.env.PAYMENT_SIGNING_SECRET || '').trim() ||
  crypto.randomBytes(32).toString('hex');

const RESEND_API_KEY = (process.env.RESEND_API_KEY || '').trim();
const BREVO_API_KEY = (process.env.BREVO_API_KEY || '').trim();
const EMAIL_FROM = (process.env.EMAIL_FROM || '').trim() || 'EURS <noreply@eurs.app>';

const ALLOWED_CURRENCIES = new Set(['USD', 'EUR', 'GBP', 'CAD', 'CHF']);
const ORDER_ID_PATTERN = /^[A-Z0-9]{8,32}$/;
const REF_ID_PATTERN = /^[a-zA-Z0-9_-]{1,64}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface CatalogEntry {
  amount: string;
  currency: 'USD' | 'EUR';
  description: string;
  durationDays: number;
}

// Authoritative server-side pricing so clients cannot tamper with fixed-tier totals
const FIXED_SKU_CATALOG: Record<string, CatalogEntry> = {
  match_single: {
    amount: '1.00',
    currency: 'USD',
    description: 'EURS Smart Job Match Pass (Single Unlock)',
    durationDays: 7,
  },
  match_monthly: {
    amount: '5.00',
    currency: 'USD',
    description: 'EURS Smart Job Match Pass (30-Day Unlimited)',
    durationDays: 30,
  },
  featured_boost: {
    amount: '199.00',
    currency: 'EUR',
    description: 'EURS Featured Job Boost (30 Days Pinned)',
    durationDays: 30,
  },
  hiring_suite: {
    amount: '149.00',
    currency: 'EUR',
    description: 'EURS Hiring Suite (Monthly CV Directory Access)',
    durationDays: 30,
  },
};

interface ReceiptTokenPayload {
  orderId: string;
  captureId: string;
  sku: string;
  amount: string;
  currency: string;
  issuedAtMs: number;
  expiresAtMs: number;
}

// Bounded in-memory webhook idempotency and refund revocation tracking
const processedWebhookIds = new Map<string, number>();
const revokedOrderIds = new Map<string, { reason: string; atMs: number }>();
const emailRateBuckets = new Map<string, number[]>();

const MAX_TRACKED_EVENTS = 5000;

function trimMap<K, V>(map: Map<K, V>) {
  while (map.size > MAX_TRACKED_EVENTS) {
    const oldest = map.keys().next().value;
    if (oldest === undefined) break;
    map.delete(oldest);
  }
}

function isPayPalConfigured(): boolean {
  return PAYPAL_CLIENT_ID.length > 0 && PAYPAL_CLIENT_SECRET.length > 0;
}

function getEmailProvider(): 'resend' | 'brevo' | 'none' {
  if (RESEND_API_KEY.length > 0) return 'resend';
  if (BREVO_API_KEY.length > 0) return 'brevo';
  return 'none';
}

function signReceiptToken(payload: ReceiptTokenPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', PAYMENT_SIGNING_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyReceiptToken(token: string): ReceiptTokenPayload | null {
  if (typeof token !== 'string' || !token.includes('.') || token.length > 512) {
    return null;
  }
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', PAYMENT_SIGNING_SECRET)
    .update(encoded)
    .digest('base64url');

  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as ReceiptTokenPayload;
    if (
      !parsed ||
      typeof parsed.orderId !== 'string' ||
      typeof parsed.sku !== 'string' ||
      typeof parsed.expiresAtMs !== 'number'
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function checkEmailRateLimit(key: string, maxPerMinute = 20): boolean {
  const now = Date.now();
  const windowStart = now - 60_000;
  const hits = (emailRateBuckets.get(key) || []).filter((ts) => ts > windowStart);
  if (hits.length >= maxPerMinute) {
    emailRateBuckets.set(key, hits);
    return false;
  }
  hits.push(now);
  emailRateBuckets.set(key, hits);
  if (emailRateBuckets.size > 1000) {
    trimMap(emailRateBuckets);
  }
  return true;
}

async function fetchPayPalAccessToken(): Promise<string> {
  const credentials = Buffer.from(`${PAYPAL_CLIENT_ID}:${PAYPAL_CLIENT_SECRET}`).toString('base64');
  const res = await fetch(`${PAYPAL_BASE_URL}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${credentials}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });

  if (!res.ok) {
    throw new Error('Unable to authenticate with PayPal API.');
  }

  const data = (await res.json()) as { access_token?: string };
  if (!data.access_token) {
    throw new Error('PayPal did not return an access token.');
  }
  return data.access_token;
}

function sanitizeDescription(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.trim().slice(0, 120);
  return cleaned.length >= 2 ? cleaned : fallback;
}

function buildEmailHtml(
  title: string,
  bodyLines: string[],
  actionUrl?: string,
  actionLabel?: string,
): string {
  const paragraphs = bodyLines
    .filter((line) => line.trim().length > 0)
    .map(
      (line) =>
        `<p style="margin:0 0 14px;color:#374151;font-size:14px;line-height:1.6;">${escapeHtml(line)}</p>`,
    )
    .join('');

  const safeUrl =
    actionUrl && /^https?:\/\//i.test(actionUrl) ? actionUrl : '';

  const buttonHtml = safeUrl
    ? `<p style="margin:22px 0 6px;"><a href="${escapeHtml(safeUrl)}" style="display:inline-block;background:#1D4ED8;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:600;padding:10px 20px;border-radius:8px;">${escapeHtml(actionLabel || 'Open EURS')}</a></p>`
    : '';

  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:32px 16px;background:#F8F9FB;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E4E7EC;border-radius:12px;padding:32px;">
    <div style="font-size:16px;font-weight:700;color:#111827;margin-bottom:20px;">EURS</div>
    <h1 style="margin:0 0 16px;font-size:20px;line-height:1.3;color:#111827;">${escapeHtml(title)}</h1>
    ${paragraphs}
    ${buttonHtml}
    <div style="margin-top:28px;padding-top:16px;border-top:1px solid #E4E7EC;font-size:12px;color:#6B7280;line-height:1.5;">
      You received this notification from EURS because you submitted an application, saved a job alert, published a job listing, or completed a purchase.
    </div>
  </div>
</body>
</html>`;
}

async function deliverEmailViaProvider(params: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<{ deliveryStatus: 'sent' | 'queued_no_provider' | 'failed'; providerMessageId: string; message?: string }> {
  const provider = getEmailProvider();
  if (provider === 'none') {
    return {
      deliveryStatus: 'queued_no_provider',
      providerMessageId: '',
      message:
        'Notification logged in workspace. Add RESEND_API_KEY (or BREVO_API_KEY) and EMAIL_FROM in Settings → Secrets to send live emails.',
    };
  }

  try {
    if (provider === 'resend') {
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: EMAIL_FROM,
          to: [params.to],
          subject: params.subject,
          text: params.text,
          html: params.html,
        }),
      });
      const json = (await resp.json().catch(() => ({}))) as { id?: string; message?: string };
      if (!resp.ok) {
        return {
          deliveryStatus: 'failed',
          providerMessageId: '',
          message: json.message || 'Resend rejected the email request.',
        };
      }
      return {
        deliveryStatus: 'sent',
        providerMessageId: String(json.id || '').slice(0, 120),
      };
    }

    // Brevo transactional SMTP API
    const senderMatch = EMAIL_FROM.match(/^(.*)<([^>]+)>$/);
    const senderName = senderMatch ? senderMatch[1].trim() || 'EURS' : 'EURS';
    const senderEmail = senderMatch ? senderMatch[2].trim() : EMAIL_FROM;
    const resp = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': BREVO_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sender: { name: senderName, email: senderEmail },
        to: [{ email: params.to }],
        subject: params.subject,
        textContent: params.text,
        htmlContent: params.html,
      }),
    });
    const json = (await resp.json().catch(() => ({}))) as { messageId?: string; message?: string };
    if (!resp.ok) {
      return {
        deliveryStatus: 'failed',
        providerMessageId: '',
        message: json.message || 'Brevo rejected the email request.',
      };
    }
    return {
      deliveryStatus: 'sent',
      providerMessageId: String(json.messageId || '').slice(0, 120),
    };
  } catch (err) {
    console.error('Email delivery error:', err instanceof Error ? err.message : 'Unknown');
    return {
      deliveryStatus: 'failed',
      providerMessageId: '',
      message: 'Unable to reach email provider.',
    };
  }
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Public PayPal configuration endpoint (never returns client secret or webhook ID)
  app.get('/api/paypal/config', (_req: Request, res: Response) => {
    res.json({
      configured: isPayPalConfigured(),
      clientId: isPayPalConfigured() ? PAYPAL_CLIENT_ID : null,
      mode: PAYPAL_MODE,
      webhookConfigured: PAYPAL_WEBHOOK_ID.length > 0,
    });
  });

  // Public Email Notification configuration endpoint (never returns API keys)
  app.get('/api/email/config', (_req: Request, res: Response) => {
    const provider = getEmailProvider();
    res.json({
      configured: provider !== 'none',
      provider,
    });
  });

  // Create PayPal v2 order using server-verified pricing
  app.post('/api/paypal/create-order', async (req: Request, res: Response) => {
    if (!isPayPalConfigured()) {
      res.status(503).json({
        error:
          'PayPal is not configured yet. Add PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET in Settings → Secrets.',
      });
      return;
    }

    try {
      const body = req.body as Record<string, unknown> | undefined;
      const sku = typeof body?.sku === 'string' ? body.sku.trim() : '';
      const rawRef = typeof body?.referenceId === 'string' ? body.referenceId.trim() : '';
      const referenceId = REF_ID_PATTERN.test(rawRef) ? rawRef : undefined;

      let amount = '';
      let currency = 'USD';
      let description = '';

      if (sku in FIXED_SKU_CATALOG) {
        const entry = FIXED_SKU_CATALOG[sku];
        amount = entry.amount;
        currency = entry.currency;
        description = sanitizeDescription(body?.description, entry.description);
      } else if (sku === 'invoice_payment') {
        const numericAmount = Number(body?.amount);
        const requestedCurrency =
          typeof body?.currency === 'string' ? body.currency.trim().toUpperCase() : 'EUR';
        if (
          !Number.isFinite(numericAmount) ||
          numericAmount < 1 ||
          numericAmount > 600000 ||
          !ALLOWED_CURRENCIES.has(requestedCurrency)
        ) {
          res.status(400).json({ error: 'Invalid invoice amount or currency.' });
          return;
        }
        amount = numericAmount.toFixed(2);
        currency = requestedCurrency;
        description = sanitizeDescription(body?.description, 'EURS Billing Statement');
      } else {
        res.status(400).json({ error: 'Invalid payment item SKU.' });
        return;
      }

      const accessToken = await fetchPayPalAccessToken();
      const orderPayload = {
        intent: 'CAPTURE',
        purchase_units: [
          {
            reference_id: referenceId || sku,
            custom_id: sku,
            description,
            amount: {
              currency_code: currency,
              value: amount,
            },
          },
        ],
        application_context: {
          shipping_preference: 'NO_SHIPPING',
          user_action: 'PAY_NOW',
        },
      };

      const ppRes = await fetch(`${PAYPAL_BASE_URL}/v2/checkout/orders`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(orderPayload),
      });

      const ppData = (await ppRes.json()) as { id?: string; message?: string };
      if (!ppRes.ok || !ppData.id) {
        res.status(502).json({
          error: 'Could not create PayPal order. Check your PayPal credentials and mode.',
        });
        return;
      }

      res.json({ orderId: ppData.id, amount, currency, sku });
    } catch (err) {
      console.error('PayPal create-order error:', err instanceof Error ? err.message : 'Unknown error');
      res.status(500).json({ error: 'Unable to start PayPal checkout right now.' });
    }
  });

  // Capture an approved PayPal v2 order strictly against PayPal's API and return signed entitlement token
  app.post('/api/paypal/capture-order', async (req: Request, res: Response) => {
    if (!isPayPalConfigured()) {
      res.status(503).json({
        error: 'PayPal is not configured yet.',
      });
      return;
    }

    try {
      const body = req.body as Record<string, unknown> | undefined;
      const orderId = typeof body?.orderId === 'string' ? body.orderId.trim().toUpperCase() : '';
      const expectedSku =
        typeof body?.expectedSku === 'string' ? body.expectedSku.trim() : '';

      if (!ORDER_ID_PATTERN.test(orderId)) {
        res.status(400).json({ error: 'Invalid PayPal order ID.' });
        return;
      }

      const accessToken = await fetchPayPalAccessToken();
      const ppRes = await fetch(
        `${PAYPAL_BASE_URL}/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        },
      );

      const ppData = (await ppRes.json()) as {
        id?: string;
        status?: string;
        payer?: { email_address?: string };
        purchase_units?: Array<{
          custom_id?: string;
          payments?: {
            captures?: Array<{
              id?: string;
              status?: string;
              amount?: { value?: string; currency_code?: string };
            }>;
          };
        }>;
      };

      if (!ppRes.ok || ppData.status !== 'COMPLETED') {
        res.status(400).json({ error: 'PayPal payment was not completed.' });
        return;
      }

      const unit = ppData.purchase_units?.[0];
      const capture = unit?.payments?.captures?.[0];
      if (!capture || capture.status !== 'COMPLETED') {
        res.status(400).json({ error: 'PayPal capture did not finalize.' });
        return;
      }

      const capturedSku = unit?.custom_id || expectedSku || 'invoice_payment';
      const capturedAmount = capture.amount?.value || '';
      const capturedCurrency = (capture.amount?.currency_code || '').toUpperCase();

      // Verify captured amount/currency matches fixed server-side SKU catalog
      if (capturedSku in FIXED_SKU_CATALOG) {
        const expected = FIXED_SKU_CATALOG[capturedSku];
        if (
          Number(capturedAmount).toFixed(2) !== expected.amount ||
          capturedCurrency !== expected.currency
        ) {
          res.status(400).json({
            error: 'Captured PayPal payment amount did not match the selected plan.',
          });
          return;
        }
      }

      const nowMs = Date.now();
      const durationDays =
        capturedSku in FIXED_SKU_CATALOG
          ? FIXED_SKU_CATALOG[capturedSku].durationDays
          : 30;
      const expiresAtMs = nowMs + durationDays * 24 * 60 * 60 * 1000;

      const tokenPayload: ReceiptTokenPayload = {
        orderId: ppData.id || orderId,
        captureId: capture.id || '',
        sku: capturedSku,
        amount: capturedAmount,
        currency: capturedCurrency,
        issuedAtMs: nowMs,
        expiresAtMs,
      };
      const receiptToken = signReceiptToken(tokenPayload);

      res.json({
        status: 'COMPLETED',
        orderId: tokenPayload.orderId,
        captureId: tokenPayload.captureId,
        sku: capturedSku,
        amount: capturedAmount,
        currency: capturedCurrency,
        payerEmail: ppData.payer?.email_address || '',
        receiptToken,
        expiresAtMs,
      });
    } catch (err) {
      console.error('PayPal capture-order error:', err instanceof Error ? err.message : 'Unknown error');
      res.status(500).json({ error: 'Unable to verify PayPal payment capture.' });
    }
  });

  // Verify a saved entitlement receiptToken (HMAC check + revocation check + optional live PayPal lookup)
  app.post('/api/paypal/verify-entitlement', async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown> | undefined;
    const token = typeof body?.receiptToken === 'string' ? body.receiptToken.trim() : '';
    const orderId = typeof body?.orderId === 'string' ? body.orderId.trim().toUpperCase() : '';

    if (orderId && revokedOrderIds.has(orderId)) {
      res.json({
        valid: false,
        reason: 'refunded_or_reversed',
      });
      return;
    }

    if (token) {
      const payload = verifyReceiptToken(token);
      if (payload) {
        if (revokedOrderIds.has(payload.orderId)) {
          res.json({ valid: false, reason: 'refunded_or_reversed' });
          return;
        }
        if (payload.expiresAtMs < Date.now()) {
          res.json({ valid: false, reason: 'expired' });
          return;
        }
        res.json({ valid: true, mode: 'hmac_verified', payload });
        return;
      }
    }

    // Fallback: live PayPal Orders v2 lookup across restarts when server signing secret rotated
    if (orderId && ORDER_ID_PATTERN.test(orderId) && isPayPalConfigured()) {
      try {
        const accessToken = await fetchPayPalAccessToken();
        const ppRes = await fetch(
          `${PAYPAL_BASE_URL}/v2/checkout/orders/${encodeURIComponent(orderId)}`,
          {
            method: 'GET',
            headers: { Authorization: `Bearer ${accessToken}` },
          },
        );
        if (!ppRes.ok) {
          res.json({ valid: false, reason: 'order_not_found' });
          return;
        }
        const data = (await ppRes.json()) as {
          id?: string;
          status?: string;
          purchase_units?: Array<{
            custom_id?: string;
            payments?: {
              captures?: Array<{
                id?: string;
                status?: string;
                amount?: { value?: string; currency_code?: string };
              }>;
            };
          }>;
        };
        const capture = data.purchase_units?.[0]?.payments?.captures?.[0];
        const isCompleted =
          data.status === 'COMPLETED' && capture?.status === 'COMPLETED';
        res.json({
          valid: isCompleted,
          mode: 'paypal_api_verified',
          reason: isCompleted ? undefined : 'not_completed',
          amount: capture?.amount?.value,
          currency: capture?.amount?.currency_code,
        });
        return;
      } catch (err) {
        console.error('PayPal verify-entitlement lookup error:', err instanceof Error ? err.message : 'Unknown');
      }
    }

    res.json({ valid: false, reason: 'unverifiable_or_demo' });
  });

  // Official PayPal Webhook endpoint with signature verification & idempotency
  app.post('/api/paypal/webhook', async (req: Request, res: Response) => {
    if (!isPayPalConfigured() || !PAYPAL_WEBHOOK_ID) {
      res.status(503).json({
        error: 'PayPal webhook verification is not configured (PAYPAL_WEBHOOK_ID missing).',
      });
      return;
    }

    const transmissionId = req.get('paypal-transmission-id') || '';
    const transmissionTime = req.get('paypal-transmission-time') || '';
    const certUrl = req.get('paypal-cert-url') || '';
    const authAlgo = req.get('paypal-auth-algo') || '';
    const transmissionSig = req.get('paypal-transmission-sig') || '';

    if (!transmissionId || !transmissionTime || !certUrl || !authAlgo || !transmissionSig) {
      res.status(400).json({ error: 'Missing required PayPal webhook signature headers.' });
      return;
    }

    const event = req.body as {
      id?: string;
      event_type?: string;
      resource?: {
        id?: string;
        supplementary_data?: {
          related_ids?: { order_id?: string; capture_id?: string };
        };
      };
    };

    try {
      const accessToken = await fetchPayPalAccessToken();
      const verifyRes = await fetch(
        `${PAYPAL_BASE_URL}/v1/notifications/verify-webhook-signature`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            auth_algo: authAlgo,
            cert_url: certUrl,
            transmission_id: transmissionId,
            transmission_sig: transmissionSig,
            transmission_time: transmissionTime,
            webhook_id: PAYPAL_WEBHOOK_ID,
            webhook_event: event,
          }),
        },
      );

      const verifyData = (await verifyRes.json()) as { verification_status?: string };
      if (!verifyRes.ok || verifyData.verification_status !== 'SUCCESS') {
        res.status(400).json({ error: 'Invalid PayPal webhook signature.' });
        return;
      }

      const eventId = typeof event.id === 'string' ? event.id : '';
      if (eventId && processedWebhookIds.has(eventId)) {
        res.json({ received: true, duplicate: true });
        return;
      }
      if (eventId) {
        processedWebhookIds.set(eventId, Date.now());
        trimMap(processedWebhookIds);
      }

      const eventType = String(event.event_type || '');
      const relatedOrderId = String(
        event.resource?.supplementary_data?.related_ids?.order_id || '',
      ).toUpperCase();

      if (
        (eventType === 'PAYMENT.CAPTURE.REFUNDED' ||
          eventType === 'PAYMENT.CAPTURE.REVERSED' ||
          eventType === 'PAYMENT.CAPTURE.DENIED') &&
        relatedOrderId
      ) {
        revokedOrderIds.set(relatedOrderId, { reason: eventType, atMs: Date.now() });
        trimMap(revokedOrderIds);
      }

      console.log(`PayPal webhook verified: ${eventType || 'UNKNOWN'} (${eventId || 'no-id'})`);
      res.json({ received: true, eventType });
    } catch (err) {
      console.error('PayPal webhook error:', err instanceof Error ? err.message : 'Unknown error');
      res.status(500).json({ error: 'Webhook verification failed.' });
    }
  });

  // Transactional email notifications endpoint (supports Resend or Brevo; cleanly logs when unconfigured)
  app.post('/api/email/send', async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown> | undefined;
    const type = typeof body?.type === 'string' ? body.type.trim() : '';
    const recipientEmail =
      typeof body?.recipientEmail === 'string' ? body.recipientEmail.trim().slice(0, 160) : '';
    const subject =
      typeof body?.subject === 'string' ? body.subject.trim().slice(0, 160) : '';
    const title =
      typeof body?.title === 'string' ? body.title.trim().slice(0, 120) : subject;
    const rawLines = Array.isArray(body?.lines)
      ? body.lines.map((l) => String(l).trim().slice(0, 500)).slice(0, 12)
      : [];
    const actionUrl = typeof body?.actionUrl === 'string' ? body.actionUrl.trim().slice(0, 300) : '';
    const actionLabel =
      typeof body?.actionLabel === 'string' ? body.actionLabel.trim().slice(0, 40) : 'Open EURS';

    const allowedTypes = new Set([
      'job_alert',
      'application_confirmation',
      'employer_applicant',
      'payment_receipt',
    ]);
    if (!allowedTypes.has(type) || !EMAIL_PATTERN.test(recipientEmail) || subject.length < 2) {
      res.status(400).json({ error: 'Invalid email notification payload.' });
      return;
    }

    const rateKey = `${req.ip || 'local'}:${recipientEmail.toLowerCase()}`;
    if (!checkEmailRateLimit(rateKey, 20)) {
      res.status(429).json({ error: 'Too many notifications sent. Please wait a minute.' });
      return;
    }

    const text = [title, '', ...rawLines, ...(actionUrl ? ['', `${actionLabel}: ${actionUrl}`] : [])].join('\n');
    const html = buildEmailHtml(title, rawLines, actionUrl, actionLabel);

    const result = await deliverEmailViaProvider({
      to: recipientEmail,
      subject,
      text,
      html,
    });

    res.json({
      deliveryStatus: result.deliveryStatus,
      providerMessageId: result.providerMessageId,
      message: result.message,
    });
  });

  if (!IS_PRODUCTION) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexPath = path.resolve(distDir, 'index.html');
      if (indexPath.startsWith(distDir + path.sep) && fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `EURS server running on port ${PORT} (PayPal ${isPayPalConfigured() ? PAYPAL_MODE : 'unconfigured'}, Email ${getEmailProvider()})`,
    );
  });
}

void startServer();
