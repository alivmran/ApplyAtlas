import type { ChecklistItem, EligibilityRules, OpportunityTrack, RealismBadge } from '@applyatlas/shared';

export interface CuratedJobRecord {
  id: string;
  sourceUrl: string | null;
  ingestionMethod: 'FEED';
  title: string;
  company: string;
  city: string;
  workMode: string;
  stack: string[];
  recruiterEmail: string | null;
  realismBadge: RealismBadge;
  realismReason: string;
  rawJD: string;
  isCurated: true;
  postedAt: string;
  createdAt: string;
}

export interface CuratedOpportunityRecord {
  id: string;
  slug: string;
  title: string;
  country: string;
  region: string;
  trackType: OpportunityTrack;
  summary: string;
  deadline: string | null;
  deadlineLabel: string;
  officialSourceUrl: string;
  lastVerifiedAt: string;
  eligibilityRules: EligibilityRules;
  checklistItems: ChecklistItem[];
}

const daysAgoIso = (days: number) =>
  new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

export const DEV_CURATED_JOBS: CuratedJobRecord[] = [
  {
    id: 'curated-job-1',
    sourceUrl: null,
    ingestionMethod: 'FEED',
    title: 'Associate Full-Stack Software Engineer (MERN / TypeScript)',
    company: 'Devsinc',
    city: 'Lahore',
    workMode: 'On-site',
    stack: ['TypeScript', 'React', 'Node.js', 'Express', 'MongoDB', 'PostgreSQL', 'MERN'],
    recruiterEmail: 'careers@devsinc.example.pk',
    realismBadge: 'LOCAL_PK',
    realismReason: 'Pakistan-based engineering team located in Lahore (Gulberg III).',
    rawJD:
      'Devsinc is hiring an Associate Software Engineer in Lahore to build modern SaaS web applications with React, TypeScript, Node.js, Express, and PostgreSQL/MongoDB. BS CS/SE (0-2 years experience).',
    isCurated: true,
    postedAt: daysAgoIso(1),
    createdAt: daysAgoIso(1),
  },
  {
    id: 'curated-job-2',
    sourceUrl: null,
    ingestionMethod: 'FEED',
    title: 'Junior Backend Engineer (Node.js / PostgreSQL)',
    company: 'Systems Limited',
    city: 'Karachi',
    workMode: 'Hybrid',
    stack: ['Node.js', 'TypeScript', 'PostgreSQL', 'Redis', 'Docker', 'Backend'],
    recruiterEmail: 'talent@systemsltd.example.pk',
    realismBadge: 'LOCAL_PK',
    realismReason: 'Hybrid engineering position based in Karachi, Pakistan.',
    rawJD:
      'Systems Limited seeks a Junior Backend Engineer (Karachi, Hybrid) to design scalable REST APIs in Node.js, TypeScript, PostgreSQL, and Redis.',
    isCurated: true,
    postedAt: daysAgoIso(2),
    createdAt: daysAgoIso(2),
  },
  {
    id: 'curated-job-3',
    sourceUrl: null,
    ingestionMethod: 'FEED',
    title: 'QA / SQA Automation Engineer (Playwright & API Testing)',
    company: '10Pearls',
    city: 'Islamabad',
    workMode: 'Hybrid',
    stack: ['QA/SQA', 'Playwright', 'TypeScript', 'REST APIs'],
    recruiterEmail: 'hiring.isb@10pearls.example.pk',
    realismBadge: 'LOCAL_PK',
    realismReason: 'Islamabad engineering center role with hybrid flexibility.',
    rawJD:
      '10Pearls Islamabad is looking for an Associate SQA Automation Engineer building end-to-end Playwright suites and API contract tests.',
    isCurated: true,
    postedAt: daysAgoIso(3),
    createdAt: daysAgoIso(3),
  },
  {
    id: 'curated-job-4',
    sourceUrl: null,
    ingestionMethod: 'FEED',
    title: 'Flutter Mobile App Developer',
    company: 'SadaPay',
    city: 'Islamabad',
    workMode: 'Hybrid',
    stack: ['Flutter', 'Dart', 'REST APIs', 'Git'],
    recruiterEmail: 'jobs@sadapay.example.pk',
    realismBadge: 'LOCAL_PK',
    realismReason: 'Pakistan-based fintech product team in Islamabad.',
    rawJD:
      'Join our consumer mobile squad in Islamabad to craft fast, accessible fintech experiences in Flutter and Dart with clean architecture.',
    isCurated: true,
    postedAt: daysAgoIso(2),
    createdAt: daysAgoIso(2),
  },
  {
    id: 'curated-job-5',
    sourceUrl: null,
    ingestionMethod: 'FEED',
    title: 'Python Backend & AI Integration Engineer',
    company: 'Arbisoft',
    city: 'Lahore',
    workMode: 'Hybrid',
    stack: ['Python', 'FastAPI', 'Django', 'PostgreSQL', 'Docker', 'Backend'],
    recruiterEmail: 'careers@arbisoft.example.pk',
    realismBadge: 'LOCAL_PK',
    realismReason: 'Lahore headquarters role with hybrid option across Pakistan.',
    rawJD:
      'Arbisoft is hiring a Python Software Engineer to build ed-tech backends in FastAPI, Django, and PostgreSQL with Docker.',
    isCurated: true,
    postedAt: daysAgoIso(4),
    createdAt: daysAgoIso(4),
  },
  {
    id: 'curated-job-6',
    sourceUrl: null,
    ingestionMethod: 'FEED',
    title: 'Junior Full-Stack Engineer (Remote Worldwide)',
    company: 'PostHog (Partner Studio)',
    city: 'Remote',
    workMode: 'Remote',
    stack: ['TypeScript', 'React', 'Next.js', 'Node.js', 'PostgreSQL', 'MERN'],
    recruiterEmail: 'engineering@partnerstudio.example.com',
    realismBadge: 'REMOTE_GLOBAL',
    realismReason: 'Explicitly open to worldwide remote engineers with async collaboration.',
    rawJD:
      'Distributed product engineering studio hiring a Junior Full-Stack Engineer open to worldwide remote applicants. Ship Next.js, TypeScript, React, and PostgreSQL features.',
    isCurated: true,
    postedAt: daysAgoIso(1),
    createdAt: daysAgoIso(1),
  },
  {
    id: 'curated-job-7',
    sourceUrl: null,
    ingestionMethod: 'FEED',
    title: 'Software Engineer — Backend (Visa Sponsorship & Relocation to Berlin)',
    company: 'NordicPay GmbH',
    city: 'Berlin, Germany',
    workMode: 'Hybrid',
    stack: ['TypeScript', 'Node.js', 'PostgreSQL', 'Docker', 'Kubernetes', 'Backend'],
    recruiterEmail: 'relocation-hiring@nordicpay.example.de',
    realismBadge: 'SPONSOR_FRIENDLY',
    realismReason: 'Mentions EU Blue Card visa sponsorship and relocation assistance to Berlin.',
    rawJD:
      'NordicPay GmbH in Berlin offers full EU Blue Card visa sponsorship and relocation support for international candidates. 2+ years backend TypeScript/Node.js, PostgreSQL, Docker, Kubernetes.',
    isCurated: true,
    postedAt: daysAgoIso(3),
    createdAt: daysAgoIso(3),
  },
  {
    id: 'curated-job-8',
    sourceUrl: null,
    ingestionMethod: 'FEED',
    title: 'Graduate Software Engineer — Cloud Platform (UK Work Auth Required)',
    company: 'Thames Digital Labs',
    city: 'London, UK',
    workMode: 'Hybrid',
    stack: ['Python', 'TypeScript', 'React', 'AWS', 'Backend'],
    recruiterEmail: null,
    realismBadge: 'WORK_PERMIT_REQUIRED',
    realismReason: 'Explicitly requires existing right to work in the UK without sponsorship.',
    rawJD:
      'Graduate Software Engineer in London building internal developer portals. Must hold existing right to work in the United Kingdom without sponsorship.',
    isCurated: true,
    postedAt: daysAgoIso(5),
    createdAt: daysAgoIso(5),
  },
  {
    id: 'curated-job-9',
    sourceUrl: null,
    ingestionMethod: 'FEED',
    title: 'MERN Stack Developer — SaaS Product Team',
    company: 'Folio3',
    city: 'Karachi',
    workMode: 'Remote',
    stack: ['MERN', 'React', 'Node.js', 'Express', 'MongoDB', 'TypeScript'],
    recruiterEmail: 'careers@folio3.example.pk',
    realismBadge: 'LOCAL_PK',
    realismReason: 'Remote within Pakistan for Karachi-headquartered software house.',
    rawJD:
      'Folio3 is hiring a MERN Stack Developer (Remote within Pakistan) building B2B SaaS dashboards with React, Node.js, Express, and MongoDB.',
    isCurated: true,
    postedAt: daysAgoIso(1),
    createdAt: daysAgoIso(1),
  },
];

