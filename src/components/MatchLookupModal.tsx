import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Download,
  Lock,
  Search,
  Sparkles,
  Unlock,
  X,
} from 'lucide-react';
import { CANDIDATE_MATCH_PRICING } from '../data/mobilityData';
import type {
  JobListing,
  MatchPassState,
  MatchPassTier,
  PublicCandidateRecord,
  WorkMode,
} from '../types';
import {
  COUNTRIES,
  formatSalary,
  LANGUAGES,
  parseCommaList,
  WORK_MODES,
} from '../utils/validation';
import { CompanyMonogram } from './CompanyMonogram';
import {
  PayPalCheckoutButton,
  type PayPalCaptureSuccess,
} from './PayPalCheckoutButton';

interface MatchLookupModalProps {
  open: boolean;
  initialTier?: MatchPassTier;
  jobs: JobListing[];
  myPublicCv: PublicCandidateRecord | null;
  matchPass: MatchPassState | null;
  isSignedIn: boolean;
  onClose: () => void;
  onUnlockPass: (
    tier: MatchPassTier,
    summaryLabel: string,
    payment?: PayPalCaptureSuccess,
  ) => Promise<void>;
  onOpenJob: (jobId: string) => void;
  onOpenLegal?: (tab: 'privacy' | 'terms' | 'refunds' | 'eu-compliance') => void;
}

