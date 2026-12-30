'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import type { Job, RealismBadge } from '@applyatlas/shared';
import {
  AlertCircle,
  ArrowRight,
  Link2,
  MapPin,
  Search,
  Sparkles,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/components/AuthProvider';
import { api, ApiError } from '@/lib/api';
import { RealismBadgePill } from '@/components/RealismBadgePill';
import { ScoreStrip } from '@/components/ScoreStrip';

const STACK_OPTIONS = ['', 'MERN', 'TypeScript', 'Backend', 'Node.js', 'Python', 'Flutter', 'QA/SQA'];
const CITY_OPTIONS = ['', 'Karachi', 'Lahore', 'Islamabad', 'Remote', 'Hybrid'];
const BADGE_OPTIONS: Array<{ value: '' | RealismBadge; label: string }> = [
  { value: '', label: 'All realism signals' },
  { value: 'LOCAL_PK', label: 'Local PK' },
  { value: 'REMOTE_GLOBAL', label: 'Remote Global' },
  { value: 'SPONSOR_FRIENDLY', label: 'Sponsor-Friendly' },
  { value: 'WORK_PERMIT_REQUIRED', label: 'Work Permit Required' },
  { value: 'UNCLEAR', label: 'Unclear' },
];

export default function JobsPage() {
  const router = useRouter();
  const { user, refreshQuota } = useAuth();

  // Filters
  const [q, setQ] = useState('');
  const [stack, setStack] = useState('');
  const [city, setCity] = useState('');
  const [badge, setBadge] = useState<'' | RealismBadge>('');
  const [freshnessDays, setFreshnessDays] = useState('');
  const [page, setPage] = useState(1);

  const [jobs, setJobs] = useState<Job[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  // Link-Drop & Paste Fallback
  const [dropUrl, setDropUrl] = useState('');
  const [dropRawJd, setDropRawJd] = useState('');
  const [dropTitle, setDropTitle] = useState('');
  const [dropCompany, setDropCompany] = useState('');
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [extractBanner, setExtractBanner] = useState<{ type: 'warn' | 'ok' | 'err'; text: string } | null>(null);
  const [creatingAppId, setCreatingAppId] = useState<string | null>(null);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '10');
      if (q.trim()) params.set('q', q.trim());
      if (stack) params.set('stack', stack);
      if (city) params.set('city', city);
      if (badge) params.set('badge', badge);
      if (freshnessDays) params.set('freshnessDays', freshnessDays);

      const res = await api.get<{
        jobs: Job[];
        pagination: { totalPages: number };
      }>(`/api/v1/jobs?${params.toString()}`);
      setJobs(res.jobs);
      setTotalPages(res.pagination.totalPages);
    } catch {
      setJobs([]);
    } finally {
      setLoading(false);
    }
  }, [page, q, stack, city, badge, freshnessDays]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const handleExtract = async (e: React.FormEvent) => {
    e.preventDefault();
    setExtractBanner(null);
    setExtracting(true);
    try {
      const res = await api.post<{
        blocked: boolean;
        needsManualPaste: boolean;
        blockReason?: string;
        cached?: boolean;
        job: Job | null;
      }>('/api/v1/jobs/extract', {
        url: dropUrl.trim() || undefined,
        rawText: dropRawJd.trim() || undefined,
        title: dropTitle.trim() || undefined,
        company: dropCompany.trim() || undefined,
        ingestionMethod: dropUrl.trim() && !dropRawJd.trim() ? 'LINK_DROP' : 'MANUAL_PASTE',
      });

      if (res.blocked || !res.job) {
        setShowPasteBox(true);
        setExtractBanner({
          type: 'warn',
          text:
            res.blockReason ||
            'Target site blocked automated fetching. Paste the raw job description below to continue safely.',
        });
      } else {
        setExtractBanner({
          type: 'ok',
          text: `Extracted "${res.job.title}" (${res.job.realismBadge.replace(/_/g, ' ')})${res.cached ? ' · cached analysis' : ''}.`,
        });
        setDropUrl('');
        setDropRawJd('');
        setDropTitle('');
        setDropCompany('');
        setShowPasteBox(false);
        await fetchJobs();
        await refreshQuota();
      }
    } catch (err) {
      setExtractBanner({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Extraction failed.',
      });
    } finally {
      setExtracting(false);
    }
  };

  const handleTailorAndTrack = async (jobId: string) => {
    if (!user) {
      router.push('/login');
      return;
    }
    setCreatingAppId(jobId);
    try {
      const res = await api.post<{ application: { id: string } }>('/api/v1/applications', {
        jobId,
        stage: 'SAVED',
      });
      router.push(`/applications/${res.application.id}`);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'MASTER_PROFILE_REQUIRED') {
        router.push('/profile');
      } else {
        setExtractBanner({
          type: 'err',
          text: err instanceof ApiError ? err.message : 'Could not open tailoring workspace.',
        });
      }
    } finally {
      setCreatingAppId(null);
    }
  };

  return (
    <AppShell
      title="Pakistan SE Job Feed & Link Drop"
      description="Drop any job URL (with automatic paste fallback for login walls) or filter curated engineering roles with rules-first realism signals."
    >
      <div className="space-y-6">
        {/* Link-Drop & Manual Paste Workbench */}
        <section className="surface-panel rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">Import a Job Post (Link Drop or Raw Paste)</h2>
            <button
              type="button"
              onClick={() => setShowPasteBox((v) => !v)}
              className="text-xs font-medium underline"
              style={{ color: 'var(--accent)' }}
            >
              {showPasteBox ? 'Hide raw paste fields' : 'Paste raw job description instead'}
            </button>
          </div>

          <form onSubmit={handleExtract} className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Link2
                  className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--ink-muted)' }}
                  strokeWidth={1.75}
                />
                <input
                  type="url"
                  value={dropUrl}
                  onChange={(e) => setDropUrl(e.target.value)}
                  placeholder="Paste public job URL (e.g. https://company.com/careers/mern-engineer)"
                  className="input-field w-full rounded-md pl-9 pr-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={extracting || (!dropUrl.trim() && !dropRawJd.trim())}
                className="btn-primary rounded-md px-5 py-2 text-sm font-medium shrink-0"
              >
                {extracting ? 'Extracting...' : 'Extract & Score'}
              </button>
            </div>

            {showPasteBox && (
              <div
                className="rounded-md p-3.5 space-y-3"
                style={{ backgroundColor: 'var(--bg-canvas)', border: '1px solid var(--border-hairline)' }}
              >
                <div className="grid sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={dropTitle}
                    onChange={(e) => setDropTitle(e.target.value)}
                    placeholder="Role Title (optional)"
                    className="input-field rounded-md px-3 py-1.5 text-sm"
                  />
                  <input
                    type="text"
                    value={dropCompany}
                    onChange={(e) => setDropCompany(e.target.value)}
                    placeholder="Company Name (optional)"
                    className="input-field rounded-md px-3 py-1.5 text-sm"
                  />
                </div>
                <textarea
                  rows={4}
                  value={dropRawJd}
                  onChange={(e) => setDropRawJd(e.target.value)}
                  placeholder="Paste full job description text here (minimum 40 characters)..."
                  className="input-field w-full rounded-md p-3 text-sm"
                />
              </div>
            )}
          </form>

          {extractBanner && (
            <div
              className="rounded-md p-3 flex items-start gap-2 text-xs"
              style={{
                backgroundColor:
                  extractBanner.type === 'ok'
                    ? 'var(--success-bg)'
                    : extractBanner.type === 'warn'
                      ? 'var(--warn-bg)'
                      : 'var(--danger-bg)',
                border: `1px solid ${
                  extractBanner.type === 'ok'
                    ? 'var(--success-border)'
                    : extractBanner.type === 'warn'
                      ? 'var(--warn-border)'
                      : 'var(--danger-border)'
                }`,
                color:
                  extractBanner.type === 'ok'
                    ? 'var(--success-ink)'
                    : extractBanner.type === 'warn'
                      ? 'var(--warn-ink)'
                      : 'var(--danger-ink)',
              }}
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.75} />
              <span>{extractBanner.text}</span>
            </div>
          )}
        </section>

        {/* Filter Bar */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <div className="relative">
            <Search
              className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2"
              style={{ color: 'var(--ink-muted)' }}
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search role or company..."
              className="input-field w-full rounded-md pl-9 pr-3 py-2 text-sm"
            />
          </div>

          <select
            value={stack}
            onChange={(e) => {
              setStack(e.target.value);
              setPage(1);
            }}
            className="input-field rounded-md px-3 py-2 text-sm"
          >
            <option value="">All stacks</option>
            {STACK_OPTIONS.filter(Boolean).map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={city}
            onChange={(e) => {
              setCity(e.target.value);
              setPage(1);
            }}
            className="input-field rounded-md px-3 py-2 text-sm"
          >
            <option value="">All cities &amp; modes</option>
            {CITY_OPTIONS.filter(Boolean).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={badge}
            onChange={(e) => {
              setBadge(e.target.value as '' | RealismBadge);
              setPage(1);
            }}
            className="input-field rounded-md px-3 py-2 text-sm"
          >
            {BADGE_OPTIONS.map((b) => (
              <option key={b.value || 'all'} value={b.value}>
                {b.label}
              </option>
            ))}
          </select>

          <select
            value={freshnessDays}
            onChange={(e) => {
              setFreshnessDays(e.target.value);
              setPage(1);
            }}
            className="input-field rounded-md px-3 py-2 text-sm"
          >
            <option value="">Any posting date</option>
            <option value="2">Last 48 hours</option>
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
          </select>
        </section>

        {/* Job Feed List */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((k) => (
              <div
                key={k}
                className="h-36 rounded-lg animate-pulse"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              />
            ))}
          </div>
        ) : jobs.length === 0 ? (
          <div className="surface-panel rounded-lg p-8 text-center space-y-2">
            <p className="text-sm font-medium">No matching roles found</p>
            <p className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
              Widen your stack/city filters or paste any external job URL above.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {jobs.map((job) => (
              <article key={job.id} className="surface-panel rounded-lg p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold tracking-tight">{job.title}</h3>
                      <RealismBadgePill badge={job.realismBadge} reason={job.realismReason} />
                    </div>
                    <p className="text-xs flex flex-wrap items-center gap-2" style={{ color: 'var(--ink-secondary)' }}>
                      <span className="font-medium">{job.company}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" strokeWidth={1.75} />
                        {job.city} ({job.workMode})
                      </span>
                      <span>·</span>
                      <span className="font-data">{job.ingestionMethod}</span>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleTailorAndTrack(job.id)}
                    disabled={creatingAppId === job.id}
                    className="btn-primary inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium shrink-0"
                  >
                    <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>
                      {creatingAppId === job.id ? 'Creating snapshot...' : 'Tailor & Track'}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {job.stack.map((tech) => (
                    <span
                      key={tech}
                      className="font-data rounded px-2 py-0.5 text-[11px]"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        color: 'var(--ink-secondary)',
                      }}
                    >
                      {tech}
                    </span>
                  ))}
                </div>

                <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                  {job.realismReason}
                </p>

                {job.matchScores && (
                  <div className="pt-3 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
                    <ScoreStrip scores={job.matchScores} />
                  </div>
                )}
              </article>
            ))}

            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-2 text-xs">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="btn-secondary rounded-md px-3 py-1.5 disabled:opacity-50"
                >
                  Previous
                </button>
                <span className="font-data" style={{ color: 'var(--ink-secondary)' }}>
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="btn-secondary rounded-md px-3 py-1.5 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
