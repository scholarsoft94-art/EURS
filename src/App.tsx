import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
} from './firebase';
import { CURATED_COMPANIES, CURATED_JOBS } from './data/curatedJobs';
import {
  CANDIDATE_MATCH_PRICING,
  EMPLOYER_PRICING,
  type MobilityAdviser,
  type RecruitmentEvent,
} from './data/mobilityData';
import {
  getInitialLocale,
  LOCALE_OPTIONS,
  LOCALE_STORAGE_KEY,
  TRANSLATIONS,
} from './i18n';
import type {
  AlertFrequency,
  ApplicationStatus,
  AppView,
  CommissionAgreementRecord,
  CommissionPartyType,
  CommissionStatus,
  ConsultationRecord,
  Currency,
  Department,
  EmailNotificationRecord,
  EmploymentType,
  EventRegistrationRecord,
  ExperienceLevel,
  IncomingApplicantRecord,
  JobAlertRecord,
  JobApplicationRecord,
  JobFilterState,
  JobListing,
  JobStatus,
  ListingPlan,
  MatchPassState,
  MatchPassTier,
  PublicCandidateRecord,
  ReportReason,
  SavedJobRecord,
  SupportedLocale,
  UserProfileRecord,
  WorkMode,
} from './types';
import {
  addDaysIso,
  FIELD_LIMITS,
  formatRelativeDate,
  formatSalary,
  generateFirestoreDocId,
  makeCompanyInitials,
  makeCompanySlug,
  sanitizeText,
} from './utils/validation';
import { dispatchEmailNotification } from './utils/emailNotifications';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { JobSearchHero } from './components/JobSearchHero';
import { JobBoardView } from './components/JobBoardView';
import { CompaniesView } from './components/CompaniesView';
import { MobilityView, type MobilityTab } from './components/MobilityView';
import {
  ApplicationsView,
  type BillingItemType,
  type WorkspaceTab,
} from './components/ApplicationsView';
import { PostJobView, type NewJobPayload } from './components/PostJobView';
import { LegalView, type LegalTab } from './components/LegalView';
import { ApplyModal } from './components/ApplyModal';
import { ReportJobModal } from './components/ReportJobModal';
import { ProfileModal } from './components/ProfileModal';
import { MatchLookupModal } from './components/MatchLookupModal';
import type { PayPalCaptureSuccess } from './components/PayPalCheckoutButton';

const DEFAULT_FILTERS: JobFilterState = {
  keyword: '',
  location: '',
  country: 'All',
  language: 'All',
  workMode: 'All',
  department: 'All',
  experienceLevel: 'All',
  employmentType: 'All',
  minSalary: 0,
  sortBy: 'recent',
};

const COMPANY_COLORS = ['#1E3A5F', '#334155', '#0F4C5C', '#1E40AF', '#374151', '#1F2937'];

function pickCompanyColor(company: string): string {
  let hash = 0;
  for (let i = 0; i < company.length; i += 1) {
    hash = (hash * 31 + company.charCodeAt(i)) % COMPANY_COLORS.length;
  }
  return COMPANY_COLORS[Math.abs(hash) % COMPANY_COLORS.length];
}

function toMs(val: unknown): number {
  if (
    val &&
    typeof val === 'object' &&
    'toMillis' in val &&
    typeof (val as Timestamp).toMillis === 'function'
  ) {
    return (val as Timestamp).toMillis();
  }
  return Date.now();
}

function isOfflineTransientError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('client is offline') ||
    msg.includes('Could not reach Cloud Firestore')
  );
}

function mapDocToJobListing(id: string, data: Record<string, unknown>): JobListing {
  const createdMs = toMs(data.createdAt);
  const company = String(data.company || 'Company');
  return {
    id,
    source: 'community',
    ownerId: String(data.ownerId || ''),
    title: String(data.title || 'Open Job'),
    company,
    companySlug: makeCompanySlug(company),
    companyInitials: String(data.companyInitials || makeCompanyInitials(company)),
    companyColor: pickCompanyColor(company),
    department: (data.department as Department) || 'Engineering',
    location: String(data.location || 'Remote'),
    country: String(data.country || 'United States'),
    language: String(data.language || 'English'),
    skills: Array.isArray(data.skills) ? data.skills.map(String) : [],
    workMode: (data.workMode as WorkMode) || 'Remote',
    employmentType: (data.employmentType as EmploymentType) || 'Full-time',
    experienceLevel: (data.experienceLevel as ExperienceLevel) || 'Mid',
    salaryMin: Number(data.salaryMin || 0),
    salaryMax: Number(data.salaryMax || 0),
    currency: (data.currency as Currency) || 'USD',
    summary: String(data.summary || ''),
    description: String(data.description || ''),
    responsibilities: Array.isArray(data.responsibilities)
      ? data.responsibilities.map(String)
      : [],
    qualifications: Array.isArray(data.qualifications)
      ? data.qualifications.map(String)
      : [],
    benefits: Array.isArray(data.benefits) ? data.benefits.map(String) : [],
    status: (data.status as JobStatus) || 'open',
    applyUrl: String(data.applyUrl || ''),
    listingPlan: (data.listingPlan as ListingPlan) || 'standard',
    featured: Boolean(data.featured),
    featuredOrderId: data.featuredOrderId ? String(data.featuredOrderId) : undefined,
    featuredReceiptToken: data.featuredReceiptToken
      ? String(data.featuredReceiptToken)
      : undefined,
    featuredUntil: data.featuredUntil ? String(data.featuredUntil) : undefined,
    postedAtMs: createdMs,
    postedLabel: formatRelativeDate(createdMs),
  };
}

function mapDocToPublicCandidate(
  id: string,
  data: Record<string, unknown>,
): PublicCandidateRecord {
  return {
    ownerId: String(data.ownerId || id),
    displayName: String(data.displayName || 'Candidate'),
    headline: String(data.headline || ''),
    country: String(data.country || ''),
    city: String(data.city || ''),
    yearsExperience: Number(data.yearsExperience || 0),
    languages: Array.isArray(data.languages) ? data.languages.map(String) : [],
    skills: Array.isArray(data.skills) ? data.skills.map(String) : [],
    summary: String(data.summary || ''),
    experienceSummary: String(data.experienceSummary || ''),
    educationSummary: String(data.educationSummary || ''),
    portfolioUrl: String(data.portfolioUrl || ''),
    openToRelocation: Boolean(data.openToRelocation),
    discoverable: Boolean(data.discoverable),
    updatedAtMs: toMs(data.updatedAt),
  };
}

interface ToastState {
  tone: 'success' | 'error';
  text: string;
}

