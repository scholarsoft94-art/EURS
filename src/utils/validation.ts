import type {
  AlertFrequency,
  CommissionPartyType,
  CommissionStatus,
  Currency,
  Department,
  EmploymentType,
  ExperienceLevel,
  JobListing,
  JobMatchBreakdown,
  PublicCandidateRecord,
  ReportReason,
  WorkMode,
} from '../types';

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

export const DEPARTMENTS: Department[] = [
  'Engineering',
  'Design',
  'Product',
  'Data',
  'Marketing',
  'Operations',
  'Finance',
  'Sales',
];

export const WORK_MODES: WorkMode[] = ['Remote', 'Hybrid', 'On-site'];

export const EMPLOYMENT_TYPES: EmploymentType[] = [
  'Full-time',
  'Part-time',
  'Contract',
  'Internship',
];

export const EXPERIENCE_LEVELS: ExperienceLevel[] = [
  'Entry',
  'Mid',
  'Senior',
  'Staff',
  'Lead',
];

export const CURRENCIES: Currency[] = ['USD', 'EUR', 'GBP', 'CAD', 'CHF'];

export const COUNTRIES: string[] = [
  'Germany',
  'Netherlands',
  'France',
  'Spain',
  'Ireland',
  'Sweden',
  'Switzerland',
  'Poland',
  'United Kingdom',
  'United States',
  'Canada',
];

export const LANGUAGES: string[] = [
  'English',
  'German',
  'French',
  'Spanish',
  'Dutch',
  'Swedish',
  'Polish',
  'Italian',
];

export const ALERT_FREQUENCIES: AlertFrequency[] = ['Instant', 'Daily', 'Weekly'];

export const REPORT_REASONS: ReportReason[] = [
  'Suspected scam',
  'Misleading salary',
  'Upfront fee requested',
  'Expired listing',
  'Other',
];

export const COMMISSION_PARTY_TYPES: CommissionPartyType[] = ['Candidate', 'Employer'];

export const COMMISSION_STATUSES: CommissionStatus[] = [
  'Pending Start',
  'Invoiced',
  'Paid',
  'Guarantee Refunded',
];

export const FIELD_LIMITS = {
  id: 128,
  jobTitleMin: 3,
  jobTitleMax: 120,
  companyMin: 2,
  companyMax: 100,
  locationMin: 2,
  locationMax: 120,
  countryMin: 2,
  countryMax: 80,
  languageMin: 2,
  languageMax: 40,
  skillsMax: 12,
  candidateSkillsMax: 20,
  candidateLanguagesMax: 10,
  summaryMin: 10,
  summaryMax: 300,
  descriptionMin: 20,
  descriptionMax: 5000,
  responsibilitiesMax: 12,
  qualificationsMax: 12,
  benefitsMax: 10,
  applyUrlMax: 500,
  companyInitialsMax: 3,
  displayNameMax: 100,
  emailMax: 160,
  headlineMax: 140,
  urlMax: 400,
  bioMax: 1200,
  experienceSummaryMax: 2000,
  educationSummaryMax: 1000,
  coverNoteMax: 2500,
  notesMax: 2000,
  reportDetailsMax: 1500,
  alertNameMax: 100,
  topicMax: 120,
  messageMax: 1500,
  salaryDisplayMax: 80,
  invoiceNumberMax: 40,
} as const;

export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function sanitizeList(raw: string, maxItems: number, maxItemLen = 240): string[] {
  return raw
    .split('\n')
    .map((line) => line.replace(/^[-*•]\s*/, '').trim().slice(0, maxItemLen))
    .filter((line) => line.length > 0)
    .slice(0, maxItems);
}

export function parseCommaList(raw: string, maxItems: number, maxItemLen = 40): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of raw.split(/[,;\n]/)) {
    const cleaned = part.trim().slice(0, maxItemLen);
    const key = cleaned.toLowerCase();
    if (cleaned.length > 0 && !seen.has(key)) {
      seen.add(key);
      result.push(cleaned);
    }
    if (result.length >= maxItems) break;
  }
  return result;
}

