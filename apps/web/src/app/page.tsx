'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { Job } from '@applyatlas/shared';
import {
  ArrowRight,
  Check,
  Compass,
  FileDiff,
  Globe2,
  Link2,
  Moon,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useTheme } from '@/components/ThemeProvider';
import { useAuth } from '@/components/AuthProvider';
import { RealismBadgePill } from '@/components/RealismBadgePill';
import { ScoreStrip } from '@/components/ScoreStrip';

interface RoadmapPreviewResult {
  id: string;
  title: string;
  country: string;
  trackType: string;
  deadlineLabel: string;
  fit: {
    fitStatus: string;
    fitScore: number;
    fitSummary: string;
    gapsToClose: string[];
  };
}

export default function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();

  // Progressive Onboarding live widget (SRS Section 3.9)
  const [tab, setTab] = useState<'job' | 'roadmap'>('job');
  const [jobUrl, setJobUrl] = useState('');
  const [rawJd, setRawJd] = useState('');
  const [needsPaste, setNeedsPaste] = useState(false);
  const [jobLoading, setJobLoading] = useState(false);
  const [jobError, setJobError] = useState<string | null>(null);
  const [previewJob, setPreviewJob] = useState<Job | null>(null);

  const [country, setCountry] = useState('Germany');
  const [cgpa, setCgpa] = useState('3.4');
  const [ielts, setIelts] = useState('7.0');
  const [roadmapLoading, setRoadmapLoading] = useState(false);
  const [roadmapResults, setRoadmapResults] = useState<RoadmapPreviewResult[]>([]);
  const [roadmapError, setRoadmapError] = useState<string | null>(null);

  const handlePreviewJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setJobError(null);
    setJobLoading(true);
    try {
      const res = await api.post<{
        blocked: boolean;
        needsManualPaste: boolean;
        blockReason?: string;
        job: Job | null;
      }>('/api/v1/jobs/extract', {
        url: jobUrl.trim() || undefined,
        rawText: rawJd.trim() || undefined,
      });
      if (res.blocked || !res.job) {
        setNeedsPaste(true);
        setJobError(res.blockReason || 'Site blocked automatic fetching. Paste the job description below.');
      } else {
        setPreviewJob(res.job);
        setNeedsPaste(false);
      }
    } catch (err) {
      setJobError(err instanceof ApiError ? err.message : 'Unable to reach API server right now.');
    } finally {
      setJobLoading(false);
    }
  };

  const handlePreviewRoadmap = async (e: React.FormEvent) => {
    e.preventDefault();
    setRoadmapError(null);
    setRoadmapLoading(true);
    try {
      const res = await api.post<{ results: RoadmapPreviewResult[] }>('/api/v1/opportunities/match', {
        country,
        cgpa: Number.parseFloat(cgpa) || undefined,
        ieltsScore: Number.parseFloat(ielts) || undefined,
        hasLanguageTest: Boolean(ielts.trim()),
      });
      setRoadmapResults(res.results.slice(0, 2));
    } catch (err) {
      setRoadmapError(
        err instanceof ApiError ? err.message : 'Unable to fetch roadmap preview right now.'
      );
    } finally {
      setRoadmapLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--bg-canvas)' }}>
      {/* Top Navigation */}
      <header
        className="border-b sticky top-0 z-30"
        style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)' }}
      >
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2 font-semibold text-base tracking-tight">
            <Compass className="h-5 w-5" style={{ color: 'var(--accent)' }} strokeWidth={1.75} />
            <span>ApplyAtlas</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm" style={{ color: 'var(--ink-secondary)' }}>
            <Link href="/jobs" className="hover:underline">
              Pakistan SE Jobs
            </Link>
            <Link href="/opportunities" className="hover:underline">
              Global Roadmaps
            </Link>
            <a href="#diff-integrity" className="hover:underline">
              Diff Transparency
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="btn-secondary rounded-md p-2"
            >
              {theme === 'light' ? (
                <Moon className="h-4 w-4" strokeWidth={1.75} />
              ) : (
                <Sun className="h-4 w-4" strokeWidth={1.75} />
              )}
            </button>
            {user ? (
              <Link
                href="/dashboard"
                className="btn-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-sm font-medium"
              >
                <span>Open Workspace</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="btn-secondary rounded-md px-3.5 py-2 text-sm font-medium"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className="btn-primary rounded-md px-4 py-2 text-sm font-medium"
                >
                  Create free account
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero + Live Progressive Onboarding Workbench */}
        <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-12 pb-16 lg:pt-16 lg:pb-24">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-6 space-y-6">
              <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[3.5rem] leading-[1.06] tracking-[-0.02em] text-balance">
                Apply to local engineering roles and plan your global move—without losing the truth.
              </h1>

              <p
                className="text-base sm:text-lg leading-relaxed max-w-[60ch]"
                style={{ color: 'var(--ink-secondary)' }}
              >
                ApplyAtlas is built for software engineering students and graduates in Pakistan.
                Drop any job link for a sponsorship realism check and 3-part match score, review
                line-by-line resume diffs on isolated copies, and track verified Europe &amp; North
                America study, scholarship, and visa checklists.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href={user ? '/dashboard' : '/register'}
                  className="btn-primary inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-sm font-medium"
                >
                  <span>Start your Master Profile</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </Link>
                <Link
                  href="/opportunities"
                  className="btn-secondary inline-flex items-center gap-2 rounded-md px-4 py-2.5 text-sm font-medium"
                >
                  <Globe2 className="h-4 w-4" strokeWidth={1.75} />
                  <span>Explore Europe &amp; NA pathways</span>
                </Link>
              </div>

              <dl
                className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-6 border-t text-sm"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <div>
                  <dt className="font-medium">Master CV untouched</dt>
                  <dd className="text-xs mt-0.5" style={{ color: 'var(--ink-muted)' }}>
                    Isolated snapshot per role
                  </dd>
                </div>
                <div>
                  <dt className="font-medium">Rules-first realism</dt>
                  <dd className="text-xs mt-0.5" style={{ color: 'var(--ink-muted)' }}>
                    PK, Remote &amp; Visa flags
                  </dd>
                </div>
                <div>
                  <dt className="font-medium">Zero-spend resilient</dt>
                  <dd className="text-xs mt-0.5" style={{ color: 'var(--ink-muted)' }}>
                    Multi-provider AI failover
                  </dd>
                </div>
              </dl>
            </div>

            {/* Interactive Progressive Onboarding Panel */}
            <div className="lg:col-span-6 surface-panel rounded-xl p-5 sm:p-6 space-y-5 shadow-[0_12px_32px_rgba(20,22,26,0.06)]">
              <div className="flex items-center justify-between gap-2 pb-3 border-b" style={{ borderColor: 'var(--border-hairline)' }}>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setTab('job')}
                    className="rounded-md px-3 py-1.5 text-xs font-medium transition-colors"
                    style={{
                      backgroundColor: tab === 'job' ? 'var(--accent-soft)' : 'transparent',
                      color: tab === 'job' ? 'var(--accent)' : 'var(--ink-secondary)',
                      border: tab === 'job' ? '1px solid var(--accent-border)' : '1px solid transparent',
                    }}
                  >
                    Try Link Drop
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('roadmap')}
                    className="rounded-md px-3 py-1.5 text-xs font-medium transition-colors"
                    style={{
                      backgroundColor: tab === 'roadmap' ? 'var(--accent-soft)' : 'transparent',
                      color: tab === 'roadmap' ? 'var(--accent)' : 'var(--ink-secondary)',
                      border: tab === 'roadmap' ? '1px solid var(--accent-border)' : '1px solid transparent',
                    }}
                  >
                    Try Destination Matcher
                  </button>
                </div>
                <span className="font-data text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                  No signup required
                </span>
              </div>

              {tab === 'job' ? (
                <form onSubmit={handlePreviewJob} className="space-y-3.5">
                  <div className="space-y-1.5">
                    <label htmlFor="preview-url" className="block text-xs font-medium">
                      Paste a job URL (or leave blank and paste the JD directly)
                    </label>
                    <div className="relative">
                      <Link2
                        className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2"
                        style={{ color: 'var(--ink-muted)' }}
                        strokeWidth={1.75}
                      />
                      <input
                        id="preview-url"
                        type="url"
                        value={jobUrl}
                        onChange={(e) => setJobUrl(e.target.value)}
                        placeholder="https://company.com/careers/backend-engineer"
                        className="input-field w-full rounded-md pl-9 pr-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label htmlFor="preview-jd" className="block text-xs font-medium">
                        {needsPaste ? 'Site blocked fetch — paste raw job description here' : 'Or paste raw job description'}
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setRawJd(
                            'Backend Engineer (Berlin) — NordicPay GmbH offers EU Blue Card visa sponsorship and relocation assistance. Requirements: TypeScript, Node.js, PostgreSQL, Docker, Kubernetes, and 3+ years production experience.'
                          )
                        }
                        className="text-xs font-medium underline"
                        style={{ color: 'var(--accent)' }}
                      >
                        Load sample JD
                      </button>
                    </div>
                    <textarea
                      id="preview-jd"
                      rows={4}
                      value={rawJd}
                      onChange={(e) => setRawJd(e.target.value)}
                      placeholder="Paste requirements, location, and visa wording to test realism detection and 3-part matching..."
                      className="input-field w-full rounded-md p-3 text-sm resize-none"
                    />
                  </div>

                  {jobError && (
                    <div
                      className="rounded-md p-3 text-xs"
                      style={{
                        backgroundColor: 'var(--warn-bg)',
                        border: '1px solid var(--warn-border)',
                        color: 'var(--warn-ink)',
                      }}
                    >
                      {jobError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={jobLoading || (!jobUrl.trim() && !rawJd.trim())}
                    className="btn-primary w-full rounded-md py-2.5 text-sm font-medium"
                  >
                    {jobLoading ? 'Analyzing realism & match score...' : 'Run Realism & Match Check'}
                  </button>

                  {previewJob && (
                    <div
                      className="rounded-lg p-4 space-y-3"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        border: '1px solid var(--border-hairline)',
                      }}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold">{previewJob.title}</p>
                          <p className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                            {previewJob.company} · {previewJob.city}
                          </p>
                        </div>
                        <RealismBadgePill
                          badge={previewJob.realismBadge}
                          reason={previewJob.realismReason}
                        />
                      </div>
                      <p className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                        {previewJob.realismReason}
                      </p>
                      {previewJob.matchScores && <ScoreStrip scores={previewJob.matchScores} />}
                      <div className="pt-2 flex items-center justify-between border-t" style={{ borderColor: 'var(--border-hairline)' }}>
                        <span className="text-xs" style={{ color: 'var(--ink-muted)' }}>
                          Scored against a sample BS SE profile
                        </span>
                        <Link
                          href="/register"
                          className="text-xs font-semibold underline"
                          style={{ color: 'var(--accent)' }}
                        >
                          Save &amp; tailor with your CV
                        </Link>
                      </div>
                    </div>
                  )}
                </form>
              ) : (
                <form onSubmit={handlePreviewRoadmap} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label htmlFor="preview-country" className="block text-xs font-medium">
                        Target Country
                      </label>
                      <select
                        id="preview-country"
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                        className="input-field w-full rounded-md px-3 py-2 text-sm"
                      >
                        <option value="Germany">Germany</option>
                        <option value="United Kingdom">United Kingdom</option>
                        <option value="Netherlands">Netherlands</option>
                        <option value="United States">United States</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="preview-cgpa" className="block text-xs font-medium">
                        CGPA (/ 4.0)
                      </label>
                      <input
                        id="preview-cgpa"
                        type="number"
                        step="0.05"
                        min="0"
                        max="4"
                        value={cgpa}
                        onChange={(e) => setCgpa(e.target.value)}
                        className="input-field font-data w-full rounded-md px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="preview-ielts" className="block text-xs font-medium">
                        IELTS Score
                      </label>
                      <input
                        id="preview-ielts"
                        type="number"
                        step="0.5"
                        min="0"
                        max="9"
                        value={ielts}
                        onChange={(e) => setIelts(e.target.value)}
                        className="input-field font-data w-full rounded-md px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  {roadmapError && (
                    <p className="text-xs" style={{ color: 'var(--danger-ink)' }}>
                      {roadmapError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={roadmapLoading}
                    className="btn-primary w-full rounded-md py-2.5 text-sm font-medium"
                  >
                    {roadmapLoading ? 'Matching verified pathways...' : 'Preview Eligible Roadmaps'}
                  </button>

                  {roadmapResults.length > 0 && (
                    <div className="space-y-2.5">
                      {roadmapResults.map((r) => (
                        <Link
                          key={r.id}
                          href={`/opportunities/${r.id}`}
                          className="block rounded-lg p-3.5 transition-colors"
                          style={{
                            backgroundColor: 'var(--bg-canvas)',
                            border: '1px solid var(--border-hairline)',
                          }}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-semibold">{r.title}</p>
                            <span
                              className="font-data shrink-0 rounded-full px-2 py-0.5 text-xs font-medium"
                              style={{
                                backgroundColor: 'var(--accent-soft)',
                                color: 'var(--accent)',
                              }}
                            >
                              {r.fit.fitScore}% fit
                            </span>
                          </div>
                          <p className="mt-1 text-xs" style={{ color: 'var(--ink-secondary)' }}>
                            {r.fit.fitSummary}
                          </p>
                          <p className="font-data mt-1.5 text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                            Cutoff: {r.deadlineLabel}
                          </p>
                        </Link>
                      ))}
                    </div>
                  )}
                </form>
              )}
            </div>
          </div>
        </section>

        {/* Human-in-the-Loop Diff Proof Section */}
        <section
          id="diff-integrity"
          className="border-t py-16"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
        >
          <div className="max-w-6xl mx-auto px-5 sm:px-8 grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--accent)' }}>
                <FileDiff className="h-4 w-4" strokeWidth={1.75} />
                <span>Human-in-the-loop editing</span>
              </div>
              <h2 className="font-editorial text-3xl sm:text-4xl leading-tight">
                See every single word changed. Refuse what you didn&apos;t earn.
              </h2>
              <p className="text-sm sm:text-base leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                Generic resume bots overwrite your master CV and fabricate Kubernetes or five years
                of experience behind your back. ApplyAtlas isolates every tailored copy, renders
                per-bullet Accept/Reject diffs, and tells you plainly what it refused to invent.
              </p>
            </div>

            <div className="lg:col-span-7 space-y-3">
              <div
                className="rounded-lg p-4 space-y-3"
                style={{ backgroundColor: 'var(--bg-canvas)', border: '1px solid var(--border-hairline)' }}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold">Experience · KoderLabs Pakistan (Bullet 1)</span>
                  <div className="flex items-center gap-1.5">
                    <span
                      className="inline-flex items-center gap-1 rounded px-2 py-0.5 font-medium"
                      style={{
                        backgroundColor: 'var(--success-bg)',
                        border: '1px solid var(--success-border)',
                        color: 'var(--success-ink)',
                      }}
                    >
                      <Check className="h-3 w-3" strokeWidth={2} /> Accept
                    </span>
                    <span
                      className="inline-flex items-center gap-1 rounded px-2 py-0.5 font-medium"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-strong)',
                        color: 'var(--ink-secondary)',
                      }}
                    >
                      <X className="h-3 w-3" strokeWidth={2} /> Reject
                    </span>
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-3 text-xs leading-relaxed">
                  <div
                    className="rounded-md p-3"
                    style={{
                      backgroundColor: 'var(--danger-bg)',
                      border: '1px solid var(--danger-border)',
                      color: 'var(--danger-ink)',
                    }}
                  >
                    <p className="font-data text-[11px] uppercase mb-1">Before (Master Profile)</p>
                    <p>Worked on backend endpoints using Node and Express for the onboarding portal.</p>
                  </div>
                  <div
                    className="rounded-md p-3"
                    style={{
                      backgroundColor: 'var(--success-bg)',
                      border: '1px solid var(--success-border)',
                      color: 'var(--success-ink)',
                    }}
                  >
                    <p className="font-data text-[11px] uppercase mb-1">After (Tailored Snapshot)</p>
                    <p>
                      Implemented Zod-validated Express REST endpoints in TypeScript backed by
                      PostgreSQL for the onboarding flow.
                    </p>
                  </div>
                </div>
              </div>

              <div
                className="rounded-lg p-4 flex items-start gap-3 text-xs leading-relaxed"
                style={{
                  backgroundColor: 'var(--warn-bg)',
                  border: '1px solid var(--warn-border)',
                  color: 'var(--warn-ink)',
                }}
              >
                <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.75} />
                <div>
                  <p className="font-semibold">Things to Consider (Honesty Flag)</p>
                  <p className="mt-0.5">
                    This role asks for Kubernetes and 3+ years of production experience. Neither
                    appears in your Master Profile, so they were intentionally left out of your
                    tailored resume and recruiter email.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Dual-Track Architecture Summary */}
        <section className="max-w-6xl mx-auto px-5 sm:px-8 py-16">
          <div className="grid md:grid-cols-2 gap-8">
            <div className="space-y-3 pr-2">
              <h2 className="font-editorial text-3xl">Track A: Local &amp; Remote Engineering Roles</h2>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                Filter curated Karachi, Lahore, Islamabad, and worldwide remote engineering roles by
                stack and freshness. Paste any URL (with automatic paste fallback for LinkedIn/Indeed
                login walls), tailor with diff review, send via Gmail Compose or encrypted SMTP, and
                manage every follow-up on a persistent Kanban board.
              </p>
              <Link
                href="/jobs"
                className="inline-flex items-center gap-1.5 text-sm font-semibold underline"
                style={{ color: 'var(--accent)' }}
              >
                <span>Browse Pakistan SE Job Feed</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </Link>
            </div>

            <div className="space-y-3 md:border-l md:pl-8" style={{ borderColor: 'var(--border-hairline)' }}>
              <h2 className="font-editorial text-3xl">Track B: Europe &amp; North America Roadmaps</h2>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                Match your CGPA, work experience, and IELTS status against verified pathways—Germany
                Public MSc, DAAD EPOS, Opportunity Card (Chancenkarte), UK Chevening, Netherlands
                Zoekjaar, and US Fulbright. Track HEC attestation, blocked account estimates, cutoff
                alerts, and ask grounded eligibility questions with zero hallucinated rules.
              </p>
              <Link
                href="/opportunities"
                className="inline-flex items-center gap-1.5 text-sm font-semibold underline"
                style={{ color: 'var(--accent)' }}
              >
                <span>Open Global Opportunity Engine</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer
        className="border-t py-6 text-xs"
        style={{ borderColor: 'var(--border-hairline)', color: 'var(--ink-muted)' }}
      >
        <div className="max-w-6xl mx-auto px-5 sm:px-8 flex flex-wrap items-center justify-between gap-4">
          <span>ApplyAtlas — Dual-Track Career &amp; Global Opportunity SaaS</span>
          <span>Privacy notice: Never paste CNIC numbers, passport IDs, or passwords into AI prompts.</span>
        </div>
      </footer>
    </div>
  );
}
