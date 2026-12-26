import { useEffect, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  Bell,
  Bookmark,
  Download,
  ExternalLink,
  Lock,
  Mail,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  ApplicationStatus,
  CommissionAgreementRecord,
  CommissionPartyType,
  CommissionStatus,
  Currency,
  EmailNotificationRecord,
  IncomingApplicantRecord,
  JobAlertRecord,
  JobApplicationRecord,
  JobListing,
  PublicCandidateRecord,
  SavedJobRecord,
} from '../types';
import { EMPLOYER_PRICING } from '../data/mobilityData';
import {
  addDaysIso,
  COMMISSION_STATUSES,
  COUNTRIES,
  CURRENCIES,
  FIELD_LIMITS,
  formatCurrencyAmount,
  formatShortDate,
  parseCommaList,
  sanitizeText,
  sanitizeUrl,
} from '../utils/validation';
import { CompanyMonogram } from './CompanyMonogram';
import { PayPalCheckoutButton } from './PayPalCheckoutButton';

export type BillingItemType = 'success' | 'featured' | 'suite';

export type WorkspaceTab =
  | 'applications'
  | 'saved'
  | 'cv'
  | 'alerts'
  | 'inbox'
  | 'commissions';

interface ApplicationsViewProps {
  user: User | null;
  onSignIn: () => void;
  initialTab?: WorkspaceTab;
  savedJobs: SavedJobRecord[];
  applications: JobApplicationRecord[];
  allOpenJobs: JobListing[];
  jobAlerts: JobAlertRecord[];
  notifications: EmailNotificationRecord[];
  incomingApplicants: IncomingApplicantRecord[];
  commissions: CommissionAgreementRecord[];
  myPublicCv: PublicCandidateRecord | null;
  loading: boolean;
  onRemoveSaved: (jobId: string) => void;
  onOpenSavedJob: (jobId: string) => void;
  onUpdateApplication: (
    applicationId: string,
    patch: { status?: ApplicationStatus; notes?: string },
  ) => Promise<void>;
  onDeleteApplication: (applicationId: string) => Promise<void>;
  onSavePublicCv: (payload: Omit<PublicCandidateRecord, 'ownerId' | 'updatedAtMs'>) => Promise<void>;
  onRunAlert: (alert: JobAlertRecord) => void;
  onSendAlertDigest: (alert: JobAlertRecord) => Promise<void>;
  onDeleteAlert: (alertId: string) => Promise<void>;
  onUpdateIncomingApplicant: (
    applicant: IncomingApplicantRecord,
    patch: { status?: ApplicationStatus; reviewerNotes?: string },
  ) => Promise<void>;
  onCreateCommission: (payload: {
    itemType?: BillingItemType;
    partyType: CommissionPartyType;
    jobTitle: string;
    company: string;
    annualSalary: number;
    currency: Currency;
    startDate: string;
  }) => Promise<void>;
  onUpdateCommissionStatus: (
    commissionId: string,
    status: CommissionStatus,
  ) => Promise<void>;
  onDeleteCommission: (commissionId: string) => Promise<void>;
  onBrowseJobs: () => void;
  onOpenPostJob: () => void;
}

const STATUS_OPTIONS: ApplicationStatus[] = [
  'Applied',
  'Screening',
  'Interviewing',
  'Offer',
  'Withdrawn',
];