export function sanitizeUrl(raw: string, maxLength: number = FIELD_LIMITS.urlMax): string {
  const trimmed = raw.trim().slice(0, maxLength);
  if (!trimmed) return '';
  try {
    const candidate =
      trimmed.startsWith('http://') || trimmed.startsWith('https://')
        ? trimmed
        : `https://${trimmed}`;
    const parsed = new URL(candidate);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString().slice(0, maxLength);
    }
    return '';
  } catch {
    return '';
  }
}

export function makeCompanyInitials(company: string): string {
  const parts = company
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'CO';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase().slice(0, 3);
}

export function makeCompanySlug(company: string): string {
  return (
    company
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'company'
  );
}

export function formatSalary(min: number, max: number, currency: Currency): string {
  const symbols: Record<Currency, string> = {
    USD: '$',
    EUR: '€',
    GBP: '£',
    CAD: 'CA$',
    CHF: 'CHF ',
  };
  const sym = symbols[currency] || '$';
  const fmt = (n: number) => {
    if (n >= 1000) {
      const k = Math.round(n / 1000);
      return `${sym}${k}k`;
    }
    return `${sym}${Math.round(n).toLocaleString()}`;
  };
  if (min === max) return `${fmt(min)} / yr`;
  return `${fmt(min)} – ${fmt(max)}`;
}

export function formatCurrencyAmount(amount: number, currency: Currency): string {
  const symbols: Record<Currency, string> = {
    USD: '$',
    EUR: '€',
    GBP: '£',
    CAD: 'CA$',
    CHF: 'CHF ',
  };
  const sym = symbols[currency] || '$';
  return `${sym}${Math.round(amount).toLocaleString('en-US')}`;
}

export function addDaysIso(startDateIso: string, days: number): string {
  const parsed = new Date(`${startDateIso}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    const fallback = new Date();
    fallback.setUTCDate(fallback.getUTCDate() + days);
    return fallback.toISOString().slice(0, 10);
  }
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return parsed.toISOString().slice(0, 10);
}

export function formatRelativeDate(timestampMs: number): string {
  const diffMs = Math.max(0, Date.now() - timestampMs);
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 2) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  return `${months}mo ago`;
}

export function formatShortDate(timestampMs: number): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(timestampMs));
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function generateFirestoreDocId(prefix: string): string {
  const safePrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 16) || 'doc';
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${safePrefix}-${ts}-${rand}`.slice(0, 64);
}

export function computeJobMatch(
  candidate: PublicCandidateRecord | null,
  job: JobListing
): JobMatchBreakdown | null {
  if (!candidate) return null;
  const candSkills = new Set(candidate.skills.map((s) => s.trim().toLowerCase()).filter(Boolean));
  const candLangs = new Set(candidate.languages.map((l) => l.trim().toLowerCase()).filter(Boolean));
  if (candSkills.size === 0 && candLangs.size === 0 && !candidate.country) {
    return null;
  }

  const jobSkills = job.skills.map((s) => s.trim()).filter(Boolean);
  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const skill of jobSkills) {
    const low = skill.toLowerCase();
    const matched =
      candSkills.has(low) ||
      Array.from(candSkills).some((cs) => cs.includes(low) || low.includes(cs));
    if (matched) matchedSkills.push(skill);
    else missingSkills.push(skill);
  }

  const jobLang = job.language.trim().toLowerCase();
  const languageMatch =
    candLangs.size === 0
      ? false
      : candLangs.has(jobLang) || jobLang === 'english' && candLangs.has('english');

  const candCountry = candidate.country.trim().toLowerCase();
  const jobCountry = job.country.trim().toLowerCase();
  const countryMatch =
    Boolean(candCountry && jobCountry && candCountry === jobCountry) ||
    (candidate.openToRelocation && job.workMode !== 'On-site') ||
    job.workMode === 'Remote';

  const skillRatio = jobSkills.length > 0 ? matchedSkills.length / jobSkills.length : 0.5;
  const rawScore = Math.round(
    skillRatio * 70 + (languageMatch ? 18 : 0) + (countryMatch ? 12 : 0)
  );
  const score = Math.max(0, Math.min(100, rawScore));

  return {
    score,
    matchedSkills,
    missingSkills,
    languageMatch,
    countryMatch,
  };
}
