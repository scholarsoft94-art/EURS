import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowUpRight,
  BellPlus,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Flag,
  Lock,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Unlock,
  X,
} from 'lucide-react';
import { CANDIDATE_MATCH_PRICING } from '../data/mobilityData';
import type {
  AlertFrequency,
  CompanyProfile,
  Department,
  EmploymentType,
  ExperienceLevel,
  JobFilterState,
  JobListing,
  MatchPassState,
  MatchPassTier,
  PublicCandidateRecord,
  WorkMode,
} from '../types';
import {
  ALERT_FREQUENCIES,
  computeJobMatch,
  COUNTRIES,
  DEPARTMENTS,
  EMPLOYMENT_TYPES,
  EXPERIENCE_LEVELS,
  FIELD_LIMITS,
  formatSalary,
  LANGUAGES,
  sanitizeText,
  WORK_MODES,
} from '../utils/validation';
import { CompanyMonogram } from './CompanyMonogram';

interface JobBoardViewProps {
  jobs: JobListing[];
  loading: boolean;
  filters: JobFilterState;
  onFiltersChange: (next: JobFilterState) => void;
  onResetFilters: () => void;
  selectedJobId: string | null;
  onSelectJob: (id: string) => void;
  savedJobIds: Set<string>;
  appliedJobIds: Set<string>;
  onToggleSave: (job: JobListing) => void;
  onOpenApply: (job: JobListing) => void;
  onOpenReport: (job: JobListing) => void;
  onOpenCompany: (companySlug: string) => void;
  onSaveAlert: (payload: { name: string; frequency: AlertFrequency }) => Promise<void>;
  companiesBySlug: Map<string, CompanyProfile>;
  myPublicCv: PublicCandidateRecord | null;
  matchPass: MatchPassState | null;
  onOpenMatchLookup: (tier?: MatchPassTier) => void;
  onResetMatchPass: () => void;
}

const SALARY_OPTIONS = [
  { label: 'Any salary', value: 0 },
  { label: '80k+', value: 80000 },
  { label: '120k+', value: 120000 },
  { label: '150k+', value: 150000 },
  { label: '180k+', value: 180000 },
];

const JOBS_PER_PAGE = 8;

