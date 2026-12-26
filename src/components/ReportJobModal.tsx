import { useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { ShieldAlert, X } from 'lucide-react';
import type { JobListing, ReportReason } from '../types';
import { FIELD_LIMITS, REPORT_REASONS, sanitizeText } from '../utils/validation';

interface ReportJobModalProps {
  job: JobListing | null;
  user: User | null;
  onClose: () => void;
  onSignIn: () => void;
  onSubmitReport: (data: {
    job: JobListing;
    reason: ReportReason;
    details: string;
  }) => Promise<void>;
}

export function ReportJobModal({
  job,
  user,
  onClose,
  onSignIn,
  onSubmitReport,
}: ReportJobModalProps) {
  const [reason, setReason] = useState<ReportReason>('Suspected scam');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!job) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanDetails = sanitizeText(details, FIELD_LIMITS.reportDetailsMax);
    if (cleanDetails.length < 10) {
      setError('Please include a brief explanation (at least 10 characters).');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmitReport({ job, reason, details: cleanDetails });
      setDetails('');
      setReason('Suspected scam');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#111827]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-job-title"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#E4E7EC] rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto meridian-scroll p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E4E7EC]">
          <div>
            <h2
              id="report-job-title"
              className="font-display text-xl font-bold text-[#111827]"
            >
              Report this job
            </h2>
            <p className="mt-1 text-xs text-[#6B7280]">
              {job.title} · {job.company}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report dialog"
            className="p-1.5 text-[#6B7280] hover:text-[#111827] hover:bg-[#F2F4F7] rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 bg-[#F8F9FB] border border-[#E4E7EC] rounded-lg p-4 text-xs text-[#4B5563] space-y-1.5">
          <div className="flex items-center gap-1.5 font-medium text-[#111827]">
            <ShieldAlert className="w-4 h-4 text-[#1D4ED8] shrink-0" />
            <span>Safe job search reminders</span>
          </div>
          <p>
            Legitimate EURS employers never request upfront application fees, bank transfers, or
            identity scans before an interview. Success commissions apply only after a signed start.
          </p>
        </div>

        {!user ? (
          <div className="mt-6 text-center py-4">
            <p className="text-sm text-[#4B5563]">
              Sign in with Google so our team can log and follow up on your listing report.
            </p>
            <button
              type="button"
              onClick={onSignIn}
              className="mt-4 px-5 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors cursor-pointer"
            >
              Sign In with Google
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {error && (
              <div className="px-3.5 py-2.5 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#111827] mb-1.5">
                Reason for report
              </label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value as ReportReason)}
                className="w-full px-3 py-2.5 text-sm text-[#111827] bg-white border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              >
                {REPORT_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#111827] mb-1.5">
                Details
              </label>
              <textarea
                rows={4}
                required
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                maxLength={FIELD_LIMITS.reportDetailsMax}
                placeholder="Describe what seemed inaccurate, misleading, or unsafe about this job listing."
                className="w-full px-3.5 py-2.5 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8] resize-y"
              />
              <div className="mt-1 text-right font-mono text-[11px] text-[#6B7280] tabular-nums">
                {details.length} / {FIELD_LIMITS.reportDetailsMax}
              </div>
            </div>

            <div className="pt-3 border-t border-[#E4E7EC] flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-[#4B5563] hover:text-[#111827] rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 text-sm font-medium text-white bg-[#111827] hover:bg-[#1F2937] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Submit Report'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
