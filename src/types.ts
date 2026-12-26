export type WorkMode = 'Remote' | 'Hybrid' | 'On-site';
export type EmploymentType = 'Full-time' | 'Part-time' | 'Contract' | 'Internship';
export type ExperienceLevel = 'Entry' | 'Mid' | 'Senior' | 'Staff' | 'Lead';
export type Currency = 'USD' | 'EUR' | 'GBP' | 'CAD' | 'CHF';
export type Department =
  | 'Engineering'
  | 'Design'
  | 'Product'
  | 'Data'
  | 'Marketing'
  | 'Operations'
  | 'Finance'
  | 'Sales';

export type JobStatus = 'open' | 'closed';

export type ApplicationStatus =
  | 'Applied'
  | 'Screening'
  | 'Interviewing'
  | 'Offer'
  | 'Withdrawn';

export type AlertFrequency = 'Instant' | 'Daily' | 'Weekly';

export type ReportReason =
  | 'Suspected scam'
  | 'Misleading salary'
  | 'Upfront fee requested'
  | 'Expired listing'
  | 'Other';

export type ConsultationStatus = 'Requested' | 'Confirmed' | 'Completed';

export type CommissionPartyType = 'Candidate' | 'Employer';

export type CommissionStatus =
  | 'Pending Start'
  | 'Invoiced'
  | 'Paid'
  | 'Guarantee Refunded';

export type SupportedLocale = 'en' | 'fr' | 'de' | 'es' | 'nl';

export type ListingPlan = 'standard' | 'featured' | 'success';

export type MatchPassTier = 'single' | 'monthly';

export interface MatchPassState {
  id?: string;
  tier: MatchPassTier;
  unlockedAtMs: number;
  expiresAtMs: number;
  priceUsd: number;
  lastSummary: string;
  orderId?: string;
  captureId?: string;
  receiptToken?: string;
  verificationMode?: 'paypal_verified' | 'preview_demo';
  status?: 'active' | 'refunded' | 'expired';
}

export interface EmailNotificationRecord {
  id: string;
  ownerId: string;
  type: 'job_alert' | 'application_confirmation' | 'employer_applicant' | 'payment_receipt';
  recipientEmail: string;
  subject: string;
  bodyPreview: string;
  deliveryStatus: 'sent' | 'queued_no_provider' | 'failed';
  providerMessageId: string;
  createdAtMs: number;
}

export interface JobListing {
  id: string;
  source: 'curated' | 'community';
  ownerId?: string;
  featured?: boolean;
  listingPlan?: ListingPlan;
  featuredOrderId?: string;
  featuredReceiptToken?: string;
  featuredUntil?: string;
  title: string;
  company: string;
  companySlug: string;
  companyInitials: string;
  companyColor: string;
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
  status: JobStatus;
  applyUrl: string;
  postedAtMs: number;
  postedLabel: string;
}

export interface CompanyProfile {
  slug: string;
  name: string;
  initials: string;
  accentBg: string;
  industry: string;
  headquarters: string;
  size: string;
  founded: string;
  stage: string;
  website: string;
  tagline: string;
  about: string;
  cultureHighlights: string[];
  imageUrl?: string;
}

export interface UserProfileRecord {
  ownerId: string;
  displayName: string;
  email: string;
  headline: string;
  location: string;
  portfolioUrl: string;
  linkedinUrl: string;
  resumeUrl: string;
  bio: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface PublicCandidateRecord {
  ownerId: string;
  displayName: string;
  headline: string;
  country: string;
  city: string;
  yearsExperience: number;
  languages: string[];
  skills: string[];
  summary: string;
  experienceSummary: string;
  educationSummary: string;
  portfolioUrl: string;
  openToRelocation: boolean;
  discoverable: boolean;
  updatedAtMs: number;
}

export interface SavedJobRecord {
  id: string;
  ownerId: string;
  jobId: string;
  jobTitle: string;
  company: string;
  location: string;
  workMode: WorkMode;
  salaryDisplay: string;
  department: string;
  companyInitials: string;
  createdAtMs: number;
}

export interface JobApplicationRecord {
  id: string;
  ownerId: string;
  jobId: string;
  jobTitle: string;
  company: string;
  location: string;
  workMode: WorkMode;
  salaryDisplay: string;
  applicantName: string;
  applicantEmail: string;
  portfolioUrl: string;
  linkedinUrl: string;
  coverNote: string;
  status: ApplicationStatus;
  notes: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface IncomingApplicantRecord {
  id: string;
  applicantUid: string;
  jobOwnerId: string;
  jobId: string;
  jobTitle: string;
  applicantName: string;
  applicantEmail: string;
  portfolioUrl: string;
  linkedinUrl: string;
  coverNote: string;
  status: ApplicationStatus;
  reviewerNotes: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface JobAlertRecord {
  id: string;
  ownerId: string;
  name: string;
  keyword: string;
  country: string;
  language: string;
  department: string;
  workMode: string;
  minSalary: number;
  frequency: AlertFrequency;
  createdAtMs: number;
}

export interface EventRegistrationRecord {
  id: string;
  ownerId: string;
  eventId: string;
  eventTitle: string;
  eventDate: string;
  eventFormat: string;
  createdAtMs: number;
}

export interface ConsultationRecord {
  id: string;
  ownerId: string;
  adviserId: string;
  adviserName: string;
  country: string;
  topic: string;
  preferredDate: string;
  message: string;
  status: ConsultationStatus;
  createdAtMs: number;
}

export interface CommissionAgreementRecord {
  id: string;
  ownerId: string;
  invoiceNumber: string;
  partyType: CommissionPartyType;
  jobTitle: string;
  company: string;
  annualSalary: number;
  ratePercent: number;
  commissionAmount: number;
  currency: Currency;
  startDate: string;
  guaranteeUntil: string;
  status: CommissionStatus;
  createdAtMs: number;
  updatedAtMs: number;
}

export type AppView = 'home' | 'jobs' | 'companies' | 'mobility' | 'applications' | 'post' | 'legal';

export interface JobFilterState {
  keyword: string;
  location: string;
  country: string;
  language: string;
  workMode: 'All' | WorkMode;
  department: 'All' | Department;
  experienceLevel: 'All' | ExperienceLevel;
  employmentType: 'All' | EmploymentType;
  minSalary: number;
  sortBy: 'recent' | 'salary-high' | 'salary-low';
}

export interface JobMatchBreakdown {
  score: number;
  matchedSkills: string[];
  missingSkills: string[];
  languageMatch: boolean;
  countryMatch: boolean;
}
