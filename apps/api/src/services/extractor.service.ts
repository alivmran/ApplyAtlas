import * as cheerio from 'cheerio';
import type { RealismBadge } from '@applyatlas/shared';
import { prisma } from '../lib/prisma.js';
import { sha256 } from '../lib/crypto.js';
import { safeFetchText } from '../lib/ssrf.js';
import {
  assessRealismDeterministic,
  extractRecruiterEmail,
  extractSkillsDeterministic,
} from './realism.service.js';

export interface ExtractionOutcome {
  blocked: boolean;
  blockReason?: string;
  needsManualPaste: boolean;
  cached: boolean;
  extracted?: {
    sourceUrl: string | null;
    title: string;
    company: string;
    city: string;
    workMode: string;
    stack: string[];
    recruiterEmail: string | null;
    rawJD: string;
    realismBadge: RealismBadge;
    realismReason: string;
  };
}

function detectCityAndWorkMode(text: string, fallbackCity?: string): { city: string; workMode: string } {
  const cities = ['Karachi', 'Lahore', 'Islamabad', 'Rawalpindi', 'Berlin', 'London', 'Amsterdam', 'Munich', 'Remote'];
  const foundCity =
    fallbackCity ||
    cities.find((c) => new RegExp(`\\b${c}\\b`, 'i').test(text)) ||
    'Remote';

  let workMode = 'Hybrid';
  if (/\bon-?site\b/i.test(text)) workMode = 'On-site';
  else if (/\bhybrid\b/i.test(text)) workMode = 'Hybrid';
  else if (/\bremote\b/i.test(text)) workMode = 'Remote';

  return { city: foundCity, workMode };
}

function inferTitleAndCompanyFromText(rawText: string, fallbackTitle?: string, fallbackCompany?: string) {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 2);

  const title = fallbackTitle || lines[0]?.slice(0, 110) || 'Software Engineering Role';
  const companyMatch = rawText.match(/(?:at|company\s*:|employer\s*:)\s*([A-Z][A-Za-z0-9&.\- ]{1,50})/);
  const company = fallbackCompany || companyMatch?.[1]?.trim() || 'Target Company';
  return { title, company };
}

function isLoginOrCaptchaWall(html: string, status: number): string | null {
  if (status === 401 || status === 403 || status === 429 || status === 999) {
    return `Target site blocked automated fetching (HTTP ${status}). Paste the raw job description text below or use the ApplyAtlas Bookmarklet.`;
  }
  const lower = html.toLowerCase();
  if (
    lower.includes('captcha') ||
    lower.includes('verify you are human') ||
    lower.includes('cf-challenge') ||
    lower.includes('authwall') ||
    lower.includes('sign in to view')
  ) {
    return 'This job board returned a login wall or anti-bot challenge. Paste the raw job description text directly below—no data is lost.';
  }
  return null;
}

/**
 * Extracts structured job data from a URL (SSRF-safe) or raw pasted text,
 * using SHA-256 JD caching in Postgres and rules-first realism classification.
 */
export async function extractJobPayload(input: {
  url?: string;
  rawText?: string;
  title?: string;
  company?: string;
  city?: string;
  recruiterEmail?: string;
}): Promise<ExtractionOutcome> {
  let rawJD = input.rawText?.trim() ?? '';
  let title = input.title?.trim() ?? '';
  let company = input.company?.trim() ?? '';
  let sourceUrl: string | null = input.url?.trim() ?? null;

  // Fetch URL only if rawText wasn't already provided (e.g., Link-Drop mode)
  if (sourceUrl && !rawJD) {
    try {
      const fetched = await safeFetchText(sourceUrl);
      const wallReason = isLoginOrCaptchaWall(fetched.body, fetched.status);
      if (wallReason) {
        return {
          blocked: true,
          blockReason: wallReason,
          needsManualPaste: true,
          cached: false,
        };
      }

      const $ = cheerio.load(fetched.body);
      $('script, style, nav, footer, noscript, iframe, svg').remove();

      const ogTitle =
        $('meta[property="og:title"]').attr('content') ||
        $('h1').first().text() ||
        $('title').text() ||
        '';
      const ogSite =
        $('meta[property="og:site_name"]').attr('content') ||
        new URL(fetched.finalUrl).hostname.replace(/^www\./, '').split('.')[0] ||
        '';

      const mainText = ($('main').text() || $('article').text() || $('body').text() || '')
        .replace(/\s+/g, ' ')
        .trim();

      if (mainText.length < 80) {
        return {
          blocked: true,
          blockReason:
            'Page content appears JavaScript-rendered or empty. Paste the job description text below or capture it with the ApplyAtlas Bookmarklet.',
          needsManualPaste: true,
          cached: false,
        };
      }

      rawJD = mainText.slice(0, 15000);
      if (!title) title = ogTitle.trim().slice(0, 140);
      if (!company) company = ogSite.trim().slice(0, 100);
      sourceUrl = fetched.finalUrl;
    } catch (err) {
      return {
        blocked: true,
        blockReason:
          err instanceof Error
            ? `${err.message} Paste the raw job description text below to continue.`
            : 'Could not reach URL. Paste the raw job description text below.',
        needsManualPaste: true,
        cached: false,
      };
    }
  }

  const inferred = inferTitleAndCompanyFromText(rawJD, title || undefined, company || undefined);
  title = inferred.title;
  company = inferred.company;

  const { city, workMode } = detectCityAndWorkMode(rawJD, input.city);
  const recruiterEmail = input.recruiterEmail || extractRecruiterEmail(rawJD);
  const jdHash = sha256(`${title.toLowerCase()}|${company.toLowerCase()}|${rawJD.slice(0, 4000)}`);

  // Check JD analysis cache in PostgreSQL (SRS Section 4)
  let cached = false;
  let realismBadge: RealismBadge;
  let realismReason: string;
  let stack: string[];

  const existingCache = await prisma.jdCache
    .findUnique({ where: { jdHash } })
    .catch(() => null);
  if (existingCache && existingCache.expiresAt > new Date()) {
    cached = true;
    realismBadge = existingCache.realismBadge;
    realismReason = existingCache.realismReason;
    stack = existingCache.extractedStack;
  } else {
    const assessment = assessRealismDeterministic({ title, city, rawJD });
    realismBadge = assessment.badge;
    realismReason = assessment.reason;
    stack = extractSkillsDeterministic(`${title} ${rawJD}`);

    await prisma.jdCache
      .upsert({
        where: { jdHash },
        update: {
          realismBadge,
          realismReason,
          extractedStack: stack,
          parsedStructure: { city, workMode },
          providerUsed: 'rules-engine',
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
        create: {
          jdHash,
          realismBadge,
          realismReason,
          extractedStack: stack,
          parsedStructure: { city, workMode },
          providerUsed: 'rules-engine',
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
      })
      .catch(() => {
        // Non-fatal if DB cache write races or DB is in guest preview
      });
  }

  return {
    blocked: false,
    needsManualPaste: false,
    cached,
    extracted: {
      sourceUrl,
      title,
      company,
      city,
      workMode,
      stack,
      recruiterEmail,
      rawJD,
      realismBadge,
      realismReason,
    },
  };
}
