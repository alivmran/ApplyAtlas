import { describe, expect, it } from 'vitest';
import type { MasterProfileInput } from '@applyatlas/shared';
import { assertSafeExternalUrl, isPrivateIp } from '../lib/ssrf.js';
import { decryptSecret, encryptSecret, hashPassword, verifyPassword } from '../lib/crypto.js';
import { sanitizeForAiPrompt } from '../services/ai/prompts.js';
import { assessRealismDeterministic, extractSkillsDeterministic } from '../services/realism.service.js';
import { computeMatchScores } from '../services/matching.service.js';
import {
  applyDiffsToSnapshot,
  generateTailoredApplicationMaterials,
} from '../services/tailoring.service.js';
import { evaluateOpportunityFit } from '../services/opportunity.service.js';

const SAMPLE_PROFILE: MasterProfileInput = {
  headline: 'BS Software Engineering Graduate | TypeScript, React, Node.js',
  summary: 'Software engineering graduate from Lahore building full-stack SaaS web apps with TypeScript, React, and PostgreSQL.',
  city: 'Lahore',
  yearsOfExperience: 1,
  cgpa: 3.45,
  skills: ['TypeScript', 'React', 'Node.js', 'Express', 'PostgreSQL', 'Docker', 'Git'],
  education: [
    {
      id: 'edu-1',
      institution: 'FAST-NUCES Lahore',
      degree: 'BS Software Engineering',
      field: 'Software Engineering',
      startYear: 2022,
      endYear: 2026,
      cgpa: 3.45,
      highlights: [],
    },
  ],
  experience: [
    {
      id: 'exp-1',
      company: 'KoderLabs',
      role: 'SE Intern',
      location: 'Lahore',
      startDate: 'Jun 2025',
      endDate: 'Sep 2025',
      bullets: ['Built React TypeScript onboarding flows backed by Express APIs.'],
    },
  ],
  projects: [
    {
      id: 'proj-1',
      name: 'PulseWatch',
      techStack: ['TypeScript', 'Node.js', 'PostgreSQL', 'Redis'],
      url: 'https://github.com/demo/pulsewatch',
      summary: 'Distributed uptime monitor with alerting.',
      bullets: ['Processed 1,200 scheduled health checks per minute using Redis queues.'],
    },
  ],
  links: { github: 'https://github.com/demo' },
  targetCountries: ['Germany', 'Netherlands'],
  languageTest: { test: 'IELTS', score: '7.0' },
};

describe('Security primitives', () => {
  it('blocks private IPv4/IPv6 ranges and SSRF targets', async () => {
    expect(isPrivateIp('127.0.0.1')).toBe(true);
    expect(isPrivateIp('169.254.169.254')).toBe(true);
    expect(isPrivateIp('10.0.0.5')).toBe(true);
    expect(isPrivateIp('192.168.1.10')).toBe(true);
    expect(isPrivateIp('::1')).toBe(true);
    expect(isPrivateIp('8.8.8.8')).toBe(false);

    await expect(assertSafeExternalUrl('http://localhost:4000/secret')).rejects.toThrow();
    await expect(assertSafeExternalUrl('http://169.254.169.254/latest/meta-data')).rejects.toThrow();
    await expect(assertSafeExternalUrl('file:///etc/passwd')).rejects.toThrow();
    await expect(assertSafeExternalUrl('http://user:pass@example.com')).rejects.toThrow();
  });

  it('encrypts and decrypts secrets with AES-256-GCM and rejects tampering', () => {
    const plaintext = JSON.stringify({ host: 'smtp.gmail.com', pass: 'app-secret-123' });
    const encrypted = encryptSecret(plaintext);
    expect(encrypted).not.toContain('app-secret-123');
    expect(decryptSecret(encrypted)).toBe(plaintext);

    const tampered = `${encrypted.slice(0, -4)}AAAA`;
    expect(() => decryptSecret(tampered)).toThrow();
  });

  it('hashes and verifies passwords with Argon2id', async () => {
    const hash = await hashPassword('StrongPass123!');
    expect(hash).toContain('$argon2id$');
    expect(await verifyPassword(hash, 'StrongPass123!')).toBe(true);
    expect(await verifyPassword(hash, 'WrongPass123!')).toBe(false);
  });

  it('redacts Pakistani CNICs and secrets before AI prompt calls', () => {
    const clean = sanitizeForAiPrompt('My CNIC is 35202-1234567-1 and password: mySecret99');
    expect(clean).not.toContain('35202-1234567-1');
    expect(clean).toContain('[REDACTED_CNIC]');
    expect(clean).not.toContain('mySecret99');
  });
});

