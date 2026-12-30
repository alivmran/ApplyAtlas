import type {
  DiffItem,
  EmailDraft,
  MasterProfileInput,
  MatchScores,
  ThingsToConsiderItem,
} from '@applyatlas/shared';
import { extractRequiredYears } from './realism.service.js';
import { runAiFallbackChain } from './ai/router.js';
import { buildTailoringPrompt } from './ai/prompts.js';

export interface TailoringOutput {
  tailoredSnapshotCopy: MasterProfileInput;
  diffHistory: DiffItem[];
  thingsToConsider: ThingsToConsiderItem[];
  emailDraft: EmailDraft;
  aiProviderUsed: string;
  failoverTrail: Array<{ provider: string; status: string; reason?: string }>;
  notice?: string;
}

function deepCloneProfile(profile: MasterProfileInput): MasterProfileInput {
  return JSON.parse(JSON.stringify(profile)) as MasterProfileInput;
}

/**
 * Deterministic honesty check: identifies job requirements not present in the Master Profile
 * so ApplyAtlas ALWAYS warns the user honestly instead of inventing skills.
 */
export function buildHonestConsiderations(params: {
  profile: MasterProfileInput;
  rawJD: string;
  matchScores: MatchScores;
  realismBadge: string;
}): ThingsToConsiderItem[] {
  const items: ThingsToConsiderItem[] = [];
  const requiredYears = extractRequiredYears(params.rawJD);

  if (params.matchScores.missingSkills.length > 0) {
    const missingList = params.matchScores.missingSkills.slice(0, 5).join(', ');
    items.push({
      requirement: `Unverified skills requested: ${missingList}`,
      severity: params.matchScores.missingSkills.length >= 3 ? 'HIGH' : 'MEDIUM',
      explanation: `This role asks for ${missingList}. None of these appear in your Master Profile, so ApplyAtlas intentionally left them out of your tailored resume and recruiter email.`,
    });
  }

  if (requiredYears > params.profile.yearsOfExperience) {
    items.push({
      requirement: `${requiredYears}+ years of experience requested`,
      severity: requiredYears - params.profile.yearsOfExperience >= 2 ? 'HIGH' : 'MEDIUM',
      explanation: `The job description asks for ${requiredYears}+ years of experience, while your Master Profile lists ${params.profile.yearsOfExperience} year(s). We emphasized your shipped projects and internships honestly without inflating tenure.`,
    });
  }

  if (params.realismBadge === 'WORK_PERMIT_REQUIRED') {
    items.push({
      requirement: 'Local work authorization required (no visa sponsorship)',
      severity: 'HIGH',
      explanation:
        'This posting explicitly states existing local work authorization is required. Consider prioritizing Sponsor-Friendly, Remote Global, or Local PK roles unless you already hold authorization.',
    });
  } else if (params.realismBadge === 'UNCLEAR') {
    items.push({
      requirement: 'Visa & remote eligibility wording is unclear',
      severity: 'LOW',
      explanation:
        'The posting does not clearly confirm Pakistan remote eligibility or visa sponsorship. Confirm location expectations in your recruiter note before investing interview time.',
    });
  }

  return items;
}

