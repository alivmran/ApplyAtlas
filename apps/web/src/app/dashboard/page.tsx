'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Clock,
  Compass,
  FileText,
  KanbanSquare,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/components/AuthProvider';
import { api } from '@/lib/api';
import { RealismBadgePill } from '@/components/RealismBadgePill';
import type { RealismBadge } from '@applyatlas/shared';

interface DashboardApp {
  id: string;
  stage: string;
  followUpDate: string | null;
  updatedAt: string;
  job: {
    id: string;
    title: string;
    company: string;
    city: string;
    realismBadge: RealismBadge;
  };
}

interface SavedRoadmap {
  id: string;
  fitStatus: string;
  completedChecklistIds: string[];
  opportunity: {
    id: string;
    title: string;
    country: string;
    deadlineLabel: string;
    checklistItems: Array<{ id: string }>;
  };
}

export default function DashboardPage() {
  const { user, quota, loading: authLoading } = useAuth();
  const [hasProfile, setHasProfile] = useState<boolean | null>(null);
  const [apps, setApps] = useState<DashboardApp[]>([]);
  const [roadmaps, setRoadmaps] = useState<SavedRoadmap[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }

    Promise.all([
      api.get<{ profile: unknown }>('/api/v1/profile'),
      api.get<{ applications: DashboardApp[] }>('/api/v1/applications'),
      api.get<{ roadmaps: SavedRoadmap[] }>('/api/v1/opportunities/roadmaps/mine'),
    ])
      .then(([pRes, aRes, rRes]) => {
        setHasProfile(Boolean(pRes.profile));
        setApps(aRes.applications);
        setRoadmaps(rRes.roadmaps);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user, authLoading]);

  const dueFollowUps = apps.filter(
    (a) => a.followUpDate && new Date(a.followUpDate) <= new Date()
  );

  return (
    <AppShell
      title={user ? `Welcome back, ${user.name.split(' ')[0]}` : 'Workspace Overview'}
      description="Your dual-track hub for Pakistan software engineering applications and global pathways."
      actions={
        <Link
          href="/jobs"
          className="btn-primary inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium"
        >
          <Briefcase className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Drop a Job Link</span>
        </Link>
      }
    >
      {!authLoading && !user ? (
        <div className="surface-panel rounded-lg p-6 max-w-xl space-y-3">
          <h2 className="text-base font-semibold">Sign in to save your Master Profile and tracker</h2>
          <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
            You can browse the public Pakistan SE job feed and Global Opportunities directory
            without signing in, or create a free account to unlock isolated tailored snapshots,
            diff reviews, and persistent checklists.
          </p>
          <div className="flex gap-2.5 pt-1">
            <Link href="/register" className="btn-primary rounded-md px-4 py-2 text-sm font-medium">
              Create free account
            </Link>
            <Link href="/login" className="btn-secondary rounded-md px-4 py-2 text-sm font-medium">
              Sign in
            </Link>
          </div>
        </div>
      ) : loading ? (
        <div className="space-y-4">
          <div className="h-24 rounded-lg animate-pulse" style={{ backgroundColor: 'var(--bg-subtle)' }} />
          <div className="grid md:grid-cols-2 gap-4">
            <div className="h-56 rounded-lg animate-pulse" style={{ backgroundColor: 'var(--bg-subtle)' }} />
            <div className="h-56 rounded-lg animate-pulse" style={{ backgroundColor: 'var(--bg-subtle)' }} />
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Actionable Master Profile prompt if not yet saved */}
          {hasProfile === false && (
            <div
              className="rounded-lg p-4 flex flex-wrap items-center justify-between gap-4"
              style={{
                backgroundColor: 'var(--accent-soft)',
                border: '1px solid var(--accent-border)',
              }}
            >
              <div className="flex items-start gap-3">
                <FileText className="h-5 w-5 mt-0.5 shrink-0" style={{ color: 'var(--accent)' }} strokeWidth={1.75} />
                <div>
                  <p className="text-sm font-semibold">Complete your protected Master Profile first</p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--ink-secondary)' }}>
                    Add your verified skills, projects, CGPA, and experience once. ApplyAtlas uses
                    this single source of truth to compute 3-part match scores without fabricating skills.
                  </p>
                </div>
              </div>
              <Link
                href="/profile"
                className="btn-primary rounded-md px-4 py-2 text-xs font-medium shrink-0"
              >
                Set up Master Profile
              </Link>
            </div>
          )}

          {/* Compact Operational Summary Strip */}
          <div
            className="surface-panel rounded-lg grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <div className="p-4">
              <p className="text-xs" style={{ color: 'var(--ink-muted)' }}>
                Active Applications
              </p>
              <p className="font-data text-2xl font-semibold mt-1">{apps.length}</p>
            </div>
            <div className="p-4">
              <p className="text-xs" style={{ color: 'var(--ink-muted)' }}>
                Follow-Ups Due
              </p>
              <p
                className="font-data text-2xl font-semibold mt-1"
                style={{ color: dueFollowUps.length > 0 ? 'var(--warn-ink)' : 'var(--ink-primary)' }}
              >
                {dueFollowUps.length}
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs" style={{ color: 'var(--ink-muted)' }}>
                Saved Roadmaps
              </p>
              <p className="font-data text-2xl font-semibold mt-1">{roadmaps.length}</p>
            </div>
            <div className="p-4">
              <p className="text-xs" style={{ color: 'var(--ink-muted)' }}>
                AI Tailoring Today
              </p>
              <p className="font-data text-2xl font-semibold mt-1">
                {quota ? `${quota.aiTailoringUsed}/${quota.aiTailoringLimit}` : '—'}
              </p>
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-6">
            {/* Track A: Recent Applications */}
            <section className="lg:col-span-7 surface-panel rounded-lg p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <KanbanSquare className="h-4 w-4" style={{ color: 'var(--accent)' }} strokeWidth={1.75} />
                  <h2 className="text-sm font-semibold">Recent Applications</h2>
                </div>
                <Link
                  href="/applications"
                  className="text-xs font-medium inline-flex items-center gap-1 underline"
                  style={{ color: 'var(--accent)' }}
                >
                  <span>Open Kanban Board</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </Link>
              </div>

              {apps.length === 0 ? (
                <div
                  className="rounded-md p-6 text-center space-y-2"
                  style={{ backgroundColor: 'var(--bg-canvas)', border: '1px dashed var(--border-strong)' }}
                >
                  <p className="text-sm font-medium">No tracked applications yet</p>
                  <p className="text-xs max-w-sm mx-auto" style={{ color: 'var(--ink-secondary)' }}>
                    Pick a role from the Pakistan SE Job Feed or paste a job URL to create an
                    isolated tailored snapshot.
                  </p>
                  <Link
                    href="/jobs"
                    className="btn-secondary inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium mt-2"
                  >
                    <span>Explore Job Feed</span>
                  </Link>
                </div>
              ) : (
                <div className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
                  {apps.slice(0, 6).map((app) => (
                    <Link
                      key={app.id}
                      href={`/applications/${app.id}`}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 transition-colors hover:opacity-85"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{app.job.title}</p>
                        <p className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                          {app.job.company} · {app.job.city}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <RealismBadgePill badge={app.job.realismBadge} />
                        <span
                          className="font-data rounded px-2 py-0.5 text-[11px] font-medium"
                          style={{
                            backgroundColor: 'var(--bg-subtle)',
                            color: 'var(--ink-primary)',
                          }}
                        >
                          {app.stage}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            {/* Track B: Saved Global Roadmaps */}
            <section className="lg:col-span-5 surface-panel rounded-lg p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Compass className="h-4 w-4" style={{ color: 'var(--accent)' }} strokeWidth={1.75} />
                  <h2 className="text-sm font-semibold">Global Opportunity Checklists</h2>
                </div>
                <Link
                  href="/opportunities"
                  className="text-xs font-medium inline-flex items-center gap-1 underline"
                  style={{ color: 'var(--accent)' }}
                >
                  <span>Match Pathways</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </Link>
              </div>

              {roadmaps.length === 0 ? (
                <div
                  className="rounded-md p-6 text-center space-y-2"
                  style={{ backgroundColor: 'var(--bg-canvas)', border: '1px dashed var(--border-strong)' }}
                >
                  <p className="text-sm font-medium">No destination roadmap saved</p>
                  <p className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                    Enter your target country (Germany, UK, Netherlands, US), CGPA, and IELTS to
                    generate an actionable HEC &amp; visa checklist.
                  </p>
                  <Link
                    href="/opportunities"
                    className="btn-secondary inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium mt-2"
                  >
                    <span>Open Opportunity Matcher</span>
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {roadmaps.map((rm) => {
                    const total = rm.opportunity.checklistItems?.length || 1;
                    const done = rm.completedChecklistIds.length;
                    const pct = Math.round((done / total) * 100);
                    return (
                      <Link
                        key={rm.id}
                        href={`/opportunities/${rm.opportunity.id}`}
                        className="block rounded-md p-3.5 space-y-2 transition-colors"
                        style={{
                          backgroundColor: 'var(--bg-canvas)',
                          border: '1px solid var(--border-hairline)',
                        }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-medium">{rm.opportunity.title}</p>
                            <p className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                              {rm.opportunity.country}
                            </p>
                          </div>
                          <span className="font-data text-xs font-semibold" style={{ color: 'var(--accent)' }}>
                            {done}/{total}
                          </span>
                        </div>
                        <div
                          className="h-1.5 w-full rounded-full overflow-hidden"
                          style={{ backgroundColor: 'var(--bg-subtle)' }}
                        >
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${pct}%`, backgroundColor: 'var(--accent)' }}
                          />
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                          {pct === 100 ? (
                            <CheckCircle2 className="h-3.5 w-3.5" style={{ color: 'var(--success-ink)' }} />
                          ) : (
                            <Clock className="h-3.5 w-3.5" />
                          )}
                          <span className="truncate">{rm.opportunity.deadlineLabel}</span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </AppShell>
  );
}
