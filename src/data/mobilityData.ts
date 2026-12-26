export interface CountryLivingGuide {
  country: string;
  region: string;
  languages: string;
  currency: string;
  avgGrossSalaryAnnual: string;
  taxSummary: string;
  housingIndex: string;
  workPermitNote: string;
  healthcareNote: string;
  keyChecklist: string[];
}

export interface LabourMarketInsight {
  country: string;
  sector: string;
  demandLevel: 'Shortage' | 'High Demand' | 'Balanced' | 'Surplus';
  demandScore: number; // 0-100 visual bar length
  medianSalaryDisplay: string;
  openJobsIndex: string;
  topSkills: string[];
}

export interface MobilityFundingScheme {
  id: string;
  name: string;
  provider: string;
  targetGroup: string;
  maxSupport: string;
  covers: string[];
  eligibility: string;
  timeline: string;
}

export interface RecruitmentEvent {
  id: string;
  title: string;
  date: string;
  timeUtc: string;
  format: 'Online Fair' | 'On-site Fair' | 'Employer Briefing';
  location: string;
  focusSectors: string[];
  participatingEmployers: number;
  summary: string;
}

export interface MobilityAdviser {
  id: string;
  name: string;
  initials: string;
  country: string;
  city: string;
  languages: string[];
  specialties: string[];
  availability: string;
  bio: string;
}

