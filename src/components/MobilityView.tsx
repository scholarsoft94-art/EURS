import { useEffect, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { ArrowUpRight, Calendar, Check, ExternalLink, MapPin, MessageSquare, X } from 'lucide-react';
import {
  LABOUR_MARKET_INSIGHTS,
  LIVING_WORKING_GUIDES,
  MOBILITY_ADVISERS,
  MOBILITY_FUNDING_SCHEMES,
  MOBILITY_PARTNERS,
  RECRUITMENT_EVENTS,
  type MobilityAdviser,
  type MobilityPartnerService,
  type RecruitmentEvent,
} from '../data/mobilityData';
import type { ConsultationRecord, EventRegistrationRecord } from '../types';
import { FIELD_LIMITS, formatShortDate, sanitizeText } from '../utils/validation';
import { CompanyMonogram } from './CompanyMonogram';

export type MobilityTab = 'living' | 'market' | 'funding' | 'events' | 'advisers' | 'partners';

interface MobilityViewProps {
  user: User | null;
  onSignIn: () => void;
  initialTab?: MobilityTab;
  eventRegistrations: EventRegistrationRecord[];
  consultations: ConsultationRecord[];
  onToggleEventRsvp: (event: RecruitmentEvent) => Promise<void>;
  onBookConsultation: (payload: {
    adviser: MobilityAdviser;
    topic: string;
    preferredDate: string;
    message: string;
  }) => Promise<void>;
  onExploreCountryJobs: (country: string) => void;
}

const DEMAND_COLOR: Record<string, string> = {
  Shortage: 'text-[#15803D]',
  'High Demand': 'text-[#1D4ED8]',
  Balanced: 'text-[#4B5563]',
  Surplus: 'text-[#B45309]',
};

export function MobilityView({
  user,
  onSignIn,
  initialTab = 'living',
  eventRegistrations,
  consultations,
  onToggleEventRsvp,
  onBookConsultation,
  onExploreCountryJobs,
}: MobilityViewProps) {
  const [tab, setTab] = useState<MobilityTab>(initialTab);
  const [selectedCountry, setSelectedCountry] = useState(LIVING_WORKING_GUIDES[0].country);
  const [marketFilter, setMarketFilter] = useState<'All' | 'Shortage' | 'High Demand' | 'Balanced' | 'Surplus'>('All');
  const [bookingAdviser, setBookingAdviser] = useState<MobilityAdviser | null>(null);
  const [partnerIntro, setPartnerIntro] = useState<MobilityPartnerService | null>(null);
  const [topic, setTopic] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const registeredIds = new Set(eventRegistrations.map((r) => r.eventId));
  const activeGuide =
    LIVING_WORKING_GUIDES.find((g) => g.country === selectedCountry) || LIVING_WORKING_GUIDES[0];
  const filteredMarket =
    marketFilter === 'All'
      ? LABOUR_MARKET_INSIGHTS
      : LABOUR_MARKET_INSIGHTS.filter((row) => row.demandLevel === marketFilter);

  const openBooking = (adviser: MobilityAdviser) => {
    setFormError('');
    setBookingAdviser(adviser);
    setTopic(adviser.specialties[0] || 'Relocation guidance');
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);
    setPreferredDate(nextWeek.toISOString().slice(0, 10));
    setMessage('');
  };

  const handleBookSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!bookingAdviser) return;
    setFormError('');
    const cleanTopic = sanitizeText(topic, FIELD_LIMITS.topicMax);
    const cleanMessage = sanitizeText(message, FIELD_LIMITS.messageMax);
    if (cleanTopic.length < 2) {
      setFormError('Please enter a short consultation topic.');
      return;
    }
    setSubmitting(true);
    try {
      await onBookConsultation({
        adviser: bookingAdviser,
        topic: cleanTopic,
        preferredDate: preferredDate || new Date().toISOString().slice(0, 10),
        message: cleanMessage,
      });
      setBookingAdviser(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to book consultation.');
    } finally {
      setSubmitting(false);
    }
  };

  const tabs: { id: MobilityTab; label: string }[] = [
    { id: 'living', label: 'Living & Working' },
    { id: 'market', label: 'Labour Market' },
    { id: 'funding', label: 'Funding' },
    { id: 'events', label: `Events (${RECRUITMENT_EVENTS.length})` },
    { id: 'advisers', label: 'Advisers' },
    { id: 'partners', label: `Partners (${MOBILITY_PARTNERS.length})` },
  ];

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-[#E4E7EC]">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111827]">
            Mobility Hub
          </h1>
          <p className="mt-2 text-[15px] text-[#4B5563] leading-relaxed">
            Country relocation checklists, shortage-sector wages, mobility grants, recruitment
            events, and direct adviser consultations across Europe and North America.
          </p>
        </div>

        {/* Segmented tabs */}
        <div
          className="inline-flex flex-wrap items-center p-1 bg-[#F2F4F7] rounded-lg self-start"
          role="tablist"
          aria-label="Mobility sections"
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

      {/* 1. Living & Working Conditions */}
      {tab === 'living' && (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 bg-white border border-[#E4E7EC] rounded-xl divide-y divide-[#E4E7EC] overflow-hidden">
            {LIVING_WORKING_GUIDES.map((guide) => {
              const active = guide.country === activeGuide.country;
              return (
                <button
                  key={guide.country}
                  type="button"
                  onClick={() => setSelectedCountry(guide.country)}
                  className={`w-full px-5 py-3.5 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    active ? 'bg-[#EFF6FF]' : 'hover:bg-[#F8F9FB]'
                  }`}
                >
                  <div>
                    <div
                      className={`text-sm font-medium ${
                        active ? 'text-[#1D4ED8]' : 'text-[#111827]'
                      }`}
                    >
                      {guide.country}
                    </div>
                    <div className="text-xs text-[#6B7280]">{guide.region}</div>
                  </div>
                  <span className="font-mono text-xs text-[#4B5563] tabular-nums shrink-0">
                    {guide.avgGrossSalaryAnnual}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-8 bg-white border border-[#E4E7EC] rounded-xl p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-[#E4E7EC]">
              <div>
                <p className="text-xs font-medium text-[#1D4ED8]">{activeGuide.region}</p>
                <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#111827]">
                  Living & working in {activeGuide.country}
                </h2>
                <p className="mt-1.5 text-sm text-[#6B7280]">
                  Languages: {activeGuide.languages} · Currency: {activeGuide.currency}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onExploreCountryJobs(activeGuide.country)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Jobs in {activeGuide.country}
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-6 border-b border-[#E4E7EC] text-sm">
              <div>
                <div className="text-xs font-medium text-[#6B7280]">Median gross annual pay</div>
                <div className="mt-1 font-mono text-xl font-medium text-[#111827] tabular-nums">
                  {activeGuide.avgGrossSalaryAnnual}
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-[#6B7280]">Housing & cost note</div>
                <p className="mt-1 text-[#374151] leading-relaxed">{activeGuide.housingIndex}</p>
              </div>
              <div>
                <div className="text-xs font-medium text-[#6B7280]">Taxes & social security</div>
                <p className="mt-1 text-[#374151] leading-relaxed">{activeGuide.taxSummary}</p>
              </div>
              <div>
                <div className="text-xs font-medium text-[#6B7280]">Work permits & residency</div>
                <p className="mt-1 text-[#374151] leading-relaxed">{activeGuide.workPermitNote}</p>
              </div>
            </div>

            <div className="py-6 border-b border-[#E4E7EC] text-sm">
              <div className="text-xs font-medium text-[#6B7280]">Healthcare overview</div>
              <p className="mt-1 text-[#374151] leading-relaxed">{activeGuide.healthcareNote}</p>
            </div>

            <div className="pt-6">
              <h3 className="font-display text-base font-semibold text-[#111827] mb-3">
                First-30-days relocation checklist
              </h3>
              <ul className="space-y-2.5 text-sm text-[#374151]">
                {activeGuide.keyChecklist.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* 2. Labour Market Insights */}
      {tab === 'market' && (
        <div className="mt-8">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <p className="text-sm text-[#4B5563]">
              Comparative demand index across key cross-border sectors.
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              {(['All', 'Shortage', 'High Demand', 'Balanced', 'Surplus'] as const).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setMarketFilter(level)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    marketFilter === level
                      ? 'bg-[#111827] text-white'
                      : 'text-[#4B5563] hover:bg-[#F2F4F7]'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#E4E7EC] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[760px]">
                <thead>
                  <tr className="border-b border-[#E4E7EC] bg-[#F8F9FB] text-xs font-medium text-[#6B7280]">
                    <th className="py-3 px-5">Country</th>
                    <th className="py-3 px-4">Sector</th>
                    <th className="py-3 px-4">Demand outlook</th>
                    <th className="py-3 px-4">Demand index</th>
                    <th className="py-3 px-4">Median salary</th>
                    <th className="py-3 px-5">Top skills</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EC] text-sm">
                  {filteredMarket.map((row) => (
                    <tr key={`${row.country}-${row.sector}`} className="hover:bg-[#F8F9FB]/70">
                      <td className="py-3.5 px-5 font-medium text-[#111827]">
                        <button
                          type="button"
                          onClick={() => onExploreCountryJobs(row.country)}
                          className="hover:text-[#1D4ED8] hover:underline underline-offset-4 cursor-pointer"
                        >
                          {row.country}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-[#374151]">{row.sector}</td>
                      <td
                        className={`py-3.5 px-4 text-xs font-medium ${DEMAND_COLOR[row.demandLevel] || 'text-[#4B5563]'}`}
                      >
                        {row.demandLevel}
                      </td>
                      <td className="py-3.5 px-4 w-44">
                        <div className="flex items-center gap-2.5">
                          <div className="flex-1 h-1.5 bg-[#E4E7EC] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#1D4ED8] rounded-full"
                              style={{ width: `${row.demandScore}%` }}
                            />
                          </div>
                          <span className="font-mono text-xs text-[#4B5563] tabular-nums w-8 text-right">
                            {row.demandScore}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs font-medium text-[#111827] tabular-nums whitespace-nowrap">
                        {row.medianSalaryDisplay}
                      </td>
                      <td className="py-3.5 px-5 text-xs text-[#6B7280]">
                        {row.topSkills.join(', ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 3. Mobility Funding */}
      {tab === 'funding' && (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          {MOBILITY_FUNDING_SCHEMES.map((scheme) => (
            <div
              key={scheme.id}
              className="bg-white border border-[#E4E7EC] rounded-xl p-6 flex flex-col"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-medium text-[#6B7280]">{scheme.provider}</div>
                  <h2 className="mt-1 font-display text-lg font-semibold text-[#111827]">
                    {scheme.name}
                  </h2>
                </div>
                <span className="font-mono text-sm font-medium text-[#1D4ED8] tabular-nums shrink-0">
                  {scheme.maxSupport}
                </span>
              </div>

              <p className="mt-3 text-sm text-[#4B5563] leading-relaxed">{scheme.targetGroup}</p>

              <div className="mt-4 pt-4 border-t border-[#F2F4F7] space-y-2 text-xs text-[#374151] flex-1">
                <div>
                  <span className="font-medium text-[#111827]">Covers: </span>
                  {scheme.covers.join(', ')}
                </div>
                <div>
                  <span className="font-medium text-[#111827]">Eligibility: </span>
                  {scheme.eligibility}
                </div>
                <div>
                  <span className="font-medium text-[#111827]">Timeline: </span>
                  {scheme.timeline}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 4. Recruitment Events / Job Fairs */}
      {tab === 'events' && (
        <div className="mt-8 space-y-4">
          {RECRUITMENT_EVENTS.map((event) => {
            const isRegistered = registeredIds.has(event.id);
            return (
              <div
                key={event.id}
                className="bg-white border border-[#E4E7EC] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
              >
                <div className="max-w-2xl">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B7280]">
                    <span className="font-mono font-medium text-[#1D4ED8] tabular-nums">
                      {event.date}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{event.timeUtc}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-[#111827]">{event.format}</span>
                  </div>
                  <h2 className="mt-1.5 font-display text-xl font-semibold text-[#111827]">
                    {event.title}
                  </h2>
                  <p className="mt-2 text-sm text-[#4B5563] leading-relaxed">{event.summary}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6B7280]">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {event.location}
                    </span>
                    <span className="tabular-nums">
                      {event.participatingEmployers} employers · {event.focusSectors.join(', ')}
                    </span>
                  </div>
                </div>

                <div className="shrink-0 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (!user) {
                        onSignIn();
                        return;
                      }
                      void onToggleEventRsvp(event);
                    }}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isRegistered
                        ? 'bg-[#ECFDF5] text-[#15803D] border border-[#BBF7D0] hover:bg-[#DCFCE7]'
                        : 'bg-[#1D4ED8] text-white hover:bg-[#1E40AF]'
                    }`}
                  >
                    {isRegistered ? (
                      <>
                        <Check className="w-4 h-4" />
                        Registered (Cancel)
                      </>
                    ) : (
                      <>
                        <Calendar className="w-4 h-4" />
                        Register RSVP
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 5. Mobility Advisers Directory */}
      {tab === 'advisers' && (
        <div className="mt-8 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {MOBILITY_ADVISERS.map((adviser) => (
              <div
                key={adviser.id}
                className="bg-white border border-[#E4E7EC] rounded-xl p-6 flex flex-col"
              >
                <div className="flex items-start gap-3.5">
                  <CompanyMonogram initials={adviser.initials} color="#1E3A5F" size="md" />
                  <div className="min-w-0">
                    <h2 className="font-display text-base font-semibold text-[#111827]">
                      {adviser.name}
                    </h2>
                    <p className="text-xs text-[#6B7280]">
                      {adviser.city}, {adviser.country} · {adviser.availability}
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-sm text-[#4B5563] leading-relaxed flex-1">
                  {adviser.bio}
                </p>
                <div className="mt-4 pt-3 border-t border-[#F2F4F7] text-xs text-[#6B7280] space-y-1">
                  <div>
                    <span className="text-[#111827] font-medium">Languages: </span>
                    {adviser.languages.join(', ')}
                  </div>
                  <div>
                    <span className="text-[#111827] font-medium">Focus: </span>
                    {adviser.specialties.join(', ')}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!user) {
                      onSignIn();
                      return;
                    }
                    openBooking(adviser);
                  }}
                  className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-[#1D4ED8] bg-[#EFF6FF] hover:bg-[#DBEAFE] rounded-lg transition-colors cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4" />
                  Book Consultation
                </button>
              </div>
            ))}
          </div>

          {/* User's booked consultations */}
          {user && consultations.length > 0 && (
            <div className="bg-white border border-[#E4E7EC] rounded-xl p-6">
              <h3 className="font-display text-lg font-semibold text-[#111827] mb-4">
                Your consultation requests ({consultations.length})
              </h3>
              <div className="divide-y divide-[#E4E7EC]">
                {consultations.map((c) => (
                  <div
                    key={c.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
                  >
                    <div>
                      <span className="font-medium text-[#111827]">{c.adviserName}</span>
                      <span className="text-[#6B7280]"> · {c.country} · {c.topic}</span>
                    </div>
                    <div className="font-mono text-xs text-[#4B5563] tabular-nums">
                      Preferred {c.preferredDate} · {c.status} · Sent{' '}
                      {formatShortDate(c.createdAtMs)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 6. Relocation & Mobility Ecosystem Partners */}
      {tab === 'partners' && (
        <div className="mt-8 space-y-6">
          <div className="bg-white border border-[#E4E7EC] rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="max-w-2xl">
              <h2 className="font-display text-lg font-semibold text-[#111827]">
                Vetted relocation & immigration partners
              </h2>
              <p className="mt-1 text-sm text-[#4B5563] leading-relaxed">
                Partner listings and referral fees help keep EURS 100% free for jobseekers. Fee
                structures are disclosed upfront — EURS never takes hidden cuts from candidates.
              </p>
            </div>
            <div className="text-xs text-[#6B7280] shrink-0">
              €0 candidate access · Transparent partner fees
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {MOBILITY_PARTNERS.map((partner) => (
              <div
                key={partner.id}
                className="bg-white border border-[#E4E7EC] rounded-xl p-6 flex flex-col"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[#1D4ED8]">{partner.category}</div>
                    <h3 className="mt-1 font-display text-lg font-semibold text-[#111827]">
                      {partner.name}
                    </h3>
                  </div>
                  <span className="font-mono text-xs font-medium text-[#111827] tabular-nums shrink-0 text-right">
                    {partner.typicalCost}
                  </span>
                </div>

                <p className="mt-3 text-sm text-[#4B5563] leading-relaxed flex-1">
                  {partner.summary}
                </p>

                <div className="mt-4 pt-4 border-t border-[#F2F4F7] space-y-1.5 text-xs text-[#4B5563]">
                  <div>
                    <span className="font-medium text-[#111827]">Coverage: </span>
                    {partner.coverage}
                  </div>
                  <div>
                    <span className="font-medium text-[#111827]">Funding model: </span>
                    {partner.feeModel}
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      if (!user) {
                        onSignIn();
                        return;
                      }
                      setPartnerIntro(partner);
                      setFormError('');
                      setTopic(`Partner intro: ${partner.name}`);
                      const nextWeek = new Date();
                      nextWeek.setDate(nextWeek.getDate() + 5);
                      setPreferredDate(nextWeek.toISOString().slice(0, 10));
                      setMessage('');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[#1D4ED8] bg-[#EFF6FF] hover:bg-[#DBEAFE] rounded-lg transition-colors cursor-pointer"
                  >
                    Request intro
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Consultation Booking Modal */}
      {bookingAdviser && (
        <div
          className="fixed inset-0 z-50 bg-[#111827]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="book-consultation-title"
          onClick={() => setBookingAdviser(null)}
        >
          <div
            className="bg-white border border-[#E4E7EC] rounded-xl w-full max-w-md p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#E4E7EC]">
              <div>
                <h2
                  id="book-consultation-title"
                  className="font-display text-lg font-bold text-[#111827]"
                >
                  Consult {bookingAdviser.name}
                </h2>
                <p className="mt-0.5 text-xs text-[#6B7280]">
                  {bookingAdviser.city}, {bookingAdviser.country} ·{' '}
                  {bookingAdviser.languages.join(', ')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBookingAdviser(null)}
                aria-label="Close booking dialog"
                className="p-1.5 text-[#6B7280] hover:text-[#111827] rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleBookSubmit} className="mt-4 space-y-4">
              {formError && (
                <div className="px-3.5 py-2 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">Topic</label>
                <input
                  type="text"
                  required
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  maxLength={FIELD_LIMITS.topicMax}
                  className="w-full px-3.5 py-2 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Preferred date
                </label>
                <input
                  type="date"
                  required
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  className="w-full px-3.5 py-2 font-mono text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Notes (optional)
                </label>
                <textarea
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={FIELD_LIMITS.messageMax}
                  placeholder="Share target job, permit question, or relocation timeline."
                  className="w-full px-3.5 py-2 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8] resize-y"
                />
              </div>

              <div className="pt-3 border-t border-[#E4E7EC] flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setBookingAdviser(null)}
                  className="px-4 py-2 text-sm font-medium text-[#4B5563] hover:text-[#111827] rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {submitting ? 'Requesting...' : 'Request Session'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Partner Introduction Request Modal */}
      {partnerIntro && (
        <div
          className="fixed inset-0 z-50 bg-[#111827]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="partner-intro-title"
          onClick={() => setPartnerIntro(null)}
        >
          <div
            className="bg-white border border-[#E4E7EC] rounded-xl w-full max-w-md p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#E4E7EC]">
              <div>
                <h2
                  id="partner-intro-title"
                  className="font-display text-lg font-bold text-[#111827]"
                >
                  Request intro · {partnerIntro.name}
                </h2>
                <p className="mt-0.5 text-xs text-[#6B7280]">
                  {partnerIntro.category} · {partnerIntro.typicalCost}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPartnerIntro(null)}
                aria-label="Close partner intro dialog"
                className="p-1.5 text-[#6B7280] hover:text-[#111827] rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setFormError('');
                const cleanTopic = sanitizeText(topic, FIELD_LIMITS.topicMax);
                const cleanMessage = sanitizeText(message, FIELD_LIMITS.messageMax);
                if (cleanTopic.length < 2) {
                  setFormError('Please enter a short inquiry topic.');
                  return;
                }
                setSubmitting(true);
                try {
                  await onBookConsultation({
                    adviser: {
                      id: partnerIntro.id,
                      name: partnerIntro.name,
                      initials: partnerIntro.name.slice(0, 2).toUpperCase(),
                      country: partnerIntro.coverage.split(',')[0].trim() || 'Europe',
                      city: 'Partner Desk',
                      languages: ['English'],
                      specialties: [partnerIntro.category],
                      availability: 'Mon – Fri',
                      bio: partnerIntro.summary,
                    },
                    topic: cleanTopic,
                    preferredDate: preferredDate || new Date().toISOString().slice(0, 10),
                    message: cleanMessage,
                  });
                  setPartnerIntro(null);
                  setTab('advisers');
                } catch (err) {
                  setFormError(
                    err instanceof Error ? err.message : 'Unable to send partner request.',
                  );
                } finally {
                  setSubmitting(false);
                }
              }}
              className="mt-4 space-y-4"
            >
              {formError && (
                <div className="px-3.5 py-2 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg">
                  {formError}
                </div>
              )}

              <div className="bg-[#F8F9FB] border border-[#E4E7EC] rounded-lg px-3.5 py-2.5 text-xs text-[#4B5563]">
                This logs a non-binding introduction request in your account. No payment is charged
                through EURS.
              </div>

              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Inquiry topic
                </label>
                <input
                  type="text"
                  required
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  maxLength={FIELD_LIMITS.topicMax}
                  className="w-full px-3.5 py-2 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Target date
                </label>
                <input
                  type="date"
                  required
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  className="w-full px-3.5 py-2 font-mono text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#111827] mb-1.5">
                  Relocation or hiring details (optional)
                </label>
                <textarea
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={FIELD_LIMITS.messageMax}
                  placeholder="Destination country, team size, or target start month."
                  className="w-full px-3.5 py-2 text-sm text-[#111827] border border-[#E4E7EC] rounded-lg focus:outline-none focus:border-[#1D4ED8] resize-y"
                />
              </div>

              <div className="pt-3 border-t border-[#E4E7EC] flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setPartnerIntro(null)}
                  className="px-4 py-2 text-sm font-medium text-[#4B5563] hover:text-[#111827] rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {submitting ? 'Sending...' : 'Send Intro Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