function buildDeterministicFallback(params: {
  profile: MasterProfileInput;
  jobTitle: string;
  company: string;
  recruiterEmail: string | null;
  matchScores: MatchScores;
  tone: 'CONCISE' | 'TECHNICAL' | 'WARM';
}): { diffs: DiffItem[]; emailDraft: EmailDraft } {
  const matched = params.matchScores.matchedSkills.slice(0, 4);
  const matchedPhrase =
    matched.length > 0 ? matched.join(', ') : params.profile.skills.slice(0, 4).join(', ');
  const diffs: DiffItem[] = [];

  // 1. Summary diff
  const tailoredSummary = `${params.profile.summary.replace(/\.$/, '')}. Directly aligned with ${params.company}'s ${params.jobTitle} needs across ${matchedPhrase}.`;
  diffs.push({
    id: 'diff-summary',
    targetType: 'SUMMARY',
    sectionLabel: 'Professional Summary',
    before: params.profile.summary,
    after: tailoredSummary,
    reason: `Front-loads verified stack alignment (${matchedPhrase}) for ${params.jobTitle} without adding unverified claims.`,
    status: 'PENDING',
  });

  // 2. First experience bullet diff (if exists)
  const firstExp = params.profile.experience[0];
  if (firstExp && firstExp.bullets[0]) {
    const before = firstExp.bullets[0];
    const after = `${before.replace(/\.$/, '')}, directly supporting production workflows relevant to ${params.jobTitle}.`;
    diffs.push({
      id: `diff-exp-${firstExp.id}-0`,
      targetType: 'EXPERIENCE_BULLET',
      sectionLabel: `Experience · ${firstExp.company}`,
      entryId: firstExp.id,
      bulletIndex: 0,
      before,
      after,
      reason: 'Connects verified experience directly to the responsibilities highlighted in the job post.',
      status: 'PENDING',
    });
  }

  // 3. First project bullet diff (if exists)
  const firstProj = params.profile.projects[0];
  if (firstProj && firstProj.bullets[0]) {
    const before = firstProj.bullets[0];
    const projStack = firstProj.techStack.slice(0, 3).join(', ');
    const after = projStack
      ? `${before.replace(/\.$/, '')} using ${projStack}.`
      : before;
    if (after !== before) {
      diffs.push({
        id: `diff-proj-${firstProj.id}-0`,
        targetType: 'PROJECT_BULLET',
        sectionLabel: `Project · ${firstProj.name}`,
        entryId: firstProj.id,
        bulletIndex: 0,
        before,
        after,
        reason: 'Surfaces exact technologies already verified in your project metadata.',
        status: 'PENDING',
      });
    }
  }

  const projectHighlight = firstProj
    ? `Recently, I built ${firstProj.name} (${firstProj.techStack.slice(0, 4).join(', ')}), where I ${firstProj.summary.charAt(0).toLowerCase()}${firstProj.summary.slice(1)}`
    : `My background centers on ${matchedPhrase} with hands-on software engineering delivery.`;

  const greeting =
    params.tone === 'WARM'
      ? `Hi ${params.company} Hiring Team,`
      : `Hello ${params.company} Engineering Team,`;

  const body = `${greeting}

I'm reaching out regarding the ${params.jobTitle} opening at ${params.company}. As a software engineer based in ${params.profile.city} working with ${matchedPhrase}, your team's stack stood out immediately.

${projectHighlight}

I've attached a role-tailored resume focused strictly on my verified experience with ${matchedPhrase}${params.profile.links.github ? ` and my code is available at ${params.profile.links.github}` : ''}. Would welcome a brief conversation if my background aligns with what you're looking for.

Best regards,`;

  const coverLetter = `${greeting}

I am writing to apply for the ${params.jobTitle} position at ${params.company}. ${params.profile.summary}

${projectHighlight} ${firstExp ? `During my time as ${firstExp.role} at ${firstExp.company}, I ${firstExp.bullets[0]?.charAt(0).toLowerCase() ?? ''}${firstExp.bullets[0]?.slice(1) ?? ''}` : ''}

I appreciate your time reviewing my application and would be glad to share a walkthrough of my projects and code.`;

  return {
    diffs,
    emailDraft: {
      subject: `Application: ${params.jobTitle} — ${matched.slice(0, 2).join(' / ') || 'Software Engineer'}`,
      body,
      coverLetter,
      recipientEmail: params.recruiterEmail,
    },
  };
}

/**
 * Applies ONLY ACCEPTED diff items onto a clean copy of the Master Profile.
 * Rejected or Pending items leave the base text untouched.
 * Never mutates the original MasterProfile record.
 */
export function applyDiffsToSnapshot(
  masterProfile: MasterProfileInput,
  diffs: DiffItem[]
): MasterProfileInput {
  const snapshot = deepCloneProfile(masterProfile);

  for (const diff of diffs) {
    if (diff.status !== 'ACCEPTED') continue;

    if (diff.targetType === 'SUMMARY') {
      snapshot.summary = diff.after;
    } else if (
      diff.targetType === 'EXPERIENCE_BULLET' &&
      diff.entryId !== undefined &&
      diff.bulletIndex !== undefined
    ) {
      const exp = snapshot.experience.find((e) => e.id === diff.entryId);
      if (exp && exp.bullets[diff.bulletIndex] !== undefined) {
        exp.bullets[diff.bulletIndex] = diff.after;
      }
    } else if (
      diff.targetType === 'PROJECT_BULLET' &&
      diff.entryId !== undefined &&
      diff.bulletIndex !== undefined
    ) {
      const proj = snapshot.projects.find((p) => p.id === diff.entryId);
      if (proj && proj.bullets[diff.bulletIndex] !== undefined) {
        proj.bullets[diff.bulletIndex] = diff.after;
      }
    }
  }

  return snapshot;
}