export const LIVING_WORKING_GUIDES: CountryLivingGuide[] = [
  {
    country: 'Germany',
    region: 'Western Europe',
    languages: 'German (English common in tech & engineering)',
    currency: 'EUR',
    avgGrossSalaryAnnual: '€64,000',
    taxSummary: 'Progressive income tax (14%–45%) plus shared social security contributions (~20% employee share).',
    housingIndex: 'Moderate–High (Berlin/Munich higher; Leipzig/Hanover moderate)',
    workPermitNote: 'EU/EEA citizens work freely. Non-EU specialists qualify for the EU Blue Card or Opportunity Card.',
    healthcareNote: 'Mandatory statutory (GKV) or private health insurance covering dependents and primary care.',
    keyChecklist: [
      'Register your residential address (Anmeldung) within 14 days of arrival.',
      'Receive your tax identification number (Steuer-ID) by mail for payroll.',
      'Open a SEPA-compatible bank account and confirm health insurance enrollment.',
    ],
  },
  {
    country: 'Netherlands',
    region: 'Western Europe',
    languages: 'Dutch (very high English fluency in business)',
    currency: 'EUR',
    avgGrossSalaryAnnual: '€62,000',
    taxSummary: 'Two main income tax brackets; qualifying relocated hires may access the 30% ruling transition scheme.',
    housingIndex: 'High in Randstad (Amsterdam/Utrecht); tighter rental availability',
    workPermitNote: 'EU/EEA citizens need no permit. Recognized sponsors arrange Highly Skilled Migrant permits quickly.',
    healthcareNote: 'Mandatory basic health insurance (basisverzekering) arranged within 4 months of registration.',
    keyChecklist: [
      'Register with the local municipality (BRP) to receive your BSN citizen number.',
      'Activate DigiD for digital tax filings and government services.',
      'Secure housing documentation before registering long-term contracts.',
    ],
  },
  {
    country: 'France',
    region: 'Western Europe',
    languages: 'French (bilingual hubs in Paris, Lyon, Toulouse)',
    currency: 'EUR',
    avgGrossSalaryAnnual: '€54,000',
    taxSummary: 'At-source withholding tax calculated by household quotient; strong employer pension and transit contributions.',
    housingIndex: 'High in Paris; affordable in Lyon, Nantes, and Bordeaux',
    workPermitNote: 'EU/EEA free movement. Non-EU skilled hires use Passeport Talent multi-year permits.',
    healthcareNote: 'Universal Assurance Maladie (Carte Vitale) complemented by employer-subsidized mutuelle plans.',
    keyChecklist: [
      'Request your social security number through Ameli once employment begins.',
      'Prepare a guarantor dossier (or Visale guarantee) when applying for apartments.',
      'Open a local RIB bank account for salary, rent, and mutuelle reimbursements.',
    ],
  },
  {
    country: 'Spain',
    region: 'Southern Europe',
    languages: 'Spanish (English hubs in Madrid, Barcelona, Malaga)',
    currency: 'EUR',
    avgGrossSalaryAnnual: '€41,000',
    taxSummary: 'Progressive tax brackets; eligible incoming hires may opt into the special expat tax regime (Beckham Law).',
    housingIndex: 'Moderate overall; rising in Barcelona and central Madrid',
    workPermitNote: 'EU/EEA citizens register for NIE/green certificate. Non-EU options include Skilled Worker and Digital Nomad visas.',
    healthcareNote: 'Public SNS healthcare funded via social security, often paired with optional private plans.',
    keyChecklist: [
      'Book an appointment to obtain your NIE foreigner identity number.',
      'Register locally (empadronamiento) to unlock public healthcare and local services.',
      'Confirm social security registration number before your first payroll run.',
    ],
  },
  {
    country: 'Ireland',
    region: 'Northern Europe',
    languages: 'English (Irish recognized)',
    currency: 'EUR',
    avgGrossSalaryAnnual: '€68,000',
    taxSummary: 'PAYE system with 20% standard rate and 40% higher band plus USC and PRSI contributions.',
    housingIndex: 'Very High in Dublin; lower in Cork, Galway, and Limerick',
    workPermitNote: 'EU/EEA and UK citizens work without permits. Critical Skills Employment Permits serve non-EU talent.',
    healthcareNote: 'Public HSE network combined with widely offered employer private medical insurance.',
    keyChecklist: [
      'Apply for a Personal Public Service Number (PPSN) after accepting your job offer.',
      'Register your employment with Revenue myAccount to avoid emergency tax.',
      'Begin housing searches early, especially in the Dublin commuter belt.',
    ],
  },
  {
    country: 'Sweden',
    region: 'Nordic Region',
    languages: 'Swedish (English widely used across engineering & product)',
    currency: 'EUR',
    avgGrossSalaryAnnual: '€58,000',
    taxSummary: 'Municipal tax (~30–34%) plus national tax above threshold; generous parental leave and pension benefits.',
    housingIndex: 'Moderate–High in Stockholm/Gothenburg; second-hand market common initially',
    workPermitNote: 'EU/EEA free movement. Non-EU work permits require binding employer offer meeting salary thresholds.',
    healthcareNote: 'Comprehensive public healthcare accessed through your personal identity number.',
    keyChecklist: [
      'Register with Skatteverket to receive a personnummer and ID card.',
      'Set up BankID as soon as your local bank account is active.',
      'Verify collective bargaining (kollektivavtal) terms in your employment contract.',
    ],
  },
  {
    country: 'Switzerland',
    region: 'Central Europe',
    languages: 'German, French, Italian (English common in international hubs)',
    currency: 'CHF',
    avgGrossSalaryAnnual: 'CHF 118,000',
    taxSummary: 'Federal, cantonal, and municipal taxes vary sharply by canton; generally lower effective rates than EU neighbors.',
    housingIndex: 'Very High (Zurich/Geneva); balanced by strong real purchasing power',
    workPermitNote: 'EU/EFTA citizens obtain B or L permits smoothly with an employment contract.',
    healthcareNote: 'Mandatory private basic health insurance purchased individually within 3 months.',
    keyChecklist: [
      'Register at your local commune (Einwohnerkontrolle) before starting work.',
      'Compare cantonal tax and basic health insurance deductibles prior to choosing housing.',
      'Confirm Swiss three-pillar pension deductions on your offer breakdown.',
    ],
  },
  {
    country: 'Poland',
    region: 'Central Europe',
    languages: 'Polish (English standard in software & shared services)',
    currency: 'EUR',
    avgGrossSalaryAnnual: '€38,000',
    taxSummary: 'Progressive tax (12% / 32%) for standard contracts; alternative lump-sum structures exist for independent contractors.',
    housingIndex: 'Low–Moderate relative to Western Europe across Warsaw, Krakow, and Wroclaw',
    workPermitNote: 'EU/EEA citizens work freely. Streamlined work permits for neighboring and qualified international hires.',
    healthcareNote: 'Public NFZ coverage through ZUS contributions; private clinics commonly included in benefits.',
    keyChecklist: [
      'Obtain a PESEL identification number at the local municipal office.',
      'Confirm whether your contract follows UoP employment law or B2B contracting.',
      'Verify ZUS social insurance enrollment with your employer payroll team.',
    ],
  },
  {
    country: 'United Kingdom',
    region: 'Northern Europe',
    languages: 'English',
    currency: 'GBP',
    avgGrossSalaryAnnual: '£64,000',
    taxSummary: 'PAYE progressive income tax (0% personal allowance, 20%, 40%, 45%) plus National Insurance.',
    housingIndex: 'Very High in London; moderate in Manchester, Bristol, and Edinburgh',
    workPermitNote: 'UK/Irish citizens work freely. International candidates typically use Skilled Worker sponsorship.',
    healthcareNote: 'Universal NHS public healthcare; many employers add optional private coverage.',
    keyChecklist: [
      'Apply for a National Insurance number once eligible to work.',
      'Prepare Right-to-Work digital share code for onboarding verification.',
      'Register with a local GP surgery after moving into your residential address.',
    ],
  },
  {
    country: 'Canada',
    region: 'North America',
    languages: 'English & French (bilingual opportunities in Quebec/Ottawa)',
    currency: 'CAD',
    avgGrossSalaryAnnual: 'CA$108,000',
    taxSummary: 'Combined federal and provincial progressive taxes; RRSP retirement matching widely offered.',
    housingIndex: 'High in Toronto/Vancouver; moderate in Montreal, Ottawa, and Calgary',
    workPermitNote: 'Citizens and permanent residents work freely. Employers support Global Talent Stream or LMIA permits.',
    healthcareNote: 'Provincial public health plans paired with extended employer dental, vision, and drug coverage.',
    keyChecklist: [
      'Apply for a Social Insurance Number (SIN) upon arrival or permit approval.',
      'Enroll in provincial health coverage (waiting periods vary by province).',
      'Open a newcomer banking account to build local credit history early.',
    ],
  },
];

