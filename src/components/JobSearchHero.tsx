import { MapPin, Search, X } from 'lucide-react';
import { HERO_WORKSPACE_IMAGE } from '../data/curatedJobs';
import { ResilientImage } from './CompanyMonogram';

interface JobSearchHeroProps {
  keyword: string;
  location: string;
  onKeywordChange: (val: string) => void;
  onLocationChange: (val: string) => void;
  totalOpenRoles: number;
  remoteCount: number;
  companyCount: number;
  onQuickRemote: () => void;
}

export function JobSearchHero({
  keyword,
  location,
  onKeywordChange,
  onLocationChange,
  totalOpenRoles,
  remoteCount,
  companyCount,
  onQuickRemote,
}: JobSearchHeroProps) {
  return (
    <section className="relative bg-white border-b border-[#E4E7EC] overflow-hidden">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left: Focused editorial headline & search bar */}
          <div className="lg:col-span-8 flex flex-col justify-center">
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-[#111827] leading-[1.12] [text-wrap:balance] max-w-2xl">
              Find clear jobs at teams building enduring work
            </h1>
            <p className="mt-3 text-sm sm:text-base text-[#4B5563] max-w-xl leading-relaxed">
              Browse transparent salary ranges, read full hiring details without clutter, and track
              every application in one private workspace.
            </p>

            {/* Primary search bar */}
            <form
              onSubmit={(e) => e.preventDefault()}
              className="mt-6 bg-white border border-[#E4E7EC] rounded-xl p-1.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5 focus-within:border-[#1D4ED8] focus-within:ring-2 focus-within:ring-[#1D4ED8]/10 transition-all"
            >
              <div className="flex-1 flex items-center gap-2.5 px-3 min-w-0">
                <Search className="w-4 h-4 text-[#6B7280] shrink-0" />
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => onKeywordChange(e.target.value)}
                  placeholder="Job title, skill, or company"
                  aria-label="Search by job title, skill, or company"
                  className="w-full py-2.5 text-sm text-[#111827] placeholder:text-[#6B7280] bg-transparent focus:outline-none"
                />
                {keyword && (
                  <button
                    type="button"
                    onClick={() => onKeywordChange('')}
                    aria-label="Clear keyword"
                    className="p-1 text-[#6B7280] hover:text-[#111827] rounded cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="hidden sm:block w-px h-7 bg-[#E4E7EC] shrink-0" aria-hidden="true" />

              <div className="sm:w-56 flex items-center gap-2.5 px-3 min-w-0 border-t sm:border-t-0 border-[#E4E7EC]">
                <MapPin className="w-4 h-4 text-[#6B7280] shrink-0" />
                <input
                  type="text"
                  value={location}
                  onChange={(e) => onLocationChange(e.target.value)}
                  placeholder="City or remote"
                  aria-label="Filter by location"
                  className="w-full py-2.5 text-sm text-[#111827] placeholder:text-[#6B7280] bg-transparent focus:outline-none"
                />
                {location && (
                  <button
                    type="button"
                    onClick={() => onLocationChange('')}
                    aria-label="Clear location"
                    className="p-1 text-[#6B7280] hover:text-[#111827] rounded cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <button
                type="submit"
                className="px-5 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Search Jobs
              </button>
            </form>

            {/* Quiet unboxed summary line */}
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6B7280]">
              <span className="tabular-nums">
                <strong className="font-medium text-[#111827]">{totalOpenRoles}</strong> open jobs
              </span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onQuickRemote}
                className="tabular-nums hover:text-[#1D4ED8] underline-offset-4 hover:underline transition-colors cursor-pointer"
              >
                <strong className="font-medium text-[#111827]">{remoteCount}</strong> remote
              </button>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                <strong className="font-medium text-[#111827]">{companyCount}</strong> hiring teams
              </span>
            </div>
          </div>

          {/* Right: Editorial workspace photograph */}
          <div className="hidden lg:block lg:col-span-4">
            <div className="relative h-full min-h-[210px] rounded-xl overflow-hidden border border-[#E4E7EC]">
              <ResilientImage
                src={HERO_WORKSPACE_IMAGE}
                alt="Sunlit architectural office workspace with oak desks and glass windows"
                fallbackTitle="EURS Workspaces"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