function EursApp() {
  const [activeView, setActiveView] = useState<AppView>('home');
  const [mobilityInitialTab, setMobilityInitialTab] = useState<MobilityTab>('living');
  const [workspaceInitialTab, setWorkspaceInitialTab] = useState<WorkspaceTab>('applications');
  const [legalInitialTab, setLegalInitialTab] = useState<LegalTab>('privacy');
  const [locale, setLocale] = useState<SupportedLocale>(() => getInitialLocale());

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [communityJobs, setCommunityJobs] = useState<JobListing[]>([]);
  const [myPostedJobs, setMyPostedJobs] = useState<JobListing[]>([]);
  const [publicCandidates, setPublicCandidates] = useState<PublicCandidateRecord[]>([]);
  const [jobsLoading, setJobsLoading] = useState(true);

  const [savedJobs, setSavedJobs] = useState<SavedJobRecord[]>([]);
  const [applications, setApplications] = useState<JobApplicationRecord[]>([]);
  const [jobAlerts, setJobAlerts] = useState<JobAlertRecord[]>([]);
  const [notifications, setNotifications] = useState<EmailNotificationRecord[]>([]);
  const [eventRegistrations, setEventRegistrations] = useState<EventRegistrationRecord[]>([]);
  const [consultations, setConsultations] = useState<ConsultationRecord[]>([]);
  const [commissions, setCommissions] = useState<CommissionAgreementRecord[]>([]);
  const [incomingApplicants, setIncomingApplicants] = useState<IncomingApplicantRecord[]>([]);
  const [myPublicCv, setMyPublicCv] = useState<PublicCandidateRecord | null>(null);
  const [profile, setProfile] = useState<UserProfileRecord | null>(null);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);

  const [filters, setFilters] = useState<JobFilterState>(DEFAULT_FILTERS);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(CURATED_JOBS[0]?.id || null);
  const [selectedCompanySlug, setSelectedCompanySlug] = useState<string | null>(null);

  const [applyingJob, setApplyingJob] = useState<JobListing | null>(null);
  const [reportingJob, setReportingJob] = useState<JobListing | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [matchPass, setMatchPass] = useState<MatchPassState | null>(() => {
    try {
      const raw = window.localStorage.getItem('eurs_match_pass');
      if (raw) {
        const parsed = JSON.parse(raw) as MatchPassState;
        if (parsed && parsed.expiresAtMs > Date.now()) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return null;
  });
  const [matchLookupOpen, setMatchLookupOpen] = useState(false);
  const [matchLookupTier, setMatchLookupTier] = useState<MatchPassTier>('single');

  const strings = TRANSLATIONS[locale];

  const handleLocaleChange = useCallback((next: SupportedLocale) => {
    setLocale(next);
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const showToast = useCallback((tone: ToastState['tone'], text: string) => {
    setToast({ tone, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Listen to Firebase auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Load publicly open community job postings (bounded, rule-compliant query)
  const loadOpenJobs = useCallback(async () => {
    setJobsLoading(true);
    try {
      const q = query(collection(db, 'jobs'), where('status', '==', 'open'), limit(50));
      const snap = await getDocs(q);
      const loaded = snap.docs
        .map((d) => mapDocToJobListing(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.postedAtMs - a.postedAtMs);
      setCommunityJobs(loaded);
    } catch (err) {
      if (isOfflineTransientError(err)) {
        console.warn('Cloud Firestore temporarily unreachable; showing curated listings.');
        return;
      }
      handleFirestoreError(err, OperationType.LIST, 'jobs');
    } finally {
      setJobsLoading(false);
    }
  }, []);

  // Load discoverable PII-free candidate CVs (bounded query)
  const loadPublicCandidates = useCallback(async () => {
    try {
      const q = query(
        collection(db, 'publicCandidates'),
        where('discoverable', '==', true),
        limit(50),
      );
      const snap = await getDocs(q);
      const loaded = snap.docs
        .map((d) => mapDocToPublicCandidate(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      setPublicCandidates(loaded);
    } catch (err) {
      if (isOfflineTransientError(err)) return;
      console.warn('Could not load discoverable candidates:', err);
    }
  }, []);

  useEffect(() => {
    void loadOpenJobs().catch(() => {
      setJobsLoading(false);
    });
    void loadPublicCandidates();
  }, [loadOpenJobs, loadPublicCandidates]);

  // Load private user records once authenticated
  const loadUserWorkspace = useCallback(async (uid: string) => {
    setWorkspaceLoading(true);
    try {
      // Profile
      const profileSnap = await getDoc(doc(db, 'users', uid));
      if (profileSnap.exists()) {
        const d = profileSnap.data() as Record<string, unknown>;
        setProfile({
          ownerId: String(d.ownerId || uid),
          displayName: String(d.displayName || ''),
          email: String(d.email || ''),
          headline: String(d.headline || ''),
          location: String(d.location || ''),
          portfolioUrl: String(d.portfolioUrl || ''),
          linkedinUrl: String(d.linkedinUrl || ''),
          resumeUrl: String(d.resumeUrl || ''),
          bio: String(d.bio || ''),
          createdAtMs: toMs(d.createdAt),
          updatedAtMs: toMs(d.updatedAt),
        });
      } else {
        setProfile(null);
      }

      // Own public CV record (even if private/not discoverable)
      const cvSnap = await getDoc(doc(db, 'publicCandidates', uid));
      if (cvSnap.exists()) {
        setMyPublicCv(mapDocToPublicCandidate(uid, cvSnap.data() as Record<string, unknown>));
      } else {
        setMyPublicCv(null);
      }

      // Saved jobs
      const savedSnap = await getDocs(
        query(collection(db, `users/${uid}/savedJobs`), where('ownerId', '==', uid), limit(100)),
      );
      setSavedJobs(
        savedSnap.docs
          .map((d) => {
            const data = d.data() as Record<string, unknown>;
            return {
              id: d.id,
              ownerId: String(data.ownerId || uid),
              jobId: String(data.jobId || d.id),
              jobTitle: String(data.jobTitle || ''),
              company: String(data.company || ''),
              location: String(data.location || ''),
              workMode: (data.workMode as WorkMode) || 'Remote',
              salaryDisplay: String(data.salaryDisplay || ''),
              department: String(data.department || ''),
              companyInitials: String(data.companyInitials || 'CO'),
              createdAtMs: toMs(data.createdAt),
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs),
      );

      // Applications
      const appsSnap = await getDocs(
        query(collection(db, `users/${uid}/applications`), where('ownerId', '==', uid), limit(100)),
      );
      setApplications(
        appsSnap.docs
          .map((d) => {
            const data = d.data() as Record<string, unknown>;
            return {
              id: d.id,
              ownerId: String(data.ownerId || uid),
              jobId: String(data.jobId || ''),
              jobTitle: String(data.jobTitle || ''),
              company: String(data.company || ''),
              location: String(data.location || ''),
              workMode: (data.workMode as WorkMode) || 'Remote',
              salaryDisplay: String(data.salaryDisplay || ''),
              applicantName: String(data.applicantName || ''),
              applicantEmail: String(data.applicantEmail || ''),
              portfolioUrl: String(data.portfolioUrl || ''),
              linkedinUrl: String(data.linkedinUrl || ''),
              coverNote: String(data.coverNote || ''),
              status: (data.status as ApplicationStatus) || 'Applied',
              notes: String(data.notes || ''),
              createdAtMs: toMs(data.createdAt),
              updatedAtMs: toMs(data.updatedAt),
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs),
      );

      // Job Alerts
      const alertsSnap = await getDocs(
        query(collection(db, `users/${uid}/jobAlerts`), where('ownerId', '==', uid), limit(50)),
      );
      setJobAlerts(
        alertsSnap.docs
          .map((d) => {
            const data = d.data() as Record<string, unknown>;
            return {
              id: d.id,
              ownerId: String(data.ownerId || uid),
              name: String(data.name || ''),
              keyword: String(data.keyword || ''),
              country: String(data.country || 'All'),
              language: String(data.language || 'All'),
              department: String(data.department || 'All'),
              workMode: String(data.workMode || 'All'),
              minSalary: Number(data.minSalary || 0),
              frequency: (data.frequency as AlertFrequency) || 'Daily',
              createdAtMs: toMs(data.createdAt),
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs),
      );

      // Event Registrations
      const eventsSnap = await getDocs(
        query(
          collection(db, `users/${uid}/eventRegistrations`),
          where('ownerId', '==', uid),
          limit(50),
        ),
      );
      setEventRegistrations(
        eventsSnap.docs
          .map((d) => {
            const data = d.data() as Record<string, unknown>;
            return {
              id: d.id,
              ownerId: String(data.ownerId || uid),
              eventId: String(data.eventId || d.id),
              eventTitle: String(data.eventTitle || ''),
              eventDate: String(data.eventDate || ''),
              eventFormat: String(data.eventFormat || ''),
              createdAtMs: toMs(data.createdAt),
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs),
      );

      // Adviser Consultations
      const consultsSnap = await getDocs(
        query(collection(db, `users/${uid}/consultations`), where('ownerId', '==', uid), limit(50)),
      );
      setConsultations(
        consultsSnap.docs
          .map((d) => {
            const data = d.data() as Record<string, unknown>;
            return {
              id: d.id,
              ownerId: String(data.ownerId || uid),
              adviserId: String(data.adviserId || ''),
              adviserName: String(data.adviserName || ''),
              country: String(data.country || ''),
              topic: String(data.topic || ''),
              preferredDate: String(data.preferredDate || ''),
              message: String(data.message || ''),
              status: (data.status as ConsultationRecord['status']) || 'Requested',
              createdAtMs: toMs(data.createdAt),
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs),
      );

      // Commission Agreements
      const commsSnap = await getDocs(
        query(collection(db, `users/${uid}/commissions`), where('ownerId', '==', uid), limit(50)),
      );
      setCommissions(
        commsSnap.docs
          .map((d) => {
            const data = d.data() as Record<string, unknown>;
            return {
              id: d.id,
              ownerId: String(data.ownerId || uid),
              invoiceNumber: String(data.invoiceNumber || ''),
              partyType: (data.partyType as CommissionPartyType) || 'Candidate',
              jobTitle: String(data.jobTitle || ''),
              company: String(data.company || ''),
              annualSalary: Number(data.annualSalary || 0),
              ratePercent: data.ratePercent === undefined ? 12 : Number(data.ratePercent),
              commissionAmount: Number(data.commissionAmount || 0),
              currency: (data.currency as Currency) || 'EUR',
              startDate: String(data.startDate || ''),
              guaranteeUntil: String(data.guaranteeUntil || ''),
              status: (data.status as CommissionStatus) || 'Pending Start',
              createdAtMs: toMs(data.createdAt),
              updatedAtMs: toMs(data.updatedAt),
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs),
      );

      // Cross-device Smart Job Match Passes (server-verified via HMAC/PayPal when applicable)
      const passesSnap = await getDocs(
        query(collection(db, `users/${uid}/matchPasses`), where('ownerId', '==', uid), limit(15)),
      );
      const activePasses = passesSnap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            tier: (data.tier as MatchPassTier) || 'single',
            unlockedAtMs: toMs(data.unlockedAt),
            expiresAtMs: Number(data.expiresAtMs || 0),
            priceUsd: Number(data.priceUsd || 1),
            lastSummary: String(data.summaryLabel || ''),
            orderId: String(data.orderId || ''),
            captureId: String(data.captureId || ''),
            receiptToken: String(data.receiptToken || ''),
            verificationMode:
              data.verificationMode === 'paypal_verified'
                ? ('paypal_verified' as const)
                : ('preview_demo' as const),
            status: (data.status as MatchPassState['status']) || 'active',
          };
        })
        .filter((p) => p.status === 'active' && p.expiresAtMs > Date.now())
        .sort((a, b) => b.expiresAtMs - a.expiresAtMs);

      let chosenPass: MatchPassState | null = activePasses[0] || null;
      if (chosenPass && chosenPass.verificationMode === 'paypal_verified' && chosenPass.orderId) {
        try {
          const verifyRes = await fetch('/api/paypal/verify-entitlement', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              orderId: chosenPass.orderId,
              receiptToken: chosenPass.receiptToken || '',
            }),
          });
          const verifyData = (await verifyRes.json().catch(() => ({}))) as {
            valid?: boolean;
            reason?: string;
          };
          if (verifyData.reason === 'refunded_or_reversed' && chosenPass.id) {
            await updateDoc(doc(db, 'users', uid, 'matchPasses', chosenPass.id), {
              status: 'refunded',
              updatedAt: serverTimestamp(),
            }).catch(() => {});
            chosenPass = null;
          }
        } catch {
          // Keep Firestore-verified entitlement during transient network issues
        }
      }
      if (chosenPass) {
        setMatchPass(chosenPass);
        try {
          window.localStorage.setItem('eurs_match_pass', JSON.stringify(chosenPass));
        } catch {
          // Ignore storage errors
        }
      }

      // Automated Email Notification Logs
      const notifSnap = await getDocs(
        query(collection(db, `users/${uid}/notifications`), where('ownerId', '==', uid), limit(40)),
      );
      setNotifications(
        notifSnap.docs
          .map((d) => {
            const data = d.data() as Record<string, unknown>;
            return {
              id: d.id,
              ownerId: String(data.ownerId || uid),
              type: (data.type as EmailNotificationRecord['type']) || 'job_alert',
              recipientEmail: String(data.recipientEmail || ''),
              subject: String(data.subject || ''),
              bodyPreview: String(data.bodyPreview || ''),
              deliveryStatus:
                (data.deliveryStatus as EmailNotificationRecord['deliveryStatus']) ||
                'queued_no_provider',
              providerMessageId: String(data.providerMessageId || ''),
              createdAtMs: toMs(data.createdAt),
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs),
      );

      // User's own posted jobs (open + closed)
      const myJobsSnap = await getDocs(
        query(collection(db, 'jobs'), where('ownerId', '==', uid), limit(50)),
      );
      const nextMyJobs = myJobsSnap.docs
        .map((d) => mapDocToJobListing(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.postedAtMs - a.postedAtMs);
      setMyPostedJobs(nextMyJobs);

      // Employer ATS inbox: load incoming applicants for user-owned jobs (bounded to first 10 jobs)
      const incoming: IncomingApplicantRecord[] = [];
      for (const job of nextMyJobs.slice(0, 10)) {
        const appInboxSnap = await getDocs(
          query(
            collection(db, `jobs/${job.id}/applicants`),
            where('jobOwnerId', '==', uid),
            limit(50),
          ),
        );
        for (const d of appInboxSnap.docs) {
          const data = d.data() as Record<string, unknown>;
          incoming.push({
            id: d.id,
            applicantUid: String(data.applicantUid || ''),
            jobOwnerId: String(data.jobOwnerId || uid),
            jobId: String(data.jobId || job.id),
            jobTitle: String(data.jobTitle || job.title),
            applicantName: String(data.applicantName || ''),
            applicantEmail: String(data.applicantEmail || ''),
            portfolioUrl: String(data.portfolioUrl || ''),
            linkedinUrl: String(data.linkedinUrl || ''),
            coverNote: String(data.coverNote || ''),
            status: (data.status as ApplicationStatus) || 'Applied',
            reviewerNotes: String(data.reviewerNotes || ''),
            createdAtMs: toMs(data.createdAt),
            updatedAtMs: toMs(data.updatedAt),
          });
        }
      }
      incoming.sort((a, b) => b.createdAtMs - a.createdAtMs);
      setIncomingApplicants(incoming);
    } catch (err) {
      if (isOfflineTransientError(err)) {
        console.warn('Cloud Firestore offline while loading user workspace.');
        return;
      }
      handleFirestoreError(err, OperationType.GET, `users/${uid}`);
    } finally {
      setWorkspaceLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setSavedJobs([]);
      setApplications([]);
      setJobAlerts([]);
      setNotifications([]);
      setEventRegistrations([]);
      setConsultations([]);
      setCommissions([]);
      setIncomingApplicants([]);
      setMyPublicCv(null);
      setProfile(null);
      setMyPostedJobs([]);
      return;
    }
    void loadUserWorkspace(user.uid).catch((err) => {
      showToast('error', 'Could not load your saved workspace.');
      console.error(err);
    });
  }, [authReady, user, loadUserWorkspace, showToast]);

  // Combined open jobs (community jobs first, then curated catalog)
  const allOpenJobs = useMemo(() => {
    const seen = new Set<string>();
    const combined: JobListing[] = [];
    for (const job of communityJobs) {
      if (job.status === 'open' && !seen.has(job.id)) {
        seen.add(job.id);
        combined.push(job);
      }
    }
    for (const job of CURATED_JOBS) {
      if (!seen.has(job.id)) {
        seen.add(job.id);
        combined.push(job);
      }
    }
    return combined;
  }, [communityJobs]);

  const companiesBySlug = useMemo(
    () => new Map(CURATED_COMPANIES.map((c) => [c.slug, c])),
    [],
  );

  const filteredJobs = useMemo(() => {
    const kw = filters.keyword.trim().toLowerCase();
    const loc = filters.location.trim().toLowerCase();

    const list = allOpenJobs.filter((job) => {
      if (kw) {
        const hay =
          `${job.title} ${job.company} ${job.department} ${job.summary} ${job.description} ${job.skills.join(' ')}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      if (loc) {
        const locHay = `${job.location} ${job.country} ${job.workMode}`.toLowerCase();
        if (!locHay.includes(loc)) return false;
      }
      if (filters.country !== 'All' && job.country !== filters.country) return false;
      if (filters.language !== 'All' && job.language !== filters.language) return false;
      if (filters.workMode !== 'All' && job.workMode !== filters.workMode) return false;
      if (filters.department !== 'All' && job.department !== filters.department) return false;
      if (filters.experienceLevel !== 'All' && job.experienceLevel !== filters.experienceLevel) {
        return false;
      }
      if (filters.employmentType !== 'All' && job.employmentType !== filters.employmentType) {
        return false;
      }
      if (filters.minSalary > 0 && job.salaryMax < filters.minSalary) return false;
      return true;
    });

    const sorted = [...list];
    if (filters.sortBy === 'salary-high') {
      sorted.sort((a, b) => b.salaryMax - a.salaryMax);
    } else if (filters.sortBy === 'salary-low') {
      sorted.sort((a, b) => a.salaryMin - b.salaryMin);
    } else {
      sorted.sort(
        (a, b) =>
          Number(Boolean(b.featured)) - Number(Boolean(a.featured)) ||
          b.postedAtMs - a.postedAtMs,
      );
    }
    return sorted;
  }, [allOpenJobs, filters]);

  const remoteCount = useMemo(
    () => allOpenJobs.filter((j) => j.workMode === 'Remote').length,
    [allOpenJobs],
  );

  const uniqueCompanyCount = useMemo(
    () => new Set(allOpenJobs.map((j) => j.companySlug)).size,
    [allOpenJobs],
  );

  const savedJobIds = useMemo(() => new Set(savedJobs.map((s) => s.jobId)), [savedJobs]);
  const appliedJobIds = useMemo(() => new Set(applications.map((a) => a.jobId)), [applications]);

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
      showToast('success', 'Signed in to EURS.');
    } catch (err) {
      console.error(err);
      showToast('error', 'Sign-in was cancelled or blocked by the browser.');
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutUser();
      showToast('success', 'Signed out.');
    } catch (err) {
      console.error(err);
      showToast('error', 'Could not sign out right now.');
    }
  };

  const handleToggleSave = async (job: JobListing) => {
    if (!user) {
      showToast('error', 'Sign in with Google to save jobs.');
      void handleSignIn();
      return;
    }

    const path = `users/${user.uid}/savedJobs/${job.id}`;
    const alreadySaved = savedJobIds.has(job.id);
    try {
      if (alreadySaved) {
        await deleteDoc(doc(db, 'users', user.uid, 'savedJobs', job.id));
        setSavedJobs((prev) => prev.filter((item) => item.jobId !== job.id));
        showToast('success', `Removed ${job.title} from saved jobs.`);
      } else {
        const salaryDisplay = formatSalary(job.salaryMin, job.salaryMax, job.currency).slice(
          0,
          FIELD_LIMITS.salaryDisplayMax,
        );
        await setDoc(doc(db, 'users', user.uid, 'savedJobs', job.id), {
          ownerId: user.uid,
          jobId: job.id,
          jobTitle: sanitizeText(job.title, FIELD_LIMITS.jobTitleMax),
          company: sanitizeText(job.company, FIELD_LIMITS.companyMax),
          location: sanitizeText(job.location, FIELD_LIMITS.locationMax),
          workMode: job.workMode,
          salaryDisplay,
          department: sanitizeText(job.department, 40),
          companyInitials: sanitizeText(job.companyInitials, FIELD_LIMITS.companyInitialsMax),
          createdAt: serverTimestamp(),
        });
        setSavedJobs((prev) => [
          {
            id: job.id,
            ownerId: user.uid,
            jobId: job.id,
            jobTitle: job.title,
            company: job.company,
            location: job.location,
            workMode: job.workMode,
            salaryDisplay,
            department: job.department,
            companyInitials: job.companyInitials,
            createdAtMs: Date.now(),
          },
          ...prev,
        ]);
        showToast('success', `Saved ${job.title}.`);
      }
    } catch (err) {
      handleFirestoreError(err, alreadySaved ? OperationType.DELETE : OperationType.CREATE, path);
    }
  };

  const handleSubmitApplication = async (data: {
    job: JobListing;
    applicantName: string;
    applicantEmail: string;
    portfolioUrl: string;
    linkedinUrl: string;
    coverNote: string;
  }) => {
    if (!user) throw new Error('Please sign in first.');
    const appId = generateFirestoreDocId('app');
    const path = `users/${user.uid}/applications/${appId}`;
    const salaryDisplay = formatSalary(
      data.job.salaryMin,
      data.job.salaryMax,
      data.job.currency,
    ).slice(0, FIELD_LIMITS.salaryDisplayMax);

    try {
      await setDoc(doc(db, 'users', user.uid, 'applications', appId), {
        ownerId: user.uid,
        jobId: data.job.id,
        jobTitle: sanitizeText(data.job.title, FIELD_LIMITS.jobTitleMax),
        company: sanitizeText(data.job.company, FIELD_LIMITS.companyMax),
        location: sanitizeText(data.job.location, FIELD_LIMITS.locationMax),
        workMode: data.job.workMode,
        salaryDisplay,
        applicantName: sanitizeText(data.applicantName, FIELD_LIMITS.displayNameMax),
        applicantEmail: sanitizeText(data.applicantEmail, FIELD_LIMITS.emailMax),
        portfolioUrl: sanitizeText(data.portfolioUrl, FIELD_LIMITS.urlMax),
        linkedinUrl: sanitizeText(data.linkedinUrl, FIELD_LIMITS.urlMax),
        coverNote: sanitizeText(data.coverNote, FIELD_LIMITS.coverNoteMax),
        status: 'Applied',
        notes: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // Mirror incoming application to employer inbox when applying to a community listing
      if (data.job.source === 'community' && data.job.ownerId) {
        const inboxPath = `jobs/${data.job.id}/applicants/${appId}`;
        try {
          await setDoc(doc(db, 'jobs', data.job.id, 'applicants', appId), {
            applicantUid: user.uid,
            jobOwnerId: data.job.ownerId,
            jobId: data.job.id,
            jobTitle: sanitizeText(data.job.title, FIELD_LIMITS.jobTitleMax),
            applicantName: sanitizeText(data.applicantName, FIELD_LIMITS.displayNameMax),
            applicantEmail: sanitizeText(data.applicantEmail, FIELD_LIMITS.emailMax),
            portfolioUrl: sanitizeText(data.portfolioUrl, FIELD_LIMITS.urlMax),
            linkedinUrl: sanitizeText(data.linkedinUrl, FIELD_LIMITS.urlMax),
            coverNote: sanitizeText(data.coverNote, FIELD_LIMITS.coverNoteMax),
            status: 'Applied',
            reviewerNotes: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          if (data.job.ownerId === user.uid) {
            const nowMs = Date.now();
            setIncomingApplicants((prev) => [
              {
                id: appId,
                applicantUid: user.uid,
                jobOwnerId: user.uid,
                jobId: data.job.id,
                jobTitle: data.job.title,
                applicantName: data.applicantName,
                applicantEmail: data.applicantEmail,
                portfolioUrl: data.portfolioUrl,
                linkedinUrl: data.linkedinUrl,
                coverNote: data.coverNote,
                status: 'Applied',
                reviewerNotes: '',
                createdAtMs: nowMs,
                updatedAtMs: nowMs,
              },
              ...prev,
            ]);
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, inboxPath);
        }
      }

      const nowMs = Date.now();
      setApplications((prev) => [
        {
          id: appId,
          ownerId: user.uid,
          jobId: data.job.id,
          jobTitle: data.job.title,
          company: data.job.company,
          location: data.job.location,
          workMode: data.job.workMode,
          salaryDisplay,
          applicantName: data.applicantName,
          applicantEmail: data.applicantEmail,
          portfolioUrl: data.portfolioUrl,
          linkedinUrl: data.linkedinUrl,
          coverNote: data.coverNote,
          status: 'Applied',
          notes: '',
          createdAtMs: nowMs,
          updatedAtMs: nowMs,
        },
        ...prev,
      ]);

      // Send transactional application confirmation & employer alert notification
      void dispatchEmailNotification({
        ownerUid: user.uid,
        type: 'application_confirmation',
        recipientEmail: data.applicantEmail,
        subject: `Application received: ${data.job.title} at ${data.job.company}`,
        title: `Application confirmed for ${data.job.title}`,
        lines: [
          `Hi ${data.applicantName},`,
          `Your application for ${data.job.title} at ${data.job.company} (${data.job.location}) has been saved to your EURS workspace.`,
          `You can track interview stages and keep notes anytime in your Applications tab.`,
        ],
        actionLabel: 'View Application',
      }).then((res) => {
        setNotifications((prev) => [
          {
            id: generateFirestoreDocId('ntf'),
            ownerId: user.uid,
            type: 'application_confirmation',
            recipientEmail: data.applicantEmail,
            subject: `Application received: ${data.job.title} at ${data.job.company}`,
            bodyPreview: `Your application for ${data.job.title} at ${data.job.company} has been saved.`,
            deliveryStatus: res.deliveryStatus,
            providerMessageId: res.providerMessageId,
            createdAtMs: Date.now(),
          },
          ...prev,
        ]);
      });

      if (data.job.source === 'community' && data.job.ownerId && data.job.ownerId === user.uid && user.email) {
        void dispatchEmailNotification({
          ownerUid: user.uid,
          type: 'employer_applicant',
          recipientEmail: user.email,
          subject: `New applicant for ${data.job.title}: ${data.applicantName}`,
          title: `New candidate applied to ${data.job.title}`,
          lines: [
            `${data.applicantName} (${data.applicantEmail}) just applied to ${data.job.title}.`,
            `Review their profile, links, and cover note in your Employer Applicants inbox.`,
          ],
          actionLabel: 'Open Applicants Inbox',
        });
      }

      showToast('success', `Application saved for ${data.job.title}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleUpdateApplication = async (
    applicationId: string,
    patch: { status?: ApplicationStatus; notes?: string },
  ) => {
    if (!user) return;
    const path = `users/${user.uid}/applications/${applicationId}`;
    const existingApp = applications.find((a) => a.id === applicationId);
    if (!existingApp) return;

    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.status !== undefined && existingApp.status !== 'Withdrawn') {
      payload.status = patch.status;
    }
    if (patch.notes !== undefined) {
      payload.notes = sanitizeText(patch.notes, FIELD_LIMITS.notesMax);
    }

    try {
      await updateDoc(doc(db, 'users', user.uid, 'applications', applicationId), payload);
      setApplications((prev) =>
        prev.map((a) =>
          a.id === applicationId
            ? {
                ...a,
                status:
                  patch.status !== undefined && a.status !== 'Withdrawn'
                    ? patch.status
                    : a.status,
                notes:
                  patch.notes !== undefined
                    ? sanitizeText(patch.notes, FIELD_LIMITS.notesMax)
                    : a.notes,
                updatedAtMs: Date.now(),
              }
            : a,
        ),
      );
      showToast('success', 'Application updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleDeleteApplication = async (applicationId: string) => {
    if (!user) return;
    const path = `users/${user.uid}/applications/${applicationId}`;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'applications', applicationId));
      setApplications((prev) => prev.filter((a) => a.id !== applicationId));
      showToast('success', 'Application removed.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const handleUpdateIncomingApplicant = async (
    applicant: IncomingApplicantRecord,
    patch: { status?: ApplicationStatus; reviewerNotes?: string },
  ) => {
    if (!user) return;
    const path = `jobs/${applicant.jobId}/applicants/${applicant.id}`;
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.status !== undefined && applicant.status !== 'Withdrawn') {
      payload.status = patch.status;
    }
    if (patch.reviewerNotes !== undefined) {
      payload.reviewerNotes = sanitizeText(patch.reviewerNotes, FIELD_LIMITS.notesMax);
    }
    try {
      await updateDoc(doc(db, 'jobs', applicant.jobId, 'applicants', applicant.id), payload);
      setIncomingApplicants((prev) =>
        prev.map((item) =>
          item.id === applicant.id && item.jobId === applicant.jobId
            ? {
                ...item,
                status:
                  patch.status !== undefined && item.status !== 'Withdrawn'
                    ? patch.status
                    : item.status,
                reviewerNotes:
                  patch.reviewerNotes !== undefined
                    ? sanitizeText(patch.reviewerNotes, FIELD_LIMITS.notesMax)
                    : item.reviewerNotes,
                updatedAtMs: Date.now(),
              }
            : item,
        ),
      );
      showToast('success', 'Applicant review updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleSavePublicCv = async (
    payload: Omit<PublicCandidateRecord, 'ownerId' | 'updatedAtMs'>,
  ) => {
    if (!user) throw new Error('Sign in required to save your CV.');
    const path = `publicCandidates/${user.uid}`;
    const cleanData = {
      ownerId: user.uid,
      displayName: payload.displayName,
      headline: payload.headline,
      country: payload.country,
      city: payload.city,
      yearsExperience: payload.yearsExperience,
      languages: payload.languages,
      skills: payload.skills,
      summary: payload.summary,
      experienceSummary: payload.experienceSummary,
      educationSummary: payload.educationSummary,
      portfolioUrl: payload.portfolioUrl,
      openToRelocation: payload.openToRelocation,
      discoverable: payload.discoverable,
      updatedAt: serverTimestamp(),
    };
    try {
      const ref = doc(db, 'publicCandidates', user.uid);
      if (myPublicCv) {
        const { ownerId: _ignored, ...updateFields } = cleanData;
        void _ignored;
        await updateDoc(ref, updateFields);
      } else {
        await setDoc(ref, cleanData);
      }
      const nextRecord: PublicCandidateRecord = {
        ownerId: user.uid,
        ...payload,
        updatedAtMs: Date.now(),
      };
      setMyPublicCv(nextRecord);
      setPublicCandidates((prev) => {
        const withoutMe = prev.filter((c) => c.ownerId !== user.uid);
        return nextRecord.discoverable ? [nextRecord, ...withoutMe] : withoutMe;
      });
      showToast(
        'success',
        nextRecord.discoverable
          ? 'CV saved and published to the directory.'
          : 'CV saved privately for job matching.',
      );
    } catch (err) {
      handleFirestoreError(err, myPublicCv ? OperationType.UPDATE : OperationType.CREATE, path);
    }
  };

  const handleSaveAlert = async (payload: { name: string; frequency: AlertFrequency }) => {
    if (!user) {
      showToast('error', 'Sign in with Google to save job alerts.');
      void handleSignIn();
      return;
    }
    const alertId = generateFirestoreDocId('alert');
    const path = `users/${user.uid}/jobAlerts/${alertId}`;
    const alertRecord = {
      ownerId: user.uid,
      name: sanitizeText(payload.name, FIELD_LIMITS.alertNameMax),
      keyword: sanitizeText(filters.keyword, 100),
      country: sanitizeText(filters.country, 80),
      language: sanitizeText(filters.language, 40),
      department: sanitizeText(filters.department, 40),
      workMode: sanitizeText(filters.workMode, 20),
      minSalary: filters.minSalary,
      frequency: payload.frequency,
      createdAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'users', user.uid, 'jobAlerts', alertId), alertRecord);
      setJobAlerts((prev) => [
        {
          id: alertId,
          ownerId: user.uid,
          name: alertRecord.name,
          keyword: alertRecord.keyword,
          country: alertRecord.country,
          language: alertRecord.language,
          department: alertRecord.department,
          workMode: alertRecord.workMode,
          minSalary: alertRecord.minSalary,
          frequency: alertRecord.frequency,
          createdAtMs: Date.now(),
        },
        ...prev,
      ]);
      showToast('success', `Saved job alert "${alertRecord.name}".`);
      if (user.email) {
        const res = await dispatchEmailNotification({
          ownerUid: user.uid,
          type: 'job_alert',
          recipientEmail: user.email,
          subject: `Job alert active: ${alertRecord.name}`,
          title: `Your ${alertRecord.frequency.toLowerCase()} job alert is active`,
          lines: [
            `Alert name: ${alertRecord.name}`,
            `Filters: ${alertRecord.keyword || 'Any keyword'} · ${alertRecord.country} · ${alertRecord.workMode}`,
            `Visit your Alerts tab anytime to run this search or send an updated digest email.`,
          ],
          actionLabel: 'Open Job Alerts',
        });
        setNotifications((prev) => [
          {
            id: generateFirestoreDocId('ntf'),
            ownerId: user.uid,
            type: 'job_alert',
            recipientEmail: user.email || '',
            subject: `Job alert active: ${alertRecord.name}`,
            bodyPreview: `Alert active for ${alertRecord.keyword || 'any keyword'} in ${alertRecord.country}.`,
            deliveryStatus: res.deliveryStatus,
            providerMessageId: res.providerMessageId,
            createdAtMs: Date.now(),
          },
          ...prev,
        ]);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleDeleteAlert = async (alertId: string) => {
    if (!user) return;
    const path = `users/${user.uid}/jobAlerts/${alertId}`;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'jobAlerts', alertId));
      setJobAlerts((prev) => prev.filter((a) => a.id !== alertId));
      showToast('success', 'Job alert removed.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const handleToggleEventRsvp = async (event: RecruitmentEvent) => {
    if (!user) return;
    const path = `users/${user.uid}/eventRegistrations/${event.id}`;
    const alreadyRegistered = eventRegistrations.some((r) => r.eventId === event.id);
    try {
      if (alreadyRegistered) {
        await deleteDoc(doc(db, 'users', user.uid, 'eventRegistrations', event.id));
        setEventRegistrations((prev) => prev.filter((r) => r.eventId !== event.id));
        showToast('success', `Cancelled RSVP for ${event.title}.`);
      } else {
        await setDoc(doc(db, 'users', user.uid, 'eventRegistrations', event.id), {
          ownerId: user.uid,
          eventId: event.id,
          eventTitle: sanitizeText(event.title, 140),
          eventDate: sanitizeText(event.date, 60),
          eventFormat: sanitizeText(event.format, 40),
          createdAt: serverTimestamp(),
        });
        setEventRegistrations((prev) => [
          {
            id: event.id,
            ownerId: user.uid,
            eventId: event.id,
            eventTitle: event.title,
            eventDate: event.date,
            eventFormat: event.format,
            createdAtMs: Date.now(),
          },
          ...prev,
        ]);
        showToast('success', `RSVP confirmed for ${event.title}.`);
      }
    } catch (err) {
      handleFirestoreError(
        err,
        alreadyRegistered ? OperationType.DELETE : OperationType.CREATE,
        path,
      );
    }
  };

  const handleBookConsultation = async (payload: {
    adviser: MobilityAdviser;
    topic: string;
    preferredDate: string;
    message: string;
  }) => {
    if (!user) throw new Error('Sign in required.');
    const consultId = generateFirestoreDocId('cns');
    const path = `users/${user.uid}/consultations/${consultId}`;
    try {
      await setDoc(doc(db, 'users', user.uid, 'consultations', consultId), {
        ownerId: user.uid,
        adviserId: payload.adviser.id,
        adviserName: sanitizeText(payload.adviser.name, 100),
        country: sanitizeText(payload.adviser.country, 80),
        topic: sanitizeText(payload.topic, FIELD_LIMITS.topicMax),
        preferredDate: sanitizeText(payload.preferredDate, 40),
        message: sanitizeText(payload.message, FIELD_LIMITS.messageMax),
        status: 'Requested',
        createdAt: serverTimestamp(),
      });
      setConsultations((prev) => [
        {
          id: consultId,
          ownerId: user.uid,
          adviserId: payload.adviser.id,
          adviserName: payload.adviser.name,
          country: payload.adviser.country,
          topic: payload.topic,
          preferredDate: payload.preferredDate,
          message: payload.message,
          status: 'Requested',
          createdAtMs: Date.now(),
        },
        ...prev,
      ]);
      showToast('success', `Consultation requested with ${payload.adviser.name}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleSubmitReport = async (data: {
    job: JobListing;
    reason: ReportReason;
    details: string;
  }) => {
    if (!user) throw new Error('Sign in required.');
    const reportId = generateFirestoreDocId('rep');
    const path = `jobReports/${reportId}`;
    try {
      await setDoc(doc(db, 'jobReports', reportId), {
        reporterId: user.uid,
        jobId: data.job.id,
        jobTitle: sanitizeText(data.job.title, FIELD_LIMITS.jobTitleMax),
        company: sanitizeText(data.job.company, FIELD_LIMITS.companyMax),
        reason: data.reason,
        details: sanitizeText(data.details, FIELD_LIMITS.reportDetailsMax),
        createdAt: serverTimestamp(),
      });
      showToast('success', 'Thank you — job report submitted for review.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleCreateCommission = async (payload: {
    itemType?: BillingItemType;
    partyType: CommissionPartyType;
    jobTitle: string;
    company: string;
    annualSalary: number;
    currency: Currency;
    startDate: string;
  }) => {
    if (!user) throw new Error('Sign in required.');
    const commId = generateFirestoreDocId('com');
    const path = `users/${user.uid}/commissions/${commId}`;
    const itemType: BillingItemType = payload.itemType || 'success';
    const isFeaturedBoost = itemType === 'featured';
    const isSuite = itemType === 'suite';
    const ratePercent = isFeaturedBoost || isSuite ? 0 : EMPLOYER_PRICING.successFeePercent;
    const annualSalary = isFeaturedBoost || isSuite ? 0 : payload.annualSalary;
    const commissionAmount = isFeaturedBoost
      ? EMPLOYER_PRICING.featuredBoostEur
      : isSuite
        ? EMPLOYER_PRICING.recruiterSuiteMonthlyEur
        : Math.round((annualSalary * ratePercent) / 100);
    const currency: Currency = isFeaturedBoost || isSuite ? 'EUR' : payload.currency;
    const status: CommissionStatus = isFeaturedBoost || isSuite ? 'Invoiced' : 'Pending Start';
    const guaranteeDays = isFeaturedBoost
      ? EMPLOYER_PRICING.featuredBoostDays
      : isSuite
        ? 30
        : EMPLOYER_PRICING.guaranteeDays;
    const guaranteeUntil = addDaysIso(payload.startDate, guaranteeDays);
    const invoiceNumber = `EURS-${new Date().getUTCFullYear()}-${Math.random()
      .toString(36)
      .slice(2, 7)
      .toUpperCase()}`.slice(0, FIELD_LIMITS.invoiceNumberMax);

    try {
      await setDoc(doc(db, 'users', user.uid, 'commissions', commId), {
        ownerId: user.uid,
        invoiceNumber,
        partyType: 'Employer',
        jobTitle: sanitizeText(payload.jobTitle, FIELD_LIMITS.jobTitleMax),
        company: sanitizeText(payload.company, FIELD_LIMITS.companyMax),
        annualSalary,
        ratePercent,
        commissionAmount,
        currency,
        startDate: payload.startDate,
        guaranteeUntil,
        status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const nowMs = Date.now();
      setCommissions((prev) => [
        {
          id: commId,
          ownerId: user.uid,
          invoiceNumber,
          partyType: 'Employer',
          jobTitle: payload.jobTitle,
          company: payload.company,
          annualSalary,
          ratePercent,
          commissionAmount,
          currency,
          startDate: payload.startDate,
          guaranteeUntil,
          status,
          createdAtMs: nowMs,
          updatedAtMs: nowMs,
        },
        ...prev,
      ]);
      showToast('success', `Billing statement ${invoiceNumber} created.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleOpenMatchLookup = useCallback((tier: MatchPassTier = 'single') => {
    setMatchLookupTier(tier);
    setMatchLookupOpen(true);
  }, []);

  const handleResetMatchPass = useCallback(async () => {
    const existingPassId = matchPass?.id;
    setMatchPass(null);
    try {
      window.localStorage.removeItem('eurs_match_pass');
    } catch {
      // Ignore storage errors
    }
    if (user && existingPassId) {
      try {
        await updateDoc(doc(db, 'users', user.uid, 'matchPasses', existingPassId), {
          status: 'expired',
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Ignore if already expired or preview-only
      }
    }
    showToast('success', 'Reset to free preview (3 jobs unlocked).');
  }, [matchPass?.id, showToast, user]);

  const handleUnlockMatchPass = async (
    tier: MatchPassTier,
    summaryLabel: string,
    payment?: PayPalCaptureSuccess,
  ) => {
    const nowMs = Date.now();
    const isMonthly = tier === 'monthly';
    const priceUsd = isMonthly
      ? CANDIDATE_MATCH_PRICING.monthlyPassUsd
      : CANDIDATE_MATCH_PRICING.singleScanUsd;
    const durationDays = isMonthly ? CANDIDATE_MATCH_PRICING.monthlyPassDays : 7;
    const expiresAtMs =
      payment?.expiresAtMs && payment.expiresAtMs > nowMs
        ? payment.expiresAtMs
        : nowMs + durationDays * 24 * 60 * 60 * 1000;
    const passId = generateFirestoreDocId('pass');
    const orderId = (payment?.orderId || `DEMO-${passId.slice(-8)}`).slice(0, 64);
    const captureId = (payment?.captureId || '').slice(0, 64);
    const receiptToken = (payment?.receiptToken || '').slice(0, 512);
    const verificationMode = payment?.orderId ? 'paypal_verified' : 'preview_demo';

    const nextPass: MatchPassState = {
      id: passId,
      tier,
      unlockedAtMs: nowMs,
      expiresAtMs,
      priceUsd,
      lastSummary: summaryLabel,
      orderId,
      captureId,
      receiptToken,
      verificationMode,
      status: 'active',
    };

    setMatchPass(nextPass);
    try {
      window.localStorage.setItem('eurs_match_pass', JSON.stringify(nextPass));
    } catch {
      // Ignore storage errors
    }

    const receiptStatus: CommissionStatus = payment?.orderId ? 'Paid' : 'Invoiced';

    // Persist cross-device Match Pass entitlement + Billing receipt when signed in
    if (user) {
      try {
        await setDoc(doc(db, 'users', user.uid, 'matchPasses', passId), {
          ownerId: user.uid,
          tier,
          orderId,
          captureId,
          receiptToken,
          priceUsd,
          currency: 'USD',
          verificationMode,
          summaryLabel: sanitizeText(summaryLabel, 200),
          status: 'active',
          expiresAtMs,
          unlockedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Could not persist cross-device match pass:', err);
      }

      const commId = generateFirestoreDocId('mat');
      const todayIso = new Date().toISOString().slice(0, 10);
      const guaranteeUntil = addDaysIso(todayIso, durationDays);
      const invoiceNumber = payment?.captureId
        ? `PP-${payment.captureId}`.slice(0, FIELD_LIMITS.invoiceNumberMax)
        : `EURS-M-${new Date().getUTCFullYear()}-${Math.random()
            .toString(36)
            .slice(2, 6)
            .toUpperCase()}`.slice(0, FIELD_LIMITS.invoiceNumberMax);
      const itemTitle = sanitizeText(
        isMonthly ? '30-Day Full Access Pass' : `Smart Job Match: ${summaryLabel}`,
        FIELD_LIMITS.jobTitleMax,
      );
      try {
        await setDoc(doc(db, 'users', user.uid, 'commissions', commId), {
          ownerId: user.uid,
          invoiceNumber,
          partyType: 'Candidate',
          jobTitle: itemTitle,
          company: payment?.orderId ? 'EURS Smart Job Match (PayPal)' : 'EURS Smart Job Match',
          annualSalary: 0,
          ratePercent: 0,
          commissionAmount: priceUsd,
          currency: 'USD',
          startDate: todayIso,
          guaranteeUntil,
          status: receiptStatus,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setCommissions((prev) => [
          {
            id: commId,
            ownerId: user.uid,
            invoiceNumber,
            partyType: 'Candidate',
            jobTitle: itemTitle,
            company: payment?.orderId ? 'EURS Smart Job Match (PayPal)' : 'EURS Smart Job Match',
            annualSalary: 0,
            ratePercent: 0,
            commissionAmount: priceUsd,
            currency: 'USD',
            startDate: todayIso,
            guaranteeUntil,
            status: receiptStatus,
            createdAtMs: nowMs,
            updatedAtMs: nowMs,
          },
          ...prev,
        ]);
      } catch (err) {
        console.warn('Could not save match pass receipt:', err);
      }

      const recipient = payment?.payerEmail || user.email || '';
      if (recipient) {
        const emailRes = await dispatchEmailNotification({
          ownerUid: user.uid,
          type: 'payment_receipt',
          recipientEmail: recipient,
          subject: `EURS receipt: ${invoiceNumber} ($${priceUsd}.00 USD)`,
          title: 'Your Smart Job Match access is unlocked',
          lines: [
            `Pass: ${isMonthly ? '30-Day Full Access Pass' : 'Single Match Scan'}`,
            `Amount: $${priceUsd}.00 USD (${payment?.orderId ? 'Paid via PayPal' : 'Preview demo receipt'})`,
            `Reference: ${invoiceNumber}`,
            `This unlock syncs automatically whenever you sign in across devices.`,
          ],
          actionLabel: 'Open Jobs Board',
        });
        setNotifications((prev) => [
          {
            id: generateFirestoreDocId('ntf'),
            ownerId: user.uid,
            type: 'payment_receipt',
            recipientEmail: recipient,
            subject: `EURS receipt: ${invoiceNumber} ($${priceUsd}.00 USD)`,
            bodyPreview: `Unlocked ${isMonthly ? '30-Day Full Access Pass' : 'Single Match Scan'} ($${priceUsd}.00 USD).`,
            deliveryStatus: emailRes.deliveryStatus,
            providerMessageId: emailRes.providerMessageId,
            createdAtMs: Date.now(),
          },
          ...prev,
        ]);
      }
    }

    showToast(
      'success',
      payment?.orderId
        ? `PayPal payment confirmed — ${isMonthly ? '30-day Full Access Pass' : 'Smart Job Match'} synced to your account.`
        : isMonthly
          ? 'Unlocked 30-day Full Access Pass (demo receipt saved).'
          : 'Unlocked Smart Job Match & report (demo receipt saved).',
    );
  };

  const handleUpdateCommissionStatus = async (
    commissionId: string,
    status: CommissionStatus,
  ) => {
    if (!user) return;
    const path = `users/${user.uid}/commissions/${commissionId}`;
    try {
      await updateDoc(doc(db, 'users', user.uid, 'commissions', commissionId), {
        status,
        updatedAt: serverTimestamp(),
      });
      setCommissions((prev) =>
        prev.map((c) => (c.id === commissionId ? { ...c, status, updatedAtMs: Date.now() } : c)),
      );
      showToast('success', `Agreement updated to ${status}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleDeleteCommission = async (commissionId: string) => {
    if (!user) return;
    const path = `users/${user.uid}/commissions/${commissionId}`;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'commissions', commissionId));
      setCommissions((prev) => prev.filter((c) => c.id !== commissionId));
      showToast('success', 'Commission statement removed.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const handleSaveProfile = async (data: {
    displayName: string;
    email: string;
    headline: string;
    location: string;
    portfolioUrl: string;
    linkedinUrl: string;
    resumeUrl: string;
    bio: string;
  }) => {
    if (!user) return;
    const path = `users/${user.uid}`;
    try {
      const ref = doc(db, 'users', user.uid);
      if (profile) {
        await updateDoc(ref, {
          ...data,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          ownerId: user.uid,
          ...data,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      const nowMs = Date.now();
      setProfile({
        ownerId: user.uid,
        ...data,
        createdAtMs: profile?.createdAtMs || nowMs,
        updatedAtMs: nowMs,
      });
      showToast('success', 'Profile saved.');
    } catch (err) {
      handleFirestoreError(err, profile ? OperationType.UPDATE : OperationType.CREATE, path);
    }
  };

  const handleBoostJob = async (job: JobListing, payment: PayPalCaptureSuccess) => {
    if (!user) return;
    const todayIso = new Date().toISOString().slice(0, 10);
    const featuredUntil = addDaysIso(todayIso, EMPLOYER_PRICING.featuredBoostDays);
    const path = `jobs/${job.id}`;
    try {
      await updateDoc(doc(db, 'jobs', job.id), {
        featured: true,
        listingPlan: 'featured',
        featuredOrderId: payment.orderId.slice(0, 64),
        featuredReceiptToken: (payment.receiptToken || '').slice(0, 512),
        featuredUntil,
        updatedAt: serverTimestamp(),
      });
      setMyPostedJobs((prev) =>
        prev.map((j) =>
          j.id === job.id
            ? {
                ...j,
                featured: true,
                listingPlan: 'featured',
                featuredOrderId: payment.orderId,
                featuredReceiptToken: payment.receiptToken,
                featuredUntil,
              }
            : j,
        ),
      );
      setCommunityJobs((prev) =>
        prev.map((j) =>
          j.id === job.id
            ? {
                ...j,
                featured: true,
                listingPlan: 'featured',
                featuredOrderId: payment.orderId,
                featuredReceiptToken: payment.receiptToken,
                featuredUntil,
              }
            : j,
        ),
      );
      showToast('success', `"${job.title}" is now Featured across all devices through ${featuredUntil}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handlePublishJob = async (payload: NewJobPayload) => {
    if (!user) throw new Error('Sign in required to publish a job.');
    const jobId = generateFirestoreDocId('job');
    const path = `jobs/${jobId}`;
    const companyInitials = makeCompanyInitials(payload.company);
    const isFeatured = payload.listingPlan === 'featured';
    const todayIso = new Date().toISOString().slice(0, 10);
    const featuredUntil = isFeatured
      ? addDaysIso(todayIso, EMPLOYER_PRICING.featuredBoostDays)
      : '';
    const pendingBoostOrderId = isFeatured ? `INV-${jobId.slice(-10).toUpperCase()}` : '';

    try {
      await setDoc(doc(db, 'jobs', jobId), {
        ownerId: user.uid,
        title: payload.title,
        company: payload.company,
        department: payload.department,
        location: payload.location,
        country: payload.country,
        language: payload.language,
        skills: payload.skills,
        workMode: payload.workMode,
        employmentType: payload.employmentType,
        experienceLevel: payload.experienceLevel,
        salaryMin: payload.salaryMin,
        salaryMax: payload.salaryMax,
        currency: payload.currency,
        summary: payload.summary,
        description: payload.description,
        responsibilities: payload.responsibilities,
        qualifications: payload.qualifications,
        benefits: payload.benefits,
        status: 'open',
        companyInitials,
        applyUrl: payload.applyUrl,
        listingPlan: payload.listingPlan,
        featured: isFeatured,
        featuredOrderId: pendingBoostOrderId,
        featuredReceiptToken: '',
        featuredUntil,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const createdJob: JobListing = {
        id: jobId,
        source: 'community',
        ownerId: user.uid,
        title: payload.title,
        company: payload.company,
        companySlug: makeCompanySlug(payload.company),
        companyInitials,
        companyColor: pickCompanyColor(payload.company),
        department: payload.department,
        location: payload.location,
        country: payload.country,
        language: payload.language,
        skills: payload.skills,
        workMode: payload.workMode,
        employmentType: payload.employmentType,
        experienceLevel: payload.experienceLevel,
        salaryMin: payload.salaryMin,
        salaryMax: payload.salaryMax,
        currency: payload.currency,
        summary: payload.summary,
        description: payload.description,
        responsibilities: payload.responsibilities,
        qualifications: payload.qualifications,
        benefits: payload.benefits,
        status: 'open',
        applyUrl: payload.applyUrl,
        listingPlan: payload.listingPlan,
        featured: isFeatured,
        featuredOrderId: pendingBoostOrderId || undefined,
        featuredUntil: featuredUntil || undefined,
        postedAtMs: Date.now(),
        postedLabel: 'Just now',
      };

      setCommunityJobs((prev) => [createdJob, ...prev]);
      setMyPostedJobs((prev) => [createdJob, ...prev]);

      // Create corresponding itemized employer billing record for paid plans
      if (payload.listingPlan === 'featured' || payload.listingPlan === 'success') {
        await handleCreateCommission({
          itemType: payload.listingPlan,
          partyType: 'Employer',
          jobTitle:
            payload.listingPlan === 'featured'
              ? `Featured Boost: ${payload.title}`
              : payload.title,
          company: payload.company,
          annualSalary: payload.listingPlan === 'success' ? payload.salaryMax : 0,
          currency: payload.listingPlan === 'featured' ? 'EUR' : payload.currency,
          startDate: todayIso,
        });
      }

      setSelectedJobId(jobId);
      setActiveView('jobs');
      showToast(
        'success',
        payload.listingPlan === 'featured'
          ? `Published "${payload.title}" as Featured across devices (invoice added to Billing).`
          : payload.listingPlan === 'success'
            ? `Published "${payload.title}" with ${EMPLOYER_PRICING.successFeePercent}% success statement in Billing.`
            : `Published "${payload.title}" to the job board.`,
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleToggleJobStatus = async (job: JobListing) => {
    if (!user) return;
    const nextStatus: JobStatus = job.status === 'open' ? 'closed' : 'open';
    const path = `jobs/${job.id}`;
    try {
      await updateDoc(doc(db, 'jobs', job.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      setMyPostedJobs((prev) =>
        prev.map((j) => (j.id === job.id ? { ...j, status: nextStatus } : j)),
      );
      if (nextStatus === 'closed') {
        setCommunityJobs((prev) => prev.filter((j) => j.id !== job.id));
      } else {
        setCommunityJobs((prev) => [{ ...job, status: 'open' }, ...prev]);
      }
      showToast(
        'success',
        nextStatus === 'open' ? 'Listing reopened.' : 'Listing closed and hidden from search.',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleDeleteJob = async (jobId: string) => {
    if (!user) return;
    const path = `jobs/${jobId}`;
    try {
      await deleteDoc(doc(db, 'jobs', jobId));
      setMyPostedJobs((prev) => prev.filter((j) => j.id !== jobId));
      setCommunityJobs((prev) => prev.filter((j) => j.id !== jobId));
      showToast('success', 'Listing deleted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const handleOpenSavedJob = (jobId: string) => {
    setFilters(DEFAULT_FILTERS);
    setSelectedJobId(jobId);
    setActiveView('jobs');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenCompanyFromJob = (slug: string) => {
    setActiveView('companies');
    setSelectedCompanySlug(slug);
  };

  const handleRunAlert = (alert: JobAlertRecord) => {
    setFilters({
      ...DEFAULT_FILTERS,
      keyword: alert.keyword,
      country: alert.country,
      language: alert.language,
      department: alert.department as 'All' | Department,
      workMode: alert.workMode as 'All' | WorkMode,
      minSalary: alert.minSalary,
    });
    setActiveView('jobs');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSendAlertDigest = async (alert: JobAlertRecord) => {
    if (!user?.email) {
      showToast('error', 'No verified email address found for your account.');
      return;
    }
    const kw = alert.keyword.trim().toLowerCase();
    const matches = allOpenJobs.filter((job) => {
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
    });
    const lines =
      matches.length > 0
        ? [
            `We found ${matches.length} matching open ${matches.length === 1 ? 'job' : 'jobs'} for "${alert.name}":`,
            ...matches
              .slice(0, 8)
              .map(
                (j) =>
                  `${j.title} — ${j.company} (${j.country}, ${j.workMode}) · ${formatSalary(j.salaryMin, j.salaryMax, j.currency)}`,
              ),
          ]
        : [
            `No open jobs currently match "${alert.name}". We will keep monitoring new listings matching your saved criteria.`,
          ];
    const subject = `EURS Alert Digest: ${alert.name} (${matches.length} ${matches.length === 1 ? 'match' : 'matches'})`;
    const res = await dispatchEmailNotification({
      ownerUid: user.uid,
      type: 'job_alert',
      recipientEmail: user.email,
      subject,
      title: `Job alert digest: ${alert.name}`,
      lines,
      actionLabel: 'Browse Matches',
    });
    setNotifications((prev) => [
      {
        id: generateFirestoreDocId('ntf'),
        ownerId: user.uid,
        type: 'job_alert',
        recipientEmail: user.email || '',
        subject,
        bodyPreview: lines.join(' ').slice(0, 900),
        deliveryStatus: res.deliveryStatus,
        providerMessageId: res.providerMessageId,
        createdAtMs: Date.now(),
      },
      ...prev,
    ]);
    if (res.deliveryStatus === 'sent') {
      showToast('success', `Digest emailed to ${user.email}.`);
    } else if (res.deliveryStatus === 'queued_no_provider') {
      showToast('success', 'Digest logged — add RESEND_API_KEY or BREVO_API_KEY to deliver live emails.');
    } else {
      showToast('error', res.message || 'Could not send email digest.');
    }
  };

  const handleOpenLegal = useCallback((tab: LegalTab = 'privacy') => {
    setLegalInitialTab(tab);
    setActiveView('legal');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FB] text-[#111827]">
      <Header
        activeView={activeView}
        onNavigate={(view) => {
          if (view === 'applications') setWorkspaceInitialTab('applications');
          if (view === 'mobility') setMobilityInitialTab('living');
          setActiveView(view);
        }}
        user={user}
        authReady={authReady}
        onSignIn={handleSignIn}
        onOpenProfile={() => setProfileOpen(true)}
        savedCount={savedJobs.length}
        applicationCount={applications.length}
        strings={strings}
      />

      <main className="flex-1">
        {activeView === 'home' && (
          <HomeView
            jobs={allOpenJobs}
            totalOpenRoles={allOpenJobs.length}
            remoteCount={remoteCount}
            companyCount={uniqueCompanyCount}
            strings={strings}
            onSearchJobs={(keyword, location, preset) => {
              setFilters({
                ...DEFAULT_FILTERS,
                keyword,
                location,
                workMode: preset?.workMode || 'All',
                department: preset?.department || 'All',
              });
              setActiveView('jobs');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenJob={handleOpenSavedJob}
            onExploreCompanies={() => {
              setActiveView('companies');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenMobility={(tab) => {
              setMobilityInitialTab(tab);
              setActiveView('mobility');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenPostJob={() => {
              setActiveView('post');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenMatchLookup={handleOpenMatchLookup}
          />
        )}

        {activeView === 'jobs' && (
          <>
            <JobSearchHero
              keyword={filters.keyword}
              location={filters.location}
              onKeywordChange={(keyword) => setFilters((prev) => ({ ...prev, keyword }))}
              onLocationChange={(location) => setFilters((prev) => ({ ...prev, location }))}
              totalOpenRoles={allOpenJobs.length}
              remoteCount={remoteCount}
              companyCount={uniqueCompanyCount}
              onQuickRemote={() =>
                setFilters((prev) => ({
                  ...prev,
                  workMode: prev.workMode === 'Remote' ? 'All' : 'Remote',
                }))
              }
            />
            <JobBoardView
              jobs={filteredJobs}
              loading={jobsLoading}
              filters={filters}
              onFiltersChange={setFilters}
              onResetFilters={() => setFilters(DEFAULT_FILTERS)}
              selectedJobId={selectedJobId}
              onSelectJob={setSelectedJobId}
              savedJobIds={savedJobIds}
              appliedJobIds={appliedJobIds}
              onToggleSave={handleToggleSave}
              onOpenApply={(job) => setApplyingJob(job)}
              onOpenReport={(job) => setReportingJob(job)}
              onOpenCompany={handleOpenCompanyFromJob}
              onSaveAlert={handleSaveAlert}
              companiesBySlug={companiesBySlug}
              myPublicCv={myPublicCv}
              matchPass={matchPass}
              onOpenMatchLookup={handleOpenMatchLookup}
              onResetMatchPass={handleResetMatchPass}
            />
          </>
        )}

        {activeView === 'companies' && (
          <CompaniesView
            companies={CURATED_COMPANIES}
            jobs={allOpenJobs}
            candidates={publicCandidates}
            selectedCompanySlug={selectedCompanySlug}
            onSelectCompany={setSelectedCompanySlug}
            onViewJob={handleOpenSavedJob}
            onOpenCvBuilder={() => {
              setWorkspaceInitialTab('cv');
              setActiveView('applications');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeView === 'mobility' && (
          <MobilityView
            user={user}
            onSignIn={handleSignIn}
            initialTab={mobilityInitialTab}
            eventRegistrations={eventRegistrations}
            consultations={consultations}
            onToggleEventRsvp={handleToggleEventRsvp}
            onBookConsultation={handleBookConsultation}
            onExploreCountryJobs={(country) => {
              setFilters({ ...DEFAULT_FILTERS, country });
              setActiveView('jobs');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeView === 'applications' && (
          <ApplicationsView
            user={user}
            onSignIn={handleSignIn}
            initialTab={workspaceInitialTab}
            savedJobs={savedJobs}
            applications={applications}
            allOpenJobs={allOpenJobs}
            jobAlerts={jobAlerts}
            notifications={notifications}
            incomingApplicants={incomingApplicants}
            commissions={commissions}
            myPublicCv={myPublicCv}
            loading={workspaceLoading}
            onRemoveSaved={(jobId) => {
              const target = allOpenJobs.find((j) => j.id === jobId);
              if (target) {
                void handleToggleSave(target);
              } else if (user) {
                void deleteDoc(doc(db, 'users', user.uid, 'savedJobs', jobId))
                  .then(() => {
                    setSavedJobs((prev) => prev.filter((item) => item.jobId !== jobId));
                    showToast('success', 'Removed from saved jobs.');
                  })
                  .catch((err) =>
                    handleFirestoreError(
                      err,
                      OperationType.DELETE,
                      `users/${user.uid}/savedJobs/${jobId}`,
                    ),
                  );
              }
            }}
            onOpenSavedJob={handleOpenSavedJob}
            onUpdateApplication={handleUpdateApplication}
            onDeleteApplication={handleDeleteApplication}
            onSavePublicCv={handleSavePublicCv}
            onRunAlert={handleRunAlert}
            onSendAlertDigest={handleSendAlertDigest}
            onDeleteAlert={handleDeleteAlert}
            onUpdateIncomingApplicant={handleUpdateIncomingApplicant}
            onCreateCommission={handleCreateCommission}
            onUpdateCommissionStatus={handleUpdateCommissionStatus}
            onDeleteCommission={handleDeleteCommission}
            onBrowseJobs={() => setActiveView('jobs')}
            onOpenPostJob={() => setActiveView('post')}
          />
        )}

        {activeView === 'post' && (
          <PostJobView
            user={user}
            onSignIn={handleSignIn}
            myPostedJobs={myPostedJobs}
            onPublishJob={handlePublishJob}
            onBoostJob={handleBoostJob}
            onToggleJobStatus={handleToggleJobStatus}
            onDeleteJob={handleDeleteJob}
            onOpenInbox={() => {
              setWorkspaceInitialTab('inbox');
              setActiveView('applications');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeView === 'legal' && (
          <LegalView
            initialTab={legalInitialTab}
            onBack={() => {
              setActiveView('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}
      </main>

      <footer
        className={`${
          activeView === 'home' ? '' : 'mt-16 '
        }bg-white border-t border-[#E4E7EC]`}
      >
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#6B7280]">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5">
            <button
              type="button"
              onClick={() => {
                setActiveView('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="font-display font-semibold text-sm text-[#111827] hover:text-[#1D4ED8] transition-colors cursor-pointer"
            >
              EURS
            </button>
            <span aria-hidden="true">·</span>
            <span>{strings.footerTagline}</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5">
            <button
              type="button"
              onClick={() => setActiveView('jobs')}
              className="hover:text-[#111827] transition-colors cursor-pointer"
            >
              {strings.navJobs}
            </button>
            <button
              type="button"
              onClick={() => setActiveView('companies')}
              className="hover:text-[#111827] transition-colors cursor-pointer"
            >
              {strings.navCompanies}
            </button>
            <button
              type="button"
              onClick={() => setActiveView('mobility')}
              className="hover:text-[#111827] transition-colors cursor-pointer"
            >
              {strings.navMobility}
            </button>
            <button
              type="button"
              onClick={() => setActiveView('applications')}
              className="hover:text-[#111827] transition-colors cursor-pointer"
            >
              {strings.navApplications}
            </button>
            <button
              type="button"
              onClick={() => setActiveView('post')}
              className="hover:text-[#111827] transition-colors cursor-pointer"
            >
              {strings.navPostJob}
            </button>

            <button
              type="button"
              onClick={() => handleOpenLegal('privacy')}
              className="hover:text-[#111827] transition-colors cursor-pointer"
            >
              Privacy
            </button>
            <button
              type="button"
              onClick={() => handleOpenLegal('terms')}
              className="hover:text-[#111827] transition-colors cursor-pointer"
            >
              Terms
            </button>
            <button
              type="button"
              onClick={() => handleOpenLegal('refunds')}
              className="hover:text-[#111827] transition-colors cursor-pointer"
            >
              Refunds
            </button>
            <button
              type="button"
              onClick={() => handleOpenLegal('eu-compliance')}
              className="hover:text-[#111827] transition-colors cursor-pointer"
            >
              EU Rules
            </button>

            <label className="inline-flex items-center gap-1.5 text-[#4B5563]">
              <span className="sr-only">{strings.footerLanguage}</span>
              <select
                aria-label={strings.footerLanguage}
                value={locale}
                onChange={(e) => handleLocaleChange(e.target.value as SupportedLocale)}
                className="py-1 pl-2 pr-6 text-xs font-medium text-[#111827] bg-white border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8] cursor-pointer"
              >
                {LOCALE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.nativeLabel}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </footer>

      <ApplyModal
        job={applyingJob}
        user={user}
        profile={profile}
        onClose={() => setApplyingJob(null)}
        onSignIn={handleSignIn}
        onSubmitApplication={handleSubmitApplication}
      />

      <ReportJobModal
        job={reportingJob}
        user={user}
        onClose={() => setReportingJob(null)}
        onSignIn={handleSignIn}
        onSubmitReport={handleSubmitReport}
      />

      <ProfileModal
        open={profileOpen}
        user={user}
        profile={profile}
        locale={locale}
        onLocaleChange={handleLocaleChange}
        onClose={() => setProfileOpen(false)}
        onSaveProfile={handleSaveProfile}
        onSignOut={handleSignOut}
      />

      <MatchLookupModal
        open={matchLookupOpen}
        initialTier={matchLookupTier}
        jobs={allOpenJobs}
        myPublicCv={myPublicCv}
        matchPass={matchPass}
        isSignedIn={Boolean(user)}
        onClose={() => setMatchLookupOpen(false)}
        onUnlockPass={handleUnlockMatchPass}
        onOpenJob={handleOpenSavedJob}
        onOpenLegal={handleOpenLegal}
      />

      {/* Lightweight toast notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm bg-white border border-[#E4E7EC] rounded-lg px-4 py-3 shadow-lg flex items-center gap-2.5 text-sm"
        >
          {toast.tone === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-700 shrink-0" />
          )}
          <span className="text-[#111827]">{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="ml-1 text-[#6B7280] hover:text-[#111827] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <EursApp />
    </ErrorBoundary>
  );
}