export const LABOUR_MARKET_INSIGHTS: LabourMarketInsight[] = [
  {
    country: 'Germany',
    sector: 'Software & Embedded Engineering',
    demandLevel: 'Shortage',
    demandScore: 92,
    medianSalaryDisplay: '€78,000',
    openJobsIndex: 'Very High',
    topSkills: ['Rust', 'TypeScript', 'Kubernetes', 'Automotive C'],
  },
  {
    country: 'Netherlands',
    sector: 'Cloud Security & Platform Data',
    demandLevel: 'Shortage',
    demandScore: 88,
    medianSalaryDisplay: '€82,000',
    openJobsIndex: 'High',
    topSkills: ['Go', 'AWS IAM', 'PostgreSQL', 'Terraform'],
  },
  {
    country: 'Switzerland',
    sector: 'Quantitative Data & Fintech',
    demandLevel: 'High Demand',
    demandScore: 84,
    medianSalaryDisplay: 'CHF 132,000',
    openJobsIndex: 'High',
    topSkills: ['Python', 'SQL', 'Risk Modeling', 'Java'],
  },
  {
    country: 'Ireland',
    sector: 'Product Design & Enterprise SaaS',
    demandLevel: 'High Demand',
    demandScore: 79,
    medianSalaryDisplay: '€76,000',
    openJobsIndex: 'High',
    topSkills: ['Figma', 'Design Systems', 'React', 'Research'],
  },
  {
    country: 'Sweden',
    sector: 'Climate Tech & Energy Forecasting',
    demandLevel: 'Shortage',
    demandScore: 86,
    medianSalaryDisplay: '€72,000',
    openJobsIndex: 'Growing',
    topSkills: ['Python', 'Time-Series', 'Embedded Linux', 'Grid APIs'],
  },
  {
    country: 'Poland',
    sector: 'Backend & Analytics Engineering',
    demandLevel: 'High Demand',
    demandScore: 81,
    medianSalaryDisplay: '€52,000',
    openJobsIndex: 'High',
    topSkills: ['dbt', 'Snowflake', 'Python', 'Go'],
  },
  {
    country: 'France',
    sector: 'Product Management & Operations',
    demandLevel: 'Balanced',
    demandScore: 62,
    medianSalaryDisplay: '€64,000',
    openJobsIndex: 'Steady',
    topSkills: ['SQL', 'Supply Chain', 'Roadmapping', 'French/English'],
  },
  {
    country: 'Spain',
    sector: 'Marketing & Regional Sales',
    demandLevel: 'Surplus',
    demandScore: 44,
    medianSalaryDisplay: '€44,000',
    openJobsIndex: 'Competitive',
    topSkills: ['B2B Positioning', 'CRM', 'Spanish/English', 'Analytics'],
  },
];

