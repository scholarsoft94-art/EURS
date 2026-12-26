import { useEffect, useRef, useState } from 'react';
import type { Currency } from '../types';

export type PayPalSku =
  | 'match_single'
  | 'match_monthly'
  | 'featured_boost'
  | 'hiring_suite'
  | 'invoice_payment';

export interface PayPalCaptureSuccess {
  orderId: string;
  captureId: string;
  amount: string;
  currency: string;
  payerEmail: string;
  sku?: string;
  receiptToken?: string;
  expiresAtMs?: number;
}

interface PayPalCheckoutButtonProps {
  sku: PayPalSku;
  amount?: number;
  currency: Currency;
  description: string;
  referenceId?: string;
  onSuccess: (result: PayPalCaptureSuccess) => void | Promise<void>;
  onConfigStatus?: (configured: boolean, mode: 'sandbox' | 'live') => void;
}

interface PayPalButtonsInstance {
  render: (container: HTMLElement) => Promise<void>;
  close?: () => Promise<void>;
}

interface PayPalNamespace {
  Buttons: (config: {
    style?: {
      layout?: 'vertical' | 'horizontal';
      color?: 'gold' | 'blue' | 'silver' | 'white' | 'black';
      shape?: 'rect' | 'pill';
      label?: 'paypal' | 'checkout' | 'buynow' | 'pay';
      height?: number;
    };
    createOrder: () => Promise<string>;
    onApprove: (data: { orderID: string }) => Promise<void>;
    onError: (err: unknown) => void;
    onCancel?: () => void;
  }) => PayPalButtonsInstance;
}

declare global {
  interface Window {
    paypal?: PayPalNamespace;
    __eursPayPalLoadedKey?: string;
  }
}

const VALID_CURRENCIES = new Set<Currency>(['USD', 'EUR', 'GBP', 'CAD', 'CHF']);

let configPromise: Promise<{
  configured: boolean;
  clientId: string | null;
  mode: 'sandbox' | 'live';
}> | null = null;

function loadPayPalConfig() {
  if (!configPromise) {
    configPromise = fetch('/api/paypal/config')
      .then(async (res) => {
        if (!res.ok) return { configured: false, clientId: null, mode: 'sandbox' as const };
        const data = (await res.json()) as {
          configured?: boolean;
          clientId?: string | null;
          mode?: 'sandbox' | 'live';
        };
        return {
          configured: Boolean(data.configured && data.clientId),
          clientId: data.clientId || null,
          mode: data.mode === 'live' ? ('live' as const) : ('sandbox' as const),
        };
      })
      .catch(() => ({ configured: false, clientId: null, mode: 'sandbox' as const }));
  }
  return configPromise;
}