describe('Realism signals & 3-part matching', () => {
  it('classifies all 5 realism badges deterministically', () => {
    expect(
      assessRealismDeterministic({ rawJD: 'On-site React developer in Lahore, Pakistan.' }).badge
    ).toBe('LOCAL_PK');
    expect(
      assessRealismDeterministic({ rawJD: 'Open to worldwide remote engineers anywhere.' }).badge
    ).toBe('REMOTE_GLOBAL');
    expect(
      assessRealismDeterministic({ rawJD: 'Berlin role offering EU Blue Card visa sponsorship and relocation package.' }).badge
    ).toBe('SPONSOR_FRIENDLY');
    expect(
      assessRealismDeterministic({ rawJD: 'Must hold existing right to work in the UK without sponsorship.' }).badge
    ).toBe('WORK_PERMIT_REQUIRED');
    expect(
      assessRealismDeterministic({ rawJD: 'Seeking a passionate full-stack developer for our growing product team.' }).badge
    ).toBe('UNCLEAR');
  });

  it('computes 3-part Beyond-Keyword match scores and missing skills', () => {
    const jd =
      'Hiring Backend Engineer with TypeScript, Node.js, PostgreSQL, and Kubernetes. Requires 3+ years of production experience.';
    const stack = extractSkillsDeterministic(jd);
    const scores = computeMatchScores({
      profile: SAMPLE_PROFILE,
      job: {
        title: 'Backend Engineer',
        stack,
        city: 'Berlin',
        rawJD: jd,
        realismBadge: 'SPONSOR_FRIENDLY',
      },
    });

    expect(scores.matchedSkills).toContain('TypeScript');
    expect(scores.missingSkills).toContain('Kubernetes');
    expect(scores.skillsAndStack).toBeGreaterThan(0);
    expect(scores.overall).toBeGreaterThan(0);
  });
});

describe('Tailoring isolation, honest considerations, and AI failover (SRS AC #2 & #5)', () => {
  it('triggers failover on simulated rate-limit, keeps Master Profile immutable, and flags unverified skills honestly', async () => {
    const jd =
      'Backend Engineer requiring TypeScript, Node.js, PostgreSQL, Kubernetes, and 3+ years of production experience. Relocation and visa sponsorship provided.';
    const matchScores = computeMatchScores({
      profile: SAMPLE_PROFILE,
      job: {
        title: 'Backend Engineer',
        stack: ['TypeScript', 'Node.js', 'PostgreSQL', 'Kubernetes'],
        city: 'Berlin',
        rawJD: jd,
        realismBadge: 'SPONSOR_FRIENDLY',
      },
    });

    const originalSummary = SAMPLE_PROFILE.summary;
    const output = await generateTailoredApplicationMaterials({
      profile: SAMPLE_PROFILE,
      jobTitle: 'Backend Engineer',
      company: 'NordicPay',
      rawJD: jd,
      recruiterEmail: 'hiring@nordicpay.de',
      realismBadge: 'SPONSOR_FRIENDLY',
      matchScores,
      tone: 'CONCISE',
      simulateRateLimit: true,
    });

    // Failover trail must record simulated primary rate limit
    expect(output.failoverTrail[0]?.status).toBe('RATE_LIMITED');
    // Honest Things to Consider must flag Kubernetes and 3+ years gap
    const combinedFlags = output.thingsToConsider.map((t) => `${t.requirement} ${t.explanation}`).join(' ');
    expect(combinedFlags).toContain('Kubernetes');
    expect(combinedFlags).toContain('3+ years');

    // Accept the summary diff and verify Master Profile stays untouched
    const acceptedDiffs = output.diffHistory.map((d, idx) =>
      idx === 0 ? { ...d, status: 'ACCEPTED' as const } : d
    );
    const recomputed = applyDiffsToSnapshot(SAMPLE_PROFILE, acceptedDiffs);
    expect(recomputed.summary).not.toBe(originalSummary);
    expect(SAMPLE_PROFILE.summary).toBe(originalSummary);
  });
});

describe('Global Opportunity Fit Evaluator', () => {
  it('correctly scores strong vs gap pathways', () => {
    const fit = evaluateOpportunityFit(
      {
        title: 'Germany Public MSc CS',
        country: 'Germany',
        eligibilityRules: {
          minCgpa: 2.8,
          minYearsExperience: 0,
          requiredLanguageTests: ['IELTS', 'TOEFL'],
          minIeltsScore: 6.5,
          requiresDegreeAttestation: true,
          fundingCoverage: 'Zero tuition',
          keyNotes: [],
        },
        checklistItems: [
          {
            id: 'c1',
            title: 'HEC Attestation',
            category: 'ATTESTATION',
            estimatedCostUsd: 45,
            notes: 'HEC portal',
            required: true,
          },
        ],
      },
      { cgpa: 3.45, yearsOfExperience: 1, ieltsScore: 7.0, hasLanguageTest: true }
    );

    expect(fit.fitStatus).toBe('STRONG_FIT');
    expect(fit.estimatedChecklistCostUsd).toBe(45);
  });
});
