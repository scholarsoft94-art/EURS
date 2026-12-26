import { useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { Trash2 } from 'lucide-react';
import type {
  Currency,
  Department,
  EmploymentType,
  ExperienceLevel,
  JobListing,
  ListingPlan,
  WorkMode,
} from '../types';
import { EMPLOYER_PRICING } from '../data/mobilityData';
import {
  PayPalCheckoutButton,
  type PayPalCaptureSuccess,
} from './PayPalCheckoutButton';
import {
  COUNTRIES,
  CURRENCIES,
  DEPARTMENTS,
  EMPLOYMENT_TYPES,
  EXPERIENCE_LEVELS,
  FIELD_LIMITS,
  formatSalary,
  LANGUAGES,
  parseCommaList,
  sanitizeList,
  sanitizeText,
  sanitizeUrl,
  WORK_MODES,
} from '../utils/validation';

export interface NewJobPayload {
  title: string;
  company: string;
  department: Department;
  location: string;
  country: string;
  language: string;
  skills: string[];
  workMode: WorkMode;
  employmentType: EmploymentType;
  experienceLevel: ExperienceLevel;
  salaryMin: number;
  salaryMax: number;
  currency: Currency;
  summary: string;
  description: string;
  responsibilities: string[];
  qualifications: string[];
  benefits: string[];
  applyUrl: string;
  listingPlan: ListingPlan;
}

interface PostJobViewProps {
  user: User | null;
  onSignIn: () => void;
  myPostedJobs: JobListing[];
  onPublishJob: (payload: NewJobPayload) => Promise<void>;
  onBoostJob?: (job: JobListing, payment: PayPalCaptureSuccess) => Promise<void>;
  onToggleJobStatus: (job: JobListing) => Promise<void>;
  onDeleteJob: (jobId: string) => Promise<void>;
  onOpenInbox: () => void;
}

export function PostJobView({
  user,
  onSignIn,
  myPostedJobs,
  onPublishJob,
  onBoostJob,
  onToggleJobStatus,
  onDeleteJob,
  onOpenInbox,
}: PostJobViewProps) {
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [department, setDepartment] = useState<Department>('Engineering');
  const [location, setLocation] = useState('');
  const [country, setCountry] = useState('Germany');
  const [language, setLanguage] = useState('English');
  const [skillsInput, setSkillsInput] = useState('');
  const [workMode, setWorkMode] = useState<WorkMode>('Remote');
  const [employmentType, setEmploymentType] = useState<EmploymentType>('Full-time');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>('Senior');
  const [currency, setCurrency] = useState<Currency>('EUR');
  const [salaryMin, setSalaryMin] = useState('80000');
  const [salaryMax, setSalaryMax] = useState('105000');
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [responsibilities, setResponsibilities] = useState('');
  const [qualifications, setQualifications] = useState('');
  const [benefits, setBenefits] = useState('');
  const [applyUrl, setApplyUrl] = useState('');
  const [listingPlan, setListingPlan] = useState<ListingPlan>('standard');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [boostingJobId, setBoostingJobId] = useState<string | null>(null);

  if (!user) {
    return (
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-lg mx-auto bg-white border border-[#E4E7EC] rounded-xl p-10 text-center">
          <h1 className="font-display text-2xl font-bold text-[#111827]">
            Publish an open job
          </h1>
          <p className="mt-3 text-sm text-[#4B5563] leading-relaxed">
            Sign in with Google to publish transparent job listings directly to the EURS job board,
            review incoming applicants, and manage listing status at any time.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="mt-6 px-5 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors cursor-pointer"
          >
            Sign In with Google
          </button>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanTitle = sanitizeText(title, FIELD_LIMITS.jobTitleMax);
    const cleanCompany = sanitizeText(company, FIELD_LIMITS.companyMax);
    const cleanLocation = sanitizeText(location, FIELD_LIMITS.locationMax);
    const cleanSummary = sanitizeText(summary, FIELD_LIMITS.summaryMax);
    const cleanDesc = sanitizeText(description, FIELD_LIMITS.descriptionMax);
    const minNum = Math.round(Number(salaryMin));
    const maxNum = Math.round(Number(salaryMax));

    if (cleanTitle.length < FIELD_LIMITS.jobTitleMin) {
      setError('Job title must be at least 3 characters.');
      return;
    }
    if (cleanCompany.length < FIELD_LIMITS.companyMin) {
      setError('Company name must be at least 2 characters.');
      return;
    }
    if (cleanLocation.length < FIELD_LIMITS.locationMin) {
      setError('Please enter a location (e.g., Berlin, Germany or Remote, EU).');
      return;
    }
    if (
      !Number.isFinite(minNum) ||
      !Number.isFinite(maxNum) ||
      minNum < 0 ||
      maxNum < minNum ||
      maxNum > 2000000
    ) {
      setError('Enter a valid annual salary range where maximum is greater than or equal to minimum.');
      return;
    }
    if (cleanSummary.length < FIELD_LIMITS.summaryMin) {
      setError('Short summary must be at least 10 characters.');
      return;
    }
    if (cleanDesc.length < FIELD_LIMITS.descriptionMin) {
      setError('Full job description must be at least 20 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await onPublishJob({
        title: cleanTitle,
        company: cleanCompany,
        department,
        location: cleanLocation,
        country: sanitizeText(country, FIELD_LIMITS.countryMax),
        language: sanitizeText(language, FIELD_LIMITS.languageMax),
        skills: parseCommaList(skillsInput, FIELD_LIMITS.skillsMax, 40),
        workMode,
        employmentType,
        experienceLevel,
        salaryMin: minNum,
        salaryMax: maxNum,
        currency,
        summary: cleanSummary,
        description: cleanDesc,
        responsibilities: sanitizeList(responsibilities, FIELD_LIMITS.responsibilitiesMax),
        qualifications: sanitizeList(qualifications, FIELD_LIMITS.qualificationsMax),
        benefits: sanitizeList(benefits, FIELD_LIMITS.benefitsMax),
        applyUrl: sanitizeUrl(applyUrl, FIELD_LIMITS.applyUrlMax),
        listingPlan,
      });

      setTitle('');
      setCompany('');
      setLocation('');
      setSkillsInput('');
      setSummary('');
      setDescription('');
      setResponsibilities('');
      setQualifications('');
      setBenefits('');
      setApplyUrl('');
      setListingPlan('standard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to publish job listing.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Form column */}
        <div className="lg:col-span-8">
          <div className="mb-8">
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#111827]">
              Post a job
            </h1>
            <p className="mt-2 text-sm text-[#4B5563]">
              Listings publish immediately to EURS with transparent compensation, country, language,
              and skills metadata for matching.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="bg-white border border-[#E4E7EC] rounded-xl p-6 sm:p-8 space-y-6"
          >
            {error && (
              <div className="px-4 py-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Job title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={FIELD_LIMITS.jobTitleMax}
                  placeholder="e.g. Senior Backend Engineer"
                  className="w-full px-3.5 py-2.5 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/10"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Company name
                </label>
                <input
                  type="text"
                  required
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  maxLength={FIELD_LIMITS.companyMax}
                  placeholder="e.g. EURS Labs"
                  className="w-full px-3.5 py-2.5 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/10"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Department
                </label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value as Department)}
                  className="w-full px-3 py-2.5 text-sm text-[#111827] bg-white border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                >
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Country
                </label>
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm text-[#111827] bg-white border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Working language
                </label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm text-[#111827] bg-white border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Work mode
                </label>
                <select
                  value={workMode}
                  onChange={(e) => setWorkMode(e.target.value as WorkMode)}
                  className="w-full px-3 py-2.5 text-sm text-[#111827] bg-white border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                >
                  {WORK_MODES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  City / region
                </label>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  maxLength={FIELD_LIMITS.locationMax}
                  placeholder="e.g. Berlin, Germany"
                  className="w-full px-3.5 py-2.5 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Skills (comma-separated)
                </label>
                <input
                  type="text"
                  value={skillsInput}
                  onChange={(e) => setSkillsInput(e.target.value)}
                  placeholder="Go, Kubernetes, SQL"
                  className="w-full px-3.5 py-2.5 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Employment type
                </label>
                <select
                  value={employmentType}
                  onChange={(e) => setEmploymentType(e.target.value as EmploymentType)}
                  className="w-full px-3 py-2.5 text-sm text-[#111827] bg-white border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                >
                  {EMPLOYMENT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Experience level
                </label>
                <select
                  value={experienceLevel}
                  onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}
                  className="w-full px-3 py-2.5 text-sm text-[#111827] bg-white border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                >
                  {EXPERIENCE_LEVELS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Currency
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as Currency)}
                  className="w-full px-3 py-2.5 text-sm text-[#111827] bg-white border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Min annual salary
                </label>
                <input
                  type="number"
                  min={0}
                  max={2000000}
                  required
                  value={salaryMin}
                  onChange={(e) => setSalaryMin(e.target.value)}
                  className="w-full px-3.5 py-2.5 font-mono text-sm text-[#111827] border border-[#E4E7EC] rounded-lg tabular-nums focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Max annual salary
                </label>
                <input
                  type="number"
                  min={0}
                  max={2000000}
                  required
                  value={salaryMax}
                  onChange={(e) => setSalaryMax(e.target.value)}
                  className="w-full px-3.5 py-2.5 font-mono text-sm text-[#111827] border border-[#E4E7EC] rounded-lg tabular-nums focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#111827] mb-1.5">
                Short summary (shown in search cards)
              </label>
              <input
                type="text"
                required
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                maxLength={FIELD_LIMITS.summaryMax}
                placeholder="One-sentence overview of what this person will own."
                className="w-full px-3.5 py-2.5 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#111827] mb-1.5">
                Full job description
              </label>
              <textarea
                required
                rows={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={FIELD_LIMITS.descriptionMax}
                placeholder="Share team context, key problems to solve, and how this job collaborates with others."
                className="w-full px-3.5 py-2.5 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8] resize-y"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Responsibilities (one per line)
                </label>
                <textarea
                  rows={4}
                  value={responsibilities}
                  onChange={(e) => setResponsibilities(e.target.value)}
                  placeholder="Lead API design reviews&#10;Own production observability"
                  className="w-full px-3.5 py-2.5 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8] resize-y"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Qualifications (one per line)
                </label>
                <textarea
                  rows={4}
                  value={qualifications}
                  onChange={(e) => setQualifications(e.target.value)}
                  placeholder="5+ years shipping TypeScript&#10;Strong SQL modeling fundamentals"
                  className="w-full px-3.5 py-2.5 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8] resize-y"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Benefits (optional, one per line)
                </label>
                <textarea
                  rows={3}
                  value={benefits}
                  onChange={(e) => setBenefits(e.target.value)}
                  placeholder="Health & dental coverage&#10;Relocation assistance"
                  className="w-full px-3.5 py-2.5 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8] resize-y"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  External careers URL (optional)
                </label>
                <input
                  type="url"
                  value={applyUrl}
                  onChange={(e) => setApplyUrl(e.target.value)}
                  maxLength={FIELD_LIMITS.applyUrlMax}
                  placeholder="https://company.com/careers/job"
                  className="w-full px-3.5 py-2.5 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
            </div>

            {/* Listing Plan Selector (Employer-first hybrid revenue model) */}
            <div className="pt-4 border-t border-[#E4E7EC]">
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                <label className="text-sm font-semibold text-[#111827]">
                  Choose listing plan
                </label>
                <span className="text-xs text-[#6B7280]">
                  Candidates always apply for €0
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(
                  [
                    {
                      id: 'standard' as ListingPlan,
                      name: 'Standard',
                      price: '€0',
                      detail: 'Live on the jobs board with full salary transparency.',
                    },
                    {
                      id: 'featured' as ListingPlan,
                      name: 'Featured Boost',
                      price: `€${EMPLOYER_PRICING.featuredBoostEur}`,
                      detail: `Pinned priority placement for ${EMPLOYER_PRICING.featuredBoostDays} days.`,
                    },
                    {
                      id: 'success' as ListingPlan,
                      name: 'Success Hire',
                      price: `${EMPLOYER_PRICING.successFeePercent}% on hire`,
                      detail: `Pay only on signed start · ${EMPLOYER_PRICING.guaranteeDays}-day guarantee.`,
                    },
                  ] as const
                ).map((plan) => {
                  const selected = listingPlan === plan.id;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setListingPlan(plan.id)}
                      className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#1D4ED8] bg-[#EFF6FF]/60 ring-1 ring-[#1D4ED8]/15'
                          : 'border-[#E4E7EC] bg-white hover:border-[#C5CCD6]'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold text-[#111827]">{plan.name}</span>
                        <span className="font-mono text-xs font-medium text-[#1D4ED8] tabular-nums">
                          {plan.price}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-[#4B5563] leading-relaxed">{plan.detail}</p>
                    </button>
                  );
                })}
              </div>
              {listingPlan !== 'standard' && (
                <p className="mt-3 text-xs text-[#4B5563]">
                  No card is charged today. Publishing creates an itemized invoice statement inside
                  your workspace Billing tab for approval and payment tracking.
                </p>
              )}
            </div>

            <div className="pt-4 border-t border-[#E4E7EC] flex items-center justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                {submitting
                  ? 'Publishing...'
                  : listingPlan === 'featured'
                    ? `Publish & Invoice €${EMPLOYER_PRICING.featuredBoostEur}`
                    : listingPlan === 'success'
                      ? `Publish with ${EMPLOYER_PRICING.successFeePercent}% Success Fee`
                      : 'Publish Free Listing'}
              </button>
            </div>
          </form>
        </div>

        {/* Right column: User's published listings */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-[#111827]">
              Your published jobs ({myPostedJobs.length})
            </h2>
            {myPostedJobs.length > 0 && (
              <button
                type="button"
                onClick={onOpenInbox}
                className="text-xs font-medium text-[#1D4ED8] hover:underline underline-offset-4 cursor-pointer"
              >
                Applicant inbox
              </button>
            )}
          </div>

          {myPostedJobs.length === 0 ? (
            <div className="bg-white border border-[#E4E7EC] rounded-xl p-6 text-sm text-[#6B7280] leading-relaxed">
              Jobs you publish will appear here so you can pause, reopen, review applicants, or
              delete them anytime.
            </div>
          ) : (
            <div className="space-y-3">
              {myPostedJobs.map((job) => (
                <div
                  key={job.id}
                  className="bg-white border border-[#E4E7EC] rounded-xl p-5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-medium text-sm text-[#111827] truncate">
                        {job.title}
                        {job.featured && (
                          <span className="text-xs font-normal text-[#1D4ED8]"> · Featured</span>
                        )}
                      </div>
                      <div className="text-xs text-[#6B7280]">
                        {job.company} · {job.country} · {job.workMode}
                      </div>
                    </div>
                    <span
                      className={`text-xs font-medium shrink-0 ${
                        job.status === 'open' ? 'text-[#15803D]' : 'text-[#6B7280]'
                      }`}
                    >
                      {job.status === 'open' ? 'Open' : 'Closed'}
                    </span>
                  </div>

                  <div className="mt-2 font-mono text-xs text-[#111827] tabular-nums">
                    {formatSalary(job.salaryMin, job.salaryMax, job.currency)}
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#F2F4F7] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onToggleJobStatus(job)}
                        className="font-medium text-[#1D4ED8] hover:underline underline-offset-4 cursor-pointer"
                      >
                        {job.status === 'open' ? 'Close listing' : 'Reopen listing'}
                      </button>
                      {!job.featured && job.status === 'open' && onBoostJob && (
                        <button
                          type="button"
                          onClick={() =>
                            setBoostingJobId(boostingJobId === job.id ? null : job.id)
                          }
                          className="font-medium text-[#4B5563] hover:text-[#111827] cursor-pointer"
                        >
                          {boostingJobId === job.id ? 'Hide PayPal' : 'Boost (€199)'}
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteJob(job.id)}
                      aria-label={`Delete ${job.title}`}
                      className="p-1 text-[#6B7280] hover:text-red-700 rounded transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {boostingJobId === job.id && !job.featured && onBoostJob && (
                    <div className="mt-3 pt-3 border-t border-[#E4E7EC]">
                      <PayPalCheckoutButton
                        sku="featured_boost"
                        currency="EUR"
                        description={`Featured Boost (30d): ${job.title}`}
                        referenceId={job.id}
                        onSuccess={async (payment) => {
                          await onBoostJob(job, payment);
                          setBoostingJobId(null);
                        }}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