const STATUS_STYLE: Record<ApplicationStatus, string> = {
  Applied: 'text-[#1D4ED8]',
  Screening: 'text-[#0369A1]',
  Interviewing: 'text-[#B45309]',
  Offer: 'text-[#15803D]',
  Withdrawn: 'text-[#6B7280]',
};

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function triggerDownload(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function countAlertMatches(alert: JobAlertRecord, jobs: JobListing[]): number {
  const kw = alert.keyword.trim().toLowerCase();
  return jobs.filter((job) => {
    if (kw) {
      const hay =
        `${job.title} ${job.company} ${job.department} ${job.summary} ${job.skills.join(' ')}`.toLowerCase();
      if (!hay.includes(kw)) return false;
    }
    if (alert.country !== 'All' && job.country !== alert.country) return false;
    if (alert.language !== 'All' && job.language !== alert.language) return false;
    if (alert.department !== 'All' && job.department !== alert.department) return false;
    if (alert.workMode !== 'All' && job.workMode !== alert.workMode) return false;
    if (alert.minSalary > 0 && job.salaryMax < alert.minSalary) return false;
    return true;
  }).length;
}

export function ApplicationsView({
  user,
  onSignIn,
  initialTab = 'applications',
  savedJobs,
  applications,
  allOpenJobs,
  jobAlerts,
  notifications,
  incomingApplicants,
  commissions,
  myPublicCv,
  loading,
  onRemoveSaved,
  onOpenSavedJob,
  onUpdateApplication,
  onDeleteApplication,
  onSavePublicCv,
  onRunAlert,
  onSendAlertDigest,
  onDeleteAlert,
  onUpdateIncomingApplicant,
  onCreateCommission,
  onUpdateCommissionStatus,
  onDeleteCommission,
  onBrowseJobs,
  onOpenPostJob,
}: ApplicationsViewProps) {
  const [tab, setTab] = useState<WorkspaceTab>(initialTab);
  const [sendingAlertId, setSendingAlertId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'All' | ApplicationStatus>('All');
  const [editingApp, setEditingApp] = useState<JobApplicationRecord | null>(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  // Incoming applicant review notes modal
  const [reviewingApplicant, setReviewingApplicant] = useState<IncomingApplicantRecord | null>(null);
  const [reviewerNotesDraft, setReviewerNotesDraft] = useState('');
  const [savingReviewNotes, setSavingReviewNotes] = useState(false);

  // CV Builder form state
  const [cvDisplayName, setCvDisplayName] = useState('');
  const [cvHeadline, setCvHeadline] = useState('');
  const [cvCountry, setCvCountry] = useState('Germany');
  const [cvCity, setCvCity] = useState('');
  const [cvYears, setCvYears] = useState('3');
  const [cvLanguages, setCvLanguages] = useState('English');
  const [cvSkills, setCvSkills] = useState('');
  const [cvSummary, setCvSummary] = useState('');
  const [cvExperience, setCvExperience] = useState('');
  const [cvEducation, setCvEducation] = useState('');
  const [cvPortfolio, setCvPortfolio] = useState('');
  const [cvRelocation, setCvRelocation] = useState(true);
  const [cvDiscoverable, setCvDiscoverable] = useState(false);
  const [cvSaving, setCvSaving] = useState(false);
  const [cvError, setCvError] = useState('');

  // Employer Billing & Success Statement form state
  const [billingItemType, setBillingItemType] = useState<BillingItemType>('success');
  const [commParty] = useState<CommissionPartyType>('Employer');
  const [commTitle, setCommTitle] = useState('');
  const [commCompany, setCommCompany] = useState('');
  const [commSalary, setCommSalary] = useState('95000');
  const [commCurrency, setCommCurrency] = useState<Currency>('EUR');
  const [commStartDate, setCommStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().slice(0, 10);
  });
  const [commCreating, setCommCreating] = useState(false);
  const [commError, setCommError] = useState('');
  const [payingStatementId, setPayingStatementId] = useState<string | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!user) return;
    setCvDisplayName(myPublicCv?.displayName || user.displayName || '');
    setCvHeadline(myPublicCv?.headline || '');
    setCvCountry(myPublicCv?.country || 'Germany');
    setCvCity(myPublicCv?.city || '');
    setCvYears(String(myPublicCv?.yearsExperience ?? 3));
    setCvLanguages(myPublicCv?.languages?.join(', ') || 'English');
    setCvSkills(myPublicCv?.skills?.join(', ') || '');
    setCvSummary(myPublicCv?.summary || '');
    setCvExperience(myPublicCv?.experienceSummary || '');
    setCvEducation(myPublicCv?.educationSummary || '');
    setCvPortfolio(myPublicCv?.portfolioUrl || '');
    setCvRelocation(myPublicCv?.openToRelocation ?? true);
    setCvDiscoverable(myPublicCv?.discoverable ?? false);
  }, [myPublicCv, user]);

  if (!user) {
    return (
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-lg mx-auto bg-white border border-[#E4E7EC] rounded-xl p-10 text-center">
          <h1 className="font-display text-2xl font-bold text-[#111827]">
            Keep your job search organized
          </h1>
          <p className="mt-3 text-sm text-[#4B5563] leading-relaxed">
            Sign in with Google to bookmark jobs, build a shareable CV, save job alerts, track
            applications, review incoming applicants, and manage employer billing statements.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={onSignIn}
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors cursor-pointer"
            >
              Sign In with Google
            </button>
            <button
              type="button"
              onClick={onBrowseJobs}
              className="px-4 py-2.5 text-sm font-medium text-[#111827] bg-white border border-[#E4E7EC] hover:bg-[#F8F9FB] rounded-lg transition-colors cursor-pointer"
            >
              Browse Jobs
            </button>
          </div>
        </div>
      </div>
    );
  }

  const filteredApps =
    statusFilter === 'All'
      ? applications
      : applications.filter((a) => a.status === statusFilter);

  const countByStatus = (status: ApplicationStatus) =>
    applications.filter((a) => a.status === status).length;

  const openNotesEditor = (app: JobApplicationRecord) => {
    setEditingApp(app);
    setNotesDraft(app.notes || '');
  };

  const handleSaveNotes = async () => {
    if (!editingApp) return;
    setSavingNotes(true);
    try {
      await onUpdateApplication(editingApp.id, {
        notes: notesDraft.trim().slice(0, FIELD_LIMITS.notesMax),
      });
      setEditingApp(null);
    } finally {
      setSavingNotes(false);
    }
  };

  const handleSaveReviewNotes = async () => {
    if (!reviewingApplicant) return;
    setSavingReviewNotes(true);
    try {
      await onUpdateIncomingApplicant(reviewingApplicant, {
        reviewerNotes: reviewerNotesDraft.trim().slice(0, FIELD_LIMITS.notesMax),
      });
      setReviewingApplicant(null);
    } finally {
      setSavingReviewNotes(false);
    }
  };

  const handleSaveCvSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setCvError('');
    const cleanName = sanitizeText(cvDisplayName, FIELD_LIMITS.displayNameMax);
    const cleanHeadline = sanitizeText(cvHeadline, FIELD_LIMITS.headlineMax);
    const years = Math.max(0, Math.min(60, Math.round(Number(cvYears) || 0)));

    if (cleanName.length < 1) {
      setCvError('Display name is required.');
      return;
    }
    if (cleanHeadline.length < 2) {
      setCvError('Please enter a short headline (e.g. Senior Frontend Engineer).');
      return;
    }

    setCvSaving(true);
    try {
      await onSavePublicCv({
        displayName: cleanName,
        headline: cleanHeadline,
        country: sanitizeText(cvCountry, FIELD_LIMITS.countryMax),
        city: sanitizeText(cvCity, 80),
        yearsExperience: years,
        languages: parseCommaList(cvLanguages, FIELD_LIMITS.candidateLanguagesMax, 40),
        skills: parseCommaList(cvSkills, FIELD_LIMITS.candidateSkillsMax, 40),
        summary: sanitizeText(cvSummary, FIELD_LIMITS.bioMax),
        experienceSummary: sanitizeText(cvExperience, FIELD_LIMITS.experienceSummaryMax),
        educationSummary: sanitizeText(cvEducation, FIELD_LIMITS.educationSummaryMax),
        portfolioUrl: sanitizeUrl(cvPortfolio, FIELD_LIMITS.urlMax),
        openToRelocation: cvRelocation,
        discoverable: cvDiscoverable,
      });
    } catch (err) {
      setCvError(err instanceof Error ? err.message : 'Unable to save CV.');
    } finally {
      setCvSaving(false);
    }
  };

  const handleExportCv = () => {
    const safeLangs = parseCommaList(cvLanguages, 10, 40).join(', ');
    const safeSkills = parseCommaList(cvSkills, 20, 40).join(', ');
    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(cvDisplayName || 'Candidate CV')} — EURS CV</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color: #111827; max-width: 780px; margin: 40px auto; padding: 0 24px; line-height: 1.55; }
  h1 { margin: 0; font-size: 28px; }
  .sub { color: #1D4ED8; font-weight: 600; margin-top: 4px; }
  .meta { color: #4B5563; font-size: 13px; margin-top: 8px; padding-bottom: 16px; border-bottom: 1px solid #E5E7EB; }
  h2 { font-size: 14px; text-transform: uppercase; letter-spacing: .04em; color: #6B7280; margin-top: 24px; margin-bottom: 8px; }
  p { margin: 0; white-space: pre-line; font-size: 14px; }
</style>
</head>
<body>
  <h1>${escapeHtml(cvDisplayName)}</h1>
  <div class="sub">${escapeHtml(cvHeadline)}</div>
  <div class="meta">${escapeHtml([cvCity, cvCountry].filter(Boolean).join(', '))} · ${escapeHtml(cvYears)} yrs experience · Languages: ${escapeHtml(safeLangs)} · ${cvRelocation ? 'Open to relocation' : 'Local / remote'}</div>
  <h2>Profile Summary</h2><p>${escapeHtml(cvSummary)}</p>
  <h2>Skills</h2><p>${escapeHtml(safeSkills)}</p>
  <h2>Experience</h2><p>${escapeHtml(cvExperience)}</p>
  <h2>Education</h2><p>${escapeHtml(cvEducation)}</p>
  ${cvPortfolio ? `<h2>Portfolio</h2><p>${escapeHtml(cvPortfolio)}</p>` : ''}
</body>
</html>`;
    triggerDownload(`EURS-CV-${(cvDisplayName || 'profile').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.html`, html);
  };

  const handleCreateCommissionSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setCommError('');
    const cleanTitle = sanitizeText(
      billingItemType === 'suite' ? commTitle || 'EURS Hiring Suite (Monthly)' : commTitle,
      FIELD_LIMITS.jobTitleMax,
    );
    const cleanCompany = sanitizeText(commCompany, FIELD_LIMITS.companyMax);
    const salaryNum =
      billingItemType === 'success' ? Math.round(Number(commSalary)) : 0;

    if (cleanCompany.length < 2) {
      setCommError('Enter a company name.');
      return;
    }
    if (billingItemType !== 'suite' && cleanTitle.length < 2) {
      setCommError('Enter a job title.');
      return;
    }
    if (
      billingItemType === 'success' &&
      (!Number.isFinite(salaryNum) || salaryNum < 1000 || salaryNum > 2000000)
    ) {
      setCommError('Enter a valid annual base salary.');
      return;
    }

    setCommCreating(true);
    try {
      await onCreateCommission({
        itemType: billingItemType,
        partyType: commParty,
        jobTitle: cleanTitle,
        company: cleanCompany,
        annualSalary: salaryNum,
        currency: billingItemType === 'success' ? commCurrency : 'EUR',
        startDate: commStartDate,
      });
      setCommTitle('');
      setCommCompany('');
    } catch (err) {
      setCommError(err instanceof Error ? err.message : 'Unable to create invoice.');
    } finally {
      setCommCreating(false);
    }
  };

  const handleDownloadInvoice = (item: CommissionAgreementRecord) => {
    const isFlatFee = item.ratePercent === 0;
    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(item.invoiceNumber)} — EURS Billing Statement</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color: #111827; max-width: 720px; margin: 40px auto; padding: 0 24px; }
  .head { display: flex; justify-content: space-between; border-bottom: 2px solid #111827; padding-bottom: 16px; }
  table { width: 100%; border-collapse: collapse; margin-top: 24px; }
  th, td { text-align: left; padding: 12px 8px; border-bottom: 1px solid #E5E7EB; font-size: 14px; }
  .right { text-align: right; font-family: ui-monospace, monospace; }
  .total td { font-weight: 700; font-size: 16px; border-top: 2px solid #111827; }
  .note { margin-top: 28px; padding: 14px; background: #F8F9FB; border: 1px solid #E4E7EC; font-size: 13px; color: #4B5563; }
</style>
</head>
<body>
  <div class="head">
    <div><strong>EURS</strong><br/><span style="font-size:13px;color:#6B7280">${isFlatFee ? 'Employer Service Invoice' : 'Success-Based Placement Statement'}</span></div>
    <div style="text-align:right;font-size:13px"><strong>${escapeHtml(item.invoiceNumber)}</strong><br/>Status: ${escapeHtml(item.status)}</div>
  </div>
  <p style="font-size:14px;margin-top:20px"><strong>Account:</strong> ${escapeHtml(item.partyType)}<br/><strong>Item / Job:</strong> ${escapeHtml(item.jobTitle)}<br/><strong>Company:</strong> ${escapeHtml(item.company)}<br/><strong>Effective date:</strong> ${escapeHtml(item.startDate)}${isFlatFee ? '' : `<br/><strong>90-day guarantee until:</strong> ${escapeHtml(item.guaranteeUntil)}`}</p>
  <table>
    <thead><tr><th>Description</th><th class="right">Amount</th></tr></thead>
    <tbody>
      ${isFlatFee
        ? `<tr><td>${escapeHtml(item.jobTitle)} (flat employer fee)</td><td class="right">${escapeHtml(formatCurrencyAmount(item.commissionAmount, item.currency))}</td></tr>`
        : `<tr><td>Annual base salary benchmark</td><td class="right">${escapeHtml(formatCurrencyAmount(item.annualSalary, item.currency))}</td></tr>
      <tr><td>Success commission rate (${escapeHtml(String(item.ratePercent))}%)</td><td class="right">${escapeHtml(formatCurrencyAmount(item.commissionAmount, item.currency))}</td></tr>`}
      <tr class="total"><td>${isFlatFee ? 'Total Invoice Amount' : 'Total Due Upon Start'}</td><td class="right">${escapeHtml(formatCurrencyAmount(item.commissionAmount, item.currency))}</td></tr>
    </tbody>
  </table>
  <div class="note">${isFlatFee
    ? item.partyType === 'Candidate'
      ? 'This receipt covers your optional EURS automated job lookup pass. No card is automatically charged from this demo statement.'
      : 'This invoice covers optional employer visibility or sourcing tools. No card is automatically charged from this workspace statement.'
    : `Zero upfront fees apply. This commission is protected by the EURS 90-day placement guarantee through ${escapeHtml(item.guaranteeUntil)}.`}</div>
</body>
</html>`;
    triggerDownload(`${item.invoiceNumber}.html`, html);
  };

  const previewRate = billingItemType === 'success' ? EMPLOYER_PRICING.successFeePercent : 0;
  const previewFee =
    billingItemType === 'featured'
      ? EMPLOYER_PRICING.featuredBoostEur
      : billingItemType === 'suite'
        ? EMPLOYER_PRICING.recruiterSuiteMonthlyEur
        : Math.round(((Number(commSalary) || 0) * previewRate) / 100);
  const previewGuarantee = addDaysIso(
    commStartDate,
    billingItemType === 'featured' ? EMPLOYER_PRICING.featuredBoostDays : billingItemType === 'suite' ? 30 : EMPLOYER_PRICING.guaranteeDays,
  );

  const tabs: { id: WorkspaceTab; label: string }[] = [
    { id: 'applications', label: `Applications (${applications.length})` },
    { id: 'saved', label: `Saved (${savedJobs.length})` },
    { id: 'cv', label: 'CV Builder' },
    { id: 'alerts', label: `Alerts (${jobAlerts.length})` },
    { id: 'inbox', label: `Applicants (${incomingApplicants.length})` },
    { id: 'commissions', label: `Billing (${commissions.length})` },
  ];

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col gap-4 pb-6 border-b border-[#E4E7EC]">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#111827]">
            Your workspace
          </h1>
          <p className="mt-1.5 text-sm text-[#4B5563]">
            Applications, saved jobs, structured CV builder, job alerts, incoming employer inbox,
            and billing statements.
          </p>
        </div>

        {/* Segmented tabs */}
        <div
          className="inline-flex flex-wrap items-center p-1 bg-[#F2F4F7] rounded-lg self-start"
          role="tablist"
          aria-label="Workspace sections"
        >
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === item.id
                  ? 'bg-white text-[#111827] shadow-xs'
                  : 'text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="mt-6 space-y-3">
          {[0, 1, 2].map((n) => (
            <div key={n} className="h-16 bg-white border border-[#E4E7EC] rounded-lg animate-pulse" />
          ))}
        </div>
      ) : tab === 'applications' ? (
        <div className="mt-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
            {[
              { label: 'Total applied', value: applications.length },
              { label: 'Screening', value: countByStatus('Screening') },
              { label: 'Interviewing', value: countByStatus('Interviewing') },
              { label: 'Offers', value: countByStatus('Offer') },
            ].map((metric) => (
              <div
                key={metric.label}
                className="bg-white border border-[#E4E7EC] rounded-xl px-5 py-4"
              >
                <div className="text-xs text-[#6B7280]">{metric.label}</div>
                <div className="mt-1 font-mono text-2xl font-medium text-[#111827] tabular-nums">
                  {metric.value}
                </div>
              </div>
            ))}
          </div>

          {applications.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['All', ...STATUS_OPTIONS] as ('All' | ApplicationStatus)[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      statusFilter === st
                        ? 'bg-[#111827] text-white'
                        : 'text-[#4B5563] hover:bg-[#F2F4F7] hover:text-[#111827]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
              <span className="text-xs text-[#6B7280] tabular-nums">
                Showing {filteredApps.length} of {applications.length}
              </span>
            </div>
          )}

          {applications.length === 0 ? (
            <div className="bg-white border border-[#E4E7EC] rounded-xl px-6 py-16 text-center">
              <h2 className="font-display text-lg font-semibold text-[#111827]">
                No applications submitted yet
              </h2>
              <p className="mt-2 text-sm text-[#4B5563] max-w-md mx-auto">
                Apply to any open job on the Jobs board and it will appear here automatically so
                you can track interview progress and keep private notes.
              </p>
              <button
                type="button"
                onClick={onBrowseJobs}
                className="mt-6 px-5 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors cursor-pointer"
              >
                Explore Open Jobs
              </button>
            </div>
          ) : filteredApps.length === 0 ? (
            <div className="bg-white border border-[#E4E7EC] rounded-xl px-6 py-12 text-center">
              <p className="text-sm text-[#4B5563]">
                No applications with status &ldquo;{statusFilter}&rdquo;.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-[#E4E7EC] rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[760px]">
                  <thead>
                    <tr className="border-b border-[#E4E7EC] bg-[#F8F9FB] text-xs font-medium text-[#6B7280]">
                      <th className="py-3 px-5">Job & Company</th>
                      <th className="py-3 px-4">Location</th>
                      <th className="py-3 px-4">Compensation</th>
                      <th className="py-3 px-4">Applied</th>
                      <th className="py-3 px-4">Stage</th>
                      <th className="py-3 px-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E7EC] text-sm">
                    {filteredApps.map((app) => {
                      const isWithdrawn = app.status === 'Withdrawn';
                      return (
                        <tr key={app.id} className="hover:bg-[#F8F9FB]/70 transition-colors">
                          <td className="py-3.5 px-5">
                            <button
                              type="button"
                              onClick={() => onOpenSavedJob(app.jobId)}
                              className="text-left group cursor-pointer"
                            >
                              <div className="font-medium text-[#111827] group-hover:text-[#1D4ED8] transition-colors">
                                {app.jobTitle}
                              </div>
                              <div className="text-xs text-[#6B7280]">{app.company}</div>
                            </button>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[#4B5563]">
                            {app.location} · {app.workMode}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-xs text-[#111827] tabular-nums whitespace-nowrap">
                            {app.salaryDisplay}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-xs text-[#6B7280] tabular-nums whitespace-nowrap">
                            {formatShortDate(app.createdAtMs)}
                          </td>
                          <td className="py-3.5 px-4">
                            {isWithdrawn ? (
                              <span
                                className="inline-flex items-center gap-1 text-xs font-medium text-[#6B7280]"
                                title="Withdrawn applications cannot change stage"
                              >
                                <Lock className="w-3 h-3" />
                                Withdrawn
                              </span>
                            ) : (
                              <select
                                aria-label={`Status for ${app.jobTitle}`}
                                value={app.status}
                                onChange={(e) =>
                                  onUpdateApplication(app.id, {
                                    status: e.target.value as ApplicationStatus,
                                  })
                                }
                                className={`py-1 pl-2 pr-6 text-xs font-medium bg-white border border-[#E4E7EC] hover:border-[#D1D5DB] rounded-md focus:outline-none focus:border-[#1D4ED8] cursor-pointer ${STATUS_STYLE[app.status]}`}
                              >
                                {STATUS_OPTIONS.map((st) => (
                                  <option key={st} value={st} className="text-[#111827]">
                                    {st}
                                  </option>
                                ))}
                              </select>
                            )}
                          </td>
                          <td className="py-3.5 px-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => openNotesEditor(app)}
                                className="text-xs font-medium text-[#4B5563] hover:text-[#1D4ED8] transition-colors cursor-pointer"
                              >
                                {app.notes ? 'Edit notes' : 'Add notes'}
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteApplication(app.id)}
                                aria-label={`Delete application for ${app.jobTitle}`}
                                className="p-1.5 text-[#6B7280] hover:text-red-700 rounded transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      ) : tab === 'saved' ? (
        <div className="mt-6">
          {savedJobs.length === 0 ? (
            <div className="bg-white border border-[#E4E7EC] rounded-xl px-6 py-16 text-center">
              <Bookmark className="w-7 h-7 text-[#9CA3AF] mx-auto mb-3" strokeWidth={1.5} />
              <h2 className="font-display text-lg font-semibold text-[#111827]">
                No saved jobs yet
              </h2>
              <p className="mt-2 text-sm text-[#4B5563] max-w-md mx-auto">
                Click the bookmark icon on any listing to save it here for later review.
              </p>
              <button
                type="button"
                onClick={onBrowseJobs}
                className="mt-6 px-5 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors cursor-pointer"
              >
                Browse Jobs
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {savedJobs.map((item) => (
                <div
                  key={item.id}
                  className="bg-white border border-[#E4E7EC] rounded-xl p-5 flex flex-col"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <CompanyMonogram
                        initials={item.companyInitials || 'CO'}
                        color="#1E3A5F"
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="text-xs text-[#6B7280] truncate">{item.company}</div>
                        <h3 className="font-display text-base font-semibold text-[#111827] leading-snug truncate">
                          {item.jobTitle}
                        </h3>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveSaved(item.jobId)}
                      aria-label={`Unsave ${item.jobTitle}`}
                      className="p-1.5 text-[#1D4ED8] hover:bg-[#EFF6FF] rounded-lg transition-colors cursor-pointer"
                    >
                      <Bookmark className="w-4 h-4" fill="currentColor" />
                    </button>
                  </div>

                  <div className="mt-3 text-xs text-[#4B5563]">
                    {item.location} · {item.workMode} · {item.department}
                  </div>
                  <div className="mt-2 font-mono text-sm font-medium text-[#111827] tabular-nums">
                    {item.salaryDisplay}
                  </div>

                  <div className="mt-5 pt-3.5 border-t border-[#F2F4F7] flex items-center justify-between text-xs">
                    <span className="text-[#6B7280] tabular-nums">
                      Saved {formatShortDate(item.createdAtMs)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenSavedJob(item.jobId)}
                      className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] hover:underline underline-offset-4 cursor-pointer"
                    >
                      View job
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : tab === 'cv' ? (
        /* Structured CV Builder + Contact-Private Discoverability */
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleSaveCvSubmit}
            className="lg:col-span-8 bg-white border border-[#E4E7EC] rounded-xl p-6 sm:p-8 space-y-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E4E7EC]">
              <div>
                <h2 className="font-display text-xl font-bold text-[#111827]">
                  Structured CV Builder
                </h2>
                <p className="mt-1 text-xs text-[#6B7280]">
                  Powers job-to-profile skill matching and (when enabled) the employer CV directory.
                  Never includes your email or phone number.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportCv}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#111827] bg-white border border-[#E4E7EC] hover:bg-[#F8F9FB] rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download CV
              </button>
            </div>

            {cvError && (
              <div className="px-4 py-2.5 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg">
                {cvError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Display name
                </label>
                <input
                  type="text"
                  required
                  value={cvDisplayName}
                  onChange={(e) => setCvDisplayName(e.target.value)}
                  maxLength={FIELD_LIMITS.displayNameMax}
                  className="w-full px-3.5 py-2 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Professional headline
                </label>
                <input
                  type="text"
                  required
                  value={cvHeadline}
                  onChange={(e) => setCvHeadline(e.target.value)}
                  maxLength={FIELD_LIMITS.headlineMax}
                  placeholder="e.g. Senior Cloud Engineer"
                  className="w-full px-3.5 py-2 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">Country</label>
                <select
                  value={cvCountry}
                  onChange={(e) => setCvCountry(e.target.value)}
                  className="w-full px-3 py-2 text-sm text-[#111827] bg-white border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">City</label>
                <input
                  type="text"
                  value={cvCity}
                  onChange={(e) => setCvCity(e.target.value)}
                  maxLength={80}
                  placeholder="Berlin"
                  className="w-full px-3.5 py-2 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Years experience
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={cvYears}
                  onChange={(e) => setCvYears(e.target.value)}
                  className="w-full px-3.5 py-2 font-mono text-sm text-[#111827] border border-[#E4E7EC] rounded-lg tabular-nums focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Languages (comma-separated)
                </label>
                <input
                  type="text"
                  value={cvLanguages}
                  onChange={(e) => setCvLanguages(e.target.value)}
                  placeholder="English, German"
                  className="w-full px-3.5 py-2 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Skills (comma-separated)
                </label>
                <input
                  type="text"
                  value={cvSkills}
                  onChange={(e) => setCvSkills(e.target.value)}
                  placeholder="TypeScript, React, SQL, Kubernetes"
                  className="w-full px-3.5 py-2 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#111827] mb-1.5">
                Executive summary
              </label>
              <textarea
                rows={3}
                value={cvSummary}
                onChange={(e) => setCvSummary(e.target.value)}
                maxLength={FIELD_LIMITS.bioMax}
                placeholder="Summarize the scope of jobs you target and your core strengths."
                className="w-full px-3.5 py-2 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8] resize-y"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Work experience highlights
                </label>
                <textarea
                  rows={4}
                  value={cvExperience}
                  onChange={(e) => setCvExperience(e.target.value)}
                  maxLength={FIELD_LIMITS.experienceSummaryMax}
                  placeholder="Company — Title (2022–Present)&#10;Key outcomes shipped..."
                  className="w-full px-3.5 py-2 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8] resize-y"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Education & certifications
                </label>
                <textarea
                  rows={4}
                  value={cvEducation}
                  onChange={(e) => setCvEducation(e.target.value)}
                  maxLength={FIELD_LIMITS.educationSummaryMax}
                  placeholder="Degree, institution, year..."
                  className="w-full px-3.5 py-2 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8] resize-y"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#111827] mb-1.5">
                Portfolio or GitHub URL (optional)
              </label>
              <input
                type="url"
                value={cvPortfolio}
                onChange={(e) => setCvPortfolio(e.target.value)}
                maxLength={FIELD_LIMITS.urlMax}
                placeholder="https://..."
                className="w-full px-3.5 py-2 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>

            <div className="pt-3 border-t border-[#E4E7EC] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-2 text-xs text-[#374151]">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cvRelocation}
                    onChange={(e) => setCvRelocation(e.target.checked)}
                    className="accent-[#1D4ED8]"
                  />
                  Open to cross-border relocation
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cvDiscoverable}
                    onChange={(e) => setCvDiscoverable(e.target.checked)}
                    className="accent-[#1D4ED8]"
                  />
                  Make CV discoverable in employer directory (no email/phone shown)
                </label>
              </div>

              <button
                type="submit"
                disabled={cvSaving}
                className="px-6 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 rounded-lg cursor-pointer shrink-0"
              >
                {cvSaving ? 'Saving...' : 'Save CV'}
              </button>
            </div>
          </form>

          <aside className="lg:col-span-4 bg-white border border-[#E4E7EC] rounded-xl p-6 space-y-4">
            <h3 className="font-display text-base font-semibold text-[#111827]">
              How EURS uses your CV
            </h3>
            <div className="space-y-3 text-xs text-[#4B5563] leading-relaxed">
              <p>
                <strong className="text-[#111827]">Job Match %:</strong> Your listed skills,
                languages, and country automatically score open jobs on the search board.
              </p>
              <p>
                <strong className="text-[#111827]">Privacy by design:</strong> When discoverable is
                switched on, employers see only your summary, skills, languages, and optional
                portfolio link—never your email address.
              </p>
              <p>
                <strong className="text-[#111827]">Current visibility:</strong>{' '}
                {myPublicCv?.discoverable ? 'Visible in Candidates directory' : 'Private (only used for matching)'}
              </p>
            </div>
          </aside>
        </div>
      ) : tab === 'alerts' ? (
        /* Saved Searches, Job Alerts & Automated Email Notifications */
        <div className="mt-6 space-y-8">
          {jobAlerts.length === 0 ? (
            <div className="bg-white border border-[#E4E7EC] rounded-xl px-6 py-16 text-center">
              <Bell className="w-7 h-7 text-[#9CA3AF] mx-auto mb-3" strokeWidth={1.5} />
              <h2 className="font-display text-lg font-semibold text-[#111827]">
                No saved job alerts yet
              </h2>
              <p className="mt-2 text-sm text-[#4B5563] max-w-md mx-auto">
                Apply any filter combination on the Jobs board and click &ldquo;Save Alert&rdquo; to
                receive matching job alerts and email digests here.
              </p>
              <button
                type="button"
                onClick={onBrowseJobs}
                className="mt-6 px-5 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg cursor-pointer"
              >
                Go to Jobs Board
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {jobAlerts.map((alert) => {
                const matchCount = countAlertMatches(alert, allOpenJobs);
                const isSending = sendingAlertId === alert.id;
                return (
                  <div
                    key={alert.id}
                    className="bg-white border border-[#E4E7EC] rounded-xl p-5 flex flex-col"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-display text-base font-semibold text-[#111827] truncate">
                          {alert.name}
                        </h3>
                        <p className="text-xs text-[#6B7280] mt-0.5">{alert.frequency} email check</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteAlert(alert.id)}
                        aria-label={`Delete alert ${alert.name}`}
                        className="p-1.5 text-[#6B7280] hover:text-red-700 rounded cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="mt-3 text-xs text-[#4B5563] leading-relaxed flex-1">
                      {alert.keyword || 'Any keyword'} · {alert.country} · {alert.language} ·{' '}
                      {alert.department} · {alert.workMode}
                      {alert.minSalary > 0 ? ` · ${alert.minSalary.toLocaleString()}+` : ''}
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#F2F4F7] flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-mono text-[#15803D] font-medium tabular-nums">
                        {matchCount} live {matchCount === 1 ? 'match' : 'matches'}
                      </span>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          disabled={isSending}
                          onClick={async () => {
                            setSendingAlertId(alert.id);
                            try {
                              await onSendAlertDigest(alert);
                            } finally {
                              setSendingAlertId(null);
                            }
                          }}
                          className="inline-flex items-center gap-1 font-medium text-[#4B5563] hover:text-[#111827] disabled:opacity-50 cursor-pointer"
                        >
                          <Mail className="w-3.5 h-3.5" />
                          {isSending ? 'Sending...' : 'Email digest'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onRunAlert(alert)}
                          className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] hover:underline underline-offset-4 cursor-pointer"
                        >
                          <Search className="w-3.5 h-3.5" />
                          Run search
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Email Notification History */}
          <div className="bg-white border border-[#E4E7EC] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E4E7EC] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold text-[#111827]">
                  Automated email notifications ({notifications.length})
                </h2>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  Delivery log for job alert digests, application confirmations, incoming applicant
                  alerts, and payment receipts.
                </p>
              </div>
            </div>
            {notifications.length === 0 ? (
              <div className="px-5 py-8 text-xs text-[#6B7280]">
                No notifications logged yet. Submit an application, save a job alert, or trigger an
                email digest above.
              </div>
            ) : (
              <div className="divide-y divide-[#E4E7EC]">
                {notifications.slice(0, 15).map((ntf) => (
                  <div
                    key={ntf.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-[#111827] truncate">{ntf.subject}</div>
                      <div className="text-[#6B7280] mt-0.5 truncate">
                        {ntf.type.replace(/_/g, ' ')} · {ntf.recipientEmail} ·{' '}
                        {formatShortDate(ntf.createdAtMs)}
                      </div>
                    </div>
                    <span
                      className={`font-medium whitespace-nowrap shrink-0 ${
                        ntf.deliveryStatus === 'sent'
                          ? 'text-[#15803D]'
                          : ntf.deliveryStatus === 'queued_no_provider'
                            ? 'text-[#B45309]'
                            : 'text-red-700'
                      }`}
                    >
                      {ntf.deliveryStatus === 'sent'
                        ? 'Email sent'
                        : ntf.deliveryStatus === 'queued_no_provider'
                          ? 'Logged (email key unset)'
                          : 'Delivery failed'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : tab === 'inbox' ? (
        /* Employer Incoming Applicants ATS Inbox */
        <div className="mt-6">
          {incomingApplicants.length === 0 ? (
            <div className="bg-white border border-[#E4E7EC] rounded-xl px-6 py-16 text-center">
              <h2 className="font-display text-lg font-semibold text-[#111827]">
                No incoming applicants yet
              </h2>
              <p className="mt-2 text-sm text-[#4B5563] max-w-md mx-auto">
                When candidates apply to jobs you publish on EURS, their profiles, cover notes, and
                review stages appear here.
              </p>
              <button
                type="button"
                onClick={onOpenPostJob}
                className="mt-6 px-5 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg cursor-pointer"
              >
                Post a Job
              </button>
            </div>
          ) : (
            <div className="bg-white border border-[#E4E7EC] rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[780px]">
                  <thead>
                    <tr className="border-b border-[#E4E7EC] bg-[#F8F9FB] text-xs font-medium text-[#6B7280]">
                      <th className="py-3 px-5">Candidate</th>
                      <th className="py-3 px-4">Job</th>
                      <th className="py-3 px-4">Links</th>
                      <th className="py-3 px-4">Received</th>
                      <th className="py-3 px-4">Stage</th>
                      <th className="py-3 px-5 text-right">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E7EC] text-sm">
                    {incomingApplicants.map((item) => {
                      const isWithdrawn = item.status === 'Withdrawn';
                      return (
                        <tr key={`${item.jobId}-${item.id}`} className="hover:bg-[#F8F9FB]/70">
                          <td className="py-3.5 px-5">
                            <div className="font-medium text-[#111827]">{item.applicantName}</div>
                            <div className="text-xs text-[#6B7280]">{item.applicantEmail}</div>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[#374151]">{item.jobTitle}</td>
                          <td className="py-3.5 px-4 text-xs space-x-3">
                            {item.portfolioUrl && (
                              <a
                                href={item.portfolioUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[#1D4ED8] hover:underline"
                              >
                                Portfolio
                              </a>
                            )}
                            {item.linkedinUrl && (
                              <a
                                href={item.linkedinUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[#1D4ED8] hover:underline"
                              >
                                LinkedIn
                              </a>
                            )}
                            {!item.portfolioUrl && !item.linkedinUrl && (
                              <span className="text-[#9CA3AF]">—</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-xs text-[#6B7280] tabular-nums whitespace-nowrap">
                            {formatShortDate(item.createdAtMs)}
                          </td>
                          <td className="py-3.5 px-4">
                            {isWithdrawn ? (
                              <span className="inline-flex items-center gap-1 text-xs text-[#6B7280]">
                                <Lock className="w-3 h-3" />
                                Withdrawn
                              </span>
                            ) : (
                              <select
                                aria-label={`Stage for ${item.applicantName}`}
                                value={item.status}
                                onChange={(e) =>
                                  onUpdateIncomingApplicant(item, {
                                    status: e.target.value as ApplicationStatus,
                                  })
                                }
                                className={`py-1 pl-2 pr-6 text-xs font-medium bg-white border border-[#E4E7EC] rounded-md cursor-pointer ${STATUS_STYLE[item.status]}`}
                              >
                                {STATUS_OPTIONS.map((st) => (
                                  <option key={st} value={st} className="text-[#111827]">
                                    {st}
                                  </option>
                                ))}
                              </select>
                            )}
                          </td>
                          <td className="py-3.5 px-5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                setReviewingApplicant(item);
                                setReviewerNotesDraft(item.reviewerNotes || '');
                              }}
                              className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                            >
                              {item.reviewerNotes ? 'View / edit' : 'Review note'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Employer Billing, Boosts & Success Statements */
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 bg-white border border-[#E4E7EC] rounded-xl p-6">
            <h2 className="font-display text-lg font-bold text-[#111827]">
              Create billing statement
            </h2>
            <p className="mt-1 text-xs text-[#6B7280]">
              Generate itemized employer statements for Featured Boosts, Hiring Suite plans, or
              12% success hires. Smart Match Pass receipts appear on the right automatically.
            </p>

            <form onSubmit={handleCreateCommissionSubmit} className="mt-5 space-y-4">
              {commError && (
                <div className="px-3.5 py-2 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg">
                  {commError}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Billing item
                </label>
                <div className="grid grid-cols-3 gap-1 p-1 bg-[#F2F4F7] rounded-lg">
                  {(
                    [
                      { id: 'success' as BillingItemType, label: '12% Hire' },
                      { id: 'featured' as BillingItemType, label: '€199 Boost' },
                      { id: 'suite' as BillingItemType, label: '€149 Suite' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setBillingItemType(opt.id)}
                      className={`px-2 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                        billingItemType === opt.id
                          ? 'bg-white text-[#111827] shadow-xs'
                          : 'text-[#4B5563]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {billingItemType !== 'suite' && (
                <div>
                  <label className="block text-xs font-medium text-[#111827] mb-1.5">
                    Job title
                  </label>
                  <input
                    type="text"
                    required
                    value={commTitle}
                    onChange={(e) => setCommTitle(e.target.value)}
                    maxLength={FIELD_LIMITS.jobTitleMax}
                    placeholder="Cloud Infrastructure Engineer"
                    className="w-full px-3.5 py-2 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">Company</label>
                <input
                  type="text"
                  required
                  value={commCompany}
                  onChange={(e) => setCommCompany(e.target.value)}
                  maxLength={FIELD_LIMITS.companyMax}
                  placeholder="Helio Grid Labs"
                  className="w-full px-3.5 py-2 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              {billingItemType === 'success' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#111827] mb-1.5">
                      Annual salary
                    </label>
                    <input
                      type="number"
                      min={1000}
                      max={2000000}
                      required
                      value={commSalary}
                      onChange={(e) => setCommSalary(e.target.value)}
                      className="w-full px-3 py-2 font-mono text-sm text-[#111827] border border-[#E4E7EC] rounded-lg tabular-nums focus:outline-none focus:border-[#1D4ED8]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#111827] mb-1.5">
                      Currency
                    </label>
                    <select
                      value={commCurrency}
                      onChange={(e) => setCommCurrency(e.target.value as Currency)}
                      className="w-full px-3 py-2 text-sm text-[#111827] bg-white border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                    >
                      {CURRENCIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  {billingItemType === 'success' ? 'Agreed start date' : 'Effective date'}
                </label>
                <input
                  type="date"
                  required
                  value={commStartDate}
                  onChange={(e) => setCommStartDate(e.target.value)}
                  className="w-full px-3.5 py-2 font-mono text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div className="bg-[#F8F9FB] border border-[#E4E7EC] rounded-lg p-3.5 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#4B5563]">
                    {billingItemType === 'featured'
                      ? 'Featured Job Boost (30 days)'
                      : billingItemType === 'suite'
                        ? 'Hiring Suite (monthly)'
                        : `Employer success fee (${EMPLOYER_PRICING.successFeePercent}% on start)`}
                  </span>
                  <span className="font-mono font-medium text-[#111827] tabular-nums">
                    {formatCurrencyAmount(
                      previewFee,
                      billingItemType === 'success' ? commCurrency : 'EUR',
                    )}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#4B5563]">
                    {billingItemType === 'success' ? '90-day guarantee until' : 'Active term through'}
                  </span>
                  <span className="font-mono text-[#111827] tabular-nums">{previewGuarantee}</span>
                </div>
              </div>

              <p className="text-[11px] text-[#6B7280] leading-relaxed">
                Statements are saved for approval and HTML export. No credit card is charged inside
                this workspace.
              </p>

              <button
                type="submit"
                disabled={commCreating}
                className="w-full inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 rounded-lg cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {commCreating ? 'Creating...' : 'Create Statement'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-3">
            {commissions.length === 0 ? (
              <div className="bg-white border border-[#E4E7EC] rounded-xl p-12 text-center text-sm text-[#4B5563]">
                No billing statements recorded yet. Publish a Featured Boost or Success Hire job, or
                generate an itemized invoice on the left.
              </div>
            ) : (
              commissions.map((item) => {
                const isFlatFee = item.ratePercent === 0;
                const canPayWithPayPal =
                  item.commissionAmount >= 1 &&
                  (item.status === 'Pending Start' || item.status === 'Invoiced');
                const isPayOpen = payingStatementId === item.id;

                return (
                  <div
                    key={item.id}
                    className="bg-white border border-[#E4E7EC] rounded-xl p-5 flex flex-col gap-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="font-mono text-xs text-[#6B7280] tabular-nums">
                          {item.invoiceNumber} · {item.partyType} (
                          {isFlatFee ? 'Flat fee' : `${item.ratePercent}%`})
                        </div>
                        <h3 className="mt-0.5 font-display text-base font-semibold text-[#111827]">
                          {item.jobTitle} · {item.company}
                        </h3>
                      </div>
                      <div className="text-right">
                        <div className="font-mono text-lg font-medium text-[#111827] tabular-nums">
                          {formatCurrencyAmount(item.commissionAmount, item.currency)}
                        </div>
                        {!isFlatFee && (
                          <div className="text-[11px] text-[#6B7280] tabular-nums">
                            Base {formatCurrencyAmount(item.annualSalary, item.currency)}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#F2F4F7] flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="text-[#6B7280] tabular-nums">
                        {isFlatFee
                          ? `Effective ${item.startDate} · Term until ${item.guaranteeUntil}`
                          : `Start ${item.startDate} · Protected until ${item.guaranteeUntil}`}
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        {canPayWithPayPal && (
                          <button
                            type="button"
                            onClick={() =>
                              setPayingStatementId(isPayOpen ? null : item.id)
                            }
                            className="px-3 py-1 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md cursor-pointer"
                          >
                            {isPayOpen ? 'Hide PayPal' : 'Pay with PayPal'}
                          </button>
                        )}
                        <select
                          aria-label={`Status for ${item.invoiceNumber}`}
                          value={item.status}
                          onChange={(e) =>
                            onUpdateCommissionStatus(item.id, e.target.value as CommissionStatus)
                          }
                          className="py-1 pl-2 pr-6 text-xs font-medium bg-white border border-[#E4E7EC] rounded-md cursor-pointer"
                        >
                          {COMMISSION_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => handleDownloadInvoice(item)}
                          className="inline-flex items-center gap-1 text-[#1D4ED8] font-medium hover:underline cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Statement
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCommission(item.id)}
                          aria-label={`Delete ${item.invoiceNumber}`}
                          className="p-1 text-[#6B7280] hover:text-red-700 rounded cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {isPayOpen && canPayWithPayPal && (
                      <div className="pt-3 border-t border-[#E4E7EC]">
                        <PayPalCheckoutButton
                          sku="invoice_payment"
                          amount={item.commissionAmount}
                          currency={item.currency}
                          description={`${item.invoiceNumber}: ${item.jobTitle}`}
                          referenceId={item.invoiceNumber}
                          onSuccess={async () => {
                            await onUpdateCommissionStatus(item.id, 'Paid');
                            setPayingStatementId(null);
                          }}
                        />
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Candidate Interview Notes Modal */}
      {editingApp && (
        <div
          className="fixed inset-0 z-50 bg-[#111827]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditingApp(null)}
        >
          <div
            className="bg-white border border-[#E4E7EC] rounded-xl w-full max-w-lg p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#111827]">
                  Interview notes
                </h2>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  {editingApp.jobTitle} · {editingApp.company}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingApp(null)}
                className="p-1.5 text-[#6B7280] hover:text-[#111827] rounded-lg cursor-pointer"
                aria-label="Close notes dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <textarea
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              rows={6}
              maxLength={FIELD_LIMITS.notesMax}
              placeholder="Track recruiter names, interview dates, questions to ask, or follow-up items..."
              className="w-full px-3.5 py-2.5 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/10 resize-y"
            />
            <div className="mt-1.5 text-right font-mono text-[11px] text-[#6B7280] tabular-nums">
              {notesDraft.length} / {FIELD_LIMITS.notesMax}
            </div>

            <div className="mt-4 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setEditingApp(null)}
                className="px-4 py-2 text-sm font-medium text-[#4B5563] hover:text-[#111827] rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveNotes}
                disabled={savingNotes}
                className="px-5 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                {savingNotes ? 'Saving...' : 'Save Notes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Employer Reviewer Notes Modal */}
      {reviewingApplicant && (
        <div
          className="fixed inset-0 z-50 bg-[#111827]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setReviewingApplicant(null)}
        >
          <div
            className="bg-white border border-[#E4E7EC] rounded-xl w-full max-w-lg p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#111827]">
                  {reviewingApplicant.applicantName}
                </h2>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  {reviewingApplicant.jobTitle} · {reviewingApplicant.applicantEmail}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewingApplicant(null)}
                className="p-1.5 text-[#6B7280] hover:text-[#111827] rounded-lg cursor-pointer"
                aria-label="Close reviewer dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {reviewingApplicant.coverNote && (
              <div className="mb-4 bg-[#F8F9FB] border border-[#E4E7EC] rounded-lg p-3.5 text-xs text-[#374151] whitespace-pre-line max-h-40 overflow-y-auto">
                {reviewingApplicant.coverNote}
              </div>
            )}

            <label className="block text-xs font-medium text-[#111827] mb-1.5">
              Internal reviewer notes
            </label>
            <textarea
              value={reviewerNotesDraft}
              onChange={(e) => setReviewerNotesDraft(e.target.value)}
              rows={5}
              maxLength={FIELD_LIMITS.notesMax}
              placeholder="Interview score, feedback, or next step..."
              className="w-full px-3.5 py-2.5 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8] resize-y"
            />

            <div className="mt-4 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setReviewingApplicant(null)}
                className="px-4 py-2 text-sm font-medium text-[#4B5563] hover:text-[#111827] rounded-lg cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleSaveReviewNotes}
                disabled={savingReviewNotes}
                className="px-5 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 rounded-lg cursor-pointer"
              >
                {savingReviewNotes ? 'Saving...' : 'Save Review Note'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