export async function generateTailoredApplicationMaterials(params: {
  profile: MasterProfileInput;
  jobTitle: string;
  company: string;
  rawJD: string;
  recruiterEmail: string | null;
  realismBadge: string;
  matchScores: MatchScores;
  tone: 'CONCISE' | 'TECHNICAL' | 'WARM';
  focusNote?: string;
  simulateRateLimit?: boolean;
}): Promise<TailoringOutput> {
  const baseConsiderations = buildHonestConsiderations({
    profile: params.profile,
    rawJD: params.rawJD,
    matchScores: params.matchScores,
    realismBadge: params.realismBadge,
  });

  const prompt = buildTailoringPrompt({
    profile: params.profile,
    jobTitle: params.jobTitle,
    company: params.company,
    rawJD: params.rawJD,
    tone: params.tone,
    focusNote: params.focusNote,
  });

  const aiRes = await runAiFallbackChain(
    { system: prompt.system, user: prompt.user, expectJson: true },
    { simulatePrimaryRateLimit: params.simulateRateLimit }
  );

  if (aiRes.ok && aiRes.content) {
    try {
      const cleaned = aiRes.content.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      const parsed = JSON.parse(cleaned) as {
        diffs?: Array<Omit<DiffItem, 'status'>>;
        thingsToConsider?: ThingsToConsiderItem[];
        emailDraft?: { subject?: string; body?: string; coverLetter?: string };
      };

      const diffs: DiffItem[] = (parsed.diffs ?? []).slice(0, 8).map((d, idx) => ({
        id: d.id || `diff-ai-${idx}`,
        targetType: d.targetType ?? 'SUMMARY',
        sectionLabel: d.sectionLabel || 'Profile Section',
        entryId: d.entryId,
        bulletIndex: d.bulletIndex,
        before: String(d.before ?? ''),
        after: String(d.after ?? ''),
        reason: String(d.reason ?? 'Tailored for role alignment.'),
        status: 'PENDING',
      }));

      const mergedConsiderations = [
        ...baseConsiderations,
        ...(parsed.thingsToConsider ?? []).filter(
          (item) =>
            !baseConsiderations.some(
              (b) => b.requirement.toLowerCase() === String(item.requirement).toLowerCase()
            )
        ),
      ].slice(0, 6);

      const fallback = buildDeterministicFallback(params);
      const emailDraft: EmailDraft = {
        subject: parsed.emailDraft?.subject?.trim() || fallback.emailDraft.subject,
        body: parsed.emailDraft?.body?.trim() || fallback.emailDraft.body,
        coverLetter: parsed.emailDraft?.coverLetter?.trim() || fallback.emailDraft.coverLetter,
        recipientEmail: params.recruiterEmail,
      };

      const finalDiffs = diffs.length > 0 ? diffs : fallback.diffs;

      return {
        tailoredSnapshotCopy: deepCloneProfile(params.profile),
        diffHistory: finalDiffs,
        thingsToConsider: mergedConsiderations,
        emailDraft,
        aiProviderUsed: aiRes.provider,
        failoverTrail: aiRes.failoverTrail,
      };
    } catch {
      // Fall through cleanly to deterministic engine if LLM emitted malformed JSON
    }
  }

  const fallback = buildDeterministicFallback(params);
  return {
    tailoredSnapshotCopy: deepCloneProfile(params.profile),
    diffHistory: fallback.diffs,
    thingsToConsider: baseConsiderations,
    emailDraft: fallback.emailDraft,
    aiProviderUsed: aiRes.provider,
    failoverTrail: aiRes.failoverTrail,
    notice: aiRes.notice,
  };
}