export const MOBILITY_FUNDING_SCHEMES: MobilityFundingScheme[] = [
  {
    id: 'tms-relocation-grant',
    name: 'EURS Relocation Starter Grant',
    provider: 'EURS Mobility Fund',
    targetGroup: 'Candidates moving across borders for verified full-time jobs',
    maxSupport: 'Up to €1,800',
    covers: ['One-way interview travel', 'Initial moving expenses', 'Settling-in allowance'],
    eligibility: 'Signed contract of 6+ months in a different country with verified EURS listing.',
    timeline: 'Apply before your start date; reimbursement processed within 30 days.',
  },
  {
    id: 'language-bridge-grant',
    name: 'Cross-Border Language Stipend',
    provider: 'Partner Language Institutes',
    targetGroup: 'Newly placed hires relocating to non-native language markets',
    maxSupport: 'Up to €1,200',
    covers: ['Intensive workplace language course', 'Certification exam fees'],
    eligibility: 'Confirmed job placement through EURS or registered mobility partner.',
    timeline: 'Redeemable within the first 6 months of employment.',
  },
  {
    id: 'credential-recognition',
    name: 'Qualification Recognition Support',
    provider: 'Regional Mobility Network',
    targetGroup: 'Regulated healthcare, engineering, and finance specialists',
    maxSupport: 'Up to €650',
    covers: ['Certified diploma translations', 'Licensing board filing fees'],
    eligibility: 'Applicants pursuing cross-border recognition in an active shortage sector.',
    timeline: 'Submit receipts once verification filing is accepted.',
  },
  {
    id: 'sme-onboarding-support',
    name: 'SME International Hiring Credit',
    provider: 'EURS Employer Partner Program',
    targetGroup: 'Companies under 250 employees hiring cross-border talent',
    maxSupport: '€1,000 fee offset',
    covers: ['Onboarding mentorship', 'Relocation checklist coordination'],
    eligibility: 'Applies toward the 12% employer success commission on qualifying cross-border hires.',
    timeline: 'Automatically applied at 90-day placement confirmation.',
  },
];

export const RECRUITMENT_EVENTS: RecruitmentEvent[] = [
  {
    id: 'evt-berlin-tech-2027',
    title: 'European Engineering & Systems Hiring Fair',
    date: 'Jan 21, 2027',
    timeUtc: '10:00 – 16:00 CET',
    format: 'Online Fair',
    location: 'Virtual Auditorium (EU / UK)',
    focusSectors: ['Engineering', 'Data', 'Cloud Security'],
    participatingEmployers: 38,
    summary:
      'Live video interviews, transparent salary band briefings, and relocation Q&A sessions with hiring managers from Germany, Netherlands, and Sweden.',
  },
  {
    id: 'evt-amsterdam-design-2027',
    title: 'Product & Design Mobility Day',
    date: 'Feb 4, 2027',
    timeUtc: '09:30 – 15:30 CET',
    format: 'On-site Fair',
    location: 'Amsterdam · Beurs van Berlage',
    focusSectors: ['Design', 'Product', 'Marketing'],
    participatingEmployers: 24,
    summary:
      'Meet European product studios in person for portfolio reviews, hybrid job discussions, and Netherlands 30% ruling guidance.',
  },
  {
    id: 'evt-zurich-finance-2027',
    title: 'Fintech & Quantitative Careers Briefing',
    date: 'Feb 18, 2027',
    timeUtc: '14:00 – 17:30 CET',
    format: 'Employer Briefing',
    location: 'Virtual Live Session',
    focusSectors: ['Finance', 'Data', 'Engineering'],
    participatingEmployers: 19,
    summary:
      'Direct panels covering CHF compensation benchmarks, permit timelines, and technical assessment expectations across Zurich and Geneva.',
  },
  {
    id: 'evt-dublin-remote-2027',
    title: 'Cross-Border Remote & Hybrid Open House',
    date: 'Mar 5, 2027',
    timeUtc: '11:00 – 16:00 GMT',
    format: 'Online Fair',
    location: 'Virtual (Europe & North America)',
    focusSectors: ['Engineering', 'Operations', 'Sales'],
    participatingEmployers: 31,
    summary:
      'Connect with distributed companies hiring across EU, UK, and North American time zones with upfront pay ranges and verified contracts.',
  },
];

