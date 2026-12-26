import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { generateFirestoreDocId, isValidEmail, sanitizeText } from './validation';

export type EmailNotificationType =
  | 'job_alert'
  | 'application_confirmation'
  | 'employer_applicant'
  | 'payment_receipt';

export interface SendNotificationResult {
  deliveryStatus: 'sent' | 'queued_no_provider' | 'failed';
  providerMessageId: string;
  message?: string;
}

export async function dispatchEmailNotification(params: {
  ownerUid?: string;
  type: EmailNotificationType;
  recipientEmail: string;
  subject: string;
  title: string;
  lines: string[];
  actionUrl?: string;
  actionLabel?: string;
}): Promise<SendNotificationResult> {
  const cleanEmail = params.recipientEmail.trim().slice(0, 160);
  const cleanSubject = sanitizeText(params.subject, 160);
  const bodyPreview = sanitizeText(params.lines.join(' '), 1000);

  let result: SendNotificationResult = {
    deliveryStatus: 'failed',
    providerMessageId: '',
    message: 'Recipient email is missing or invalid.',
  };

  if (isValidEmail(cleanEmail)) {
    try {
      const resp = await fetch('/api/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: params.type,
          recipientEmail: cleanEmail,
          subject: cleanSubject,
          title: sanitizeText(params.title, 120),
          lines: params.lines.slice(0, 12),
          actionUrl: params.actionUrl || window.location.origin,
          actionLabel: params.actionLabel || 'Open EURS',
        }),
      });
      const json = (await resp.json().catch(() => ({}))) as Partial<SendNotificationResult> & {
        error?: string;
      };
      if (resp.ok && json.deliveryStatus) {
        result = {
          deliveryStatus: json.deliveryStatus,
          providerMessageId: String(json.providerMessageId || '').slice(0, 120),
          message: json.message,
        };
      } else {
        result = {
          deliveryStatus: 'failed',
          providerMessageId: '',
          message: json.error || 'Email service returned an error.',
        };
      }
    } catch {
      result = {
        deliveryStatus: 'failed',
        providerMessageId: '',
        message: 'Could not reach email notification endpoint.',
      };
    }
  }

  // Persist audit log to user's private Firestore notifications subcollection when signed in
  if (params.ownerUid) {
    try {
      const notifId = generateFirestoreDocId('ntf');
      await setDoc(doc(db, 'users', params.ownerUid, 'notifications', notifId), {
        ownerId: params.ownerUid,
        type: params.type,
        recipientEmail: cleanEmail,
        subject: cleanSubject,
        bodyPreview,
        deliveryStatus: result.deliveryStatus,
        providerMessageId: result.providerMessageId,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      console.warn('Could not persist email notification log:', err);
    }
  }

  return result;
}
