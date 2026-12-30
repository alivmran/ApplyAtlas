'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { ApplicationStage, RealismBadge } from '@applyatlas/shared';
import { ArrowRight, CalendarClock, Plus } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/components/AuthProvider';
import { api } from '@/lib/api';
import { RealismBadgePill } from '@/components/RealismBadgePill';

interface KanbanApp {
  id: string;
  stage: ApplicationStage;
  followUpDate: string | null;
  sentAt: string | null;
  updatedAt: string;
  matchScores: { overall?: number } | null;
  job: {
    title: string;
    company: string;
    city: string;
    realismBadge: RealismBadge;
  };
}

const STAGES: Array<{ key: ApplicationStage; label: string }> = [
  { key: 'SAVED', label: 'Saved' },
  { key: 'APPLIED', label: 'Applied' },
  { key: 'INTERVIEW', label: 'Interview' },
  { key: 'OFFER', label: 'Offer' },
  { key: 'REJECTED', label: 'Rejected' },
];

export default function ApplicationsKanbanPage() {
  const { user, loading: authLoading } = useAuth();
  const [apps, setApps] = useState<KanbanApp[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    api
      .get<{ applications: KanbanApp[] }>('/api/v1/applications')
      .then((res) => setApps(res.applications))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user, authLoading]);

  const moveStage = async (appId: string, nextStage: ApplicationStage) => {
    setUpdatingId(appId);
    try {
      const res = await api.patch<{ application: KanbanApp }>(`/api/v1/applications/${appId}`, {
        stage: nextStage,
      });
      setApps((prev) => prev.map((a) => (a.id === appId ? res.application : a)));
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <AppShell
      title="Application Tracker (Kanban CRM)"
      description="Move roles across pipeline stages with persistent 5–7 day follow-up reminders and isolated tailored snapshots."
      actions={
        <Link
          href="/jobs"
          className="btn-primary inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Add from Job Feed</span>
        </Link>
      }
    >
      {!authLoading && !user ? (
        <div className="surface-panel rounded-lg p-6 max-w-lg text-sm">
          Sign in to track your applications on the persistent Kanban board.
        </div>
      ) : loading ? (
        <div className="grid md:grid-cols-5 gap-3">
          {STAGES.map((s) => (
            <div
              key={s.key}
              className="h-72 rounded-lg animate-pulse"
              style={{ backgroundColor: 'var(--bg-subtle)' }}
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-3.5 items-start">
          {STAGES.map((col) => {
            const colItems = apps.filter((a) => a.stage === col.key);
            return (
              <section
                key={col.key}
                className="rounded-lg p-3 space-y-3"
                style={{
                  backgroundColor: 'var(--bg-rail)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--ink-secondary)' }}>
                    {col.label}
                  </h2>
                  <span
                    className="font-data rounded-full px-2 py-0.5 text-[11px] font-medium"
                    style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--ink-primary)' }}
                  >
                    {colItems.length}
                  </span>
                </div>

                {colItems.length === 0 ? (
                  <p
                    className="rounded-md p-4 text-center text-xs"
                    style={{
                      color: 'var(--ink-muted)',
                      border: '1px dashed var(--border-strong)',
                    }}
                  >
                    No roles in {col.label}
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {colItems.map((app) => {
                      const followUpDue =
                        app.followUpDate && new Date(app.followUpDate) <= new Date();
                      return (
                        <article
                          key={app.id}
                          className="surface-panel rounded-md p-3 space-y-2.5"
                        >
                          <div className="space-y-1">
                            <Link
                              href={`/applications/${app.id}`}
                              className="text-sm font-semibold leading-snug hover:underline block"
                            >
                              {app.job.title}
                            </Link>
                            <p className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                              {app.job.company} · {app.job.city}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <RealismBadgePill badge={app.job.realismBadge} />
                            {app.matchScores?.overall !== undefined && (
                              <span
                                className="font-data text-[11px] font-semibold"
                                style={{ color: 'var(--accent)' }}
                              >
                                {app.matchScores.overall}% fit
                              </span>
                            )}
                          </div>

                          {app.followUpDate && (
                            <div
                              className="flex items-center gap-1.5 rounded px-2 py-1 text-[11px]"
                              style={{
                                backgroundColor: followUpDue ? 'var(--warn-bg)' : 'var(--bg-canvas)',
                                color: followUpDue ? 'var(--warn-ink)' : 'var(--ink-muted)',
                              }}
                            >
                              <CalendarClock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                              <span className="font-data">
                                Follow up {new Date(app.followUpDate).toLocaleDateString()}
                              </span>
                            </div>
                          )}

                          <div className="pt-2 border-t flex items-center justify-between gap-2" style={{ borderColor: 'var(--border-hairline)' }}>
                            <select
                              aria-label={`Change stage for ${app.job.title}`}
                              disabled={updatingId === app.id}
                              value={app.stage}
                              onChange={(e) =>
                                moveStage(app.id, e.target.value as ApplicationStage)
                              }
                              className="input-field rounded px-2 py-1 text-[11px] flex-1"
                            >
                              {STAGES.map((s) => (
                                <option key={s.key} value={s.key}>
                                  {s.label}
                                </option>
                              ))}
                            </select>
                            <Link
                              href={`/applications/${app.id}`}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold shrink-0"
                              style={{ color: 'var(--accent)' }}
                            >
                              <span>Open</span>
                              <ArrowRight className="h-3 w-3" />
                            </Link>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