interface ScoredMatch {
  job: JobListing;
  score: number;
  matchedSkills: string[];
  missingSkills: string[];
  languageMatch: boolean;
  countryMatch: boolean;
  workModeMatch: boolean;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function MatchLookupModal({
  open,
  initialTier = 'single',
  jobs,
  myPublicCv,
  matchPass,
  isSignedIn,
  onClose,
  onUnlockPass,
  onOpenJob,
  onOpenLegal,
}: MatchLookupModalProps) {
  const [selectedTier, setSelectedTier] = useState<MatchPassTier>(initialTier);
  const [targetKeyword, setTargetKeyword] = useState('');
  const [skillsInput, setSkillsInput] = useState('');
  const [country, setCountry] = useState('All');
  const [language, setLanguage] = useState('English');
  const [workMode, setWorkMode] = useState<'All' | WorkMode>('All');
  const [minSalary, setMinSalary] = useState(0);
  const [unlocking, setUnlocking] = useState(false);
  const [payPalConfigured, setPayPalConfigured] = useState<boolean | null>(null);

  useEffect(() => {
    setSelectedTier(initialTier);
  }, [initialTier, open]);

  useEffect(() => {
    if (!open) return;
    if (myPublicCv) {
      setTargetKeyword((prev) => prev || myPublicCv.headline || '');
      setSkillsInput((prev) => prev || myPublicCv.skills.join(', '));
      setCountry((prev) => (prev === 'All' && myPublicCv.country ? myPublicCv.country : prev));
      setLanguage((prev) =>
        myPublicCv.languages[0] ? myPublicCv.languages[0] : prev,
      );
    }
  }, [open, myPublicCv]);

  const rankedMatches: ScoredMatch[] = useMemo(() => {
    const querySkills = parseCommaList(skillsInput, 20, 40).map((s) => s.toLowerCase());
    const kw = targetKeyword.trim().toLowerCase();
    const targetLang = language.trim().toLowerCase();

    return jobs
      .map((job) => {
        const hay =
          `${job.title} ${job.company} ${job.department} ${job.summary} ${job.skills.join(' ')}`.toLowerCase();
        const kwHit = kw
          ? hay.includes(kw) ||
            kw
              .split(/\s+/)
              .filter((w) => w.length > 2)
              .some((word) => hay.includes(word))
          : false;

        const jobSkills = job.skills.map((s) => s.trim()).filter(Boolean);
        const matchedSkills: string[] = [];
        const missingSkills: string[] = [];

        if (querySkills.length > 0) {
          for (const skill of jobSkills) {
            const low = skill.toLowerCase();
            const matched = querySkills.some((qs) => qs.includes(low) || low.includes(qs));
            if (matched) matchedSkills.push(skill);
            else missingSkills.push(skill);
          }
        }

        const languageMatch =
          language === 'All' || job.language.trim().toLowerCase() === targetLang;
        const countryMatch =
          country === 'All' ||
          job.country === country ||
          job.workMode === 'Remote';
        const workModeMatch = workMode === 'All' || job.workMode === workMode;
        const salaryMatch = minSalary <= 0 || job.salaryMax >= minSalary;

        const skillRatio =
          querySkills.length > 0 && jobSkills.length > 0
            ? matchedSkills.length / jobSkills.length
            : kwHit
              ? 0.72
              : 0.3;

        let score = Math.round(
          skillRatio * 55 +
            (kwHit ? 15 : 0) +
            (languageMatch ? 12 : 0) +
            (countryMatch ? 10 : 0) +
            (workModeMatch ? 5 : 0) +
            (salaryMatch ? 3 : 0),
        );
        if (!salaryMatch) score = Math.max(10, score - 25);
        score = Math.max(0, Math.min(99, score));

        return {
          job,
          score,
          matchedSkills,
          missingSkills,
          languageMatch,
          countryMatch,
          workModeMatch,
        };
      })
      .sort((a, b) => b.score - a.score || b.job.salaryMax - a.job.salaryMax);
  }, [jobs, skillsInput, targetKeyword, country, language, workMode, minSalary]);

  const strongCount = rankedMatches.filter((m) => m.score >= 55).length;

  const isUnlocked = Boolean(matchPass && matchPass.expiresAtMs > Date.now());

  const getSummaryLabel = () =>
    [
      targetKeyword.trim() || 'All matching jobs',
      country !== 'All' ? country : 'Global',
      workMode !== 'All' ? workMode : 'All modes',
    ].join(' · ');

  const handleConfirmUnlock = async (payment?: PayPalCaptureSuccess) => {
    setUnlocking(true);
    try {
      await onUnlockPass(selectedTier, getSummaryLabel(), payment);
    } finally {
      setUnlocking(false);
    }
  };

  const handleExportReport = () => {
    const top = rankedMatches.slice(0, 15);
    const rowsHtml = top
      .map(
        (m) => `<tr>
          <td><strong>${escapeHtml(m.job.title)}</strong><br/><span style="color:#6B7280;font-size:12px">${escapeHtml(m.job.company)} · ${escapeHtml(m.job.country)} · ${escapeHtml(m.job.workMode)}</span></td>
          <td style="font-family:ui-monospace,monospace">${escapeHtml(formatSalary(m.job.salaryMin, m.job.salaryMax, m.job.currency))}</td>
          <td style="font-family:ui-monospace,monospace;font-weight:700;color:#1D4ED8">${m.score}%</td>
          <td style="font-size:12px">${escapeHtml(m.matchedSkills.join(', ') || 'General match')}</td>
        </tr>`,
      )
      .join('');

    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>EURS Matched Jobs Report</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color: #111827; max-width: 820px; margin: 40px auto; padding: 0 24px; }
  h1 { margin: 0 0 6px; font-size: 24px; }
  p { margin: 0 0 20px; color: #4B5563; font-size: 13px; }
  table { width: 100%; border-collapse: collapse; }
  th, td { text-align: left; padding: 12px 10px; border-bottom: 1px solid #E5E7EB; font-size: 13px; vertical-align: top; }
  th { font-size: 12px; color: #6B7280; background: #F8F9FB; }
</style>
</head>
<body>
  <h1>EURS Automated Job Match Report</h1>
  <p>Criteria: ${escapeHtml(targetKeyword || 'All titles')} · Skills: ${escapeHtml(skillsInput || 'Any')} · Country: ${escapeHtml(country)} · Language: ${escapeHtml(language)} · ${top.length} ranked jobs.</p>
  <table>
    <thead><tr><th>Job & Company</th><th>Salary</th><th>Match</th><th>Matched Skills</th></tr></thead>
    <tbody>${rowsHtml}</tbody>
  </table>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'EURS-Job-Match-Report.html';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#111827]/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="match-lookup-title"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#E4E7EC] rounded-xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E4E7EC] flex items-start justify-between gap-4 shrink-0">
          <div>
            <div className="text-xs font-medium text-[#1D4ED8] flex items-center gap-1.5">
              {isUnlocked ? (
                <>
                  <Unlock className="w-3.5 h-3.5" />
                  Unlocked · {matchPass?.tier === 'monthly' ? 'Unlimited 30-day Pass' : 'Single Match Scan'}
                </>
              ) : (
                <>
                  <Search className="w-3.5 h-3.5" />
                  Automated Job Lookup & Match Scan
                </>
              )}
            </div>
            <h2
              id="match-lookup-title"
              className="mt-1 font-display text-xl font-bold text-[#111827]"
            >
              Let EURS scan every open job for you
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close job lookup dialog"
            className="p-1.5 text-[#6B7280] hover:text-[#111827] rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 meridian-scroll">
          {/* Criteria Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#111827] mb-1.5">
                Target job title or keyword
              </label>
              <input
                type="text"
                value={targetKeyword}
                onChange={(e) => setTargetKeyword(e.target.value)}
                placeholder="e.g. Backend Engineer, Product Designer"
                className="w-full px-3.5 py-2 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#111827] mb-1.5">
                Your key skills (comma-separated)
              </label>
              <input
                type="text"
                value={skillsInput}
                onChange={(e) => setSkillsInput(e.target.value)}
                placeholder="e.g. TypeScript, React, SQL, Python"
                className="w-full px-3.5 py-2 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#111827] mb-1.5">Country</label>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full px-3 py-2 text-xs font-medium text-[#111827] bg-white border border-[#E4E7EC] rounded-lg"
              >
                <option value="All">Any country</option>
                {COUNTRIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#111827] mb-1.5">Language</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full px-3 py-2 text-xs font-medium text-[#111827] bg-white border border-[#E4E7EC] rounded-lg"
              >
                <option value="All">Any language</option>
                {LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#111827] mb-1.5">Work mode</label>
              <select
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value as 'All' | WorkMode)}
                className="w-full px-3 py-2 text-xs font-medium text-[#111827] bg-white border border-[#E4E7EC] rounded-lg"
              >
                <option value="All">Any mode</option>
                {WORK_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#111827] mb-1.5">Min salary</label>
              <select
                value={minSalary}
                onChange={(e) => setMinSalary(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs font-medium text-[#111827] bg-white border border-[#E4E7EC] rounded-lg"
              >
                <option value={0}>Any salary</option>
                <option value={60000}>60k+</option>
                <option value={90000}>90k+</option>
                <option value={120000}>120k+</option>
                <option value={150000}>150k+</option>
              </select>
            </div>
          </div>

          {/* Live summary line */}
          <div className="bg-[#F8F9FB] border border-[#E4E7EC] rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="text-[#374151]">
              Scanned <span className="font-mono font-medium text-[#111827] tabular-nums">{jobs.length}</span> open jobs ·{' '}
              <span className="font-mono font-medium text-[#1D4ED8] tabular-nums">
                {strongCount} strong matches
              </span>{' '}
              found for your profile.
            </div>
            {isUnlocked && (
              <button
                type="button"
                onClick={handleExportReport}
                className="inline-flex items-center gap-1.5 font-medium text-[#1D4ED8] hover:underline cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export Match Report
              </button>
            )}
          </div>

          {/* Unlocked Results vs Hybrid Paywall */}
          {isUnlocked ? (
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-[#111827]">
                Top ranked matches ({Math.min(rankedMatches.length, 10)} shown)
              </div>
              {rankedMatches.slice(0, 10).map((m) => (
                <button
                  key={m.job.id}
                  type="button"
                  onClick={() => {
                    onOpenJob(m.job.id);
                    onClose();
                  }}
                  className="w-full text-left bg-white border border-[#E4E7EC] hover:border-[#1D4ED8] rounded-xl p-4 flex items-start justify-between gap-4 transition-colors cursor-pointer"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <CompanyMonogram
                      initials={m.job.companyInitials}
                      color={m.job.companyColor}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="text-xs text-[#6B7280] truncate">
                        {m.job.company} · {m.job.country} · {m.job.workMode}
                      </div>
                      <div className="font-display text-sm font-semibold text-[#111827] truncate">
                        {m.job.title}
                      </div>
                      <div className="mt-1 text-[11px] text-[#4B5563]">
                        {m.matchedSkills.length > 0
                          ? `Matched: ${m.matchedSkills.join(', ')}`
                          : `${m.job.department} · ${m.job.language}`}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono text-sm font-semibold text-[#1D4ED8] tabular-nums">
                      {m.score}% match
                    </div>
                    <div className="font-mono text-xs text-[#111827] tabular-nums mt-0.5">
                      {formatSalary(m.job.salaryMin, m.job.salaryMax, m.job.currency)}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-5">
              {/* Preview of top 3 locked matches so value is visible before paying */}
              <div className="space-y-2">
                <div className="text-xs font-medium text-[#6B7280]">
                  Preview of top ranked matches (unlock to reveal company names & apply links)
                </div>
                {rankedMatches.slice(0, 3).map((m, idx) => (
                  <div
                    key={m.job.id}
                    className="bg-[#F8F9FB] border border-[#E4E7EC] rounded-lg px-4 py-3 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="text-xs text-[#6B7280] flex items-center gap-1.5">
                        <Lock className="w-3 h-3 shrink-0" />
                        <span>Match #{idx + 1} · {m.job.country} · {m.job.workMode}</span>
                      </div>
                      <div className="text-sm font-medium text-[#111827] blur-[3px] select-none mt-0.5">
                        {m.job.title} at {m.job.company}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono text-sm font-semibold text-[#1D4ED8] tabular-nums">
                        {m.score}% match
                      </div>
                      <div className="font-mono text-[11px] text-[#4B5563] tabular-nums">
                        {formatSalary(m.job.salaryMin, m.job.salaryMax, m.job.currency)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Dual-tier Pass Picker: $1 Single Scan vs $5 Monthly Bundle */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setSelectedTier('single')}
                  className={`text-left p-5 rounded-xl border transition-colors cursor-pointer ${
                    selectedTier === 'single'
                      ? 'border-[#1D4ED8] bg-[#EFF6FF]/60 ring-1 ring-[#1D4ED8]/15'
                      : 'border-[#E4E7EC] bg-white hover:border-[#C5CCD6]'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display text-base font-semibold text-[#111827]">
                      Single Match Scan
                    </span>
                    <span className="font-mono text-xl font-medium text-[#1D4ED8] tabular-nums">
                      ${CANDIDATE_MATCH_PRICING.singleScanUsd}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#4B5563] leading-relaxed">
                    One-time lookup unlock for the full catalog and this ranked match report.
                  </p>
                  <ul className="mt-3 space-y-1.5 text-xs text-[#374151]">
                    <li className="flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                      Unlocks all {jobs.length} open jobs today
                    </li>
                    <li className="flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                      Ranked CV match % & HTML report
                    </li>
                  </ul>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedTier('monthly')}
                  className={`text-left p-5 rounded-xl border transition-colors cursor-pointer ${
                    selectedTier === 'monthly'
                      ? 'border-[#1D4ED8] bg-[#EFF6FF]/60 ring-1 ring-[#1D4ED8]/15'
                      : 'border-[#E4E7EC] bg-white hover:border-[#C5CCD6]'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display text-base font-semibold text-[#111827] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#1D4ED8]" />
                      30-Day Unlimited Pass
                    </span>
                    <span className="font-mono text-xl font-medium text-[#1D4ED8] tabular-nums">
                      ${CANDIDATE_MATCH_PRICING.monthlyPassUsd}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#4B5563] leading-relaxed">
                    Best value — avoids repeat card fees with unlimited scans for 30 days.
                  </p>
                  <ul className="mt-3 space-y-1.5 text-xs text-[#374151]">
                    <li className="flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                      Full Jobs board unlocked for 30 days
                    </li>
                    <li className="flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                      Unlimited re-scans & report exports
                    </li>
                  </ul>
                </button>
              </div>

              {/* Official PayPal Checkout (server-verified Orders v2) */}
              <div className="bg-white border border-[#E4E7EC] rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#111827]">
                    Pay with PayPal or Card
                  </span>
                  <span className="font-mono font-medium text-[#1D4ED8] tabular-nums">
                    $
                    {selectedTier === 'monthly'
                      ? `${CANDIDATE_MATCH_PRICING.monthlyPassUsd}.00`
                      : `${CANDIDATE_MATCH_PRICING.singleScanUsd}.00`}{' '}
                    USD
                  </span>
                </div>
                <PayPalCheckoutButton
                  sku={selectedTier === 'monthly' ? 'match_monthly' : 'match_single'}
                  currency="USD"
                  description={
                    selectedTier === 'monthly'
                      ? 'EURS 30-Day Unlimited Job Lookup Pass'
                      : 'EURS Automated Job Lookup Pass (Single Unlock)'
                  }
                  onConfigStatus={(configured) => setPayPalConfigured(configured)}
                  onSuccess={(result) => handleConfirmUnlock(result)}
                />
                {!isSignedIn && payPalConfigured && (
                  <p className="text-[11px] text-[#6B7280]">
                    Sign in with Google first so your pass follows you across devices and saves a
                    permanent receipt to Billing.
                  </p>
                )}
                <p className="text-[11px] text-[#6B7280] leading-relaxed">
                  Optional self-service digital tool — applying directly to jobs never requires a
                  fee. By completing checkout you acknowledge immediate digital delivery under our{' '}
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenLegal?.('terms');
                    }}
                    className="text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    Terms
                  </button>{' '}
                  and{' '}
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenLegal?.('refunds');
                    }}
                    className="text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    Refund Policy
                  </button>
                  .
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#E4E7EC] flex flex-wrap items-center justify-between gap-3 shrink-0 bg-[#F8F9FB]">
          <span className="text-xs text-[#6B7280]">
            Free preview always includes {CANDIDATE_MATCH_PRICING.freePreviewJobs} open jobs.
          </span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#4B5563] hover:text-[#111827] rounded-lg cursor-pointer"
            >
              {isUnlocked ? 'Done' : 'Keep free preview'}
            </button>
            {!isUnlocked && !payPalConfigured && (
              <button
                type="button"
                disabled={unlocking}
                onClick={() => handleConfirmUnlock()}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 rounded-lg cursor-pointer"
              >
                {unlocking
                  ? 'Unlocking...'
                  : selectedTier === 'monthly'
                    ? `Demo Unlock ($${CANDIDATE_MATCH_PRICING.monthlyPassUsd})`
                    : `Demo Unlock ($${CANDIDATE_MATCH_PRICING.singleScanUsd})`}
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
