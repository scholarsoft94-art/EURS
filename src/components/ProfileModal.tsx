import { useEffect, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { LogOut, X } from 'lucide-react';
import { LOCALE_OPTIONS } from '../i18n';
import type { SupportedLocale, UserProfileRecord } from '../types';
import { FIELD_LIMITS, sanitizeText, sanitizeUrl } from '../utils/validation';

interface ProfileModalProps {
  open: boolean;
  user: User | null;
  profile: UserProfileRecord | null;
  locale: SupportedLocale;
  onLocaleChange: (next: SupportedLocale) => void;
  onClose: () => void;
  onSaveProfile: (data: {
    displayName: string;
    email: string;
    headline: string;
    location: string;
    portfolioUrl: string;
    linkedinUrl: string;
    resumeUrl: string;
    bio: string;
  }) => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function ProfileModal({
  open,
  user,
  profile,
  locale,
  onLocaleChange,
  onClose,
  onSaveProfile,
  onSignOut,
}: ProfileModalProps) {
  const [displayName, setDisplayName] = useState('');
  const [headline, setHeadline] = useState('');
  const [location, setLocation] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [resumeUrl, setResumeUrl] = useState('');
  const [bio, setBio] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !user) return;
    setDisplayName(profile?.displayName || user.displayName || '');
    setHeadline(profile?.headline || '');
    setLocation(profile?.location || '');
    setPortfolioUrl(profile?.portfolioUrl || '');
    setLinkedinUrl(profile?.linkedinUrl || '');
    setResumeUrl(profile?.resumeUrl || '');
    setBio(profile?.bio || '');
  }, [open, user, profile]);

  if (!open || !user) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveProfile({
        displayName: sanitizeText(
          displayName || user.displayName || 'Candidate',
          FIELD_LIMITS.displayNameMax,
        ),
        email: sanitizeText(user.email || '', FIELD_LIMITS.emailMax),
        headline: sanitizeText(headline, FIELD_LIMITS.headlineMax),
        location: sanitizeText(location, FIELD_LIMITS.locationMax),
        portfolioUrl: sanitizeUrl(portfolioUrl, FIELD_LIMITS.urlMax),
        linkedinUrl: sanitizeUrl(linkedinUrl, FIELD_LIMITS.urlMax),
        resumeUrl: sanitizeUrl(resumeUrl, FIELD_LIMITS.urlMax),
        bio: sanitizeText(bio, FIELD_LIMITS.bioMax),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#111827]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#E4E7EC] rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto meridian-scroll p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E4E7EC]">
          <div>
            <h2 id="profile-modal-title" className="font-display text-xl font-bold text-[#111827]">
              Candidate profile
            </h2>
            <p className="mt-0.5 text-xs text-[#6B7280]">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile dialog"
            className="p-1.5 text-[#6B7280] hover:text-[#111827] hover:bg-[#F2F4F7] rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#111827] mb-1.5">Full name</label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={FIELD_LIMITS.displayNameMax}
                className="w-full px-3 py-2 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#111827] mb-1.5">Location</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                maxLength={FIELD_LIMITS.locationMax}
                placeholder="Berlin, Germany"
                className="w-full px-3 py-2 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#111827] mb-1.5">Headline</label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                maxLength={FIELD_LIMITS.headlineMax}
                placeholder="e.g. Staff Product Designer"
                className="w-full px-3 py-2 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#111827] mb-1.5">
                Interface language
              </label>
              <select
                value={locale}
                onChange={(e) => onLocaleChange(e.target.value as SupportedLocale)}
                className="w-full px-3 py-2 text-sm text-[#111827] bg-white border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              >
                {LOCALE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.nativeLabel} ({opt.label})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#111827] mb-1.5">
                Resume link
              </label>
              <input
                type="url"
                value={resumeUrl}
                onChange={(e) => setResumeUrl(e.target.value)}
                maxLength={FIELD_LIMITS.urlMax}
                placeholder="https://..."
                className="w-full px-3 py-2 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#111827] mb-1.5">
                Portfolio link
              </label>
              <input
                type="url"
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                maxLength={FIELD_LIMITS.urlMax}
                placeholder="https://..."
                className="w-full px-3 py-2 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#111827] mb-1.5">LinkedIn URL</label>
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
            <label className="block text-xs font-medium text-[#111827] mb-1.5">Summary bio</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={FIELD_LIMITS.bioMax}
              placeholder="Used as a quick reference while applying to open jobs."
              className="w-full px-3 py-2 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8] resize-y"
            />
          </div>

          <div className="pt-4 border-t border-[#E4E7EC] flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={async () => {
                await onSignOut();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6B7280] hover:text-red-700 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-[#4B5563] hover:text-[#111827] rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
