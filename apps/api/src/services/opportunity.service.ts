import type {
  ChecklistItem,
  EligibilityRules,
  RoadmapMatchRequest,
} from '@applyatlas/shared';
import { runAiFallbackChain } from './ai/router.js';
import { buildOpportunityQaPrompt } from './ai/prompts.js';

export interface OpportunityFitResult {
  fitStatus: 'STRONG_FIT' | 'CONDITIONAL_FIT' | 'GAP_TO_CLOSE';
  fitScore: number;
  fitSummary: string;
  metCriteria: string[];
  gapsToClose: string[];
  estimatedChecklistCostUsd: number;
}

export function evaluateOpportunityFit(
  opportunity: {
    title: string;
    country: string;
    eligibilityRules: EligibilityRules;
    checklistItems: ChecklistItem[];
  },
  criteria: Pick<
    RoadmapMatchRequest,
    'cgpa' | 'yearsOfExperience' | 'ieltsScore' | 'hasLanguageTest'
  >
): OpportunityFitResult {
  const rules = opportunity.eligibilityRules;
  const metCriteria: string[] = [];
  const gapsToClose: string[] = [];
  let score = 100;

  if (rules.minCgpa !== undefined) {
    if (criteria.cgpa === undefined) {
      gapsToClose.push(`Minimum ${rules.minCgpa.toFixed(1)} CGPA recommended (enter your CGPA to verify).`);
      score -= 12;
    } else if (criteria.cgpa >= rules.minCgpa) {
      metCriteria.push(`CGPA ${criteria.cgpa.toFixed(2)} meets the ${rules.minCgpa.toFixed(1)}+ benchmark.`);
    } else {
      gapsToClose.push(
        `CGPA ${criteria.cgpa.toFixed(2)} is below the typical ${rules.minCgpa.toFixed(1)} threshold.`
      );
      score -= 28;
    }
  }

  if (rules.minYearsExperience !== undefined && rules.minYearsExperience > 0) {
    const yrs = criteria.yearsOfExperience ?? 0;
    if (yrs >= rules.minYearsExperience) {
      metCriteria.push(`${yrs} yr(s) experience meets the ${rules.minYearsExperience}+ year requirement.`);
    } else {
      gapsToClose.push(
        `Requires ${rules.minYearsExperience}+ years of documented work experience (you entered ${yrs}).`
      );
      score -= 30;
    }
  } else {
    metCriteria.push('Open to fresh graduates without mandatory multi-year experience.');
  }

  if (rules.minIeltsScore !== undefined) {
    if (criteria.ieltsScore && criteria.ieltsScore >= rules.minIeltsScore) {
      metCriteria.push(`IELTS ${criteria.ieltsScore} meets the ${rules.minIeltsScore}+ language requirement.`);
    } else if (criteria.hasLanguageTest && !criteria.ieltsScore) {
      metCriteria.push('Language test reported — confirm sub-band minimums against official portal.');
    } else {
      gapsToClose.push(
        `Language test pending: plan for ${rules.requiredLanguageTests.join(' or ')} (IELTS ${rules.minIeltsScore}+ equivalent).`
      );
      score -= 18;
    }
  }

  if (rules.requiresDegreeAttestation) {
    gapsToClose.push('HEC & MOFA degree/transcript attestation required prior to visa filing.');
  }

  const clampedScore = Math.max(20, Math.min(100, score));
  const fitStatus: OpportunityFitResult['fitStatus'] =
    clampedScore >= 78 ? 'STRONG_FIT' : clampedScore >= 55 ? 'CONDITIONAL_FIT' : 'GAP_TO_CLOSE';

  const fitSummary =
    fitStatus === 'STRONG_FIT'
      ? `Strong match for ${opportunity.country}. Focus on document attestation and submitting before cutoff.`
      : fitStatus === 'CONDITIONAL_FIT'
        ? `Realistic pathway with actionable steps remaining (${gapsToClose[0] ?? 'verify language score'}).`
        : `Major eligibility gap right now: ${gapsToClose[0] ?? 'review official prerequisites'}.`;

  const estimatedChecklistCostUsd = opportunity.checklistItems.reduce(
    (sum, item) => sum + (item.estimatedCostUsd ?? 0),
    0
  );

  return {
    fitStatus,
    fitScore: clampedScore,
    fitSummary,
    metCriteria,
    gapsToClose,
    estimatedChecklistCostUsd,
  };
}

