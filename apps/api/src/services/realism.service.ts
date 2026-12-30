import type { RealismBadge } from '@applyatlas/shared';

export interface RealismAssessment {
  badge: RealismBadge;
  reason: string;
  confidence: 'HIGH' | 'AMBIGUOUS';
}

const KNOWN_SKILLS: Array<{ label: string; patterns: RegExp[] }> = [
  { label: 'MERN', patterns: [/\bmern\b/i] },
  { label: 'TypeScript', patterns: [/\btypescript\b/i, /\bts\b/i] },
  { label: 'JavaScript', patterns: [/\bjavascript\b/i, /\bes6\b/i] },
  { label: 'React', patterns: [/\breact(?:\.js|js)?\b/i] },
  { label: 'Next.js', patterns: [/\bnext(?:\.js|js)\b/i] },
  { label: 'Node.js', patterns: [/\bnode(?:\.js|js)?\b/i] },
  { label: 'Express', patterns: [/\bexpress(?:\.js|js)?\b/i] },
  { label: 'MongoDB', patterns: [/\bmongodb\b/i, /\bmongoose\b/i] },
  { label: 'PostgreSQL', patterns: [/\bpostgres(?:ql)?\b/i] },
  { label: 'MySQL', patterns: [/\bmysql\b/i] },
  { label: 'Redis', patterns: [/\bredis\b/i] },
  { label: 'Python', patterns: [/\bpython\b/i] },
  { label: 'Django', patterns: [/\bdjango\b/i] },
  { label: 'FastAPI', patterns: [/\bfastapi\b/i] },
  { label: 'Flutter', patterns: [/\bflutter\b/i] },
  { label: 'Dart', patterns: [/\bdart\b/i] },
  { label: 'QA/SQA', patterns: [/\b(?:sqa|qa|quality assurance|test automation|selenium|cypress|playwright)\b/i] },
  { label: 'Playwright', patterns: [/\bplaywright\b/i] },
  { label: 'Docker', patterns: [/\bdocker\b/i] },
  { label: 'Kubernetes', patterns: [/\bkubernetes\b/i, /\bk8s\b/i] },
  { label: 'AWS', patterns: [/\baws\b/i, /\bamazon web services\b/i] },
  { label: 'GraphQL', patterns: [/\bgraphql\b/i] },
  { label: 'REST APIs', patterns: [/\brest(?:ful)?\s*apis?\b/i] },
  { label: 'Tailwind CSS', patterns: [/\btailwind\b/i] },
  { label: 'Git', patterns: [/\bgit(?:hub|lab)?\b/i] },
  { label: 'Java', patterns: [/\bjava\b(?!script)/i] },
  { label: 'Go', patterns: [/\bgolang\b/i, /\bgo\s+(?:backend|services|microservices)\b/i] },
  { label: 'C# / .NET', patterns: [/\bc#\b/i, /\.net\b/i] },
  { label: 'Backend', patterns: [/\bbackend\b/i, /\bback-end\b/i, /\bmicroservices\b/i] },
];

export function extractSkillsDeterministic(text: string): string[] {
  const found: string[] = [];
  for (const skill of KNOWN_SKILLS) {
    if (skill.patterns.some((rx) => rx.test(text))) {
      found.push(skill.label);
    }
  }
  return found.slice(0, 14);
}

export function extractRecruiterEmail(text: string): string | null {
  const matches = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g);
  if (!matches) return null;
  const filtered = matches.find(
    (e) =>
      !e.toLowerCase().startsWith('noreply@') &&
      !e.toLowerCase().startsWith('no-reply@') &&
      !e.toLowerCase().includes('example.org')
  );
  return filtered ?? null;
}

export function extractRequiredYears(text: string): number {
  const m = text.match(/(\d+)\s*(?:\+|plus|\s*-\s*\d+)?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:production\s+|professional\s+|commercial\s+|relevant\s+)?experience/i);
  if (!m || !m[1]) return 0;
  return Number.parseInt(m[1], 10);
}

