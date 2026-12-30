import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PrismaClient } from '@prisma/client';
import crypto from 'node:crypto';
import argon2 from 'argon2';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const prisma = new PrismaClient();

function sha256(text: string): string {
  return crypto.createHash('sha256').update(text).digest('hex');
}

const CURATED_JOBS = [
  {
    title: 'Associate Full-Stack Software Engineer (MERN / TypeScript)',
    company: 'Devsinc',
    city: 'Lahore',
    workMode: 'On-site',
    stack: ['TypeScript', 'React', 'Node.js', 'Express', 'MongoDB', 'PostgreSQL'],
    recruiterEmail: 'careers@devsinc.example.pk',
    realismBadge: 'LOCAL_PK' as const,
    realismReason: 'Pakistan-based engineering team located in Lahore (Gulberg III).',
    daysAgo: 1,
    rawJD: `Devsinc is hiring an Associate Software Engineer in Lahore to build modern SaaS web applications with React, TypeScript, Node.js, Express, and PostgreSQL/MongoDB.
Responsibilities:
- Build responsive React/Next.js interfaces and RESTful APIs in Node.js and Express.
- Write automated unit and integration tests and participate in peer code reviews.
- Collaborate with product designers and QA engineers in agile sprints.
Requirements:
- BS in Computer Science or Software Engineering (0-2 years of experience).
- Solid fundamentals in JavaScript/TypeScript, React, REST APIs, and SQL or NoSQL databases.
- Exposure to Docker and Git workflows is a plus.
Location: Lahore, Pakistan (On-site).`,
  },
  {
    title: 'Junior Backend Engineer (Node.js / PostgreSQL)',
    company: 'Systems Limited',
    city: 'Karachi',
    workMode: 'Hybrid',
    stack: ['Node.js', 'TypeScript', 'PostgreSQL', 'Redis', 'Docker', 'Backend'],
    recruiterEmail: 'talent@systemsltd.example.pk',
    realismBadge: 'LOCAL_PK' as const,
    realismReason: 'Hybrid engineering position based in Karachi, Pakistan.',
    daysAgo: 2,
    rawJD: `Systems Limited seeks a Junior Backend Engineer (Karachi, Hybrid) to work on high-throughput fintech microservices.
Responsibilities:
- Design scalable REST APIs using Node.js, TypeScript, and PostgreSQL.
- Implement caching and rate-limiting layers with Redis.
- Optimize database queries and maintain clean OpenAPI documentation.
Requirements:
- BS CS/SE with 0-2 years experience or strong final-year project/internship.
- Strong understanding of relational database indexing, JWT authentication, and REST security.
- Familiarity with Docker and CI/CD pipelines.
Location: Karachi, Pakistan (Hybrid 3 days/week).`,
  },
  {
    title: 'QA / SQA Automation Engineer (Playwright & API Testing)',
    company: '10Pearls',
    city: 'Islamabad',
    workMode: 'Hybrid',
    stack: ['QA/SQA', 'Playwright', 'TypeScript', 'Postman', 'REST APIs'],
    recruiterEmail: 'hiring.isb@10pearls.example.pk',
    realismBadge: 'LOCAL_PK' as const,
    realismReason: 'Islamabad engineering center role with hybrid flexibility.',
    daysAgo: 3,
    rawJD: `10Pearls Islamabad is looking for an Associate SQA Automation Engineer to strengthen test coverage across US healthcare and fintech client platforms.
Responsibilities:
- Build and maintain end-to-end automated test suites using Playwright and TypeScript.
- Write API contract tests using Postman and Newman in GitHub Actions.
- Reproduce, document, and verify bug fixes closely with developers.
Requirements:
- BS in Software Engineering or Computer Science.
- Hands-on experience with test plans, regression suites, and JavaScript/TypeScript.
Location: Islamabad, Pakistan (Hybrid).`,
  },
  {
    title: 'Flutter Mobile App Developer',
    company: 'SadaPay',
    city: 'Islamabad',
    workMode: 'Hybrid',
    stack: ['Flutter', 'Dart', 'REST APIs', 'Firebase', 'Git'],
    recruiterEmail: 'jobs@sadapay.example.pk',
    realismBadge: 'LOCAL_PK' as const,
    realismReason: 'Pakistan-based fintech product team in Islamabad.',
    daysAgo: 2,
    rawJD: `Join our consumer mobile squad in Islamabad to craft fast, accessible fintech experiences in Flutter.
Responsibilities:
- Develop clean Flutter screens with predictable state management (Riverpod/Bloc).
- Integrate secure banking APIs and optimize app startup performance on mid-range Android phones.
- Write widget and integration tests for critical payment flows.
Requirements:
- 1+ year of Flutter & Dart experience (or published Play Store apps).
- Understanding of clean architecture, animations, and RESTful API integration.
Location: Islamabad / Hybrid Pakistan.`,
  },
  {
    title: 'Python Backend & AI Integration Engineer',
    company: 'Arbisoft',
    city: 'Lahore',
    workMode: 'Hybrid',
    stack: ['Python', 'FastAPI', 'Django', 'PostgreSQL', 'Docker', 'Backend'],
    recruiterEmail: 'careers@arbisoft.example.pk',
    realismBadge: 'LOCAL_PK' as const,
    realismReason: 'Lahore headquarters role with hybrid option across Pakistan.',
    daysAgo: 4,
    rawJD: `Arbisoft is hiring a Python Software Engineer to build ed-tech and data pipeline backends in FastAPI and Django.
Responsibilities:
- Build resilient Python APIs, background workers, and PostgreSQL data models.
- Integrate LLM evaluation and document parsing pipelines with strict latency budgets.
- Maintain comprehensive pytest suites and clean code standards.
Requirements:
- BS CS/SE with strong Python, SQL, and HTTP fundamentals.
- Knowledge of FastAPI or Django REST Framework, Docker, and Git.
Location: Lahore, Pakistan (Hybrid).`,
  },
  {
    title: 'Junior Full-Stack Engineer (Remote Worldwide)',
    company: 'PostHog (Partner Studio)',
    city: 'Remote',
    workMode: 'Remote',
    stack: ['TypeScript', 'React', 'Next.js', 'Node.js', 'PostgreSQL', 'MERN'],
    recruiterEmail: 'engineering@partnerstudio.example.com',
    realismBadge: 'REMOTE_GLOBAL' as const,
    realismReason: 'Explicitly open to worldwide remote engineers with async collaboration.',
    daysAgo: 1,
    rawJD: `We are a distributed product engineering studio hiring a Junior Full-Stack Engineer open to worldwide remote applicants (UTC-5 to UTC+8).
Responsibilities:
- Ship end-to-end features in Next.js, TypeScript, React, and PostgreSQL.
- Own product telemetry, documentation, and bug triage in an async GitHub workflow.
Requirements:
- Strong portfolio of shipped TypeScript web apps or open-source contributions.
- Comfort working asynchronously with written specs and clear PRs.
- Worldwide remote, contractor or EOR supported globally.`,
  },
  {
    title: 'Software Engineer — Backend (Visa Sponsorship & Relocation to Berlin)',
    company: 'NordicPay GmbH',
    city: 'Berlin, Germany',
    workMode: 'Hybrid',
    stack: ['TypeScript', 'Node.js', 'PostgreSQL', 'Docker', 'Kubernetes', 'Backend'],
    recruiterEmail: 'relocation-hiring@nordicpay.example.de',
    realismBadge: 'SPONSOR_FRIENDLY' as const,
    realismReason: 'Mentions EU Blue Card visa sponsorship and relocation assistance to Berlin.',
    daysAgo: 3,
    rawJD: `NordicPay GmbH in Berlin is growing its Payments Platform team and offers full EU Blue Card visa sponsorship and relocation support for international candidates.
Responsibilities:
- Design fault-tolerant Node.js / TypeScript services backed by PostgreSQL and Redis.
- Operate containerized workloads in Docker and Kubernetes with observability dashboards.
Requirements:
- BSc/MSc in Computer Science or Software Engineering (recognized degree for EU Blue Card).
- 2+ years of backend engineering experience in TypeScript/Node.js or Go.
- Production Kubernetes experience is preferred.
- English working language; German not required. Full relocation & visa sponsorship provided.`,
  },
  {
    title: 'Graduate Software Engineer — Cloud Platform (UK Work Auth Required)',
    company: 'Thames Digital Labs',
    city: 'London, UK',
    workMode: 'Hybrid',
    stack: ['Python', 'TypeScript', 'React', 'AWS', 'Backend'],
    recruiterEmail: null,
    realismBadge: 'WORK_PERMIT_REQUIRED' as const,
    realismReason: 'Explicitly requires existing right to work in the UK without sponsorship.',
    daysAgo: 5,
    rawJD: `Thames Digital Labs is recruiting a Graduate Software Engineer in London to join our Cloud Platform team.
Responsibilities:
- Build internal developer portals with React, TypeScript, and Python microservices on AWS.
Requirements:
- Degree in Computer Science or related engineering discipline.
- Must hold existing right to work in the United Kingdom; we are unable to provide Skilled Worker visa sponsorship for this role.
Location: London, United Kingdom.`,
  },
  {
    title: 'MERN Stack Developer — SaaS Product Team',
    company: 'Folio3',
    city: 'Karachi',
    workMode: 'Remote',
    stack: ['MERN', 'React', 'Node.js', 'Express', 'MongoDB', 'TypeScript'],
    recruiterEmail: 'careers@folio3.example.pk',
    realismBadge: 'LOCAL_PK' as const,
    realismReason: 'Remote within Pakistan for Karachi-headquartered software house.',
    daysAgo: 1,
    rawJD: `Folio3 is hiring a MERN Stack Developer (Remote within Pakistan) to build B2B SaaS dashboards and API integrations.
Responsibilities:
- Implement modular React components, state management, and Express REST APIs.
- Optimize MongoDB schemas, indexing, and authentication flows.
Requirements:
- 1-3 years experience with React, Node.js, Express, and MongoDB.
- Familiarity with Tailwind CSS, Zod validation, and automated testing.
Location: Remote (Pakistan).`,
  },
];

