import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  MapPin,
  Search,
} from 'lucide-react';
import { HERO_WORKSPACE_IMAGE } from '../data/curatedJobs';
import { CANDIDATE_MATCH_PRICING, EMPLOYER_PRICING } from '../data/mobilityData';
import type { TranslationStrings } from '../i18n';
import type { Department, JobListing, MatchPassTier } from '../types';
import { formatSalary } from '../utils/validation';
import { CompanyMonogram, ResilientImage } from './CompanyMonogram';
import type { MobilityTab } from './MobilityView';

interface HomeViewProps {
  jobs: JobListing[];
  totalOpenRoles: number;
  remoteCount: number;
  companyCount: number;
  strings: TranslationStrings;
  onSearchJobs: (
    keyword: string,
    location: string,
    preset?: { workMode?: 'Remote'; department?: Department },
  ) => void;
  onOpenJob: (jobId: string) => void;
  onExploreCompanies: () => void;
  onOpenMobility: (tab: MobilityTab) => void;
  onOpenPostJob: () => void;
  onOpenMatchLookup: (tier?: MatchPassTier) => void;
}

const HIRING_WORKSPACE_IMAGE =
  '/src/assets/images/company_harbor_fintech_1797681788931.jpg';

const PROCESS_STEPS = [
  {
    number: '01.',
    title: 'Smart job matching & ranked shortlists',
    body: `Preview ${CANDIDATE_MATCH_PRICING.freePreviewJobs} open jobs immediately, then activate Smart Job Match to scan the full board against your skills, languages, and target countries with a downloadable shortlist report.`,
  },
  {
    number: '02.',
    title: 'Featured boosts for instant reach',
    body: 'Employers can publish standard jobs for free or pin priority openings at the top of search results for €199 per 30 days.',
  },
  {
    number: '03.',
    title: '12% success fee only on hire',
    body: 'Replace 20–25% recruitment agency retainers with a transparent 12% employer commission payable only after a signed start, backed by a 90-day guarantee.',
  },
  {
    number: '04.',
    title: 'Mobility partner ecosystem',
    body: 'Vetted visa specialists, relocation desks, language institutes, and expat insurance providers pay partner referral fees inside the Mobility Hub.',
  },
];

const PRICING_TIERS = [
  {
    name: 'Standard Listing',
    price: '€0',
    cadence: 'forever · direct apply',
    highlight: false,
    description: 'Publish open jobs with transparent salary bands and manage applicants in your inbox.',
    features: [
      'Free unlimited access for candidates',
      'Published compensation, country & language filters',
      'Basic applicant inbox & review stages',
    ],
    cta: 'Post Free Job',
  },
  {
    name: 'Featured Boost',
    price: `€${EMPLOYER_PRICING.featuredBoostEur}`,
    cadence: `per job · ${EMPLOYER_PRICING.featuredBoostDays} days`,
    highlight: true,
    description: 'Pin priority openings to the top of job search results across target countries.',
    features: [
      'Priority placement above organic listings',
      'Featured tag on job cards & detail view',
      'Itemized invoice saved to Billing workspace',
    ],
    cta: 'Boost a Job',
  },
  {
    name: 'Hiring Suite + Success',
    price: `€${EMPLOYER_PRICING.recruiterSuiteMonthlyEur}`,
    cadence: '/ month + 12% on hire',
    highlight: false,
    description: 'Full cross-border sourcing with CV directory access and protected placement fees.',
    features: [
      'Full searchable opt-in Candidate CV directory',
      '12% employer success fee (vs ~22% agencies)',
      '90-day replacement or full fee refund guarantee',
    ],
    cta: 'Start Hiring',
  },
];

