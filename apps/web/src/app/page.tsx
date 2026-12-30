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
  Lock,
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
  };
}

export default function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState<'linkdrop' | 'diff' | 'roadmap'>('linkdrop');

  // Tab 1: Live Link-Drop / Paste JD Check
  const [jobUrl, setJobUrl] = useState('');
  const [rawJd, setRawJd] = useState('');
  const [jobLoading, setJobLoading] = useState(false);
  const [jobError, setJobError] = useState<string | null>(null);
  const [previewJob, setPreviewJob] = useState<Job | null>(null);

  // Tab 2: Interactive Diff Demo
  const [diffDecision, setDiffDecision] = useState<'PENDING' | 'ACCEPTED' | 'REJECTED'>('PENDING');

  // Tab 3: Live Global Roadmap Matcher
  const [country, setCountry] = useState('Germany');
  const [cgpa, setCgpa] = useState('3.4');
  const [ielts, setIelts] = useState('7.0');
  const [roadmapLoading, setRoadmapLoading] = useState(false);
  const [roadmapResults, setRoadmapResults] = useState<RoadmapPreviewResult[]>([]);
  const [roadmapError, setRoadmapError] = useState<string | null>(null);

  const runJobCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setJobError(null);
    setJobLoading(true);
    try {
      const res = await api.post<{
        blocked: boolean;
        blockReason?: string;
        job: Job | null;
      }>('/api/v1/jobs/extract', {
        url: jobUrl.trim() || undefined,
        rawText: rawJd.trim() || undefined,
      });
      if (res.blocked || !res.job) {
        setJobError(
          res.blockReason || 'Site blocked automatic fetch. Paste the job description below.'
        );
      } else {
        setPreviewJob(res.job);
      }
    } catch (err) {
      setJobError(err instanceof ApiError ? err.message : 'Unable to reach API server.');
    } finally {
      setJobLoading(false);
    }
  };

  const runRoadmapMatch = async (e: React.FormEvent) => {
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
      setRoadmapResults(res.results.slice(0, 3));
    } catch (err) {
      setRoadmapError(err instanceof ApiError ? err.message : 'Unable to load roadmaps.');
    } finally {
      setRoadmapLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--bg-canvas)' }}>
      {/* Clean Top Bar */}
      <header
        className="border-b sticky top-0 z-30"
        style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-hairline)' }}
      >
        <div className="max-w-5xl mx-auto px-5 sm:px-6 h-15 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2 font-semibold text-[15px] tracking-tight">
            <Compass className="h-5 w-5" style={{ color: 'var(--accent)' }} strokeWidth={1.75} />
            <span>ApplyAtlas</span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm" style={{ color: 'var(--ink-secondary)' }}>
            <Link href="/jobs" className="hover:underline">
              Jobs
            </Link>
            <Link href="/opportunities" className="hover:underline">
              Global Roadmaps
            </Link>
            <Link href="/applications" className="hover:underline">
              Tracker
            </Link>
          </nav>

          <div className="flex items-center gap-2">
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
                className="btn-primary inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-sm font-medium"
              >
                <span>Dashboard</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="btn-secondary rounded-md px-3.5 py-1.5 text-sm font-medium"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className="btn-primary rounded-md px-3.5 py-1.5 text-sm font-medium"
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Clean Centered Hero */}
        <section className="max-w-5xl mx-auto px-5 sm:px-6 pt-16 pb-12 sm:pt-20 sm:pb-16 text-center">
          <h1 className="text-4xl sm:text-5xl lg:text-[3.25rem] font-semibold tracking-[-0.03em] leading-[1.08] max-w-3xl mx-auto text-balance">
            One workspace for Pakistan tech roles and global opportunities.
          </h1>
          <p
            className="mt-5 text-base sm:text-lg leading-relaxed max-w-2xl mx-auto"
            style={{ color: 'var(--ink-secondary)' }}
          >
            Check sponsorship realism before you apply, tailor resume bullets with side-by-side
            Accept/Reject diffs on isolated copies, and track verified Europe &amp; North America
            study, scholarship, and visa checklists.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={user ? '/dashboard' : '/register'}
              className="btn-primary inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-sm font-medium"
            >
              <span>Create free account</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </Link>
            <Link
              href="/jobs"
              className="btn-secondary inline-flex items-center gap-2 rounded-md px-4 py-2.5 text-sm font-medium"
            >
              <span>Browse Pakistan SE Jobs</span>
            </Link>
            <Link
              href="/opportunities"
              className="btn-secondary inline-flex items-center gap-2 rounded-md px-4 py-2.5 text-sm font-medium"
            >
              <Globe2 className="h-4 w-4" strokeWidth={1.75} />
              <span>Explore Roadmaps</span>
            </Link>
          </div>
        </section>

        {/* Interactive Product Preview Frame */}
        <section className="max-w-5xl mx-auto px-5 sm:px-6 pb-20">
          <div className="surface-panel rounded-xl overflow-hidden shadow-[0_12px_36px_rgba(20,22,26,0.06)]">
            {/* Frame Tab Bar */}
            <div
              className="px-4 sm:px-5 py-3 border-b flex flex-wrap items-center justify-between gap-3"
              style={{ backgroundColor: 'var(--bg-rail)', borderColor: 'var(--border-hairline)' }}
            >
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('linkdrop')}
                  className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors"
                  style={{
                    backgroundColor: activeTab === 'linkdrop' ? 'var(--bg-surface)' : 'transparent',
                    color: activeTab === 'linkdrop' ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                    border:
                      activeTab === 'linkdrop'
                        ? '1px solid var(--border-strong)'
                        : '1px solid transparent',
                  }}
                >
                  <Link2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Link Drop &amp; Realism</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('diff')}
                  className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors"
                  style={{
                    backgroundColor: activeTab === 'diff' ? 'var(--bg-surface)' : 'transparent',
                    color: activeTab === 'diff' ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                    border:
                      activeTab === 'diff'
                        ? '1px solid var(--border-strong)'
                        : '1px solid transparent',
                  }}
                >
                  <FileDiff className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Before &amp; After Diff</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('roadmap')}
                  className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors"
                  style={{
                    backgroundColor: activeTab === 'roadmap' ? 'var(--bg-surface)' : 'transparent',
                    color: activeTab === 'roadmap' ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                    border:
                      activeTab === 'roadmap'
                        ? '1px solid var(--border-strong)'
                        : '1px solid transparent',
                  }}
                >
                  <Globe2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Global Roadmaps</span>
                </button>
              </div>
              <span className="font-data text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                Live preview · No signup needed
              </span>
            </div>

            {/* Frame Body */}
            <div className="p-5 sm:p-7">
              {activeTab === 'linkdrop' && (
                <div className="grid lg:grid-cols-12 gap-6 items-start">
                  <form onSubmit={runJobCheck} className="lg:col-span-6 space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label htmlFor="hero-url" className="text-xs font-medium">
                        Paste a job URL or description
                      </label>
                      <div className="flex items-center gap-2.5 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            setJobUrl('');
                            setRawJd(
                              'Backend Engineer (Berlin) at NordicPay GmbH — EU Blue Card visa sponsorship and relocation package provided. Requirements: TypeScript, Node.js, PostgreSQL, Docker, Kubernetes, 3+ years experience.'
                            );
                          }}
                          className="font-medium underline"
                          style={{ color: 'var(--accent)' }}
                        >
                          Sample Berlin role
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setJobUrl('');
                            setRawJd(
                              'Associate MERN Developer in Lahore, Pakistan (Hybrid). Build React, TypeScript, Node.js, Express, and MongoDB applications. BS CS/SE fresh grad or 1 year experience.'
                            );
                          }}
                          className="font-medium underline"
                          style={{ color: 'var(--accent)' }}
                        >
                          Sample Lahore role
                        </button>
                      </div>
                    </div>

                    <input
                      id="hero-url"
                      type="url"
                      value={jobUrl}
                      onChange={(e) => setJobUrl(e.target.value)}
                      placeholder="https://company.com/careers/software-engineer (optional)"
                      className="input-field w-full rounded-md px-3 py-2 text-sm"
                    />
                    <textarea
                      rows={4}
                      value={rawJd}
                      onChange={(e) => setRawJd(e.target.value)}
                      placeholder="Or paste raw job description text here..."
                      className="input-field w-full rounded-md p-3 text-sm resize-none"
                    />

                    {jobError && (
                      <p className="text-xs" style={{ color: 'var(--warn-ink)' }}>
                        {jobError}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={jobLoading || (!jobUrl.trim() && !rawJd.trim())}
                      className="btn-primary rounded-md px-4 py-2 text-sm font-medium"
                    >
                      {jobLoading ? 'Checking realism & score...' : 'Run Realism & Match Check'}
                    </button>
                  </form>

                  <div
                    className="lg:col-span-6 rounded-lg p-5 space-y-4 min-h-[210px] flex flex-col justify-center"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      border: '1px solid var(--border-hairline)',
                    }}
                  >
                    {previewJob ? (
                      <>
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold">{previewJob.title}</p>
                            <p className="text-xs mt-0.5" style={{ color: 'var(--ink-secondary)' }}>
                              {previewJob.company} · {previewJob.city}
                            </p>
                          </div>
                          <RealismBadgePill
                            badge={previewJob.realismBadge}
                            reason={previewJob.realismReason}
                          />
                        </div>
                        <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                          {previewJob.realismReason}
                        </p>
                        {previewJob.matchScores && <ScoreStrip scores={previewJob.matchScores} />}
                      </>
                    ) : (
                      <div className="space-y-2 text-center py-6">
                        <p className="text-sm font-medium">Instant rules-first analysis</p>
                        <p className="text-xs max-w-sm mx-auto" style={{ color: 'var(--ink-secondary)' }}>
                          Click &ldquo;Sample Berlin role&rdquo; or paste any job post to inspect
                          its realism badge (Local PK, Remote Global, Sponsor-Friendly, Work Permit
                          Required) and 3-part match score.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'diff' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="inline-flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--accent)' }}>
                      <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>Isolated Snapshot Copy · Master Profile stays completely untouched</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setDiffDecision('ACCEPTED')}
                        className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium"
                        style={{
                          backgroundColor:
                            diffDecision === 'ACCEPTED' ? 'var(--success-ink)' : 'var(--success-bg)',
                          color: diffDecision === 'ACCEPTED' ? '#ffffff' : 'var(--success-ink)',
                          border: '1px solid var(--success-border)',
                        }}
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>{diffDecision === 'ACCEPTED' ? 'Accepted' : 'Accept change'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDiffDecision('REJECTED')}
                        className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium"
                        style={{
                          backgroundColor:
                            diffDecision === 'REJECTED' ? 'var(--danger-ink)' : 'var(--bg-surface)',
                          color: diffDecision === 'REJECTED' ? '#ffffff' : 'var(--ink-secondary)',
                          border: '1px solid var(--border-strong)',
                        }}
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>{diffDecision === 'REJECTED' ? 'Rejected' : 'Reject'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-3 text-xs leading-relaxed">
                    <div
                      className="rounded-md p-4"
                      style={{
                        backgroundColor: 'var(--danger-bg)',
                        border: '1px solid var(--danger-border)',
                        color: 'var(--danger-ink)',
                      }}
                    >
                      <p className="font-data text-[11px] uppercase mb-1.5">Before (Master Profile)</p>
                      <p>Worked on backend endpoints using Node and Express for the onboarding portal.</p>
                    </div>
                    <div
                      className="rounded-md p-4"
                      style={{
                        backgroundColor: 'var(--success-bg)',
                        border: '1px solid var(--success-border)',
                        color: 'var(--success-ink)',
                      }}
                    >
                      <p className="font-data text-[11px] uppercase mb-1.5">After (Tailored Snapshot)</p>
                      <p>
                        Implemented Zod-validated Express REST endpoints in TypeScript backed by
                        PostgreSQL for the onboarding flow.
                      </p>
                    </div>
                  </div>

                  <div
                    className="rounded-md p-4 flex items-start gap-2.5 text-xs leading-relaxed"
                    style={{
                      backgroundColor: 'var(--warn-bg)',
                      border: '1px solid var(--warn-border)',
                      color: 'var(--warn-ink)',
                    }}
                  >
                    <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.75} />
                    <div>
                      <span className="font-semibold">Things to Consider: </span>
                      This role asks for Kubernetes and 3+ years of production experience. Neither
                      appears in your Master Profile, so they were intentionally left out.
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'roadmap' && (
                <div className="space-y-4">
                  <form onSubmit={runRoadmapMatch} className="grid sm:grid-cols-4 gap-3 items-end">
                    <div className="space-y-1">
                      <label htmlFor="hero-country" className="block text-xs font-medium">
                        Destination
                      </label>
                      <select
                        id="hero-country"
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
                      <label htmlFor="hero-cgpa" className="block text-xs font-medium">
                        CGPA (/ 4.0)
                      </label>
                      <input
                        id="hero-cgpa"
                        type="number"
                        step="0.05"
                        value={cgpa}
                        onChange={(e) => setCgpa(e.target.value)}
                        className="input-field font-data w-full rounded-md px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="hero-ielts" className="block text-xs font-medium">
                        IELTS Score
                      </label>
                      <input
                        id="hero-ielts"
                        type="number"
                        step="0.5"
                        value={ielts}
                        onChange={(e) => setIelts(e.target.value)}
                        className="input-field font-data w-full rounded-md px-3 py-2 text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={roadmapLoading}
                      className="btn-primary rounded-md py-2 px-4 text-sm font-medium"
                    >
                      {roadmapLoading ? 'Matching...' : 'Match Pathways'}
                    </button>
                  </form>

                  {roadmapError && (
                    <p className="text-xs" style={{ color: 'var(--danger-ink)' }}>
                      {roadmapError}
                    </p>
                  )}

                  {roadmapResults.length > 0 && (
                    <div className="grid md:grid-cols-3 gap-3">
                      {roadmapResults.map((r) => (
                        <Link
                          key={r.id}
                          href={`/opportunities/${r.id}`}
                          className="rounded-md p-4 space-y-2 transition-colors"
                          style={{
                            backgroundColor: 'var(--bg-canvas)',
                            border: '1px solid var(--border-hairline)',
                          }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-data text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                              {r.country}
                            </span>
                            <span
                              className="font-data rounded-full px-2 py-0.5 text-[11px] font-semibold"
                              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                            >
                              {r.fit.fitScore}% fit
                            </span>
                          </div>
                          <p className="text-sm font-semibold leading-snug">{r.title}</p>
                          <p className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                            {r.fit.fitSummary}
                          </p>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Clean Structured Feature Breakdown */}
        <section
          className="border-t py-16"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
        >
          <div className="max-w-5xl mx-auto px-5 sm:px-6 grid md:grid-cols-2 gap-x-12 gap-y-10">
            <div className="space-y-2">
              <h2 className="text-lg font-semibold tracking-tight">Pakistan SE Job Feed &amp; Link Drop</h2>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                Filter Karachi, Lahore, Islamabad, Hybrid, and global remote engineering roles.
                Paste any job URL or use the one-click Capture Bookmarklet for LinkedIn and Indeed—if
                a site blocks automated fetching, switch straight to raw JD paste without losing work.
              </p>
            </div>
            <div className="space-y-2">
              <h2 className="text-lg font-semibold tracking-tight">Protected Master Profile + Diffs</h2>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                Keep one verified Master Profile. Every tailored role spins up an isolated snapshot
                with line-by-line Accept/Reject diffs and an explicit Things to Consider callout so
                AI never invents skills you do not have.
              </p>
            </div>
            <div className="space-y-2">
              <h2 className="text-lg font-semibold tracking-tight">Outreach Kit &amp; Kanban CRM</h2>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                Generate grounded recruiter pitches and cover letters, send through Gmail Compose or
                AES-256-GCM encrypted personal SMTP, and track every application across Saved,
                Applied, Interview, Offer, and Rejected with 6-day follow-up reminders.
              </p>
            </div>
            <div className="space-y-2">
              <h2 className="text-lg font-semibold tracking-tight">Global Opportunity Roadmaps &amp; Q&amp;A</h2>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                Turn Germany, UK, Netherlands, and US targets into trackable HEC attestation,
                language test, blocked account, and visa checklists—backed by scoped Q&amp;A anchored
                strictly to verified official requirements.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer
        className="border-t py-6 text-xs"
        style={{ borderColor: 'var(--border-hairline)', color: 'var(--ink-muted)' }}
      >
        <div className="max-w-5xl mx-auto px-5 sm:px-6 flex flex-wrap items-center justify-between gap-4">
          <span>ApplyAtlas — Career &amp; Global Opportunity SaaS</span>
          <span>Never paste CNIC numbers, passport IDs, or passwords into AI prompts.</span>
        </div>
      </footer>
    </div>
  );
}