const CURATED_OPPORTUNITIES = [
  {
    slug: 'germany-public-msc-computer-science',
    title: 'Germany Public University MSc in Computer Science / Software Engineering',
    country: 'Germany',
    region: 'Europe',
    trackType: 'STUDY' as const,
    summary:
      'Tuition-free English-taught Master’s degrees at German public universities (TUM, RWTH Aachen, Saarland, TU Berlin, FAU) with an 18-month post-study job seeker visa.',
    deadline: new Date('2027-05-31T23:59:00Z'),
    deadlineLabel: 'Winter Intake: March 15 – May 31 (varies by university & uni-assist)',
    officialSourceUrl: 'https://www.daad.de/en/studying-in-germany/universities/all-degree-programmes/',
    eligibilityRules: {
      minCgpa: 2.8,
      minYearsExperience: 0,
      requiredLanguageTests: ['IELTS', 'TOEFL'],
      minIeltsScore: 6.5,
      requiresDegreeAttestation: true,
      estimatedBlockedAccountOrFundsUsd: 12900,
      fundingCoverage: 'Zero/low tuition (€150–€350 semester fee); student covers living costs via blocked account (~€11,904/yr).',
      keyNotes: [
        'Pakistani applicants must verify whether APS or German Embassy Islamabad / Karachi Consulate appointment queues apply (book early — waitlists can exceed 6–12 months).',
        'HEC attestation of BS degree & transcript + MOFA attestation are required before visa interview.',
        'German GPA conversion uses the Modified Bavarian Formula; 3.0+ CGPA on a 4.0 scale typically converts to ~2.0 German grade.',
        'Graduates receive an 18-month Job Seeker residence permit to transition to an EU Blue Card.',
      ],
    },
    checklistItems: [
      {
        id: 'de-msc-hec',
        title: 'HEC & MOFA Degree + Transcript Attestation',
        category: 'ATTESTATION',
        estimatedCostUsd: 45,
        notes: 'Apply via HEC e-portal early; verify IBCC equivalence for Matric/FSc if requested by consulate.',
        required: true,
      },
      {
        id: 'de-msc-ielts',
        title: 'IELTS Academic 6.5+ (or TOEFL iBT 88+)',
        category: 'LANGUAGE',
        estimatedCostUsd: 240,
        notes: 'English proficiency letter from Pakistani university is accepted by only a few programs; IELTS keeps all doors open.',
        required: true,
      },
      {
        id: 'de-msc-uniassist',
        title: 'Shortlist 5–7 Universities & Submit uni-assist / VPD Applications',
        category: 'APPLICATION',
        estimatedCostUsd: 180,
        notes: '€75 for first uni-assist application, €30 for each additional. Check ECTS credit matching in Theory/Math.',
        required: true,
      },
      {
        id: 'de-msc-blocked',
        title: 'Open German Blocked Account (Expatrio / Coracle / Fintiba)',
        category: 'FINANCIAL',
        estimatedCostUsd: 12900,
        notes: 'Proof of €11,904/year living expenses required prior to student visa issuance unless holding a full scholarship.',
        required: true,
      },
      {
        id: 'de-msc-visa',
        title: 'German Embassy Islamabad / Karachi Student Visa Appointment',
        category: 'VISA',
        estimatedCostUsd: 85,
        notes: 'Join the official embassy appointment waitlist immediately once you start preparing applications.',
        required: true,
      },
    ],
  },
  {
    slug: 'germany-daad-epos-scholarship',
    title: 'DAAD Development-Related Postgraduate Scholarship (EPOS)',
    country: 'Germany',
    region: 'Europe',
    trackType: 'SCHOLARSHIP' as const,
    summary:
      'Fully funded German government scholarship covering monthly stipend (€934+), health insurance, and travel allowance for graduates with 2+ years of relevant work experience.',
    deadline: new Date('2027-08-31T23:59:00Z'),
    deadlineLabel: 'August – October annually (depends on specific degree program)',
    officialSourceUrl: 'https://www.daad.de/en/studying-in-germany/scholarships/daad-funding-programmes/epos/',
    eligibilityRules: {
      minCgpa: 3.0,
      minYearsExperience: 2,
      requiredLanguageTests: ['IELTS', 'TOEFL'],
      minIeltsScore: 6.5,
      requiresDegreeAttestation: true,
      estimatedBlockedAccountOrFundsUsd: 0,
      fundingCoverage: 'Fully funded: €934/month stipend, tuition waiver, travel subsidy, and health insurance.',
      keyNotes: [
        'Strict requirement: At least 2 years of documented professional work experience after graduation.',
        'Last academic degree should generally be no older than 6 years at application time.',
        'You do NOT need a blocked account if awarded a full DAAD scholarship.',
      ],
    },
    checklistItems: [
      {
        id: 'daad-exp',
        title: 'Employer Experience Letters (2+ Years Documented)',
        category: 'APPLICATION',
        estimatedCostUsd: 0,
        notes: 'Must be on company letterhead with exact dates, role duties, and supervisor contact details.',
        required: true,
      },
      {
        id: 'daad-europass',
        title: 'Europass CV + Hand-Signed Motivation Letter',
        category: 'APPLICATION',
        estimatedCostUsd: 0,
        notes: 'Tie your software engineering background to development impact and clear post-study goals.',
        required: true,
      },
      {
        id: 'daad-ielts',
        title: 'IELTS Academic (6.5+) or TOEFL iBT',
        category: 'LANGUAGE',
        estimatedCostUsd: 240,
        notes: 'Scores must be valid at the time of submission.',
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
    slug: 'germany-chancenkarte-opportunity-card',
    title: 'Germany Opportunity Card (Chancenkarte) for Software Engineers',
    country: 'Germany',
    region: 'Europe',
    trackType: 'WORK_VISA' as const,
    summary:
      'Points-based 1-year job-seeker residence permit allowing qualified software engineers from Pakistan to relocate to Germany, work part-time (20h/wk), and convert directly to an EU Blue Card.',
    deadline: null,
    deadlineLabel: 'Rolling applications year-round via German Mission / Consular Services Portal',
    officialSourceUrl: 'https://www.make-it-in-germany.com/en/visa-residence/types/job-search-opportunity-card',
    eligibilityRules: {
      minCgpa: 2.5,
      minYearsExperience: 1,
      requiredLanguageTests: ['IELTS', 'TOEFL', 'TESTDAF'],
      minIeltsScore: 6.0,
      requiresDegreeAttestation: true,
      estimatedBlockedAccountOrFundsUsd: 13200,
      fundingCoverage: 'Self-funded living proof (~€1,027/month blocked account) + part-time work permitted up to 20 hrs/week.',
      keyNotes: [
        'Verify your Pakistani university & BS CS/SE degree is listed as H+ in the Anabin database (or apply for ZAB Statement of Comparability).',
        'IT specialists with recognized university degrees either qualify directly as skilled workers or via 6+ points (age, experience, English B2 / German A1).',
        'Once you sign a qualified SE contract (~€43,759+ IT shortage threshold), you can convert directly to an EU Blue Card inside Germany.',
      ],
    },
    checklistItems: [
      {
        id: 'de-opp-anabin',
        title: 'Verify University & Degree Status on Anabin (H+ & Entspricht)',
        category: 'ACADEMIC',
        estimatedCostUsd: 0,
        notes: 'If exact degree title is missing in Anabin, request a ZAB Statement of Comparability (~€208).',
        required: true,
      },
      {
        id: 'de-opp-lang',
        title: 'English B2 Certificate (IELTS 6.0+) or German A1 Certificate',
        category: 'LANGUAGE',
        estimatedCostUsd: 240,
        notes: 'B2 English satisfies the baseline language rule; adding German A1/A2 boosts interview conversion.',
        required: true,
      },
      {
        id: 'de-opp-funds',
        title: 'Blocked Account (~€12,324 for 12 Months) or Formal Obligation',
        category: 'FINANCIAL',
        estimatedCostUsd: 13200,
        notes: 'Required unless you secure a binding part-time contract in advance.',
        required: true,
      },
      {
        id: 'de-opp-visa',
        title: 'Submit Consular Services Portal Visa Application',
        category: 'VISA',
        estimatedCostUsd: 85,
        notes: 'Prepare CV, HEC attested degree, Anabin printout, and health insurance proof.',
        required: true,
      },
    ],
  },
  {
    slug: 'uk-chevening-and-msc-route',
    title: 'UK Chevening Scholarship & MSc Graduate Route (Computer Science)',
    country: 'United Kingdom',
    region: 'Europe',
    trackType: 'SCHOLARSHIP' as const,
    summary:
      'Fully funded UK FCDO Master’s scholarship covering full tuition, monthly stipend, flights, and visa for Pakistani graduates with 2+ years (2,800 hours) of work experience.',
    deadline: new Date('2027-11-04T12:00:00Z'),
    deadlineLabel: 'Early November annually (opens August)',
    officialSourceUrl: 'https://www.chevening.org/scholarship/pakistan/',
    eligibilityRules: {
      minCgpa: 3.0,
      minYearsExperience: 2,
      requiredLanguageTests: ['IELTS', 'TOEFL', 'PTE'],
      minIeltsScore: 6.5,
      requiresDegreeAttestation: true,
      estimatedBlockedAccountOrFundsUsd: 0,
      fundingCoverage: 'Fully funded: 100% tuition, monthly living allowance, return airfare, and visa fee.',
      keyNotes: [
        'Requires at least 2,800 hours (~2 years) of full-time, part-time, internship, or freelance work experience.',
        'Must apply to 3 eligible UK Master’s courses and obtain at least one unconditional offer by July.',
        'Includes a 2-year home-country return commitment after completing the UK degree.',
      ],
    },
    checklistItems: [
      {
        id: 'uk-chev-hours',
        title: 'Verify 2,800+ Hours of Eligible Work / Freelance Experience',
        category: 'APPLICATION',
        estimatedCostUsd: 0,
        notes: 'Paid internships, freelance engineering, and full-time roles count toward the 2,800-hour minimum.',
        required: true,
      },
      {
        id: 'uk-chev-essays',
        title: 'Draft 4 Chevening Essays (Leadership, Networking, UK Study, Career Plan)',
        category: 'APPLICATION',
        estimatedCostUsd: 0,
        notes: 'Ground every essay in concrete engineering projects and measurable outcomes.',
        required: true,
      },
      {
        id: 'uk-chev-offers',
        title: 'Apply to 3 UK MSc Computer Science / AI Programs',
        category: 'ACADEMIC',
        estimatedCostUsd: 150,
        notes: 'Check university application fees (many UK universities waive fees for MSc applications).',
        required: true,
      },
      {
        id: 'uk-chev-ielts',
        title: 'IELTS Academic / UKVI per Target University Offer Conditions',
        category: 'LANGUAGE',
        estimatedCostUsd: 260,
        notes: 'Typically 6.5 overall with 6.0 minimum per band for Russell Group CS programs.',
        required: true,
      },
    ],
  },
  {
    slug: 'netherlands-msc-and-orientation-year',
    title: 'Netherlands MSc Computer Science + Zoekjaar (Orientation Year) Visa',
    country: 'Netherlands',
    region: 'Europe',
    trackType: 'STUDY' as const,
    summary:
      'English-taught MSc programs at TU Delft, TU Eindhoven, University of Amsterdam, and Twente — paired with NL Scholarship options and a 1-year post-study work permit leading to Highly Skilled Migrant status.',
    deadline: new Date('2027-04-01T23:59:00Z'),
    deadlineLabel: 'December 1 (scholarships) – April 1 (non-EU MSc intake)',
    officialSourceUrl: 'https://www.studyinnl.org/finances/nl-scholarship',
    eligibilityRules: {
      minCgpa: 3.2,
      minYearsExperience: 0,
      requiredLanguageTests: ['IELTS', 'TOEFL'],
      minIeltsScore: 6.5,
      requiresDegreeAttestation: true,
      estimatedBlockedAccountOrFundsUsd: 22000,
      fundingCoverage: 'Non-EU tuition €16k–€21k/yr; NL Scholarship (€5k) & university excellence fellowships (Justus & Louise van Effen, Amandus H. Lundqvist) available for top profiles.',
      keyNotes: [
        'TU Delft & TU/e typically expect CGPA 3.2–3.5+ (75%+ equivalent) and strong math/algorithms coursework.',
        'Scholarship deadlines close much earlier (often December 1 or February 1) than regular admission.',
        'Graduates qualify for the Orientation Year (Zoekjaar) visa with a reduced Highly Skilled Migrant salary threshold.',
      ],
    },
    checklistItems: [
      {
        id: 'nl-msc-studielink',
        title: 'Create Studielink Account & Select 2–3 Dutch Universities',
        category: 'APPLICATION',
        estimatedCostUsd: 110,
        notes: 'Non-EU application handling fee is usually €100 per university.',
        required: true,
      },
      {
        id: 'nl-msc-ielts',
        title: 'IELTS Academic 6.5–7.0 (TU Delft requires 7.0 overall)',
        category: 'LANGUAGE',
        estimatedCostUsd: 240,
        notes: 'Verify sub-score minimums before booking.',
        required: true,
      },
      {
        id: 'nl-msc-hec',
        title: 'HEC-Attested Transcript, Syllabus Descriptions & 2 Academic References',
        category: 'ATTESTATION',
        estimatedCostUsd: 45,
        notes: 'Dutch universities frequently ask for course syllabus descriptions to audit CS prerequisites.',
        required: true,
      },
      {
        id: 'nl-msc-mvv',
        title: 'University-Sponsored MVV Residence Permit & Proof of Funds',
        category: 'VISA',
        estimatedCostUsd: 250,
        notes: 'Your Dutch university submits the IND visa application on your behalf once admitted.',
        required: true,
      },
    ],
  },
  {
    slug: 'us-fulbright-pakistan-masters',
    title: 'United States — Fulbright Pakistan Master’s Scholarship (USEFP)',
    country: 'United States',
    region: 'North America',
    trackType: 'SCHOLARSHIP' as const,
    summary:
      'Flagship fully funded US Master’s scholarship administered by USEFP covering tuition, living stipend, textbooks, health insurance, airfare, and J-1 visa support.',
    deadline: new Date('2027-04-15T23:59:00Z'),
    deadlineLabel: 'Mid-April annually via USEFP portal',
    officialSourceUrl: 'https://www.usefp.org/scholarships/fulbright-degree.cfm',
    eligibilityRules: {
      minCgpa: 3.0,
      minYearsExperience: 0,
      requiredLanguageTests: ['TOEFL', 'IELTS'],
      minIeltsScore: 7.0,
      requiresDegreeAttestation: true,
      estimatedBlockedAccountOrFundsUsd: 0,
      fundingCoverage: 'Fully funded: full US tuition, living stipend, airfare, health coverage, and visa fees.',
      keyNotes: [
        'GRE General Test is required at the time of application (minimum 145+ per section recommended; competitive CS profiles aim for 160+ Quant).',
        'Fresh graduates with a 4-year BS CS/SE degree are eligible — work experience strengthens the application but is not mandatory for CS.',
        'J-1 visa carries a 2-year home residency requirement in Pakistan after graduation.',
      ],
    },
    checklistItems: [
      {
        id: 'us-fb-gre',
        title: 'Take GRE General Test (Target Quant 160+)',
        category: 'ACADEMIC',
        estimatedCostUsd: 220,
        notes: 'Required before the April USEFP deadline; unofficial score report can be uploaded initially.',
        required: true,
      },
      {
        id: 'us-fb-essays',
        title: 'Write Study Objective & Personal Statement Essays',
        category: 'APPLICATION',
        estimatedCostUsd: 0,
        notes: 'Clearly explain why a US Master’s degree advances both your technical path and Pakistan’s tech ecosystem.',
        required: true,
      },
      {
        id: 'us-fb-refs',
        title: 'Secure 3 Strong Reference Letters (Academic + Engineering Manager)',
        category: 'APPLICATION',
        estimatedCostUsd: 0,
        notes: 'Referees submit directly via the USEFP portal before the cutoff.',
        required: true,
      },
      {
        id: 'us-fb-hec',
        title: 'Official Transcripts & HEC-Verified BS Degree',
        category: 'ATTESTATION',
        estimatedCostUsd: 45,
        notes: 'Scanned transcripts work at initial stage; attested originals required upon shortlisting.',
        required: true,
      },
    ],
  },
];

async function seed() {
  console.log('Seeding ApplyAtlas PostgreSQL database...');

  // 1. Curated Jobs (idempotent by jdHash)
  for (const job of CURATED_JOBS) {
    const jdHash = sha256(`${job.company}:${job.title}:${job.rawJD}`);
    const existing = await prisma.job.findFirst({
      where: { jdHash, isCurated: true },
    });
    const postedAt = new Date(Date.now() - job.daysAgo * 24 * 60 * 60 * 1000);
    if (!existing) {
      await prisma.job.create({
        data: {
          jdHash,
          ingestionMethod: 'FEED',
          title: job.title,
          company: job.company,
          city: job.city,
          workMode: job.workMode,
          stack: job.stack,
          recruiterEmail: job.recruiterEmail,
          rawJD: job.rawJD,
          realismBadge: job.realismBadge,
          realismReason: job.realismReason,
          isCurated: true,
          postedAt,
        },
      });
    }
  }

  // 2. Curated Global Opportunities (idempotent by slug)
  for (const opp of CURATED_OPPORTUNITIES) {
    await prisma.opportunity.upsert({
      where: { slug: opp.slug },
      update: {
        title: opp.title,
        country: opp.country,
        region: opp.region,
        trackType: opp.trackType,
        summary: opp.summary,
        eligibilityRules: opp.eligibilityRules,
        checklistItems: opp.checklistItems,
        deadline: opp.deadline,
        deadlineLabel: opp.deadlineLabel,
        officialSourceUrl: opp.officialSourceUrl,
        lastVerifiedAt: new Date(),
      },
      create: {
        slug: opp.slug,
        title: opp.title,
        country: opp.country,
        region: opp.region,
        trackType: opp.trackType,
        summary: opp.summary,
        eligibilityRules: opp.eligibilityRules,
        checklistItems: opp.checklistItems,
        deadline: opp.deadline,
        deadlineLabel: opp.deadlineLabel,
        officialSourceUrl: opp.officialSourceUrl,
      },
    });
  }

  // 3. Optional demo user for quick local testing (only in non-production)
  if (process.env.NODE_ENV !== 'production') {
    const demoEmail = 'demo@applyatlas.app';
    const existingDemo = await prisma.user.findUnique({ where: { email: demoEmail } });
    if (!existingDemo) {
      const passwordHash = await argon2.hash('ApplyAtlas2026!', { type: argon2.argon2id });
      const user = await prisma.user.create({
        data: {
          name: 'Ayesha Tariq',
          email: demoEmail,
          passwordHash,
          planTier: 'FREE',
          masterProfile: {
            create: {
              headline: 'Software Engineering Graduate | TypeScript, React, Node.js & PostgreSQL',
              summary:
                'Final-year BS Software Engineering graduate from FAST-NUCES Lahore with hands-on experience shipping full-stack SaaS web apps, REST APIs, and automated test suites.',
              city: 'Lahore',
              yearsOfExperience: 1,
              cgpa: 3.45,
              skills: ['TypeScript', 'JavaScript', 'React', 'Next.js', 'Node.js', 'Express', 'PostgreSQL', 'MongoDB', 'Docker', 'Git', 'Tailwind CSS', 'Playwright'],
              education: [
                {
                  id: 'edu-1',
                  institution: 'FAST-NUCES Lahore',
                  degree: 'BS Software Engineering',
                  field: 'Software Engineering',
                  startYear: 2022,
                  endYear: 2026,
                  cgpa: 3.45,
                  highlights: ['Dean’s Honor List (3 semesters)', 'FYP: Distributed API Monitoring Dashboard'],
                },
              ],
              experience: [
                {
                  id: 'exp-1',
                  company: 'KoderLabs Pakistan',
                  role: 'Software Engineering Intern',
                  location: 'Lahore, Pakistan',
                  startDate: 'Jun 2025',
                  endDate: 'Sep 2025',
                  bullets: [
                    'Built customer onboarding and billing views in React and TypeScript, reducing form drop-off by 18%.',
                    'Implemented Express REST endpoints backed by PostgreSQL with Zod validation and unit tests.',
                  ],
                },
              ],
              projects: [
                {
                  id: 'proj-1',
                  name: 'PulseWatch API Monitor',
                  techStack: ['TypeScript', 'Node.js', 'Express', 'PostgreSQL', 'Next.js', 'Redis'],
                  url: 'https://github.com/ayeshatariq/pulsewatch',
                  summary: 'Lightweight uptime and latency tracker with webhook alerts and p95 charts.',
                  bullets: [
                    'Engineered worker queues in Redis and Node.js processing 1,200+ scheduled HTTP health checks per minute.',
                    'Designed an accessible Next.js dashboard displaying incident timelines and SLA reports.',
                  ],
                },
              ],
              links: {
                github: 'https://github.com/ayeshatariq',
                linkedin: 'https://linkedin.com/in/ayeshatariq',
                portfolio: 'https://ayeshatariq.dev',
              },
              targetCountries: ['Germany', 'United Kingdom', 'Netherlands'],
              languageTest: {
                test: 'IELTS',
                score: '7.0',
              },
            },
          },
        },
      });
      console.log(`Seeded demo account: ${user.email} / ApplyAtlas2026!`);
    }
  }

  console.log(
    `Seed complete: ${CURATED_JOBS.length} curated jobs, ${CURATED_OPPORTUNITIES.length} global opportunities.`
  );
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
