import { useEffect, useState } from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { CANDIDATE_MATCH_PRICING, EMPLOYER_PRICING } from '../data/mobilityData';

export type LegalTab = 'privacy' | 'terms' | 'refunds' | 'eu-compliance';

interface LegalViewProps {
  initialTab?: LegalTab;
  onBack: () => void;
}

const LEGAL_TABS: { id: LegalTab; label: string }[] = [
  { id: 'privacy', label: 'Privacy Policy' },
  { id: 'terms', label: 'Terms of Service' },
  { id: 'refunds', label: 'Refund Policy' },
  { id: 'eu-compliance', label: 'EU Hiring Rules' },
];

export function LegalView({ initialTab = 'privacy', onBack }: LegalViewProps) {
  const [tab, setTab] = useState<LegalTab>(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  return (
    <div className="max-w-[1040px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4B5563] hover:text-[#111827] mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to EURS
      </button>

      <div className="flex flex-col gap-4 pb-6 border-b border-[#E4E7EC]">
        <div className="flex items-center gap-2 text-xs font-medium text-[#1D4ED8]">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>Trust, Legal &amp; Compliance</span>
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#111827]">
          Policies &amp; Member Protections
        </h1>
        <p className="text-sm text-[#4B5563] max-w-2xl">
          Clear privacy commitments, payment terms, refund protections, and European cross-border
          compliance guidance for employers and job seekers using EURS.
        </p>

        <div
          className="inline-flex flex-wrap items-center p-1 bg-[#F2F4F7] rounded-lg self-start mt-1"
          role="tablist"
          aria-label="Legal documents"
        >
          {LEGAL_TABS.map((item) => (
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

      <article className="mt-8 bg-white border border-[#E4E7EC] rounded-xl p-6 sm:p-10 space-y-6 text-sm text-[#374151] leading-relaxed">
        <div className="text-xs text-[#6B7280] font-mono">
          Last updated: December 2026 · Applies to EURS web platform &amp; PayPal Checkout
        </div>

        {tab === 'privacy' && (
          <>
            <h2 className="font-display text-2xl font-bold text-[#111827]">Privacy Policy</h2>
            <p>
              EURS respects your privacy and complies with the EU General Data Protection Regulation
              (GDPR) and applicable international privacy laws. This policy explains what data we
              collect, why we process it, and how you control it.
            </p>

            <section className="space-y-2">
              <h3 className="font-display text-base font-semibold text-[#111827]">
                1. Data we collect
              </h3>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong className="text-[#111827]">Account details:</strong> Name, email address,
                  and profile photo provided when signing in with Google (or email/password on
                  self-hosted deployments).
                </li>
                <li>
                  <strong className="text-[#111827]">Workspace records:</strong> Saved jobs, job
                  alerts, submitted applications, optional cover notes, employer incoming applicant
                  reviews, and billing statements.
                </li>
                <li>
                  <strong className="text-[#111827]">Public CV directory (opt-in only):</strong> If
                  you turn on discoverability in the CV Builder, employers can view your headline,
                  skills, languages, country, and summary. Your email address and phone number are
                  never published in the public directory.
                </li>
                <li>
                  <strong className="text-[#111827]">Payment metadata:</strong> PayPal order IDs,
                  capture IDs, amounts, currency, and verification status. EURS never collects or
                  stores raw card numbers or bank account credentials.
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h3 className="font-display text-base font-semibold text-[#111827]">
                2. How we use your data
              </h3>
              <p>
                We process your information solely to operate EURS: matching your skills against
                open jobs, delivering job alerts and application confirmation emails you request,
                routing applications to the hiring team, and issuing itemized PayPal receipts and
                employer invoices. We do not sell personal data to third-party brokers.
              </p>
            </section>

            <section className="space-y-2">
              <h3 className="font-display text-base font-semibold text-[#111827]">
                3. GDPR rights &amp; data retention
              </h3>
              <p>
                Under GDPR, you may access, export, correct, or delete your personal records at any
                time from your workspace. Turning off CV discoverability immediately hides your
                profile from employer searches. Billing receipts are retained strictly as required
                for tax and accounting compliance.
              </p>
            </section>

            <section className="space-y-2">
              <h3 className="font-display text-base font-semibold text-[#111827]">
                4. Third-party processors
              </h3>
              <p>
                EURS relies on Firebase Authentication and Cloud Firestore for secure account
                storage, PayPal Orders v2 for checkout processing, and an optional transactional
                email provider (Resend or Brevo) when enabled by the platform operator to deliver
                notifications.
              </p>
            </section>
          </>
        )}

        {tab === 'terms' && (
          <>
            <h2 className="font-display text-2xl font-bold text-[#111827]">Terms of Service</h2>
            <p>
              By accessing or using EURS, you agree to these terms covering job listings,
              optional employer upgrades, candidate Smart Job Match access, and acceptable use.
            </p>

            <section className="space-y-2">
              <h3 className="font-display text-base font-semibold text-[#111827]">
                1. Job listings &amp; employer obligations
              </h3>
              <p>
                Employers publishing on EURS confirm that every job listing represents a genuine,
                currently open position with accurate location, work mode, and compensation ranges.
                Discriminatory requirements, deceptive recruitment schemes, or requesting upfront
                fees from applicants to apply are strictly prohibited and may be reported via the
                Report Job control.
              </p>
            </section>

            <section className="space-y-2">
              <h3 className="font-display text-base font-semibold text-[#111827]">
                2. Employer plans &amp; success fees
              </h3>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong className="text-[#111827]">Standard Posting (€0):</strong> Free job
                  listing on the public board.
                </li>
                <li>
                  <strong className="text-[#111827]">
                    Featured Boost (€{EMPLOYER_PRICING.featuredBoostEur} /{' '}
                    {EMPLOYER_PRICING.featuredBoostDays} days):
                  </strong>{' '}
                  Pins a listing near the top of search results with a Featured label once payment
                  is confirmed via PayPal.
                </li>
                <li>
                  <strong className="text-[#111827]">
                    Hiring Suite (€{EMPLOYER_PRICING.recruiterSuiteMonthlyEur} / month):
                  </strong>{' '}
                  Optional employer workspace tools and candidate directory outreach.
                </li>
                <li>
                  <strong className="text-[#111827]">
                    Success-Based Placement ({EMPLOYER_PRICING.successFeePercent}%):
                  </strong>{' '}
                  Payable exclusively by the employer upon an agreed candidate start date, backed by
                  a {EMPLOYER_PRICING.guaranteeDays}-day replacement/refund guarantee.
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h3 className="font-display text-base font-semibold text-[#111827]">
                3. Optional Smart Job Match digital tools
              </h3>
              <p>
                Every visitor can browse the free preview ({CANDIDATE_MATCH_PRICING.freePreviewJobs}{' '}
                unlocked jobs) and apply directly without paying to submit an application. Optional
                digital matching scans (${CANDIDATE_MATCH_PRICING.singleScanUsd} USD single unlock
                or ${CANDIDATE_MATCH_PRICING.monthlyPassUsd} USD 30-day pass) provide instant
                skill-scored ranking, downloadable Match Reports, and extended catalog discovery.
                EURS does not guarantee interviews or job offers.
              </p>
            </section>

            <section className="space-y-2">
              <h3 className="font-display text-base font-semibold text-[#111827]">
                4. Account integrity &amp; acceptable use
              </h3>
              <p>
                You are responsible for keeping your account credentials secure. Scraping, forging
                payment receipts, impersonating employers, or abusing transactional alert emails
                may result in immediate suspension.
              </p>
            </section>
          </>
        )}

        {tab === 'refunds' && (
          <>
            <h2 className="font-display text-2xl font-bold text-[#111827]">Refund Policy</h2>
            <p>
              All payments made via PayPal on EURS are covered by transparent refund rules and
              PayPal Buyer/Seller Protection processes where applicable.
            </p>

            <section className="space-y-2">
              <h3 className="font-display text-base font-semibold text-[#111827]">
                1. Smart Job Match digital passes ($
                {CANDIDATE_MATCH_PRICING.singleScanUsd} / ${CANDIDATE_MATCH_PRICING.monthlyPassUsd}{' '}
                USD)
              </h3>
              <p>
                Because Smart Job Match delivers immediate digital results and downloadable reports,
                EU consumers are asked to acknowledge immediate digital performance at checkout.
                However, if you experience a duplicate charge, technical failure preventing access,
                or unauthorized transaction, contact us within <strong>14 days</strong> with your
                PayPal order ID for a prompt full refund.
              </p>
            </section>

            <section className="space-y-2">
              <h3 className="font-display text-base font-semibold text-[#111827]">
                2. Employer Featured Boosts (€{EMPLOYER_PRICING.featuredBoostEur})
              </h3>
              <p>
                Featured Boosts activate for {EMPLOYER_PRICING.featuredBoostDays} days immediately
                after PayPal capture confirmation. Refunds are issued in full if a listing is
                removed by EURS prior to going live or fails to receive Featured placement due to a
                platform error.
              </p>
            </section>

            <section className="space-y-2">
              <h3 className="font-display text-base font-semibold text-[#111827]">
                3. {EMPLOYER_PRICING.guaranteeDays}-Day Employer Placement Guarantee
              </h3>
              <p>
                For {EMPLOYER_PRICING.successFeePercent}% success-fee placements, if the hired
                candidate leaves or is dismissed within {EMPLOYER_PRICING.guaranteeDays} calendar
                days of their start date, the employer receives a full refund or free replacement
                search according to the itemized Billing statement.
              </p>
            </section>

            <section className="space-y-2">
              <h3 className="font-display text-base font-semibold text-[#111827]">
                4. How PayPal refunds update access
              </h3>
              <p>
                Approved refunds are returned directly to the original PayPal funding source. When
                PayPal sends a verified <span className="font-mono text-xs">PAYMENT.CAPTURE.REFUNDED</span>{' '}
                or reversal webhook, EURS automatically revokes the associated digital pass
                entitlement and updates the order verification status.
              </p>
            </section>
          </>
        )}

        {tab === 'eu-compliance' && (
          <>
            <h2 className="font-display text-2xl font-bold text-[#111827]">
              European Hiring Rules: Candidates vs. Employers
            </h2>
            <p>
              Before accepting paid transactions from job seekers in Europe or the EEA, platform
              operators should verify local labor and consumer protection laws.
            </p>

            <section className="bg-[#F8F9FB] border border-[#E4E7EC] rounded-lg p-5 space-y-2.5">
              <h3 className="font-display text-base font-semibold text-[#111827]">
                Why employer-funded monetization is the safest default in Europe
              </h3>
              <p>
                Under ILO Private Employment Agencies Convention No. 181 and national laws in
                several EU/EEA member states (including Germany, France, Belgium, and Spain),
                private recruitment agencies are generally restricted or prohibited from charging
                job seekers direct <strong>placement commissions or fees to apply for a job</strong>.
              </p>
              <p>
                By contrast, charging <strong className="text-[#111827]">employers</strong> for
                job visibility (Featured Boosts), recruitment software (Hiring Suite), and
                success-based hiring fees ({EMPLOYER_PRICING.successFeePercent}%) is standard and
                broadly permitted across Europe.
              </p>
            </section>

            <section className="space-y-2">
              <h3 className="font-display text-base font-semibold text-[#111827]">
                Checklist when offering optional candidate digital passes
              </h3>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong className="text-[#111827]">Sell software value, not job access:</strong>{' '}
                  Frame any optional candidate purchase clearly as a self-service digital tool
                  (automated skill scoring, saved search alerts, downloadable HTML Match Reports) —
                  never as a fee to apply, interview, or be hired.
                </li>
                <li>
                  <strong className="text-[#111827]">Never imitate public EURES services:</strong>{' '}
                  Official EU EURES portals are publicly funded and free. Always clearly disclose
                  EURS is an independent private platform.
                </li>
                <li>
                  <strong className="text-[#111827]">Transparent pre-checkout pricing:</strong>{' '}
                  Display exact prices, currencies, and pass duration before PayPal checkout is
                  opened, and record itemized receipts in the Billing tab.
                </li>
                <li>
                  <strong className="text-[#111827]">EU Consumer Rights &amp; VAT:</strong> Verify
                  whether VAT / OSS registration applies for B2C digital services sold across EU
                  countries, and provide an explicit 14-day withdrawal policy notice for digital
                  content (Directive 2011/83/EU).
                </li>
                <li>
                  <strong className="text-[#111827]">Legal advice note:</strong> This page is
                  practical product guidance, not formal legal counsel. Consult a qualified local
                  employment/e-commerce lawyer in your operating country before scaling candidate
                  charges.
                </li>
              </ul>
            </section>
          </>
        )}
      </article>
    </div>
  );
}