export const DEV_CURATED_OPPORTUNITIES: CuratedOpportunityRecord[] = [
  {
    id: 'opp-germany-msc',
    slug: 'germany-public-msc-computer-science',
    title: 'Germany Public University MSc in Computer Science / Software Engineering',
    country: 'Germany',
    region: 'Europe',
    trackType: 'STUDY',
    summary:
      'Tuition-free English-taught Master’s degrees at German public universities (TUM, RWTH Aachen, Saarland, TU Berlin, FAU) with an 18-month post-study job seeker visa.',
    deadline: '2027-05-31T23:59:00.000Z',
    deadlineLabel: 'Winter Intake: March 15 – May 31 (varies by university & uni-assist)',
    officialSourceUrl: 'https://www.daad.de/en/studying-in-germany/universities/all-degree-programmes/',
    lastVerifiedAt: new Date().toISOString(),
    eligibilityRules: {
      minCgpa: 2.8,
      minYearsExperience: 0,
      requiredLanguageTests: ['IELTS', 'TOEFL'],
      minIeltsScore: 6.5,
      requiresDegreeAttestation: true,
      estimatedBlockedAccountOrFundsUsd: 12900,
      fundingCoverage:
        'Zero/low tuition (€150–€350 semester fee); student covers living costs via blocked account (~€11,904/yr).',
      keyNotes: [
        'Book German Embassy Islamabad / Karachi Consulate appointment waitlist early.',
        'HEC attestation of BS degree & transcript + MOFA attestation required prior to visa.',
        'Graduates receive an 18-month Job Seeker residence permit to transition to an EU Blue Card.',
      ],
    },
    checklistItems: [
      {
        id: 'de-msc-hec',
        title: 'HEC & MOFA Degree + Transcript Attestation',
        category: 'ATTESTATION',
        estimatedCostUsd: 45,
        notes: 'Apply via HEC e-portal early; verify IBCC equivalence if requested.',
        required: true,
      },
      {
        id: 'de-msc-ielts',
        title: 'IELTS Academic 6.5+ (or TOEFL iBT 88+)',
        category: 'LANGUAGE',
        estimatedCostUsd: 240,
        notes: 'Official English test keeps all German public universities open.',
        required: true,
      },
      {
        id: 'de-msc-uniassist',
        title: 'Shortlist 5–7 Universities & Submit uni-assist / VPD Applications',
        category: 'APPLICATION',
        estimatedCostUsd: 180,
        notes: '€75 for first uni-assist application, €30 for each additional.',
        required: true,
      },
      {
        id: 'de-msc-blocked',
        title: 'Open German Blocked Account (Expatrio / Coracle / Fintiba)',
        category: 'FINANCIAL',
        estimatedCostUsd: 12900,
        notes: 'Proof of €11,904/year living expenses required unless holding a full scholarship.',
        required: true,
      },
      {
        id: 'de-msc-visa',
        title: 'German Embassy Islamabad / Karachi Student Visa Appointment',
        category: 'VISA',
        estimatedCostUsd: 85,
        notes: 'Join the official embassy appointment waitlist immediately.',
        required: true,
      },
    ],
  },
  {
    id: 'opp-germany-daad',
    slug: 'germany-daad-epos-scholarship',
    title: 'DAAD Development-Related Postgraduate Scholarship (EPOS)',
    country: 'Germany',
    region: 'Europe',
    trackType: 'SCHOLARSHIP',
    summary:
      'Fully funded German government scholarship covering monthly stipend (€934+), health insurance, and travel allowance for graduates with 2+ years of relevant work experience.',
    deadline: '2027-08-31T23:59:00.000Z',
    deadlineLabel: 'August – October annually (depends on specific degree program)',
    officialSourceUrl:
      'https://www.daad.de/en/studying-in-germany/scholarships/daad-funding-programmes/epos/',
    lastVerifiedAt: new Date().toISOString(),
    eligibilityRules: {
      minCgpa: 3.0,
      minYearsExperience: 2,
      requiredLanguageTests: ['IELTS', 'TOEFL'],
      minIeltsScore: 6.5,
      requiresDegreeAttestation: true,
      estimatedBlockedAccountOrFundsUsd: 0,
      fundingCoverage:
        'Fully funded: €934/month stipend, tuition waiver, travel subsidy, and health insurance.',
      keyNotes: [
        'Requires at least 2 years of documented professional work experience after graduation.',
        'You do NOT need a blocked account if awarded a full DAAD scholarship.',
      ],
    },
    checklistItems: [
      {
        id: 'daad-exp',
        title: 'Employer Experience Letters (2+ Years Documented)',
        category: 'APPLICATION',
        estimatedCostUsd: 0,
        notes: 'On company letterhead with exact dates, duties, and supervisor contacts.',
        required: true,
      },
      {
        id: 'daad-ielts',
        title: 'IELTS Academic (6.5+) or TOEFL iBT',
        category: 'LANGUAGE',
        estimatedCostUsd: 240,
        notes: 'Valid at time of submission.',
        required: true,
      },
      {
        id: 'daad-hec',
        title: 'Certified Transcripts & HEC-Attested BS Degree',
        category: 'ATTESTATION',
        estimatedCostUsd: 45,
        notes: 'Include official university grading scale explanation.',
        required: true,
      },
    ],
  },
  {
    id: 'opp-germany-chancenkarte',
    slug: 'germany-chancenkarte-opportunity-card',
    title: 'Germany Opportunity Card (Chancenkarte) for Software Engineers',
    country: 'Germany',
    region: 'Europe',
    trackType: 'WORK_VISA',
    summary:
      'Points-based 1-year job-seeker residence permit allowing qualified software engineers from Pakistan to relocate to Germany, work part-time (20h/wk), and convert directly to an EU Blue Card.',
    deadline: null,
    deadlineLabel: 'Rolling applications year-round via German Consular Services Portal',
    officialSourceUrl:
      'https://www.make-it-in-germany.com/en/visa-residence/types/job-search-opportunity-card',
    lastVerifiedAt: new Date().toISOString(),
    eligibilityRules: {
      minCgpa: 2.5,
      minYearsExperience: 1,
      requiredLanguageTests: ['IELTS', 'TOEFL', 'TESTDAF'],
      minIeltsScore: 6.0,
      requiresDegreeAttestation: true,
      estimatedBlockedAccountOrFundsUsd: 13200,
      fundingCoverage:
        'Self-funded living proof (~€1,027/month blocked account) + part-time work permitted up to 20 hrs/week.',
      keyNotes: [
        'Verify your Pakistani university & BS CS/SE degree is H+ on Anabin (or request ZAB).',
        'Converts directly to EU Blue Card inside Germany once you sign a qualified SE contract.',
      ],
    },
    checklistItems: [
      {
        id: 'de-opp-anabin',
        title: 'Verify University & Degree Status on Anabin (H+ & Entspricht)',
        category: 'ACADEMIC',
        estimatedCostUsd: 0,
        notes: 'If exact title is missing, apply for ZAB Statement of Comparability (~€208).',
        required: true,
      },
      {
        id: 'de-opp-lang',
        title: 'English B2 Certificate (IELTS 6.0+) or German A1 Certificate',
        category: 'LANGUAGE',
        estimatedCostUsd: 240,
        notes: 'B2 English satisfies baseline language criteria.',
        required: true,
      },
      {
        id: 'de-opp-funds',
        title: 'Blocked Account (~€12,324 for 12 Months)',
        category: 'FINANCIAL',
        estimatedCostUsd: 13200,
        notes: 'Required unless holding a binding part-time contract in advance.',
        required: true,
      },
    ],
  },
  {
    id: 'opp-uk-chevening',
    slug: 'uk-chevening-and-msc-route',
    title: 'UK Chevening Scholarship & MSc Graduate Route (Computer Science)',
    country: 'United Kingdom',
    region: 'Europe',
    trackType: 'SCHOLARSHIP',
    summary:
      'Fully funded UK FCDO Master’s scholarship covering full tuition, monthly stipend, flights, and visa for Pakistani graduates with 2+ years (2,800 hours) of work experience.',
    deadline: '2027-11-04T12:00:00.000Z',
    deadlineLabel: 'Early November annually (opens August)',
    officialSourceUrl: 'https://www.chevening.org/scholarship/pakistan/',
    lastVerifiedAt: new Date().toISOString(),
    eligibilityRules: {
      minCgpa: 3.0,
      minYearsExperience: 2,
      requiredLanguageTests: ['IELTS', 'TOEFL', 'PTE'],
      minIeltsScore: 6.5,
      requiresDegreeAttestation: true,
      estimatedBlockedAccountOrFundsUsd: 0,
      fundingCoverage:
        'Fully funded: 100% tuition, monthly living allowance, return airfare, and visa fee.',
      keyNotes: [
        'Requires at least 2,800 hours (~2 years) of full-time, internship, or freelance work experience.',
        'Apply to 3 eligible UK MSc programs and obtain one unconditional offer by July.',
      ],
    },
    checklistItems: [
      {
        id: 'uk-chev-hours',
        title: 'Verify 2,800+ Hours of Eligible Work / Freelance Experience',
        category: 'APPLICATION',
        estimatedCostUsd: 0,
        notes: 'Paid internships, freelance engineering, and full-time roles count.',
        required: true,
      },
      {
        id: 'uk-chev-essays',
        title: 'Draft 4 Chevening Essays (Leadership, Networking, UK Study, Career Plan)',
        category: 'APPLICATION',
        estimatedCostUsd: 0,
        notes: 'Anchor essays in concrete engineering impact.',
        required: true,
      },
      {
        id: 'uk-chev-ielts',
        title: 'IELTS Academic / UKVI per University Offer',
        category: 'LANGUAGE',
        estimatedCostUsd: 260,
        notes: 'Typically 6.5 overall with 6.0 minimum per band.',
        required: true,
      },
    ],
  },
  {
    id: 'opp-nl-msc',
    slug: 'netherlands-msc-and-orientation-year',
    title: 'Netherlands MSc Computer Science + Zoekjaar (Orientation Year) Visa',
    country: 'Netherlands',
    region: 'Europe',
    trackType: 'STUDY',
    summary:
      'English-taught MSc programs at TU Delft, TU Eindhoven, University of Amsterdam, and Twente — paired with NL Scholarship options and a 1-year Orientation Year work permit.',
    deadline: '2027-04-01T23:59:00.000Z',
    deadlineLabel: 'December 1 (scholarships) – April 1 (non-EU MSc intake)',
    officialSourceUrl: 'https://www.studyinnl.org/finances/nl-scholarship',
    lastVerifiedAt: new Date().toISOString(),
    eligibilityRules: {
      minCgpa: 3.2,
      minYearsExperience: 0,
      requiredLanguageTests: ['IELTS', 'TOEFL'],
      minIeltsScore: 6.5,
      requiresDegreeAttestation: true,
      estimatedBlockedAccountOrFundsUsd: 22000,
      fundingCoverage:
        'Non-EU tuition €16k–€21k/yr; NL Scholarship (€5k) & university excellence fellowships available.',
      keyNotes: [
        'Scholarship deadlines close much earlier (Dec 1 / Feb 1) than regular admission.',
        'Graduates qualify for the Orientation Year (Zoekjaar) visa with reduced HSM salary threshold.',
      ],
    },
    checklistItems: [
      {
        id: 'nl-msc-studielink',
        title: 'Create Studielink Account & Select 2–3 Dutch Universities',
        category: 'APPLICATION',
        estimatedCostUsd: 110,
        notes: 'Non-EU handling fee is usually €100 per university.',
        required: true,
      },
      {
        id: 'nl-msc-ielts',
        title: 'IELTS Academic 6.5–7.0 (TU Delft requires 7.0 overall)',
        category: 'LANGUAGE',
        estimatedCostUsd: 240,
        notes: 'Check sub-score minimums before booking.',
        required: true,
      },
      {
        id: 'nl-msc-hec',
        title: 'HEC-Attested Transcript & Course Syllabus Descriptions',
        category: 'ATTESTATION',
        estimatedCostUsd: 45,
        notes: 'Dutch universities audit CS prerequisite course descriptions.',
        required: true,
      },
    ],
  },
  {
    id: 'opp-us-fulbright',
    slug: 'us-fulbright-pakistan-masters',
    title: 'United States — Fulbright Pakistan Master’s Scholarship (USEFP)',
    country: 'United States',
    region: 'North America',
    trackType: 'SCHOLARSHIP',
    summary:
      'Flagship fully funded US Master’s scholarship administered by USEFP covering tuition, living stipend, textbooks, health insurance, airfare, and J-1 visa support.',
    deadline: '2027-04-15T23:59:00.000Z',
    deadlineLabel: 'Mid-April annually via USEFP portal',
    officialSourceUrl: 'https://www.usefp.org/scholarships/fulbright-degree.cfm',
    lastVerifiedAt: new Date().toISOString(),
    eligibilityRules: {
      minCgpa: 3.0,
      minYearsExperience: 0,
      requiredLanguageTests: ['TOEFL', 'IELTS'],
      minIeltsScore: 7.0,
      requiresDegreeAttestation: true,
      estimatedBlockedAccountOrFundsUsd: 0,
      fundingCoverage:
        'Fully funded: full US tuition, living stipend, airfare, health coverage, and visa fees.',
      keyNotes: [
        'GRE General Test is required at the time of application (competitive CS profiles target 160+ Quant).',
        'Fresh BS CS/SE graduates are eligible.',
      ],
    },
    checklistItems: [
      {
        id: 'us-fb-gre',
        title: 'Take GRE General Test (Target Quant 160+)',
        category: 'ACADEMIC',
        estimatedCostUsd: 220,
        notes: 'Required before the April USEFP deadline.',
        required: true,
      },
      {
        id: 'us-fb-essays',
        title: 'Write Study Objective & Personal Statement Essays',
        category: 'APPLICATION',
        estimatedCostUsd: 0,
        notes: 'Connect your technical goals to Pakistan’s engineering ecosystem.',
        required: true,
      },
      {
        id: 'us-fb-hec',
        title: 'Official Transcripts & HEC-Verified BS Degree',
        category: 'ATTESTATION',
        estimatedCostUsd: 45,
        notes: 'Attested originals required upon shortlisting.',
        required: true,
      },
    ],
  },
];
