import type { SupportedLocale } from './types';

export interface LocaleOption {
  code: SupportedLocale;
  label: string;
  nativeLabel: string;
}

export const LOCALE_OPTIONS: LocaleOption[] = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'fr', label: 'French', nativeLabel: 'Français' },
  { code: 'de', label: 'German', nativeLabel: 'Deutsch' },
  { code: 'es', label: 'Spanish', nativeLabel: 'Español' },
  { code: 'nl', label: 'Dutch', nativeLabel: 'Nederlands' },
];

export interface TranslationStrings {
  navJobs: string;
  navCompanies: string;
  navMobility: string;
  navApplications: string;
  navPostJob: string;
  signIn: string;
  homeEyebrow: string;
  homeTitle: string;
  homeSubtitle: string;
  searchPlaceholder: string;
  locationPlaceholder: string;
  searchJobsBtn: string;
  browseAllJobs: string;
  postJobBtn: string;
  mobilityHeading: string;
  mobilitySubheading: string;
  footerTagline: string;
  footerLanguage: string;
  footerPrivacyNote: string;
}

export const TRANSLATIONS: Record<SupportedLocale, TranslationStrings> = {
  en: {
    navJobs: 'Jobs',
    navCompanies: 'Companies',
    navMobility: 'Mobility',
    navApplications: 'Applications',
    navPostJob: 'Post a Job',
    signIn: 'Sign In',
    homeEyebrow: 'Smart Job Matching · Verified Salaries · Mobility Hub',
    homeTitle: 'Discover verified jobs matched to your strengths.',
    homeSubtitle:
      'Explore open jobs with transparent pay ranges, then activate Smart Job Match to scan every opportunity against your skills, rank your top fits, and unlock the full hiring network.',
    searchPlaceholder: 'Search job title, skill, or company',
    locationPlaceholder: 'City, country, or Remote',
    searchJobsBtn: 'Search Jobs',
    browseAllJobs: 'Browse all jobs',
    postJobBtn: 'Post a job',
    mobilityHeading: 'Cross-border mobility built in',
    mobilitySubheading:
      'Explore country living guides, shortage wages, relocation grants, recruitment events, and vetted mobility partners alongside open jobs.',
    footerTagline: 'EURS · Smart job matching · Transparent salaries & mobility hub.',
    footerLanguage: 'Language',
    footerPrivacyNote: 'Saved jobs, CVs, alerts, and billing records sync to your private account.',
  },
  fr: {
    navJobs: 'Emplois',
    navCompanies: 'Entreprises',
    navMobility: 'Mobilité',
    navApplications: 'Candidatures',
    navPostJob: 'Publier',
    signIn: 'Connexion',
    homeEyebrow: 'Matching intelligent · Salaires vérifiés · Mobilité',
    homeTitle: 'Découvrez les emplois adaptés à votre profil.',
    homeSubtitle:
      'Explorez des offres avec salaires transparents, puis activez le Matching Intelligent pour analyser tout le catalogue, classer vos meilleurs choix et débloquer l’ensemble des opportunités.',
    searchPlaceholder: 'Titre du poste, compétence ou entreprise',
    locationPlaceholder: 'Ville, pays ou Télétravail',
    searchJobsBtn: 'Rechercher',
    browseAllJobs: 'Voir les emplois',
    postJobBtn: 'Publier un emploi',
    mobilityHeading: 'Mobilité transfrontalière intégrée',
    mobilitySubheading:
      'Guides de vie et de travail, tensions du marché, aides à la mobilité, salons de recrutement et partenaires vérifiés.',
    footerTagline: 'EURS · Matching intelligent · Salaires transparents & mobilité.',
    footerLanguage: 'Langue',
    footerPrivacyNote: 'Vos emplois enregistrés, CV, alertes et factures restent privés.',
  },
  de: {
    navJobs: 'Jobs',
    navCompanies: 'Unternehmen',
    navMobility: 'Mobilität',
    navApplications: 'Bewerbungen',
    navPostJob: 'Job inserieren',
    signIn: 'Anmelden',
    homeEyebrow: 'Intelligentes Job-Matching · Geprüfte Gehälter · Mobilität',
    homeTitle: 'Entdecken Sie Jobs, die wirklich zu Ihren Stärken passen.',
    homeSubtitle:
      'Durchsuchen Sie offene Jobs mit klaren Gehaltsrahmen und starten Sie den Smart Match Scan, um alle Angebote nach Ihren Fähigkeiten zu sortieren und vollständig freizuschalten.',
    searchPlaceholder: 'Jobtitel, Skill oder Unternehmen',
    locationPlaceholder: 'Stadt, Land oder Remote',
    searchJobsBtn: 'Jobs suchen',
    browseAllJobs: 'Alle Jobs ansehen',
    postJobBtn: 'Job veröffentlichen',
    mobilityHeading: 'Grenzüberschreitende Mobilität inklusive',
    mobilitySubheading:
      'Länderleitfäden, Gehalts- und Engpassdaten, Förderprogramme, Recruiting-Events und geprüfte Mobilitätspartner.',
    footerTagline: 'EURS · Intelligentes Job-Matching · Transparente Gehälter & Mobilität.',
    footerLanguage: 'Sprache',
    footerPrivacyNote: 'Gespeicherte Jobs, Lebensläufe, Alerts und Abrechnungen bleiben privat.',
  },
  es: {
    navJobs: 'Empleos',
    navCompanies: 'Empresas',
    navMobility: 'Movilidad',
    navApplications: 'Solicitudes',
    navPostJob: 'Publicar',
    signIn: 'Entrar',
    homeEyebrow: 'Búsqueda inteligente · Salarios verificados · Movilidad',
    homeTitle: 'Descubre empleos alineados con tu talento.',
    homeSubtitle:
      'Explora ofertas con rangos salariales transparentes y activa el Escaneo Inteligente para evaluar cada oportunidad según tus habilidades y desbloquear todo el catálogo.',
    searchPlaceholder: 'Título, habilidad o empresa',
    locationPlaceholder: 'Ciudad, país o Remoto',
    searchJobsBtn: 'Buscar empleos',
    browseAllJobs: 'Ver empleos',
    postJobBtn: 'Publicar empleo',
    mobilityHeading: 'Movilidad internacional integrada',
    mobilitySubheading:
      'Guías de vida y trabajo, análisis del mercado laboral, ayudas a la movilidad, ferias de empleo y socios verificados.',
    footerTagline: 'EURS · Búsqueda inteligente · Salarios transparentes y movilidad.',
    footerLanguage: 'Idioma',
    footerPrivacyNote: 'Tus empleos guardados, CV, alertas y facturación se guardan en privado.',
  },
  nl: {
    navJobs: 'Banen',
    navCompanies: 'Bedrijven',
    navMobility: 'Mobiliteit',
    navApplications: 'Sollicitaties',
    navPostJob: 'Vacature plaatsen',
    signIn: 'Inloggen',
    homeEyebrow: 'Slim matchen · Geverifieerde salarissen · Mobiliteit',
    homeTitle: 'Ontdek vacatures die echt bij jouw talent passen.',
    homeSubtitle:
      'Bekijk open banen met duidelijke salarisbanden en activeer Slimme Match Scan om elke kans op jouw vaardigheden te scoren en het volledige netwerk te ontgrendelen.',
    searchPlaceholder: 'Functietitel, vaardigheid of bedrijf',
    locationPlaceholder: 'Stad, land of Remote',
    searchJobsBtn: 'Zoek banen',
    browseAllJobs: 'Alle banen',
    postJobBtn: 'Baan plaatsen',
    mobilityHeading: 'Grensoverschrijdende mobiliteit inbegrepen',
    mobilitySubheading:
      'Landengidsen, tekortberoepen, verhuisvergoedingen, banenbeurzen en erkende mobiliteitspartners.',
    footerTagline: 'EURS · Slim matchen · Transparante salarissen & mobiliteit.',
    footerLanguage: 'Taal',
    footerPrivacyNote: 'Opgeslagen banen, cv’s, meldingen en facturen blijven privé.',
  },
};

export const LOCALE_STORAGE_KEY = 'eurs_locale';

export function getInitialLocale(): SupportedLocale {
  try {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY) as SupportedLocale | null;
    if (saved && saved in TRANSLATIONS) return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'en';
}