export const MOBILITY_ADVISERS: MobilityAdviser[] = [
  {
    id: 'adv-elena-richter',
    name: 'Elena Richter',
    initials: 'ER',
    country: 'Germany',
    city: 'Berlin',
    languages: ['German', 'English'],
    specialties: ['EU Blue Card', 'Engineering Relocation', 'Salary Negotiation'],
    availability: 'Mon – Thu',
    bio: 'Advises software and industrial engineers moving to Germany on registration, health coverage, and fair contract terms.',
  },
  {
    id: 'adv-sander-visser',
    name: 'Sander Visser',
    initials: 'SV',
    country: 'Netherlands',
    city: 'Amsterdam',
    languages: ['Dutch', 'English', 'German'],
    specialties: ['30% Ruling', 'Highly Skilled Permits', 'Housing Prep'],
    availability: 'Tue – Fri',
    bio: 'Helps international candidates and SME employers navigate Dutch relocation timelines and tax transition rules.',
  },
  {
    id: 'adv-claire-dupont',
    name: 'Claire Dupont',
    initials: 'CD',
    country: 'France',
    city: 'Lyon',
    languages: ['French', 'English', 'Spanish'],
    specialties: ['Passeport Talent', 'CV Localization', 'Employer Matching'],
    availability: 'Mon – Wed',
    bio: 'Supports bilingual candidates transitioning into French product, operations, and renewable energy jobs.',
  },
  {
    id: 'adv-nina-lindholm',
    name: 'Nina Lindholm',
    initials: 'NL',
    country: 'Sweden',
    city: 'Stockholm',
    languages: ['Swedish', 'English'],
    specialties: ['Nordic Relocation', 'Collective Agreements', 'Mobility Funding'],
    availability: 'Wed – Fri',
    bio: 'Guides candidates moving to Nordic hubs with personnummer setup, family benefits, and relocation grant applications.',
  },
  {
    id: 'adv-david-oconnor',
    name: 'David O’Connor',
    initials: 'DO',
    country: 'Ireland',
    city: 'Dublin',
    languages: ['English'],
    specialties: ['Critical Skills Permit', 'Tech Hiring', 'Cross-Border Remote'],
    availability: 'Mon – Thu',
    bio: 'Connects international applicants and Irish employers on compliant cross-border hiring and commission protection.',
  },
  {
    id: 'adv-marta-nowak',
    name: 'Marta Nowak',
    initials: 'MN',
    country: 'Poland',
    city: 'Warsaw',
    languages: ['Polish', 'English', 'German'],
    specialties: ['Central Europe Hubs', 'Contract Types', 'Diploma Recognition'],
    availability: 'Tue – Thu',
    bio: 'Assists specialists comparing employment vs. B2B contract packages across Poland and neighboring EU markets.',
  },
];

export interface MobilityPartnerService {
  id: string;
  name: string;
  category: 'Visa & Immigration' | 'Relocation & Housing' | 'Language Training' | 'Expat Banking & Insurance';
  coverage: string;
  feeModel: string;
  typicalCost: string;
  summary: string;
}

export const MOBILITY_PARTNERS: MobilityPartnerService[] = [
  {
    id: 'prt-eu-visa-desk',
    name: 'Continental Work Permits',
    category: 'Visa & Immigration',
    coverage: 'Germany, Netherlands, France, Spain, Ireland',
    feeModel: 'Employer-paid flat fee · Partner directory listing',
    typicalCost: 'From €950 / case',
    summary:
      'End-to-end EU Blue Card, Highly Skilled Migrant, and Passeport Talent filing coordinated directly with HR teams.',
  },
  {
    id: 'prt-harbor-relocate',
    name: 'Nordic & DACH Settling Desk',
    category: 'Relocation & Housing',
    coverage: 'Berlin, Munich, Amsterdam, Stockholm, Zurich',
    feeModel: 'Referral partner fee on completed relocation',
    typicalCost: 'From €1,200 / move',
    summary:
      'Short-term housing searches, municipal registration accompaniment (Anmeldung / BSN), and school placement support.',
  },
  {
    id: 'prt-lingua-work',
    name: 'LinguaWork Europe',
    category: 'Language Training',
    coverage: 'German, Dutch, French, Spanish, Swedish',
    feeModel: 'Sponsored partner course · Stipend eligible',
    typicalCost: 'From €490 / cohort',
    summary:
      'Live workplace language tracks built for software, product, and healthcare hires relocating across borders.',
  },
  {
    id: 'prt-crossborder-care',
    name: 'EuroShield Health & Banking',
    category: 'Expat Banking & Insurance',
    coverage: 'EU/EEA, Switzerland, UK',
    feeModel: 'Affiliate referral commission at enrollment',
    typicalCost: 'Free comparison for candidates',
    summary:
      'Guided setup for statutory/private health coverage, SEPA salary accounts, and multi-currency FX transfers.',
  },
];

export const EMPLOYER_PRICING = {
  featuredBoostEur: 199,
  featuredBoostDays: 30,
  recruiterSuiteMonthlyEur: 149,
  successFeePercent: 12,
  agencyBenchmarkPercent: 22,
  guaranteeDays: 90,
} as const;

export const CANDIDATE_MATCH_PRICING = {
  freePreviewJobs: 3,
  singleScanUsd: 1,
  monthlyPassUsd: 5,
  monthlyPassDays: 30,
} as const;