export function JobBoardView({
  jobs,
  loading,
  filters,
  onFiltersChange,
  onResetFilters,
  selectedJobId,
  onSelectJob,
  savedJobIds,
  appliedJobIds,
  onToggleSave,
  onOpenApply,
  onOpenReport,
  onOpenCompany,
  onSaveAlert,
  companiesBySlug,
  myPublicCv,
  matchPass,
  onOpenMatchLookup,
  onResetMatchPass,
}: JobBoardViewProps) {
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [alertModalOpen, setAlertModalOpen] = useState(false);
  const [alertName, setAlertName] = useState('');
  const [alertFrequency, setAlertFrequency] = useState<AlertFrequency>('Daily');
  const [savingAlert, setSavingAlert] = useState(false);

  const totalPages = Math.max(1, Math.ceil(jobs.length / JOBS_PER_PAGE));

  useEffect(() => {
    setPage(1);
  }, [
    filters.keyword,
    filters.location,
    filters.country,
    filters.language,
    filters.workMode,
    filters.department,
    filters.experienceLevel,
    filters.employmentType,
    filters.minSalary,
    filters.sortBy,
  ]);

  const isUnlocked = Boolean(matchPass && matchPass.expiresAtMs > Date.now());
  const freePreviewCount = CANDIDATE_MATCH_PRICING.freePreviewJobs;
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * JOBS_PER_PAGE;
  const paginatedJobs = jobs.slice(pageStart, pageStart + JOBS_PER_PAGE);
  const displayedJobs = isUnlocked ? paginatedJobs : jobs.slice(0, freePreviewCount);
  const lockedJobs = isUnlocked ? [] : jobs.slice(freePreviewCount);

  const activeJob =
    displayedJobs.find((job) => job.id === selectedJobId) ||
    (displayedJobs.length > 0 ? displayedJobs[0] : null);

  const activeMatch = activeJob ? computeJobMatch(myPublicCv, activeJob) : null;

  const hasActiveFilters =
    filters.keyword.trim() !== '' ||
    filters.location.trim() !== '' ||
    filters.country !== 'All' ||
    filters.language !== 'All' ||
    filters.workMode !== 'All' ||
    filters.department !== 'All' ||
    filters.experienceLevel !== 'All' ||
    filters.employmentType !== 'All' ||
    filters.minSalary > 0;

  const handleCardSelect = (id: string) => {
    onSelectJob(id);
    setMobileDetailOpen(true);
  };

  const openAlertDialog = () => {
    const parts = [
      filters.keyword.trim() || (filters.department !== 'All' ? filters.department : 'All jobs'),
      filters.country !== 'All' ? filters.country : null,
      filters.language !== 'All' ? filters.language : null,
    ].filter(Boolean);
    setAlertName(parts.join(' · ').slice(0, FIELD_LIMITS.alertNameMax));
    setAlertModalOpen(true);
  };

  const handleCreateAlert = async (e: FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeText(alertName, FIELD_LIMITS.alertNameMax);
    if (cleanName.length < 2) return;
    setSavingAlert(true);
    try {
      await onSaveAlert({ name: cleanName, frequency: alertFrequency });
      setAlertModalOpen(false);
    } finally {
      setSavingAlert(false);
    }
  };

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 pb-5 border-b border-[#E4E7EC]">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Segmented Work Mode Control */}
            <div
              className="inline-flex items-center p-1 bg-[#F2F4F7] rounded-lg"
              role="group"
              aria-label="Filter by work mode"
            >
              {(['All', ...WORK_MODES] as ('All' | WorkMode)[]).map((mode) => {
                const active = filters.workMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onFiltersChange({ ...filters, workMode: mode })}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white text-[#111827] shadow-xs'
                        : 'text-[#4B5563] hover:text-[#111827]'
                    }`}
                  >
                    {mode}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B7280] pl-1">
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />

              <select
                aria-label="Country"
                value={filters.country}
                onChange={(e) => onFiltersChange({ ...filters, country: e.target.value })}
                className="py-1.5 pl-2.5 pr-7 text-xs font-medium text-[#111827] bg-white border border-[#E4E7EC] hover:border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#1D4ED8] cursor-pointer"
              >
                <option value="All">All countries</option>
                {COUNTRIES.map((country) => (
                  <option key={country} value={country}>
                    {country}
                  </option>
                ))}
              </select>

              <select
                aria-label="Working language"
                value={filters.language}
                onChange={(e) => onFiltersChange({ ...filters, language: e.target.value })}
                className="py-1.5 pl-2.5 pr-7 text-xs font-medium text-[#111827] bg-white border border-[#E4E7EC] hover:border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#1D4ED8] cursor-pointer"
              >
                <option value="All">All languages</option>
                {LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>

              <select
                aria-label="Department"
                value={filters.department}
                onChange={(e) =>
                  onFiltersChange({
                    ...filters,
                    department: e.target.value as 'All' | Department,
                  })
                }
                className="py-1.5 pl-2.5 pr-7 text-xs font-medium text-[#111827] bg-white border border-[#E4E7EC] hover:border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#1D4ED8] cursor-pointer"
              >
                <option value="All">All departments</option>
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>

              <select
                aria-label="Experience level"
                value={filters.experienceLevel}
                onChange={(e) =>
                  onFiltersChange({
                    ...filters,
                    experienceLevel: e.target.value as 'All' | ExperienceLevel,
                  })
                }
                className="hidden sm:block py-1.5 pl-2.5 pr-7 text-xs font-medium text-[#111827] bg-white border border-[#E4E7EC] hover:border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#1D4ED8] cursor-pointer"
              >
                <option value="All">Any level</option>
                {EXPERIENCE_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>

              <select
                aria-label="Employment type"
                value={filters.employmentType}
                onChange={(e) =>
                  onFiltersChange({
                    ...filters,
                    employmentType: e.target.value as 'All' | EmploymentType,
                  })
                }
                className="hidden lg:block py-1.5 pl-2.5 pr-7 text-xs font-medium text-[#111827] bg-white border border-[#E4E7EC] hover:border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#1D4ED8] cursor-pointer"
              >
                <option value="All">Any type</option>
                {EMPLOYMENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>

              <select
                aria-label="Minimum salary"
                value={filters.minSalary}
                onChange={(e) =>
                  onFiltersChange({
                    ...filters,
                    minSalary: Number(e.target.value),
                  })
                }
                className="hidden lg:block py-1.5 pl-2.5 pr-7 text-xs font-medium text-[#111827] bg-white border border-[#E4E7EC] hover:border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#1D4ED8] cursor-pointer"
              >
                {SALARY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between xl:justify-end gap-3 shrink-0">
            <span className="text-xs text-[#6B7280] tabular-nums whitespace-nowrap">
              {jobs.length} {jobs.length === 1 ? 'job' : 'jobs'}
            </span>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#4B5563] hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            )}

            <button
              type="button"
              onClick={openAlertDialog}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1D4ED8] bg-[#EFF6FF] hover:bg-[#DBEAFE] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BellPlus className="w-3.5 h-3.5" />
              Save Alert
            </button>

            <select
              aria-label="Sort jobs"
              value={filters.sortBy}
              onChange={(e) =>
                onFiltersChange({
                  ...filters,
                  sortBy: e.target.value as JobFilterState['sortBy'],
                })
              }
              className="py-1.5 pl-2.5 pr-7 text-xs font-medium text-[#111827] bg-white border border-[#E4E7EC] hover:border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#1D4ED8] cursor-pointer"
            >
              <option value="recent">Most recent</option>
              <option value="salary-high">Highest salary</option>
              <option value="salary-low">Lowest salary</option>
            </select>
          </div>
        </div>
      </div>

      {/* Hybrid Free Preview / $1 Automated Job Lookup Bar */}
      {jobs.length > 0 && (
        <div
          className={`mt-5 rounded-xl border px-4 sm:px-5 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 ${
            isUnlocked
              ? 'bg-white border-[#E4E7EC]'
              : 'bg-[#EFF6FF]/60 border-[#BFDBFE]'
          }`}
        >
          {isUnlocked ? (
            <>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#374151]">
                <Unlock className="w-4 h-4 text-[#15803D] shrink-0" />
                <span className="font-semibold text-[#111827]">
                  {matchPass?.tier === 'monthly'
                    ? '30-Day Unlimited Pass active'
                    : 'Single Lookup unlocked'}
                </span>
                <span aria-hidden="true">·</span>
                <span>All {jobs.length} matching jobs visible with full match scoring</span>
              </div>
              <div className="flex items-center gap-4 text-xs shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenMatchLookup(matchPass?.tier || 'single')}
                  className="inline-flex items-center gap-1.5 font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5" />
                  Run Match Scan
                </button>
                <button
                  type="button"
                  onClick={onResetMatchPass}
                  className="text-[#6B7280] hover:text-[#111827] cursor-pointer"
                >
                  Reset preview
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-start sm:items-center gap-2.5 text-xs text-[#374151]">
                <Sparkles className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5 sm:mt-0" />
                <span>
                  <strong className="text-[#111827]">
                    Showing {Math.min(displayedJobs.length, jobs.length)} of {jobs.length} curated jobs.
                  </strong>{' '}
                  Activate <strong className="text-[#111827]">Smart Job Match</strong> to scan every
                  opening against your skills and reveal your full ranked list.
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenMatchLookup('single')}
                  className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  Find My Matches
                </button>
                <button
                  type="button"
                  onClick={() => onOpenMatchLookup('monthly')}
                  className="px-3 py-1.5 text-xs font-medium text-[#111827] bg-white border border-[#E4E7EC] hover:border-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  Full Access Pass
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* Loading skeleton */}
      {loading && jobs.length === 0 ? (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-3">
            {[0, 1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-32 bg-white border border-[#E4E7EC] rounded-xl p-5 animate-pulse"
              />
            ))}
          </div>
          <div className="hidden lg:block lg:col-span-7">
            <div className="h-[520px] bg-white border border-[#E4E7EC] rounded-xl p-8 animate-pulse" />
          </div>
        </div>
      ) : jobs.length === 0 ? (
        /* Empty state */
        <div className="mt-10 bg-white border border-[#E4E7EC] rounded-xl px-6 py-16 text-center max-w-xl mx-auto">
          <h2 className="font-display text-lg font-semibold text-[#111827]">
            No matching jobs found
          </h2>
          <p className="mt-2 text-sm text-[#4B5563] leading-relaxed">
            Try widening your keyword, changing country or language, or switching work mode back to
            All.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors cursor-pointer"
            >
              Reset filters
            </button>
            <button
              type="button"
              onClick={openAlertDialog}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[#111827] bg-white border border-[#E4E7EC] hover:bg-[#F8F9FB] rounded-lg transition-colors cursor-pointer"
            >
              <BellPlus className="w-4 h-4" />
              Create alert
            </button>
          </div>
        </div>
      ) : (
        /* Split-pane master-detail workspace */
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Paginated Job List */}
          <div
            className={`lg:col-span-5 space-y-2.5 lg:max-h-[calc(100vh-140px)] lg:overflow-y-auto lg:pr-1 meridian-scroll ${
              mobileDetailOpen ? 'hidden lg:block' : 'block'
            }`}
          >
            {displayedJobs.map((job) => {
              const isSelected = activeJob?.id === job.id;
              const isSaved = savedJobIds.has(job.id);
              const isApplied = appliedJobIds.has(job.id);
              const match = computeJobMatch(myPublicCv, job);

              return (
                <article
                  key={job.id}
                  onClick={() => handleCardSelect(job.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleCardSelect(job.id);
                    }
                  }}
                  className={`group w-full text-left bg-white rounded-xl p-5 border transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                    isSelected
                      ? 'border-[#1D4ED8] ring-1 ring-[#1D4ED8]/15'
                      : 'border-[#E4E7EC] hover:border-[#C5CCD6]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <CompanyMonogram
                        initials={job.companyInitials}
                        color={job.companyColor}
                        size="md"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-[#4B5563] truncate">
                          {job.company}
                          {job.featured && (
                            <span className="text-[#1D4ED8]"> · Featured</span>
                          )}
                          {job.source === 'community' && (
                            <span className="text-[#1D4ED8]"> · New listing</span>
                          )}
                        </div>
                        <h3 className="mt-0.5 font-display text-[16px] font-semibold text-[#111827] leading-snug group-hover:text-[#1D4ED8] transition-colors">
                          {job.title}
                        </h3>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleSave(job);
                      }}
                      aria-label={isSaved ? `Remove ${job.title} from saved` : `Save ${job.title}`}
                      className={`p-1.5 rounded-lg transition-colors shrink-0 cursor-pointer ${
                        isSaved
                          ? 'text-[#1D4ED8] bg-[#EFF6FF]'
                          : 'text-[#6B7280] hover:text-[#111827] hover:bg-[#F2F4F7]'
                      }`}
                    >
                      <Bookmark
                        className="w-4 h-4"
                        fill={isSaved ? 'currentColor' : 'none'}
                      />
                    </button>
                  </div>

                  <p className="mt-2.5 text-[13px] text-[#4B5563] line-clamp-2 leading-relaxed">
                    {job.summary}
                  </p>

                  <div className="mt-3.5 pt-3 border-t border-[#F2F4F7] flex items-center justify-between gap-2 text-xs">
                    <div className="text-[#6B7280] truncate">
                      <span>{job.country}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{job.workMode}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{job.language}</span>
                    </div>
                    <div className="font-mono font-medium text-[#111827] tabular-nums shrink-0">
                      {formatSalary(job.salaryMin, job.salaryMax, job.currency)}
                    </div>
                  </div>

                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#6B7280]">
                    <span className="truncate">
                      {job.department} · {job.experienceLevel}
                      {match ? (
                        <span
                          className={`font-mono font-medium ${
                            match.score >= 70
                              ? 'text-[#15803D]'
                              : match.score >= 40
                                ? 'text-[#1D4ED8]'
                                : 'text-[#6B7280]'
                          }`}
                        >
                          {' '}
                          · {match.score}% match
                        </span>
                      ) : null}
                    </span>
                    <span className="tabular-nums shrink-0 ml-2">
                      {isApplied ? (
                        <span className="text-[#15803D] font-medium">Applied</span>
                      ) : (
                        job.postedLabel
                      )}
                    </span>
                  </div>
                </article>
              );
            })}

            {/* Locked preview teasers when on free preview */}
            {!isUnlocked && lockedJobs.length > 0 && (
              <div className="space-y-2.5 pt-1">
                {lockedJobs.slice(0, 2).map((job, idx) => (
                  <div
                    key={job.id}
                    className="bg-white/80 border border-dashed border-[#CBD5E1] rounded-xl p-4"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-[#6B7280]">
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#1D4ED8]">
                        <Lock className="w-3 h-3" />
                        Locked match #{freePreviewCount + idx + 1}
                      </span>
                      <span className="font-mono text-[#111827] tabular-nums">
                        {formatSalary(job.salaryMin, job.salaryMax, job.currency)}
                      </span>
                    </div>
                    <div className="mt-1.5 text-sm font-semibold text-[#111827] blur-[3.5px] select-none">
                      {job.title} · {job.company}
                    </div>
                    <div className="mt-1 text-xs text-[#6B7280]">
                      {job.country} · {job.workMode} · {job.department}
                    </div>
                  </div>
                ))}

                <div className="bg-white border border-[#1D4ED8]/30 rounded-xl p-5 text-center">
                  <div className="font-display text-base font-semibold text-[#111827]">
                    {lockedJobs.length} more matching{' '}
                    {lockedJobs.length === 1 ? 'job is' : 'jobs are'} ready for you
                  </div>
                  <p className="mt-1.5 text-xs text-[#4B5563] leading-relaxed">
                    Run a personalized skill and location scan to reveal every matched company,
                    salary breakdown, and shortlist report.
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenMatchLookup('single')}
                      className="px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg cursor-pointer"
                    >
                      Reveal All Matches
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenMatchLookup('monthly')}
                      className="px-4 py-2 text-xs font-medium text-[#111827] bg-white border border-[#E4E7EC] hover:border-[#1D4ED8] rounded-lg cursor-pointer"
                    >
                      Explore Full Access
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Pagination bar (shown when unlocked) */}
            {isUnlocked && totalPages > 1 && (
              <div className="pt-3 flex items-center justify-between text-xs text-[#6B7280]">
                <span className="tabular-nums">
                  Showing {pageStart + 1}–{Math.min(pageStart + JOBS_PER_PAGE, jobs.length)} of{' '}
                  {jobs.length}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-[#E4E7EC] rounded-lg text-[#111827] disabled:opacity-40 hover:bg-[#F8F9FB] cursor-pointer disabled:cursor-default"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Prev
                  </button>
                  <span className="px-2 font-mono tabular-nums text-[#111827]">
                    {safePage}/{totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-[#E4E7EC] rounded-lg text-[#111827] disabled:opacity-40 hover:bg-[#F8F9FB] cursor-pointer disabled:cursor-default"
                  >
                    Next
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Sticky Detail Inspector */}
          {activeJob && (
            <aside
              className={`lg:col-span-7 bg-white border border-[#E4E7EC] rounded-xl lg:sticky lg:top-20 lg:max-h-[calc(100vh-104px)] lg:overflow-y-auto meridian-scroll ${
                mobileDetailOpen ? 'block' : 'hidden lg:block'
              }`}
              aria-label="Selected job details"
            >
              {/* Mobile back button */}
              <div className="lg:hidden px-5 pt-4 pb-2 border-b border-[#F2F4F7]">
                <button
                  type="button"
                  onClick={() => setMobileDetailOpen(false)}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#4B5563] hover:text-[#111827] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Back to jobs
                </button>
              </div>

              <div className="p-6 sm:p-8">
                {/* Job header */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-[#E4E7EC]">
                  <div className="flex items-start gap-4 min-w-0">
                    <CompanyMonogram
                      initials={activeJob.companyInitials}
                      color={activeJob.companyColor}
                      size="lg"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-sm text-[#4B5563]">
                        {companiesBySlug.has(activeJob.companySlug) ? (
                          <button
                            type="button"
                            onClick={() => onOpenCompany(activeJob.companySlug)}
                            className="font-medium text-[#111827] hover:text-[#1D4ED8] hover:underline underline-offset-4 transition-colors cursor-pointer"
                          >
                            {activeJob.company}
                          </button>
                        ) : (
                          <span className="font-medium text-[#111827]">{activeJob.company}</span>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums text-[#6B7280]">{activeJob.postedLabel}</span>
                        {activeJob.featured && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-[#1D4ED8]">Featured</span>
                          </>
                        )}
                      </div>
                      <h2 className="mt-1 font-display text-2xl sm:text-[26px] font-bold tracking-tight text-[#111827] leading-tight">
                        {activeJob.title}
                      </h2>
                      <p className="mt-2 text-sm text-[#4B5563]">
                        {activeJob.location} · {activeJob.country} · {activeJob.workMode} ·{' '}
                        {activeJob.language} · {activeJob.employmentType}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Compensation & Primary Actions */}
                <div className="py-5 border-b border-[#E4E7EC] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="text-xs text-[#6B7280]">Compensation range</div>
                    <div className="mt-0.5 font-mono text-lg font-medium text-[#111827] tabular-nums">
                      {formatSalary(activeJob.salaryMin, activeJob.salaryMax, activeJob.currency)}
                      <span className="ml-1.5 font-sans text-xs font-normal text-[#6B7280]">
                        {activeJob.currency} base / year
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleSave(activeJob)}
                      className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        savedJobIds.has(activeJob.id)
                          ? 'bg-[#EFF6FF] border-[#BFDBFE] text-[#1D4ED8]'
                          : 'bg-white border-[#E4E7EC] text-[#111827] hover:bg-[#F8F9FB]'
                      }`}
                    >
                      <Bookmark
                        className="w-4 h-4"
                        fill={savedJobIds.has(activeJob.id) ? 'currentColor' : 'none'}
                      />
                      {savedJobIds.has(activeJob.id) ? 'Saved' : 'Save Job'}
                    </button>

                    {appliedJobIds.has(activeJob.id) ? (
                      <button
                        type="button"
                        disabled
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-[#ECFDF5] text-[#15803D] border border-[#BBF7D0] whitespace-nowrap shrink-0 cursor-default"
                      >
                        <Check className="w-4 h-4" />
                        Applied
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onOpenApply(activeJob)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Apply Now
                      </button>
                    )}
                  </div>
                </div>

                {/* Profile-to-job match summary (when candidate CV exists) */}
                {activeMatch && (
                  <div className="mt-6 bg-[#F8F9FB] border border-[#E4E7EC] rounded-lg p-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-xs font-medium text-[#111827]">
                        CV skills match estimate
                      </span>
                      <span
                        className={`font-mono text-sm font-medium tabular-nums ${
                          activeMatch.score >= 70
                            ? 'text-[#15803D]'
                            : activeMatch.score >= 40
                              ? 'text-[#1D4ED8]'
                              : 'text-[#4B5563]'
                        }`}
                      >
                        {activeMatch.score}% match
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full bg-[#E4E7EC] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#1D4ED8] rounded-full transition-all"
                        style={{ width: `${activeMatch.score}%` }}
                      />
                    </div>
                    <div className="mt-2.5 text-xs text-[#4B5563] space-y-1">
                      <div>
                        Language ({activeJob.language}):{' '}
                        <span className="font-medium text-[#111827]">
                          {activeMatch.languageMatch ? 'Matched' : 'Not listed on CV'}
                        </span>
                        <span aria-hidden="true"> · </span>
                        Location / mobility:{' '}
                        <span className="font-medium text-[#111827]">
                          {activeMatch.countryMatch ? 'Aligned' : 'Relocation needed'}
                        </span>
                      </div>
                      {activeMatch.matchedSkills.length > 0 && (
                        <div>
                          Matched skills:{' '}
                          <span className="text-[#111827]">
                            {activeMatch.matchedSkills.join(', ')}
                          </span>
                        </div>
                      )}
                      {activeMatch.missingSkills.length > 0 && (
                        <div>
                          Missing or unlisted:{' '}
                          <span className="text-[#6B7280]">
                            {activeMatch.missingSkills.join(', ')}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Job Description Prose */}
                <div className="py-6 space-y-7 text-[15px] text-[#374151] leading-relaxed">
                  {activeJob.skills.length > 0 && (
                    <section>
                      <h3 className="font-display text-sm font-semibold text-[#111827] mb-1.5">
                        Key skills
                      </h3>
                      <p className="text-sm text-[#4B5563]">{activeJob.skills.join(' · ')}</p>
                    </section>
                  )}

                  <section>
                    <h3 className="font-display text-base font-semibold text-[#111827] mb-2.5">
                      About the job
                    </h3>
                    <p className="max-w-[68ch] whitespace-pre-line">{activeJob.description}</p>
                  </section>

                  {activeJob.responsibilities.length > 0 && (
                    <section>
                      <h3 className="font-display text-base font-semibold text-[#111827] mb-2.5">
                        What you will do
                      </h3>
                      <ul className="space-y-2 max-w-[68ch]">
                        {activeJob.responsibilities.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-3">
                            <span
                              className="mt-2.5 w-1.5 h-1.5 rounded-full bg-[#9CA3AF] shrink-0"
                              aria-hidden="true"
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}

                  {activeJob.qualifications.length > 0 && (
                    <section>
                      <h3 className="font-display text-base font-semibold text-[#111827] mb-2.5">
                        What we are looking for
                      </h3>
                      <ul className="space-y-2 max-w-[68ch]">
                        {activeJob.qualifications.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-3">
                            <span
                              className="mt-2.5 w-1.5 h-1.5 rounded-full bg-[#9CA3AF] shrink-0"
                              aria-hidden="true"
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}

                  {activeJob.benefits.length > 0 && (
                    <section>
                      <h3 className="font-display text-base font-semibold text-[#111827] mb-2.5">
                        Benefits & support
                      </h3>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm">
                        {activeJob.benefits.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-2.5 text-[#4B5563]">
                            <Check className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}

                  {/* Footer links & Report job action */}
                  <div className="pt-5 border-t border-[#E4E7EC] flex flex-wrap items-center justify-between gap-4 text-sm">
                    <div className="text-[#6B7280]">
                      Department:{' '}
                      <span className="text-[#111827] font-medium">{activeJob.department}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{activeJob.experienceLevel} level</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-4">
                      {activeJob.applyUrl && (
                        <a
                          href={activeJob.applyUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] hover:underline underline-offset-4"
                        >
                          Company careers page
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </a>
                      )}
                      {companiesBySlug.has(activeJob.companySlug) && (
                        <button
                          type="button"
                          onClick={() => onOpenCompany(activeJob.companySlug)}
                          className="inline-flex items-center gap-1 font-medium text-[#111827] hover:text-[#1D4ED8] hover:underline underline-offset-4 cursor-pointer"
                        >
                          About {activeJob.company}
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenReport(activeJob)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#6B7280] hover:text-red-700 transition-colors cursor-pointer"
                      >
                        <Flag className="w-3.5 h-3.5" />
                        Report job
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </aside>
          )}
        </div>
      )}

      {/* Save Search / Job Alert Modal */}
      {alertModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#111827]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="save-alert-title"
          onClick={() => setAlertModalOpen(false)}
        >
          <div
            className="bg-white border border-[#E4E7EC] rounded-xl w-full max-w-md p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#E4E7EC]">
              <div>
                <h2 id="save-alert-title" className="font-display text-lg font-bold text-[#111827]">
                  Save job alert
                </h2>
                <p className="mt-0.5 text-xs text-[#6B7280]">
                  Tracks your current search filters inside your workspace.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAlertModalOpen(false)}
                aria-label="Close save alert dialog"
                className="p-1.5 text-[#6B7280] hover:text-[#111827] rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateAlert} className="mt-4 space-y-4">
              <div className="bg-[#F8F9FB] border border-[#E4E7EC] rounded-lg px-3.5 py-2.5 text-xs text-[#4B5563]">
                {filters.keyword || 'All keywords'} · {filters.country} · {filters.language} ·{' '}
                {filters.department} · {filters.workMode}
                {filters.minSalary > 0 ? ` · ${filters.minSalary.toLocaleString()}+` : ''}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Alert name
                </label>
                <input
                  type="text"
                  required
                  value={alertName}
                  onChange={(e) => setAlertName(e.target.value)}
                  maxLength={FIELD_LIMITS.alertNameMax}
                  placeholder="e.g. Senior Rust in Germany"
                  className="w-full px-3.5 py-2 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Check frequency
                </label>
                <select
                  value={alertFrequency}
                  onChange={(e) => setAlertFrequency(e.target.value as AlertFrequency)}
                  className="w-full px-3 py-2 text-sm text-[#111827] bg-white border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                >
                  {ALERT_FREQUENCIES.map((freq) => (
                    <option key={freq} value={freq}>
                      {freq}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-3 border-t border-[#E4E7EC] flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setAlertModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-[#4B5563] hover:text-[#111827] rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingAlert}
                  className="px-5 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {savingAlert ? 'Saving...' : 'Save Alert'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
