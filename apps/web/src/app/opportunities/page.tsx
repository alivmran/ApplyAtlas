'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { OpportunityTrack } from '@applyatlas/shared';
import { ArrowRight, CheckCircle2, Compass, Globe2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { api } from '@/lib/api';

interface MatchedOpportunity {
  id: string;
  slug: string;
  title: string;
  country: string;
  region: string;
  trackType: OpportunityTrack;
  summary: string;
  deadlineLabel: string;
  officialSourceUrl: string;
  fit?: {
    fitStatus: 'STRONG_FIT' | 'CONDITIONAL_FIT' | 'GAP_TO_CLOSE';
    fitScore: number;
    fitSummary: string;
    metCriteria: string[];
    gapsToClose: string[];
    estimatedChecklistCostUsd: number;
  };
}

export default function OpportunitiesPage() {
  const [country, setCountry] = useState('Germany');
  const [trackType, setTrackType] = useState<'' | OpportunityTrack>('');
  const [cgpa, setCgpa] = useState('3.35');
  const [yearsOfExperience, setYearsOfExperience] = useState('1');
  const [ieltsScore, setIeltsScore] = useState('6.5');

  const [results, setResults] = useState<MatchedOpportunity[]>([]);
  const [loading, setLoading] = useState(true);

  const runMatch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setLoading(true);
    try {
      const res = await api.post<{ results: MatchedOpportunity[] }>('/api/v1/opportunities/match', {
        country,
        trackType: trackType || undefined,
        cgpa: Number.parseFloat(cgpa) || undefined,
        yearsOfExperience: Number.parseFloat(yearsOfExperience) || 0,
        ieltsScore: Number.parseFloat(ieltsScore) || undefined,
        hasLanguageTest: Boolean(ieltsScore.trim()),
      });
      setResults(res.results);
    } catch {
      const fallback = await api
        .get<{ opportunities: MatchedOpportunity[] }>('/api/v1/opportunities')
        .catch(() => ({ opportunities: [] }));
      setResults(fallback.opportunities);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runMatch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AppShell
      title="Where You Want to Go — Global Opportunity Engine"
      description="Match your CGPA, experience, and IELTS status against verified Europe & North America study, scholarship, and work visa roadmaps."
    >
      <div className="space-y-6">
        {/* Matcher Control Panel */}
        <section className="surface-panel rounded-lg p-5">
          <form onSubmit={runMatch} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
            <div className="space-y-1">
              <label htmlFor="opp-country" className="block text-xs font-medium">
                Target Country
              </label>
              <select
                id="opp-country"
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
              <label htmlFor="opp-track" className="block text-xs font-medium">
                Goal Type
              </label>
              <select
                id="opp-track"
                value={trackType}
                onChange={(e) => setTrackType(e.target.value as '' | OpportunityTrack)}
                className="input-field w-full rounded-md px-3 py-2 text-sm"
              >
                <option value="">All pathways</option>
                <option value="STUDY">Master&apos;s Degree</option>
                <option value="SCHOLARSHIP">Scholarship</option>
                <option value="WORK_VISA">Junior SE / Work Visa</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="opp-cgpa" className="block text-xs font-medium">
                CGPA (/ 4.0)
              </label>
              <input
                id="opp-cgpa"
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
              <label htmlFor="opp-exp" className="block text-xs font-medium">
                Years Exp.
              </label>
              <input
                id="opp-exp"
                type="number"
                step="0.5"
                min="0"
                max="20"
                value={yearsOfExperience}
                onChange={(e) => setYearsOfExperience(e.target.value)}
                className="input-field font-data w-full rounded-md px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="opp-ielts" className="block text-xs font-medium">
                IELTS Score
              </label>
              <input
                id="opp-ielts"
                type="number"
                step="0.5"
                min="0"
                max="9"
                value={ieltsScore}
                onChange={(e) => setIeltsScore(e.target.value)}
                placeholder="Optional"
                className="input-field font-data w-full rounded-md px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary rounded-md py-2 px-4 text-sm font-medium inline-flex items-center justify-center gap-1.5"
            >
              <Compass className="h-4 w-4" strokeWidth={1.75} />
              <span>{loading ? 'Matching...' : 'Match Roadmaps'}</span>
            </button>
          </form>
        </section>

        {/* Ranked Roadmaps */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((k) => (
              <div
                key={k}
                className="h-40 rounded-lg animate-pulse"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              />
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {results.map((opp) => {
              const fit = opp.fit;
              const badgeColor =
                fit?.fitStatus === 'STRONG_FIT'
                  ? { bg: 'var(--success-bg)', border: 'var(--success-border)', ink: 'var(--success-ink)', label: 'Strong Fit' }
                  : fit?.fitStatus === 'CONDITIONAL_FIT'
                    ? { bg: 'var(--warn-bg)', border: 'var(--warn-border)', ink: 'var(--warn-ink)', label: 'Conditional Fit' }
                    : { bg: 'var(--danger-bg)', border: 'var(--danger-border)', ink: 'var(--danger-ink)', label: 'Gap to Close' };

              return (
                <article key={opp.id} className="surface-panel rounded-lg p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="font-data rounded px-2 py-0.5 text-[11px] font-medium"
                          style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--ink-secondary)' }}
                        >
                          {opp.country} · {opp.trackType.replace('_', ' ')}
                        </span>
                        {fit && (
                          <span
                            className="font-data rounded-full px-2.5 py-0.5 text-xs font-medium"
                            style={{
                              backgroundColor: badgeColor.bg,
                              border: `1px solid ${badgeColor.border}`,
                              color: badgeColor.ink,
                            }}
                          >
                            {badgeColor.label} ({fit.fitScore}%)
                          </span>
                        )}
                      </div>
                      <h2 className="text-base font-semibold tracking-tight">{opp.title}</h2>
                      <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                        {opp.summary}
                      </p>
                    </div>

                    <Link
                      href={`/opportunities/${opp.id}`}
                      className="btn-primary inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium shrink-0"
                    >
                      <span>Open Checklist &amp; Q&amp;A</span>
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </Link>
                  </div>

                  {fit && (
                    <div
                      className="grid md:grid-cols-2 gap-4 pt-3 border-t text-xs"
                      style={{ borderColor: 'var(--border-hairline)' }}
                    >
                      <div className="space-y-1">
                        <p className="font-semibold">What Already Matches</p>
                        {fit.metCriteria.map((m, idx) => (
                          <p key={idx} className="flex items-start gap-1.5" style={{ color: 'var(--success-ink)' }}>
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                            <span>{m}</span>
                          </p>
                        ))}
                      </div>
                      <div className="space-y-1">
                        <p className="font-semibold">Remaining Requirements</p>
                        {fit.gapsToClose.map((g, idx) => (
                          <p key={idx} style={{ color: 'var(--ink-secondary)' }}>
                            • {g}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}

                  <div
                    className="flex flex-wrap items-center justify-between gap-2 pt-2 text-[11px]"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    <span className="font-data">Deadline: {opp.deadlineLabel}</span>
                    {fit && (
                      <span className="font-data inline-flex items-center gap-1">
                        <Globe2 className="h-3.5 w-3.5" />
                        Est. checklist fees/funds: ${fit.estimatedChecklistCostUsd.toLocaleString()} USD
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
