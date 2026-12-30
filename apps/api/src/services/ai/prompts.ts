import type { MasterProfileInput } from '@applyatlas/shared';

/**
 * Strips sensitive identifiers (Pakistani CNICs, passport patterns, secret tokens)
 * before sending any text to external free-tier AI APIs (SRS Section 6).
 */
export function sanitizeForAiPrompt(input: string): string {
  return input
    .replace(/\b\d{5}-\d{7}-\d\b/g, '[REDACTED_CNIC]')
    .replace(/\b(?:sk|ghp|AIza|gsk_)[A-Za-z0-9_-]{16,}\b/g, '[REDACTED_SECRET]')
    .replace(/\bpassword\s*[:=]\s*\S+/gi, 'password: [REDACTED]');
}

export function buildTailoringPrompt(params: {
  profile: MasterProfileInput;
  jobTitle: string;
  company: string;
  rawJD: string;
  tone: 'CONCISE' | 'TECHNICAL' | 'WARM';
  focusNote?: string;
}): { system: string; user: string } {
  const system = `You are ApplyAtlas's strict, honest career editor.
CRITICAL INTEGRITY RULES:
1. NEVER invent skills, tools, frameworks, employers, certifications, or years of experience that are NOT present in the candidate's Master Profile.
2. Only rephrase, tighten, and reorder existing verified Master Profile facts to highlight relevance to the target job.
3. For every requirement in the job description that is NOT supported by the Master Profile (e.g., Kubernetes, 3+ years experience, specific cloud certs), explicitly list it under "thingsToConsider" explaining that it was intentionally left out.
4. Return ONLY valid JSON matching the exact schema requested—no markdown fences, no commentary.`;

  const safeProfile = sanitizeForAiPrompt(JSON.stringify(params.profile));
  const safeJd = sanitizeForAiPrompt(params.rawJD.slice(0, 6000));

  const user = `Target Role: ${params.jobTitle} at ${params.company}
Preferred Tone: ${params.tone}
${params.focusNote ? `Candidate Focus Note: ${sanitizeForAiPrompt(params.focusNote)}` : ''}

Candidate Master Profile JSON:
${safeProfile}

Job Description:
${safeJd}

Return JSON with this exact structure:
{
  "diffs": [
    {
      "id": "diff-summary",
      "targetType": "SUMMARY",
      "sectionLabel": "Professional Summary",
      "before": "<exact original text from profile>",
      "after": "<tailored grounded rewrite>",
      "reason": "<1-sentence why this improves relevance>"
    },
    {
      "id": "diff-exp-1",
      "targetType": "EXPERIENCE_BULLET",
      "sectionLabel": "Experience · <company>",
      "entryId": "<entry id>",
      "bulletIndex": 0,
      "before": "<exact original bullet>",
      "after": "<grounded tighter bullet>",
      "reason": "<1-sentence reason>"
    }
  ],
  "thingsToConsider": [
    {
      "requirement": "<missing skill or years requirement>",
      "severity": "HIGH" | "MEDIUM" | "LOW",
      "explanation": "<honest note stating it was intentionally left out of the resume and email>"
    }
  ],
  "emailDraft": {
    "subject": "<concise role-specific subject line>",
    "body": "<concise 110-160 word recruiter email grounded strictly in real projects/experience>",
    "coverLetter": "<2-3 crisp paragraphs grounded strictly in Master Profile>"
  }
}`;

  return { system, user };
}

export function buildOpportunityQaPrompt(params: {
  opportunityTitle: string;
  country: string;
  eligibilityRules: unknown;
  checklistItems: unknown;
  deadlineLabel: string;
  officialSourceUrl: string;
  question: string;
  userContext?: { cgpa?: number | null; yearsOfExperience?: number; languageTest?: unknown };
}): { system: string; user: string } {
  const system = `You are ApplyAtlas's grounded international pathway advisor.
Answer the student's question STRICTLY using the verified opportunity rules and checklist provided below.
If the provided rules do not state a specific policy, say clearly: "The verified rules saved for this opportunity do not specify this — verify directly on the official portal" and cite the officialSourceUrl.
Never invent scholarship amounts, visa fees, or eligibility exceptions. Keep answers clear, direct, and structured.`;

  const user = `Opportunity: ${params.opportunityTitle} (${params.country})
Deadline: ${params.deadlineLabel}
Official Portal: ${params.officialSourceUrl}
Verified Eligibility Rules: ${JSON.stringify(params.eligibilityRules)}
Verified Checklist: ${JSON.stringify(params.checklistItems)}
${params.userContext ? `Applicant Snapshot: ${JSON.stringify(params.userContext)}` : ''}

Student Question: ${sanitizeForAiPrompt(params.question)}`;

  return { system, user };
}