function loadPayPalSdk(clientId: string, currency: Currency): Promise<PayPalNamespace> {
  const safeCurrency = VALID_CURRENCIES.has(currency) ? currency : 'USD';
  const loadKey = `${clientId}:${safeCurrency}`;

  if (window.paypal && window.__eursPayPalLoadedKey === loadKey) {
    return Promise.resolve(window.paypal);
  }

  return new Promise((resolve, reject) => {
    const existing = document.getElementById('eurs-paypal-sdk');
    if (existing) {
      existing.remove();
      delete window.paypal;
      delete window.__eursPayPalLoadedKey;
    }

    const script = document.createElement('script');
    script.id = 'eurs-paypal-sdk';
    script.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(
      clientId,
    )}&currency=${encodeURIComponent(safeCurrency)}&intent=capture&components=buttons`;
    script.async = true;
    script.onload = () => {
      if (window.paypal) {
        window.__eursPayPalLoadedKey = loadKey;
        resolve(window.paypal);
      } else {
        reject(new Error('PayPal SDK loaded without initializing buttons.'));
      }
    };
    script.onerror = () => reject(new Error('Could not load PayPal Checkout script.'));
    document.head.appendChild(script);
  });
}

export function PayPalCheckoutButton({
  sku,
  amount,
  currency,
  description,
  referenceId,
  onSuccess,
  onConfigStatus,
}: PayPalCheckoutButtonProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [status, setStatus] = useState<'loading' | 'unconfigured' | 'ready' | 'processing' | 'error'>(
    'loading',
  );
  const [mode, setMode] = useState<'sandbox' | 'live'>('sandbox');
  const [errorMessage, setErrorMessage] = useState('');

  const onSuccessRef = useRef(onSuccess);
  const onConfigStatusRef = useRef(onConfigStatus);
  useEffect(() => {
    onSuccessRef.current = onSuccess;
    onConfigStatusRef.current = onConfigStatus;
  }, [onSuccess, onConfigStatus]);

  useEffect(() => {
    let cancelled = false;
    let buttonsInstance: PayPalButtonsInstance | null = null;

    const mount = async () => {
      setStatus('loading');
      setErrorMessage('');

      const cfg = await loadPayPalConfig();
      if (cancelled) return;

      setMode(cfg.mode);
      onConfigStatusRef.current?.(cfg.configured, cfg.mode);

      if (!cfg.configured || !cfg.clientId) {
        setStatus('unconfigured');
        return;
      }

      try {
        const paypal = await loadPayPalSdk(cfg.clientId, currency);
        if (cancelled || !containerRef.current) return;

        containerRef.current.replaceChildren();
        buttonsInstance = paypal.Buttons({
          style: {
            layout: 'horizontal',
            color: 'blue',
            shape: 'rect',
            label: 'paypal',
            height: 40,
          },
          createOrder: async () => {
            setErrorMessage('');
            const res = await fetch('/api/paypal/create-order', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                sku,
                amount,
                currency,
                description,
                referenceId,
              }),
            });
            const data = (await res.json()) as { orderId?: string; error?: string };
            if (!res.ok || !data.orderId) {
              throw new Error(data.error || 'Could not start PayPal checkout.');
            }
            return data.orderId;
          },
          onApprove: async (data) => {
            setStatus('processing');
            setErrorMessage('');
            try {
              const res = await fetch('/api/paypal/capture-order', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ orderId: data.orderID, expectedSku: sku }),
              });
              const capture = (await res.json()) as PayPalCaptureSuccess & {
                status?: string;
                error?: string;
              };
              if (!res.ok || capture.status !== 'COMPLETED') {
                throw new Error(capture.error || 'Payment capture could not be verified.');
              }
              await onSuccessRef.current({
                orderId: capture.orderId,
                captureId: capture.captureId,
                amount: capture.amount,
                currency: capture.currency,
                payerEmail: capture.payerEmail,
                sku: capture.sku,
                receiptToken: capture.receiptToken,
                expiresAtMs: capture.expiresAtMs,
              });
              if (!cancelled) setStatus('ready');
            } catch (err) {
              if (!cancelled) {
                setErrorMessage(
                  err instanceof Error ? err.message : 'Unable to complete PayPal capture.',
                );
                setStatus('error');
              }
            }
          },
          onError: () => {
            if (!cancelled) {
              setErrorMessage('PayPal checkout encountered an error. Please try again.');
              setStatus('error');
            }
          },
          onCancel: () => {
            if (!cancelled) {
              setErrorMessage('PayPal checkout was cancelled.');
              setStatus('ready');
            }
          },
        });

        await buttonsInstance.render(containerRef.current);
        if (!cancelled) setStatus('ready');
      } catch (err) {
        if (!cancelled) {
          setErrorMessage(err instanceof Error ? err.message : 'PayPal could not initialize.');
          setStatus('error');
        }
      }
    };

    void mount();

    return () => {
      cancelled = true;
      if (buttonsInstance?.close) {
        void buttonsInstance.close().catch(() => {});
      }
    };
  }, [sku, amount, currency, description, referenceId]);

  if (status === 'unconfigured') {
    return (
      <div className="bg-[#F8F9FB] border border-[#E4E7EC] rounded-lg px-4 py-3 text-xs text-[#4B5563] leading-relaxed">
        <strong className="text-[#111827]">PayPal ready to activate:</strong> Add{' '}
        <span className="font-mono text-[#111827]">PAYPAL_CLIENT_ID</span> and{' '}
        <span className="font-mono text-[#111827]">PAYPAL_CLIENT_SECRET</span> in{' '}
        <strong className="text-[#111827]">Settings → Secrets</strong> (and optional{' '}
        <span className="font-mono text-[#111827]">PAYPAL_MODE=live</span>) to accept live PayPal
        and card payments.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {status === 'loading' && (
        <div className="h-10 rounded-lg bg-[#F2F4F7] animate-pulse flex items-center justify-center text-xs text-[#6B7280]">
          Loading PayPal Checkout...
        </div>
      )}
      {status === 'processing' && (
        <div className="h-10 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-center text-xs font-medium text-[#1D4ED8]">
          Verifying PayPal capture...
        </div>
      )}
      <div ref={containerRef} className={status === 'processing' ? 'hidden' : 'min-h-[42px]'} />
      {mode === 'sandbox' && status === 'ready' && (
        <div className="text-[11px] text-[#6B7280]">
          PayPal Sandbox mode active — test transactions only.
        </div>
      )}
      {errorMessage && (
        <div className="px-3 py-2 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg">
          {errorMessage}
        </div>
      )}
    </div>
  );
}
