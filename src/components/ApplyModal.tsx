import { useEffect, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { X } from 'lucide-react';
import type { JobListing, UserProfileRecord } from '../types';
import {
  FIELD_LIMITS,
  formatSalary,
  isValidEmail,
  sanitizeText,
  sanitizeUrl,
} from '../utils/validation';

interface ApplyModalProps {
  job: JobListing | null;
  user: User | null;
  profile: UserProfileRecord | null;
  onClose: () => void;
  onSignIn: () => void;
  onSubmitApplication: (data: {
    job: JobListing;
    applicantName: string;
    applicantEmail: string;
    portfolioUrl: string;
    linkedinUrl: string;
    coverNote: string;
  }) => Promise<void>;
}

export function ApplyModal({
  job,
  user,
  profile,
  onClose,
  onSignIn,
  onSubmitApplication,
}: ApplyModalProps) {
  const [applicantName, setApplicantName] = useState('');
  const [applicantEmail, setApplicantEmail] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [coverNote, setCoverNote] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!job) return;
    setApplicantName(profile?.displayName || user?.displayName || '');
    setApplicantEmail(profile?.email || user?.email || '');
    setPortfolioUrl(profile?.portfolioUrl || profile?.resumeUrl || '');
    setLinkedinUrl(profile?.linkedinUrl || '');
    setCoverNote('');
    setError('');
  }, [job, user, profile]);

  if (!job) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanName = sanitizeText(applicantName, FIELD_LIMITS.displayNameMax);
    const cleanEmail = sanitizeText(applicantEmail, FIELD_LIMITS.emailMax);

    if (!cleanName) {
      setError('Please enter your full name.');
      return;
    }
    if (!isValidEmail(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitApplication({
        job,
        applicantName: cleanName,
        applicantEmail: cleanEmail,
        portfolioUrl: sanitizeUrl(portfolioUrl, FIELD_LIMITS.urlMax),
        linkedinUrl: sanitizeUrl(linkedinUrl, FIELD_LIMITS.urlMax),
        coverNote: sanitizeText(coverNote, FIELD_LIMITS.coverNoteMax),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit application.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#111827]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="apply-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#E4E7EC] rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto meridian-scroll p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E4E7EC]">
          <div>
            <h2 id="apply-modal-title" className="font-display text-xl font-bold text-[#111827]">
              Apply for {job.title}
            </h2>
            <p className="mt-1 text-xs text-[#6B7280]">
              {job.company} · {job.location} ·{' '}
              <span className="font-mono text-[#111827] tabular-nums">
                {formatSalary(job.salaryMin, job.salaryMax, job.currency)}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close application form"
            className="p-1.5 text-[#6B7280] hover:text-[#111827] hover:bg-[#F2F4F7] rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!user ? (
          <div className="py-8 text-center">
            <p className="text-sm text-[#4B5563] leading-relaxed max-w-sm mx-auto">
              Sign in with Google to save this application to your private tracker and pre-fill your
              details on future jobs.
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-[#4B5563] hover:text-[#111827] rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onSignIn}
                className="px-5 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors cursor-pointer"
              >
                Sign In with Google
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {error && (
              <div className="px-3.5 py-2.5 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Full name
                </label>
                <input
                  type="text"
                  required
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  maxLength={FIELD_LIMITS.displayNameMax}
                  className="w-full px-3 py-2 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Email address
                </label>
                <input
                  type="email"
                  required
                  value={applicantEmail}
                  onChange={(e) => setApplicantEmail(e.target.value)}
                  maxLength={FIELD_LIMITS.emailMax}
                  className="w-full px-3 py-2 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#111827] mb-1.5">
                Resume or portfolio link (optional)
              </label>
              <input
                type="url"
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                maxLength={FIELD_LIMITS.urlMax}
                placeholder="https://yoursite.com/resume"
                className="w-full px-3 py-2 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#111827] mb-1.5">
                LinkedIn profile (optional)
              </label>
              <input
                type="url"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                maxLength={FIELD_LIMITS.urlMax}
                placeholder="https://linkedin.com/in/..."
                className="w-full px-3 py-2 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#111827] mb-1.5">
                Short note to the hiring team (optional)
              </label>
              <textarea
                rows={4}
                value={coverNote}
                onChange={(e) => setCoverNote(e.target.value)}
                maxLength={FIELD_LIMITS.coverNoteMax}
                placeholder="Share a relevant project or why this job stands out to you."
                className="w-full px-3 py-2 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8] resize-y"
              />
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
                className="px-5 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Submit Application'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