/**
 * Rules-first Sponsorship & Realism Signal engine (SRS Section 3.4 & 4).
 * Runs fast deterministic checks before ever calling an AI provider.
 */
export function assessRealismDeterministic(input: {
  title?: string;
  city?: string;
  rawJD: string;
}): RealismAssessment {
  const haystack = `${input.title ?? ''}\n${input.city ?? ''}\n${input.rawJD}`;

  // 1. Explicit work permit / no sponsorship restrictions (highest priority safety signal)
  const noSponsorPatterns = [
    /\bno\s+(?:visa\s+)?sponsorship\b/i,
    /\bunable\s+to\s+(?:provide|offer)\s+(?:visa\s+)?sponsorship\b/i,
    /\bcannot\s+sponsor\b/i,
    /\bmust\s+(?:hold|have)\s+(?:existing\s+)?(?:right\s+to\s+work|work\s+authorization|eu\s+work\s+permit|uk\s+work\s+permit|us\s+work\s+authorization)\b/i,
    /\bauthorized\s+to\s+work\s+in\s+the\s+(?:us|united states|uk|united kingdom|eu|european union|canada)\s+without\s+sponsorship\b/i,
    /\bus\s+citizens?\s+or\s+green\s+card\b/i,
    /\bsecurity\s+clearance\s+required\b/i,
  ];
  if (noSponsorPatterns.some((rx) => rx.test(haystack))) {
    return {
      badge: 'WORK_PERMIT_REQUIRED',
      reason: 'Job description explicitly requires existing local work authorization without sponsorship.',
      confidence: 'HIGH',
    };
  }

  // 2. Explicit sponsorship / relocation support
  const sponsorPatterns = [
    /\bvisa\s+sponsorship\s+(?:provided|available|offered|supported|included)\b/i,
    /\boffers?\s+(?:full\s+)?(?:eu\s+blue\s+card\s+)?(?:visa\s+)?sponsorship\b/i,
    /\brelocation\s+(?:assistance|package|support)\b/i,
    /\bsponsor(?:ing)?\s+(?:eu\s+blue\s+card|skilled\s+worker|h-?1b|relocation)\b/i,
    /\bblue\s+card\s+sponsorship\b/i,
    /\binternational\s+(?:candidates|hiring).{0,40}relocation\b/i,
  ];
  if (sponsorPatterns.some((rx) => rx.test(haystack))) {
    return {
      badge: 'SPONSOR_FRIENDLY',
      reason: 'Mentions visa sponsorship, EU Blue Card, or international relocation support.',
      confidence: 'HIGH',
    };
  }

  // 3. Pakistan local / hybrid / PK-remote roles
  const pkPatterns = [
    /\b(?:pakistan|karachi|lahore|islamabad|rawalpindi|faisalabad|peshawar|multan|sialkot|gujranwala)\b/i,
    /\b(?:pkr|rs\.?\s*\d{2,3},?000)\b/i,
    /\.pk\b/i,
  ];
  if (pkPatterns.some((rx) => rx.test(haystack))) {
    return {
      badge: 'LOCAL_PK',
      reason: 'Pakistan-based on-site, hybrid, or remote role.',
      confidence: 'HIGH',
    };
  }

  // 4. Explicit worldwide / global remote
  const globalRemotePatterns = [
    /\b(?:remote\s+(?:worldwide|global|anywhere)|worldwide\s+remote|work\s+from\s+anywhere|global\s+remote)\b/i,
    /\bopen\s+to\s+(?:worldwide|global|international)\s+remote\b/i,
    /\bdistributed\s+team.{0,40}(?:worldwide|globally|eor)\b/i,
  ];
  if (globalRemotePatterns.some((rx) => rx.test(haystack))) {
    return {
      badge: 'REMOTE_GLOBAL',
      reason: 'Explicitly open to worldwide remote engineers.',
      confidence: 'HIGH',
    };
  }

  return {
    badge: 'UNCLEAR',
    reason: 'Insufficient wording regarding Pakistan eligibility, remote scope, or visa sponsorship; review manually before applying.',
    confidence: 'AMBIGUOUS',
  };
}