/**
 * Scoped, Grounded Opportunity Q&A (SRS Section 3.8):
 * Anchored strictly to saved opportunity rules and checklist items.
 */
export async function answerGroundedOpportunityQuestion(params: {
  opportunity: {
    title: string;
    country: string;
    deadlineLabel: string;
    officialSourceUrl: string;
    eligibilityRules: EligibilityRules;
    checklistItems: ChecklistItem[];
  };
  question: string;
  userContext?: { cgpa?: number | null; yearsOfExperience?: number; languageTest?: unknown };
}): Promise<{
  answer: string;
  providerUsed: string;
  groundedSourceUrl: string;
  notice?: string;
}> {
  const prompt = buildOpportunityQaPrompt({
    opportunityTitle: params.opportunity.title,
    country: params.opportunity.country,
    eligibilityRules: params.opportunity.eligibilityRules,
    checklistItems: params.opportunity.checklistItems,
    deadlineLabel: params.opportunity.deadlineLabel,
    officialSourceUrl: params.opportunity.officialSourceUrl,
    question: params.question,
    userContext: params.userContext,
  });

  const aiRes = await runAiFallbackChain({
    system: prompt.system,
    user: prompt.user,
    expectJson: false,
  });

  if (aiRes.ok && aiRes.content) {
    return {
      answer: aiRes.content,
      providerUsed: aiRes.provider,
      groundedSourceUrl: params.opportunity.officialSourceUrl,
    };
  }

  // Deterministic grounded fallback strictly quoting saved rules (zero hallucination)
  const rules = params.opportunity.eligibilityRules;
  const q = params.question.toLowerCase();
  const lines: string[] = [];

  if (/cgpa|gpa|grade/i.test(q) && rules.minCgpa !== undefined) {
    lines.push(
      `• CGPA Benchmark: Saved rules for ${params.opportunity.title} list a typical minimum CGPA of ${rules.minCgpa.toFixed(1)} / 4.0.`
    );
  }
  if (/ielts|toefl|language|english|german/i.test(q)) {
    lines.push(
      `• Language Requirement: Accepted tests are ${rules.requiredLanguageTests.join(', ')}${rules.minIeltsScore ? ` (minimum IELTS ${rules.minIeltsScore} equivalent)` : ''}.`
    );
  }
  if (/cost|fund|money|blocked|fee|scholarship|tuition/i.test(q)) {
    lines.push(`• Funding & Costs: ${rules.fundingCoverage}`);
    if (rules.estimatedBlockedAccountOrFundsUsd !== undefined) {
      lines.push(
        `• Estimated Proof of Funds: ~$${rules.estimatedBlockedAccountOrFundsUsd.toLocaleString()} USD.`
      );
    }
  }
  if (/hec|attest|document|checklist|visa|anabin|gre/i.test(q)) {
    const matchedItems = params.opportunity.checklistItems
      .map((c) => `  - ${c.title}: ${c.notes}`)
      .join('\n');
    lines.push(`• Verified Checklist Items:\n${matchedItems}`);
  }
  if (/deadline|when|date|intake/i.test(q)) {
    lines.push(`• Deadline Window: ${params.opportunity.deadlineLabel}`);
  }

  if (lines.length === 0) {
    lines.push(
      `Based strictly on the verified rules saved for ${params.opportunity.title} (${params.opportunity.country}):`
    );
    lines.push(`• Funding: ${rules.fundingCoverage}`);
    lines.push(`• Deadline: ${params.opportunity.deadlineLabel}`);
    for (const note of rules.keyNotes) {
      lines.push(`• ${note}`);
    }
  }

  lines.push(
    `\nAlways verify final policy updates directly on the official portal: ${params.opportunity.officialSourceUrl}`
  );

  return {
    answer: lines.join('\n'),
    providerUsed: aiRes.provider,
    groundedSourceUrl: params.opportunity.officialSourceUrl,
    notice: aiRes.notice,
  };
}
