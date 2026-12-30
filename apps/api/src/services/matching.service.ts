import type { MasterProfileInput, MatchScores, RealismBadge } from '@applyatlas/shared';
import { extractRequiredYears, extractSkillsDeterministic } from './realism.service.js';

function normalizeToken(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9+#]/g, '');
}

function tokenizeSentences(text: string): Set<string> {
  const stop = new Set([
    'with', 'that', 'this', 'from', 'have', 'will', 'your', 'team', 'work',
    'using', 'into', 'build', 'role', 'more', 'about', 'their', 'strong',
    'experience', 'software', 'engineer', 'engineering', 'years',
  ]);
  const words = text.toLowerCase().match(/[a-z][a-z0-9+#.-]{3,}/g) ?? [];
  return new Set(words.filter((w) => !stop.has(w)));
}

/**
 * Beyond-Keyword 3-Dimension Matching Engine (SRS Section 3.6):
 * 1. Skills & Stack Match
 * 2. Responsibilities Alignment
 * 3. Experience & Location Fit
 */
export function computeMatchScores(params: {
  profile: Pick<
    MasterProfileInput,
    'skills' | 'yearsOfExperience' | 'city' | 'summary' | 'experience' | 'projects' | 'targetCountries'
  >;
  job: {
    title: string;
    stack: string[];
    city: string;
    rawJD: string;
    realismBadge: RealismBadge;
  };
}): MatchScores {
  const { profile, job } = params;

  // 1. Skills & Stack Match
  const jdSkills = Array.from(
    new Set([...job.stack, ...extractSkillsDeterministic(job.rawJD)])
  );
  const profileSkillMap = new Map<string, string>();
  for (const s of profile.skills) {
    profileSkillMap.set(normalizeToken(s), s);
  }
  for (const p of profile.projects) {
    for (const s of p.techStack) {
      profileSkillMap.set(normalizeToken(s), s);
    }
  }

  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];
  for (const skill of jdSkills) {
    const norm = normalizeToken(skill);
    if (profileSkillMap.has(norm)) {
      matchedSkills.push(skill);
    } else {
      missingSkills.push(skill);
    }
  }

  const skillsAndStack =
    jdSkills.length > 0
      ? Math.round((matchedSkills.length / jdSkills.length) * 100)
      : 65;

  // 2. Responsibilities Alignment (semantic token overlap across experience bullets + projects vs JD)
  const profileCorpus = [
    profile.summary,
    ...profile.experience.flatMap((e) => [e.role, ...e.bullets]),
    ...profile.projects.flatMap((p) => [p.name, p.summary, ...p.bullets]),
  ].join(' ');
  const profileTokens = tokenizeSentences(profileCorpus);
  const jdTokens = tokenizeSentences(`${job.title} ${job.rawJD}`);

  let overlap = 0;
  for (const tok of jdTokens) {
    if (profileTokens.has(tok)) overlap++;
  }
  const rawRespRatio = jdTokens.size > 0 ? overlap / Math.min(jdTokens.size, 45) : 0.4;
  const responsibilitiesAlignment = Math.min(100, Math.max(25, Math.round(rawRespRatio * 100)));

  // 3. Experience & Location Fit
  const requiredYears = extractRequiredYears(job.rawJD);
  let expScore = 90;
  if (requiredYears > 0) {
    const gap = requiredYears - profile.yearsOfExperience;
    if (gap <= 0) expScore = 100;
    else if (gap <= 1) expScore = 82;
    else if (gap <= 2) expScore = 62;
    else expScore = 40;
  }

  let locationBonus = 0;
  if (job.realismBadge === 'LOCAL_PK') {
    const sameCity = job.city.toLowerCase().includes(profile.city.toLowerCase());
    locationBonus = sameCity || /remote|hybrid/i.test(job.city) ? 10 : 0;
  } else if (job.realismBadge === 'REMOTE_GLOBAL' || job.realismBadge === 'SPONSOR_FRIENDLY') {
    locationBonus = 8;
  } else if (job.realismBadge === 'WORK_PERMIT_REQUIRED') {
    locationBonus = -35;
  } else {
    locationBonus = -10;
  }

  const experienceAndLocationFit = Math.min(100, Math.max(15, expScore + locationBonus));
  const overall = Math.round(
    skillsAndStack * 0.45 + responsibilitiesAlignment * 0.3 + experienceAndLocationFit * 0.25
  );

  const rationaleParts: string[] = [];
  if (matchedSkills.length > 0) {
    rationaleParts.push(`Matches ${matchedSkills.slice(0, 4).join(', ')}`);
  }
  if (missingSkills.length > 0) {
    rationaleParts.push(`Missing ${missingSkills.slice(0, 3).join(', ')}`);
  }
  if (requiredYears > profile.yearsOfExperience) {
    rationaleParts.push(
      `Role asks for ${requiredYears}+ yrs vs your ${profile.yearsOfExperience} yrs`
    );
  }
  if (job.realismBadge === 'WORK_PERMIT_REQUIRED') {
    rationaleParts.push('Work authorization restriction lowers feasibility');
  }

  return {
    skillsAndStack,
    responsibilitiesAlignment,
    experienceAndLocationFit,
    overall,
    matchedSkills,
    missingSkills,
    rationale: rationaleParts.join(' · ') || 'Balanced alignment based on verified Master Profile.',
  };
}
