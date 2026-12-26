import { useState } from 'react';
import { ArrowRight, ExternalLink, Search, X } from 'lucide-react';
import type { CompanyProfile, JobListing, PublicCandidateRecord } from '../types';
import { COUNTRIES, formatSalary, LANGUAGES } from '../utils/validation';
import { CompanyMonogram, ResilientImage } from './CompanyMonogram';

interface CompaniesViewProps {
  companies: CompanyProfile[];
  jobs: JobListing[];
  candidates: PublicCandidateRecord[];
  selectedCompanySlug: string | null;
  onSelectCompany: (slug: string | null) => void;
  onViewJob: (jobId: string) => void;
  onOpenCvBuilder: () => void;
}

export function CompaniesView({
  companies,
  jobs,
  candidates,
  selectedCompanySlug,
  onSelectCompany,
  onViewJob,
  onOpenCvBuilder,
}: CompaniesViewProps) {
  const [tab, setTab] = useState<'companies' | 'candidates'>('companies');
  const [candKeyword, setCandKeyword] = useState('');
  const [candCountry, setCandCountry] = useState('All');
  const [candLanguage, setCandLanguage] = useState('All');
  const [relocationOnly, setRelocationOnly] = useState(false);

  const activeCompany = companies.find((c) => c.slug === selectedCompanySlug) || null;
  const featured = companies.filter((c) => Boolean(c.imageUrl));
  const others = companies.filter((c) => !c.imageUrl);

  const countOpenJobs = (slug: string) =>
    jobs.filter((j) => j.companySlug === slug && j.status === 'open').length;

  const filteredCandidates = candidates.filter((cand) => {
    if (!cand.discoverable) return false;
    if (candCountry !== 'All' && cand.country !== candCountry) return false;
    if (
      candLanguage !== 'All' &&
      !cand.languages.some((l) => l.toLowerCase() === candLanguage.toLowerCase())
    ) {
      return false;
    }
    if (relocationOnly && !cand.openToRelocation) return false;
    if (candKeyword.trim()) {
      const hay =
        `${cand.displayName} ${cand.headline} ${cand.summary} ${cand.skills.join(' ')} ${cand.city} ${cand.country}`.toLowerCase();
      if (!hay.includes(candKeyword.trim().toLowerCase())) return false;
    }
    return true;
  });

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 pb-6 border-b border-[#E4E7EC]">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111827]">
            {tab === 'companies' ? 'Hiring teams' : 'Candidate CV directory'}
          </h1>
          <p className="mt-2 text-[15px] text-[#4B5563] leading-relaxed">
            {tab === 'companies'
              ? 'Explore company size, stage, working habits, and open jobs directly from active teams.'
              : 'Browse opt-in, contact-private candidate CVs shared by professionals open to new jobs.'}
          </p>
        </div>

        <div
          className="inline-flex items-center p-1 bg-[#F2F4F7] rounded-lg self-start"
          role="tablist"
          aria-label="Directory view"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'companies'}
            onClick={() => setTab('companies')}
            className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'companies'
                ? 'bg-white text-[#111827] shadow-xs'
                : 'text-[#4B5563] hover:text-[#111827]'
            }`}
          >
            Companies ({companies.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'candidates'}
            onClick={() => setTab('candidates')}
            className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'candidates'
                ? 'bg-white text-[#111827] shadow-xs'
                : 'text-[#4B5563] hover:text-[#111827]'
            }`}
          >
            Candidates ({candidates.filter((c) => c.discoverable).length})
          </button>
        </div>
      </div>

      {tab === 'companies' ? (
        <>
          {/* Featured editorial workspace cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
            {featured.map((company) => {
              const jobCount = countOpenJobs(company.slug);
              return (
                <button
                  key={company.slug}
                  type="button"
                  onClick={() => onSelectCompany(company.slug)}
                  className="group text-left bg-white border border-[#E4E7EC] hover:border-[#C5CCD6] rounded-xl overflow-hidden transition-all flex flex-col cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#F2F4F7] border-b border-[#E4E7EC]">
                    <ResilientImage
                      src={company.imageUrl}
                      alt={`${company.name} workspace`}
                      fallbackTitle={company.name}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-display text-lg font-semibold text-[#111827] group-hover:text-[#1D4ED8] transition-colors">
                        {company.name}
                      </span>
                      <span className="font-mono text-xs text-[#6B7280] tabular-nums shrink-0">
                        {jobCount} open
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#6B7280]">
                      {company.industry} · {company.headquarters} · {company.stage}
                    </p>
                    <p className="mt-3 text-sm text-[#4B5563] leading-relaxed flex-1">
                      {company.tagline}
                    </p>
                    <div className="mt-5 pt-4 border-t border-[#F2F4F7] flex items-center justify-between text-xs font-medium text-[#111827]">
                      <span className="text-[#6B7280] font-normal">{company.size}</span>
                      <span className="inline-flex items-center gap-1 group-hover:text-[#1D4ED8] transition-colors">
                        View profile
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Remaining hiring companies as clean typographic cards */}
          <div className="pt-8 border-t border-[#E4E7EC]">
            <h2 className="font-display text-xl font-semibold text-[#111827] mb-5">
              More companies hiring
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {others.map((company) => {
                const jobCount = countOpenJobs(company.slug);
                return (
                  <button
                    key={company.slug}
                    type="button"
                    onClick={() => onSelectCompany(company.slug)}
                    className="group text-left bg-white border border-[#E4E7EC] hover:border-[#C5CCD6] rounded-xl p-6 transition-all flex flex-col cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <CompanyMonogram
                          initials={company.initials}
                          color={company.accentBg}
                          size="md"
                        />
                        <div className="min-w-0">
                          <h3 className="font-display text-base font-semibold text-[#111827] group-hover:text-[#1D4ED8] transition-colors truncate">
                            {company.name}
                          </h3>
                          <p className="text-xs text-[#6B7280] truncate">{company.industry}</p>
                        </div>
                      </div>
                      <span className="font-mono text-xs text-[#6B7280] tabular-nums shrink-0">
                        {jobCount} open
                      </span>
                    </div>
                    <p className="mt-3.5 text-sm text-[#4B5563] leading-relaxed flex-1">
                      {company.tagline}
                    </p>
                    <div className="mt-4 pt-3 border-t border-[#F2F4F7] text-xs text-[#6B7280]">
                      {company.headquarters} · {company.stage} · {company.size}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      ) : (
        /* Opt-in Candidate CV Directory */
        <div>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-6 border-b border-[#E4E7EC]">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative flex-1 min-w-[220px] max-w-sm">
                <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={candKeyword}
                  onChange={(e) => setCandKeyword(e.target.value)}
                  placeholder="Search skill, headline, or city"
                  className="w-full pl-9 pr-3 py-2 text-sm text-[#111827] bg-white border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <select
                aria-label="Candidate country"
                value={candCountry}
                onChange={(e) => setCandCountry(e.target.value)}
                className="py-2 pl-2.5 pr-7 text-xs font-medium text-[#111827] bg-white border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8] cursor-pointer"
              >
                <option value="All">All countries</option>
                {COUNTRIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                aria-label="Candidate language"
                value={candLanguage}
                onChange={(e) => setCandLanguage(e.target.value)}
                className="py-2 pl-2.5 pr-7 text-xs font-medium text-[#111827] bg-white border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8] cursor-pointer"
              >
                <option value="All">All languages</option>
                {LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>

              <label className="inline-flex items-center gap-2 text-xs text-[#374151] px-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={relocationOnly}
                  onChange={(e) => setRelocationOnly(e.target.checked)}
                  className="accent-[#1D4ED8]"
                />
                Open to relocation
              </label>
            </div>

            <button
              type="button"
              onClick={onOpenCvBuilder}
              className="px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Publish your CV
            </button>
          </div>

          {filteredCandidates.length === 0 ? (
            <div className="mt-8 bg-white border border-[#E4E7EC] rounded-xl px-6 py-16 text-center max-w-xl mx-auto">
              <h2 className="font-display text-lg font-semibold text-[#111827]">
                No discoverable CVs match yet
              </h2>
              <p className="mt-2 text-sm text-[#4B5563]">
                Candidates appear here only when they explicitly opt in from the CV Builder inside
                their Applications workspace. No email addresses or phone numbers are ever exposed.
              </p>
              <button
                type="button"
                onClick={onOpenCvBuilder}
                className="mt-6 px-5 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg cursor-pointer"
              >
                Open CV Builder
              </button>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredCandidates.map((cand) => {
                const initials = cand.displayName
                  .split(/\s+/)
                  .map((p) => p[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase();
                return (
                  <article
                    key={cand.ownerId}
                    className="bg-white border border-[#E4E7EC] rounded-xl p-6 flex flex-col"
                  >
                    <div className="flex items-start gap-3.5">
                      <CompanyMonogram initials={initials || 'CV'} color="#1E3A5F" size="md" />
                      <div className="min-w-0">
                        <h3 className="font-display text-base font-semibold text-[#111827] truncate">
                          {cand.displayName}
                        </h3>
                        <p className="text-xs font-medium text-[#1D4ED8] truncate">
                          {cand.headline}
                        </p>
                        <p className="mt-0.5 text-xs text-[#6B7280]">
                          {[cand.city, cand.country].filter(Boolean).join(', ') || 'Location open'}
                          {cand.yearsExperience > 0 ? ` · ${cand.yearsExperience} yrs` : ''}
                        </p>
                      </div>
                    </div>

                    <p className="mt-3 text-sm text-[#4B5563] line-clamp-3 leading-relaxed flex-1">
                      {cand.summary || cand.experienceSummary}
                    </p>

                    <div className="mt-4 pt-3 border-t border-[#F2F4F7] space-y-1.5 text-xs text-[#6B7280]">
                      {cand.skills.length > 0 && (
                        <div className="truncate">
                          <span className="font-medium text-[#111827]">Skills: </span>
                          {cand.skills.slice(0, 6).join(', ')}
                        </div>
                      )}
                      {cand.languages.length > 0 && (
                        <div>
                          <span className="font-medium text-[#111827]">Languages: </span>
                          {cand.languages.join(', ')}
                        </div>
                      )}
                      <div className="flex items-center justify-between pt-1">
                        <span>
                          {cand.openToRelocation ? 'Open to relocation' : 'Local / remote preferred'}
                        </span>
                        {cand.portfolioUrl && (
                          <a
                            href={cand.portfolioUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] hover:underline underline-offset-4"
                          >
                            Portfolio
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Company Detail Modal */}
      {activeCompany && (
        <div
          className="fixed inset-0 z-50 bg-[#111827]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="company-modal-title"
          onClick={() => onSelectCompany(null)}
        >
          <div
            className="bg-white border border-[#E4E7EC] rounded-xl w-full max-w-2xl max-h-[88vh] overflow-y-auto meridian-scroll"
            onClick={(e) => e.stopPropagation()}
          >
            {activeCompany.imageUrl && (
              <div className="aspect-[16/7] w-full overflow-hidden border-b border-[#E4E7EC] bg-[#F2F4F7]">
                <ResilientImage
                  src={activeCompany.imageUrl}
                  alt={`${activeCompany.name} office`}
                  fallbackTitle={activeCompany.name}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <CompanyMonogram
                    initials={activeCompany.initials}
                    color={activeCompany.accentBg}
                    size="lg"
                  />
                  <div>
                    <h2
                      id="company-modal-title"
                      className="font-display text-2xl font-bold text-[#111827]"
                    >
                      {activeCompany.name}
                    </h2>
                    <p className="mt-1 text-sm text-[#6B7280]">
                      {activeCompany.industry} · {activeCompany.headquarters} · Founded{' '}
                      {activeCompany.founded}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectCompany(null)}
                  aria-label="Close company profile"
                  className="p-2 text-[#6B7280] hover:text-[#111827] hover:bg-[#F2F4F7] rounded-lg transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-4 py-4 border-y border-[#E4E7EC] text-sm">
                <div>
                  <div className="text-xs text-[#6B7280]">Stage</div>
                  <div className="mt-0.5 font-medium text-[#111827]">{activeCompany.stage}</div>
                </div>
                <div>
                  <div className="text-xs text-[#6B7280]">Team size</div>
                  <div className="mt-0.5 font-medium text-[#111827] tabular-nums">
                    {activeCompany.size}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#6B7280]">Open jobs</div>
                  <div className="mt-0.5 font-mono font-medium text-[#111827] tabular-nums">
                    {countOpenJobs(activeCompany.slug)}
                  </div>
                </div>
              </div>

              <p className="mt-5 text-[15px] text-[#374151] leading-relaxed">
                {activeCompany.about}
              </p>

              <div className="mt-6">
                <h3 className="font-display text-sm font-semibold text-[#111827] mb-2.5">
                  How this team works
                </h3>
                <ul className="space-y-1.5 text-sm text-[#4B5563]">
                  {activeCompany.cultureHighlights.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span
                        className="mt-2 w-1.5 h-1.5 rounded-full bg-[#9CA3AF] shrink-0"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Open jobs at this company */}
              <div className="mt-7 pt-6 border-t border-[#E4E7EC]">
                <h3 className="font-display text-base font-semibold text-[#111827] mb-3">
                  Open jobs at {activeCompany.name}
                </h3>
                <div className="divide-y divide-[#E4E7EC] border border-[#E4E7EC] rounded-lg">
                  {jobs
                    .filter((j) => j.companySlug === activeCompany.slug && j.status === 'open')
                    .map((job) => (
                      <button
                        key={job.id}
                        type="button"
                        onClick={() => {
                          onSelectCompany(null);
                          onViewJob(job.id);
                        }}
                        className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-4 hover:bg-[#F8F9FB] transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-[#111827] truncate">
                            {job.title}
                          </div>
                          <div className="text-xs text-[#6B7280]">
                            {job.location} · {job.workMode} · {job.department}
                          </div>
                        </div>
                        <div className="font-mono text-xs font-medium text-[#111827] tabular-nums shrink-0">
                          {formatSalary(job.salaryMin, job.salaryMax, job.currency)}
                        </div>
                      </button>
                    ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