const COMPARISON_ROWS = [
  {
    feature: 'Personalized job matching',
    eurs: 'Smart Match Scan & shortlist',
    agencies: 'Manual review',
    boards: 'Keyword list only',
  },
  {
    feature: 'Published salary range required',
    eurs: 'Required on every job',
    agencies: 'Inconsistent',
    boards: 'Rarely listed',
  },
  {
    feature: 'Employer success placement fee',
    eurs: '12% on signed start',
    agencies: '20% – 25%',
    boards: 'N/A (pay per click)',
  },
  {
    feature: 'Optional featured job promotion',
    eurs: '€199 flat / 30 days',
    agencies: 'Bundled retainer',
    boards: 'Variable PPC budget',
  },
  {
    feature: '90-day placement protection',
    eurs: 'Full credit / refund',
    agencies: 'Varies by contract',
    boards: 'None',
  },
];

const FAQ_ITEMS = [
  {
    question: 'How does Smart Job Match work?',
    answer:
      `You can preview ${CANDIDATE_MATCH_PRICING.freePreviewJobs} open jobs, explore country relocation guides, and build a structured CV right away. When you are ready for personalized results, Smart Job Match evaluates every open listing against your skills and unlocks full catalog access plus a downloadable shortlist report—pricing details are shown clearly before you confirm.`,
  },
  {
    question: 'How does EURS sustain the platform?',
    answer:
      'EURS blends optional candidate matching passes with employer hiring plans: €199 Featured Job Boosts, €149/month Hiring Suite subscriptions, a 12% employer success fee on signed hires, and referral partnerships in the Mobility Hub.',
  },
  {
    question: 'How much do employers save compared to traditional agencies?',
    answer:
      'Traditional recruitment agencies typically charge 20–25% of first-year base salary. EURS charges a flat 12% only after a candidate signs and starts—saving €10,000 or more on a single €100,000 hire—with a 90-day placement guarantee.',
  },
  {
    question: 'What happens if a hire does not work out?',
    answer:
      'Every commission-backed placement includes a 90-day protection window. If the employment relationship ends within the first 90 days, EURS refunds or credits the employer placement commission in full.',
  },
];

const QUICK_CATEGORIES: { label: string; department?: Department; workMode?: 'Remote' }[] = [
  { label: 'Remote jobs', workMode: 'Remote' },
  { label: 'Engineering', department: 'Engineering' },
  { label: 'Design', department: 'Design' },
  { label: 'Product', department: 'Product' },
  { label: 'Data', department: 'Data' },
  { label: 'Finance', department: 'Finance' },
];

export function HomeView({
  jobs,
  totalOpenRoles,
  remoteCount,
  companyCount,
  strings,
  onSearchJobs,
  onOpenJob,
  onExploreCompanies,
  onOpenMobility,
  onOpenPostJob,
  onOpenMatchLookup,
}: HomeViewProps) {
  const [keyword, setKeyword] = useState('');
  const [location, setLocation] = useState('');
  const [annualSalary, setAnnualSalary] = useState(100000);
  const [includeBoost, setIncludeBoost] = useState(true);
  const [includeSuite, setIncludeSuite] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const featuredJobs = [...jobs]
    .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || b.salaryMax - a.salaryMax)
    .slice(0, 6);

  const eursFee = Math.round((annualSalary * EMPLOYER_PRICING.successFeePercent) / 100);
  const boostCost = includeBoost ? EMPLOYER_PRICING.featuredBoostEur : 0;
  const suiteCost = includeSuite ? EMPLOYER_PRICING.recruiterSuiteMonthlyEur : 0;
  const totalEursCost = eursFee + boostCost + suiteCost;
  const agencyFee = Math.round((annualSalary * EMPLOYER_PRICING.agencyBenchmarkPercent) / 100);
  const employerSavings = Math.max(0, agencyFee - totalEursCost);

  const formatEur = (amount: number) =>
    new Intl.NumberFormat('en-IE', {
      style: 'currency',
      currency: 'EUR',
      maximumFractionDigits: 0,
    }).format(amount);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSearchJobs(keyword.trim(), location.trim());
  };

  return (
    <div className="bg-[#F8F9FB]">
      {/* 1. Split Editorial Hero with Functional Search */}
      <section className="bg-white border-b border-[#E4E7EC]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left column: Value prop + Search */}
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-xs font-medium text-[#1D4ED8] tracking-wide mb-3">
                {strings.homeEyebrow}
              </p>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-tight text-[#111827] leading-[1.08] [text-wrap:balance] max-w-2xl">
                {strings.homeTitle}
              </h1>
              <p className="mt-5 text-base sm:text-[17px] text-[#4B5563] max-w-xl leading-relaxed">
                {strings.homeSubtitle}
              </p>

              {/* Hero Search Form */}
              <form
                onSubmit={handleSubmit}
                className="mt-8 bg-white border border-[#D1D5DB] rounded-xl p-1.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5 focus-within:border-[#1D4ED8] focus-within:ring-2 focus-within:ring-[#1D4ED8]/10 transition-all"
              >
                <div className="flex-1 flex items-center gap-2.5 px-3 min-w-0">
                  <Search className="w-4 h-4 text-[#6B7280] shrink-0" />
                  <input
                    type="text"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder={strings.searchPlaceholder}
                    aria-label="Search jobs by keyword"
                    className="w-full py-3 text-sm text-[#111827] placeholder:text-[#6B7280] bg-transparent focus:outline-none"
                  />
                </div>

                <div className="hidden sm:block w-px h-7 bg-[#E4E7EC] shrink-0" aria-hidden="true" />

                <div className="sm:w-48 flex items-center gap-2.5 px-3 min-w-0 border-t sm:border-t-0 border-[#E4E7EC]">
                  <MapPin className="w-4 h-4 text-[#6B7280] shrink-0" />
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder={strings.locationPlaceholder}
                    aria-label="Filter jobs by location"
                    className="w-full py-3 text-sm text-[#111827] placeholder:text-[#6B7280] bg-transparent focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="px-6 py-3 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {strings.searchJobsBtn}
                </button>
              </form>

              {/* Quick browse links */}
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#6B7280]">
                <span>Popular:</span>
                {QUICK_CATEGORIES.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() =>
                      onSearchJobs('', '', {
                        workMode: item.workMode,
                        department: item.department,
                      })
                    }
                    className="text-[#4B5563] hover:text-[#1D4ED8] hover:underline underline-offset-4 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {item.label}
                  </button>
                ))}
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <button
                  type="button"
                  onClick={() => onOpenMatchLookup('single')}
                  className="font-medium text-[#1D4ED8] hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
                >
                  Try Smart Job Match
                </button>
              </div>
            </div>

            {/* Right column: Full-height architectural photograph */}
            <div className="lg:col-span-5">
              <div className="h-full min-h-[280px] lg:min-h-[420px] rounded-xl overflow-hidden border border-[#E4E7EC] bg-[#F2F4F7]">
                <ResilientImage
                  src={HERO_WORKSPACE_IMAGE}
                  alt="Modern architectural workspace at a hiring company on EURS"
                  fallbackTitle="EURS Hiring Network"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* 4-column proof strip */}
          <div className="mt-10 pt-8 border-t border-[#E4E7EC] grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            <div>
              <div className="font-mono text-2xl sm:text-3xl font-medium text-[#111827] tabular-nums">
                {totalOpenRoles}
              </div>
              <div className="mt-1 text-xs sm:text-sm text-[#4B5563]">
                Verified open jobs with salary bands
              </div>
            </div>
            <div>
              <div className="font-mono text-2xl sm:text-3xl font-medium text-[#111827] tabular-nums">
                {remoteCount}
              </div>
              <div className="mt-1 text-xs sm:text-sm text-[#4B5563]">
                Remote-friendly opportunities live now
              </div>
            </div>
            <div>
              <div className="font-mono text-2xl sm:text-3xl font-medium text-[#1D4ED8] tabular-nums">
                {companyCount}
              </div>
              <div className="mt-1 text-xs sm:text-sm text-[#4B5563]">
                Hiring teams matched by Smart Job Match
              </div>
            </div>
            <div>
              <div className="font-mono text-2xl sm:text-3xl font-medium text-[#111827] tabular-nums">
                12%
              </div>
              <div className="mt-1 text-xs sm:text-sm text-[#4B5563]">
                Employer success fee · 90-day guarantee
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Featured & High-Value Jobs */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827]">
              Featured & high-value jobs open now
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#4B5563]">
              Every job below carries a published base salary range across {companyCount} active
              hiring teams.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSearchJobs('', '')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1D4ED8] hover:text-[#1E40AF] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Browse all {totalOpenRoles} jobs
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {featuredJobs.map((job) => (
            <button
              key={job.id}
              type="button"
              onClick={() => onOpenJob(job.id)}
              className="group text-left bg-white border border-[#E4E7EC] hover:border-[#1D4ED8] rounded-xl p-6 transition-all flex flex-col cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            >
              <div className="flex items-start gap-3.5">
                <CompanyMonogram
                  initials={job.companyInitials}
                  color={job.companyColor}
                  size="md"
                />
                <div className="min-w-0">
                  <div className="text-xs font-medium text-[#4B5563] truncate">
                    {job.company} · {job.workMode}
                    {job.featured && <span className="text-[#1D4ED8]"> · Featured</span>}
                  </div>
                  <h3 className="mt-0.5 font-display text-base font-semibold text-[#111827] group-hover:text-[#1D4ED8] transition-colors leading-snug">
                    {job.title}
                  </h3>
                </div>
              </div>

              <p className="mt-3 text-sm text-[#4B5563] line-clamp-2 leading-relaxed flex-1">
                {job.summary}
              </p>

              <div className="mt-5 pt-4 border-t border-[#F2F4F7] flex items-center justify-between gap-3">
                <span className="font-mono text-sm font-medium text-[#111827] tabular-nums">
                  {formatSalary(job.salaryMin, job.salaryMax, job.currency)}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#4B5563] group-hover:text-[#1D4ED8] transition-colors shrink-0">
                  View job
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 3. Employer-First Revenue Model & Savings Calculator */}
      <section className="bg-white border-y border-[#E4E7EC]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            {/* Left: Numbered value chain */}
            <div className="lg:col-span-6">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] [text-wrap:balance]">
                Free for candidates. Built for efficient employer hiring.
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#4B5563] leading-relaxed max-w-xl">
                EURS pairs zero-friction talent discovery with predictable, lower-cost employer
                monetization—combining featured boosts, hiring suite plans, a 12% success fee, and
                vetted mobility partners.
              </p>

              <div className="mt-8 divide-y divide-[#E4E7EC] border-t border-[#E4E7EC]">
                {PROCESS_STEPS.map((step) => (
                  <div key={step.number} className="py-5 flex items-start gap-5">
                    <span className="font-mono text-sm font-medium text-[#1D4ED8] tabular-nums pt-0.5 shrink-0">
                      {step.number}
                    </span>
                    <div>
                      <h3 className="font-display text-base font-semibold text-[#111827]">
                        {step.title}
                      </h3>
                      <p className="mt-1 text-sm text-[#4B5563] leading-relaxed">{step.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Employer ROI & Fee Calculator */}
            <div className="lg:col-span-6">
              <div className="bg-[#F8F9FB] border border-[#E4E7EC] rounded-xl p-6 sm:p-8">
                <div className="pb-5 border-b border-[#E4E7EC]">
                  <h3 className="font-display text-lg font-semibold text-[#111827]">
                    Employer hiring cost calculator
                  </h3>
                  <p className="text-xs text-[#6B7280] mt-0.5">
                    Compare EURS against a typical 22% recruitment agency retainer.
                  </p>
                </div>

                {/* Salary slider */}
                <div className="mt-6">
                  <div className="flex items-baseline justify-between gap-4 mb-2">
                    <label
                      htmlFor="salary-slider"
                      className="text-sm font-medium text-[#111827]"
                    >
                      Job annual base salary
                    </label>
                    <span className="font-mono text-2xl font-medium text-[#111827] tabular-nums">
                      {formatEur(annualSalary)}
                    </span>
                  </div>
                  <input
                    id="salary-slider"
                    type="range"
                    min={40000}
                    max={220000}
                    step={5000}
                    value={annualSalary}
                    onChange={(e) => setAnnualSalary(Number(e.target.value))}
                    className="w-full accent-[#1D4ED8] cursor-pointer"
                  />
                  <div className="mt-1 flex justify-between font-mono text-[11px] text-[#6B7280] tabular-nums">
                    <span>€40k</span>
                    <span>€130k</span>
                    <span>€220k</span>
                  </div>
                </div>

                {/* Optional add-on toggles */}
                <div className="mt-5 space-y-2 text-xs text-[#374151]">
                  <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-white border border-[#E4E7EC] rounded-lg cursor-pointer">
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={includeBoost}
                        onChange={(e) => setIncludeBoost(e.target.checked)}
                        className="accent-[#1D4ED8]"
                      />
                      <span>Include Featured Job Boost (30 days pinned)</span>
                    </span>
                    <span className="font-mono font-medium text-[#111827] tabular-nums">
                      €{EMPLOYER_PRICING.featuredBoostEur}
                    </span>
                  </label>
                  <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-white border border-[#E4E7EC] rounded-lg cursor-pointer">
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={includeSuite}
                        onChange={(e) => setIncludeSuite(e.target.checked)}
                        className="accent-[#1D4ED8]"
                      />
                      <span>Include Hiring Suite (1 month CV directory access)</span>
                    </span>
                    <span className="font-mono font-medium text-[#111827] tabular-nums">
                      €{EMPLOYER_PRICING.recruiterSuiteMonthlyEur}
                    </span>
                  </label>
                </div>

                {/* Exact computed breakdown */}
                <div className="mt-5 bg-white border border-[#E4E7EC] rounded-lg divide-y divide-[#E4E7EC]">
                  <div className="px-4 py-3 flex items-center justify-between text-sm">
                    <span className="text-[#4B5563]">Candidate fee</span>
                    <span className="font-mono font-medium text-[#15803D] tabular-nums">€0</span>
                  </div>
                  <div className="px-4 py-3 flex items-center justify-between text-sm">
                    <span className="text-[#4B5563]">
                      EURS employer success fee ({EMPLOYER_PRICING.successFeePercent}% on hire)
                    </span>
                    <span className="font-mono font-medium text-[#111827] tabular-nums">
                      {formatEur(eursFee)}
                    </span>
                  </div>
                  {(includeBoost || includeSuite) && (
                    <div className="px-4 py-3 flex items-center justify-between text-sm">
                      <span className="text-[#4B5563]">Selected promotion & suite add-ons</span>
                      <span className="font-mono text-[#111827] tabular-nums">
                        {formatEur(boostCost + suiteCost)}
                      </span>
                    </div>
                  )}
                  <div className="px-4 py-3 flex items-center justify-between text-sm">
                    <span className="text-[#4B5563]">
                      Typical agency fee ({EMPLOYER_PRICING.agencyBenchmarkPercent}%)
                    </span>
                    <span className="font-mono text-[#6B7280] tabular-nums line-through">
                      {formatEur(agencyFee)}
                    </span>
                  </div>
                  <div className="px-4 py-3.5 flex items-center justify-between text-sm bg-[#EFF6FF]/60">
                    <span className="font-medium text-[#111827]">
                      Estimated savings per hire
                    </span>
                    <span className="font-mono font-medium text-[#1D4ED8] tabular-nums">
                      {formatEur(employerSavings)}
                    </span>
                  </div>
                </div>

                <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <span className="text-xs text-[#6B7280]">
                    Protected by a 90-day placement guarantee.
                  </span>
                  <button
                    type="button"
                    onClick={onOpenPostJob}
                    className="px-5 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Post a Job
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 3-Tier Employer Pricing */}
          <div className="mt-16 pt-12 border-t border-[#E4E7EC]">
            <div className="max-w-xl mb-8">
              <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#111827]">
                Transparent employer plans
              </h3>
              <p className="mt-1.5 text-sm text-[#4B5563]">
                Start free and upgrade only when you want extra visibility, CV directory sourcing,
                or protected success-based hiring.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {PRICING_TIERS.map((tier) => (
                <div
                  key={tier.name}
                  className={`rounded-xl p-6 flex flex-col border ${
                    tier.highlight
                      ? 'bg-[#F8F9FB] border-[#1D4ED8]'
                      : 'bg-white border-[#E4E7EC]'
                  }`}
                >
                  <div className="text-sm font-semibold text-[#111827]">{tier.name}</div>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="font-mono text-3xl font-medium text-[#111827] tabular-nums">
                      {tier.price}
                    </span>
                    <span className="text-xs text-[#6B7280]">{tier.cadence}</span>
                  </div>
                  <p className="mt-3 text-sm text-[#4B5563] leading-relaxed">{tier.description}</p>
                  <ul className="mt-5 space-y-2 text-xs text-[#374151] flex-1">
                    {tier.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={onOpenPostJob}
                    className={`mt-6 w-full py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                      tier.highlight
                        ? 'bg-[#1D4ED8] text-white hover:bg-[#1E40AF]'
                        : 'bg-white text-[#111827] border border-[#E4E7EC] hover:bg-[#F8F9FB]'
                    }`}
                  >
                    {tier.cta}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Transparent Comparison Table */}
          <div className="mt-16 pt-12 border-t border-[#E4E7EC]">
            <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#111827] mb-6">
              How EURS compares
            </h3>
            <div className="border border-[#E4E7EC] rounded-xl overflow-hidden bg-white">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[640px]">
                  <thead>
                    <tr className="border-b border-[#E4E7EC] bg-[#F8F9FB] text-xs font-medium text-[#6B7280]">
                      <th className="py-3.5 px-5">Feature</th>
                      <th className="py-3.5 px-5 text-[#1D4ED8] font-semibold">EURS</th>
                      <th className="py-3.5 px-5">Recruitment agencies</th>
                      <th className="py-3.5 px-5">Ad-driven job boards</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E7EC] text-sm">
                    {COMPARISON_ROWS.map((row) => (
                      <tr key={row.feature}>
                        <td className="py-3.5 px-5 font-medium text-[#111827]">{row.feature}</td>
                        <td className="py-3.5 px-5 text-[#111827] font-medium bg-[#EFF6FF]/40">
                          <span className="inline-flex items-center gap-1.5">
                            <Check className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                            <span className="tabular-nums">{row.eurs}</span>
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-[#6B7280] tabular-nums">{row.agencies}</td>
                        <td className="py-3.5 px-5 text-[#6B7280] tabular-nums">{row.boards}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Asymmetric Split for Hiring Teams & Companies */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6">
            <div className="h-full min-h-[260px] rounded-xl overflow-hidden border border-[#E4E7EC] bg-[#F2F4F7]">
              <ResilientImage
                src={HIRING_WORKSPACE_IMAGE}
                alt="Waterfront conference room used by teams hiring on EURS"
                fallbackTitle="Hiring Teams"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col justify-center">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] [text-wrap:balance]">
              Built for teams hiring across borders, free for jobseekers
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#4B5563] leading-relaxed">
              Every company on EURS shares clear working practices, country/language requirements,
              and actual annual pay bands upfront. Publish a standard job free, boost priority
              listings for €199, or hire on our 12% success guarantee.
            </p>

            <div className="mt-6 space-y-2.5 text-sm text-[#374151]">
              <div className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
                <span>Free for candidates to search, apply, and build discoverable CVs.</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
                <span>Flat 12% employer success fee with a 90-day placement guarantee.</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
                <span>Vetted visa, relocation, language, and banking partners built right in.</span>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenPostJob}
                className="px-5 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Post a Job
              </button>
              <button
                type="button"
                onClick={onExploreCompanies}
                className="px-5 py-2.5 text-sm font-medium text-[#111827] bg-white border border-[#E4E7EC] hover:bg-[#F2F4F7] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Explore Companies
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4b. Cross-Border Mobility Hub Strip */}
      <section className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 pb-16 lg:pb-20">
        <div className="pt-12 border-t border-[#E4E7EC]">
          <div className="max-w-2xl mb-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827]">
              {strings.mobilityHeading}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#4B5563]">
              {strings.mobilitySubheading}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              {
                tab: 'living' as MobilityTab,
                title: 'Living & Working',
                desc: 'Taxes, permits, and checklists for 10 countries.',
              },
              {
                tab: 'market' as MobilityTab,
                title: 'Labour Market',
                desc: 'Shortage sectors, demand index, and wages.',
              },
              {
                tab: 'funding' as MobilityTab,
                title: 'Funding',
                desc: 'Relocation grants and language stipends.',
              },
              {
                tab: 'events' as MobilityTab,
                title: 'Hiring Events',
                desc: 'Online and on-site fairs with RSVP.',
              },
              {
                tab: 'partners' as MobilityTab,
                title: 'Partners',
                desc: 'Visa, housing, language, and banking desks.',
              },
            ].map((item) => (
              <button
                key={item.tab}
                type="button"
                onClick={() => onOpenMobility(item.tab)}
                className="group text-left bg-white border border-[#E4E7EC] hover:border-[#1D4ED8] rounded-xl p-5 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-base font-semibold text-[#111827] group-hover:text-[#1D4ED8] transition-colors">
                    {item.title}
                  </span>
                  <ArrowRight className="w-4 h-4 text-[#6B7280] group-hover:text-[#1D4ED8] transition-colors shrink-0" />
                </div>
                <p className="mt-2 text-xs text-[#4B5563] leading-relaxed">{item.desc}</p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 5. FAQ Accordion */}
      <section className="bg-white border-t border-[#E4E7EC]">
        <div className="max-w-[920px] mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="mb-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827]">
              Common questions about pricing
            </h2>
            <p className="mt-2 text-sm text-[#4B5563]">
              Plain answers on free candidate access, employer fees, and placement protection.
            </p>
          </div>

          <div className="divide-y divide-[#E4E7EC] border-y border-[#E4E7EC]">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.question}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded"
                  >
                    <span className="font-display text-base font-semibold text-[#111827]">
                      {item.question}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#6B7280] shrink-0 transition-transform duration-150 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="pb-5 text-sm text-[#4B5563] leading-relaxed max-w-[68ch]">
                      {item.answer}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. Quiet Editorial Final CTA */}
      <section className="bg-[#111827] text-white">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight [text-wrap:balance]">
              Search jobs free forever. Pay only to accelerate employer hiring.
            </h2>
            <p className="mt-2.5 text-sm text-[#D1D5DB] leading-relaxed">
              Browse {totalOpenRoles} open jobs across engineering, design, product, data, and
              operations with published compensation bands.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onOpenMatchLookup('single')}
              className="px-6 py-3 text-sm font-medium text-[#111827] bg-white hover:bg-[#F3F4F6] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Find My Matches
            </button>
            <button
              type="button"
              onClick={() => onSearchJobs('', '')}
              className="px-5 py-3 text-sm font-medium text-white border border-white/25 hover:bg-white/10 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Free Preview
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
