'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import type {
  ApplicationStage,
  DiffItem,
  EmailDraft,
  MasterProfileInput,
  MatchScores,
  RealismBadge,
  ThingsToConsiderItem,
} from '@applyatlas/shared';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  FileDiff,
  Lock,
  Mail,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/components/AuthProvider';
import { api, ApiError } from '@/lib/api';
import { RealismBadgePill } from '@/components/RealismBadgePill';
import { ScoreStrip } from '@/components/ScoreStrip';

interface ApplicationDetail {
  id: string;
  stage: ApplicationStage;
  tailoredSnapshotCopy: MasterProfileInput;
  diffHistory: DiffItem[];
  thingsToConsider: ThingsToConsiderItem[];
  matchScores: MatchScores | null;
  emailDraft: EmailDraft | null;
  aiProviderUsed: string | null;
  sentAt: string | null;
  followUpDate: string | null;
  notes: string;
  job: {
    id: string;
    title: string;
    company: string;
    city: string;
    workMode: string;
    recruiterEmail: string | null;
    rawJD: string;
    realismBadge: RealismBadge;
    realismReason: string;
  };
}

interface OutreachKit {
  hasSmtpConfigured: boolean;
  recipientEmail: string | null;
  subject: string;
  body: string;
  coverLetter: string;
  gmailComposeUrl: string;
  mailtoUrl: string;
}

export default function ApplicationWorkspacePage() {
  const params = useParams<{ id: string }>();
  const { refreshQuota } = useAuth();

  const [app, setApp] = useState<ApplicationDetail | null>(null);
  const [masterVersion, setMasterVersion] = useState<number | null>(null);
  const [kit, setKit] = useState<OutreachKit | null>(null);
  const [loading, setLoading] = useState(true);

  const [tone, setTone] = useState<'CONCISE' | 'TECHNICAL' | 'WARM'>('CONCISE');
  const [focusNote, setFocusNote] = useState('');
  const [simulateRateLimit, setSimulateRateLimit] = useState(false);
  const [tailoring, setTailoring] = useState(false);
  const [failoverNotice, setFailoverNotice] = useState<string | null>(null);
  const [failoverTrail, setFailoverTrail] = useState<
    Array<{ provider: string; status: string; reason?: string }>
  >([]);

  // Editable Outreach Draft
  const [recipientEmail, setRecipientEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sendStatus, setSendStatus] = useState<string | null>(null);

  const loadWorkspace = useCallback(async () => {
    if (!params?.id) return;
    setLoading(true);
    try {
      const [appRes, kitRes] = await Promise.all([
        api.get<{
          application: ApplicationDetail;
          masterProfileMeta: { version: number } | null;
        }>(`/api/v1/applications/${params.id}`),
        api.get<OutreachKit>(`/api/v1/outreach/kit/${params.id}`),
      ]);
      setApp(appRes.application);
      setMasterVersion(appRes.masterProfileMeta?.version ?? null);
      setKit(kitRes);
      setRecipientEmail(kitRes.recipientEmail ?? '');
      setSubject(kitRes.subject);
      setBody(kitRes.body);
    } finally {
      setLoading(false);
    }
  }, [params?.id]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const handleGenerateTailoring = async () => {
    if (!app) return;
    setTailoring(true);
    setFailoverNotice(null);
    setFailoverTrail([]);
    try {
      const res = await api.post<{
        application: ApplicationDetail;
        aiProviderUsed: string;
        failoverTrail: Array<{ provider: string; status: string; reason?: string }>;
        notice: string | null;
      }>(`/api/v1/applications/${app.id}/tailor`, {
        tone,
        focusNote: focusNote.trim() || undefined,
        simulateRateLimit,
      });
      setApp(res.application);
      setFailoverTrail(res.failoverTrail);
      setFailoverNotice(res.notice);
      if (res.application.emailDraft) {
        setSubject(res.application.emailDraft.subject);
        setBody(res.application.emailDraft.body);
        setRecipientEmail(res.application.emailDraft.recipientEmail ?? recipientEmail);
      }
      const kitRes = await api.get<OutreachKit>(`/api/v1/outreach/kit/${app.id}`);
      setKit(kitRes);
      await refreshQuota();
    } catch (err) {
      setFailoverNotice(
        err instanceof ApiError ? err.message : 'Tailoring temporarily unavailable; your draft is safe.'
      );
    } finally {
      setTailoring(false);
    }
  };

  const handleResolveDiff = async (diffId: string, status: 'ACCEPTED' | 'REJECTED') => {
    if (!app) return;
    const res = await api.patch<{ application: ApplicationDetail }>(
      `/api/v1/applications/${app.id}/diffs`,
      { diffId, status }
    );
    setApp(res.application);
  };

  const handleCopyText = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleSendOutreach = async (mode: 'SMTP' | 'MARK_SENT_EXTERNAL') => {
    if (!app) return;
    setSending(true);
    setSendStatus(null);
    try {
      const res = await api.post<{ application: ApplicationDetail }>('/api/v1/outreach/send', {
        applicationId: app.id,
        to: recipientEmail || 'hiring@company.com',
        subject,
        body,
        mode,
      });
      setApp(res.application);
      setSendStatus(
        mode === 'SMTP'
          ? 'Email dispatched via your encrypted SMTP and stage updated to Applied (6-day follow-up scheduled).'
          : 'Application marked Applied with 6-day follow-up reminder scheduled.'
      );
    } catch (err) {
      setSendStatus(err instanceof ApiError ? err.message : 'Outreach action failed.');
    } finally {
      setSending(false);
    }
  };

  const snapshotPlainText = app
    ? [
        app.tailoredSnapshotCopy.headline,
        '',
        'SUMMARY',
        app.tailoredSnapshotCopy.summary,
        '',
        `SKILLS: ${app.tailoredSnapshotCopy.skills.join(', ')}`,
        '',
        'EXPERIENCE',
        ...app.tailoredSnapshotCopy.experience.flatMap((e) => [
          `${e.role} — ${e.company} (${e.startDate} – ${e.endDate})`,
          ...e.bullets.map((b) => `• ${b}`),
          '',
        ]),
        'PROJECTS',
        ...app.tailoredSnapshotCopy.projects.flatMap((p) => [
          `${p.name} (${p.techStack.join(', ')})`,
          ...p.bullets.map((b) => `• ${b}`),
          '',
        ]),
      ].join('\n')
    : '';

  return (
    <AppShell
      title={app ? `${app.job.title} · ${app.job.company}` : 'Tailored Application Workspace'}
      description="Isolated snapshot editing with per-line Accept/Reject diffs, honest gap flags, and copy-ready recruiter outreach."
      actions={
        <Link
          href="/applications"
          className="btn-secondary inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Kanban</span>
        </Link>
      }
    >
      {loading || !app ? (
        <div className="h-96 rounded-lg animate-pulse" style={{ backgroundColor: 'var(--bg-subtle)' }} />
      ) : (
        <div className="space-y-6">
          {/* Isolation & Realism Header */}
          <section className="surface-panel rounded-lg p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    border: '1px solid var(--accent-border)',
                    color: 'var(--accent)',
                  }}
                >
                  <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>
                    Isolated Snapshot Copy (Master Profile{masterVersion ? ` v${masterVersion}` : ''} Untouched)
                  </span>
                </span>
                <RealismBadgePill badge={app.job.realismBadge} reason={app.job.realismReason} />
              </div>

              {app.aiProviderUsed && (
                <span className="font-data text-xs" style={{ color: 'var(--ink-muted)' }}>
                  Engine: {app.aiProviderUsed}
                </span>
              )}
            </div>

            {app.matchScores && <ScoreStrip scores={app.matchScores} />}

            {/* Tailoring Trigger Bar */}
            <div
              className="pt-4 border-t flex flex-wrap items-end gap-3"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <div className="space-y-1">
                <label className="block text-xs font-medium">Outreach Tone</label>
                <select
                  value={tone}
                  onChange={(e) => setTone(e.target.value as 'CONCISE' | 'TECHNICAL' | 'WARM')}
                  className="input-field rounded-md px-3 py-2 text-xs"
                >
                  <option value="CONCISE">Concise (Recommended)</option>
                  <option value="TECHNICAL">Technical Depth</option>
                  <option value="WARM">Warm &amp; Conversational</option>
                </select>
              </div>

              <div className="flex-1 min-w-[200px] space-y-1">
                <label className="block text-xs font-medium">Optional Focus Note</label>
                <input
                  type="text"
                  value={focusNote}
                  onChange={(e) => setFocusNote(e.target.value)}
                  placeholder="e.g. Highlight PulseWatch PostgreSQL indexing work"
                  className="input-field w-full rounded-md px-3 py-2 text-xs"
                />
              </div>

              <label className="inline-flex items-center gap-1.5 text-xs pb-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={simulateRateLimit}
                  onChange={(e) => setSimulateRateLimit(e.target.checked)}
                />
                <span style={{ color: 'var(--ink-secondary)' }}>Simulate 429 Failover</span>
              </label>

              <button
                type="button"
                disabled={tailoring}
                onClick={handleGenerateTailoring}
                className="btn-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-medium"
              >
                <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>{tailoring ? 'Generating Diffs...' : 'Generate Tailored Diffs & Pitch'}</span>
              </button>
            </div>

            {failoverNotice && (
              <div
                className="rounded-md p-3 text-xs space-y-1.5"
                style={{
                  backgroundColor: 'var(--info-bg)',
                  border: '1px solid var(--info-border)',
                  color: 'var(--info-ink)',
                }}
              >
                <p className="font-medium">{failoverNotice}</p>
                {failoverTrail.length > 0 && (
                  <p className="font-data text-[11px]">
                    Failover chain:{' '}
                    {failoverTrail.map((t) => `${t.provider}(${t.status})`).join(' -> ')}
                  </p>
                )}
              </div>
            )}
          </section>

          {/* Honest "Things to Consider" Flag (SRS Section 3.5) */}
          {app.thingsToConsider.length > 0 && (
            <section
              className="rounded-lg p-5 space-y-3"
              style={{
                backgroundColor: 'var(--warn-bg)',
                border: '1px solid var(--warn-border)',
                color: 'var(--warn-ink)',
              }}
            >
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <h2 className="text-sm font-semibold">
                  Things to Consider (Intentionally Not Invented)
                </h2>
              </div>
              <ul className="space-y-2.5 text-xs leading-relaxed">
                {app.thingsToConsider.map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" strokeWidth={1.75} />
                    <div>
                      <span className="font-semibold">{item.requirement}: </span>
                      <span>{item.explanation}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Main 2-Column Workspace: Diff Review + Isolated Snapshot & Outreach */}
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* Before-and-After Diff View (SRS Section 3.3) */}
            <section className="lg:col-span-7 surface-panel rounded-lg p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileDiff className="h-4 w-4" style={{ color: 'var(--accent)' }} strokeWidth={1.75} />
                  <h2 className="text-sm font-semibold">Before &amp; After Diff View</h2>
                </div>
                <span className="font-data text-xs" style={{ color: 'var(--ink-muted)' }}>
                  {app.diffHistory.filter((d) => d.status === 'ACCEPTED').length}/
                  {app.diffHistory.length} accepted
                </span>
              </div>

              {app.diffHistory.length === 0 ? (
                <div
                  className="rounded-md p-6 text-center space-y-1.5"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    border: '1px dashed var(--border-strong)',
                  }}
                >
                  <p className="text-sm font-medium">No diffs generated yet</p>
                  <p className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                    Click &ldquo;Generate Tailored Diffs &amp; Pitch&rdquo; above to compare proposed
                    changes line-by-line before accepting any edit.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {app.diffHistory.map((diff) => (
                    <div
                      key={diff.id}
                      className="rounded-lg p-4 space-y-3"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        border: '1px solid var(--border-hairline)',
                      }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold">{diff.sectionLabel}</p>
                          <p className="text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                            {diff.reason}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleResolveDiff(diff.id, 'ACCEPTED')}
                            className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors"
                            style={{
                              backgroundColor:
                                diff.status === 'ACCEPTED'
                                  ? 'var(--success-ink)'
                                  : 'var(--success-bg)',
                              color:
                                diff.status === 'ACCEPTED' ? '#ffffff' : 'var(--success-ink)',
                              border: '1px solid var(--success-border)',
                            }}
                          >
                            <Check className="h-3.5 w-3.5" strokeWidth={2} />
                            <span>{diff.status === 'ACCEPTED' ? 'Accepted' : 'Accept'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleResolveDiff(diff.id, 'REJECTED')}
                            className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors"
                            style={{
                              backgroundColor:
                                diff.status === 'REJECTED'
                                  ? 'var(--danger-ink)'
                                  : 'var(--bg-surface)',
                              color:
                                diff.status === 'REJECTED' ? '#ffffff' : 'var(--ink-secondary)',
                              border: '1px solid var(--border-strong)',
                            }}
                          >
                            <X className="h-3.5 w-3.5" strokeWidth={2} />
                            <span>{diff.status === 'REJECTED' ? 'Rejected' : 'Reject'}</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid sm:grid-cols-2 gap-2.5 text-xs leading-relaxed">
                        <div
                          className="rounded-md p-3"
                          style={{
                            backgroundColor: 'var(--danger-bg)',
                            border: '1px solid var(--danger-border)',
                            color: 'var(--danger-ink)',
                          }}
                        >
                          <p className="font-data text-[10px] uppercase mb-1">Before (Master)</p>
                          <p>{diff.before}</p>
                        </div>
                        <div
                          className="rounded-md p-3"
                          style={{
                            backgroundColor: 'var(--success-bg)',
                            border: '1px solid var(--success-border)',
                            color: 'var(--success-ink)',
                          }}
                        >
                          <p className="font-data text-[10px] uppercase mb-1">After (Snapshot)</p>
                          <p>{diff.after}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Live Isolated Snapshot Copy */}
              <div className="pt-4 border-t space-y-2.5" style={{ borderColor: 'var(--border-hairline)' }}>
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold">Live Isolated Tailored Resume Copy</h3>
                  <button
                    type="button"
                    onClick={() => handleCopyText('snapshot', snapshotPlainText)}
                    className="btn-secondary inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs"
                  >
                    {copiedId === 'snapshot' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedId === 'snapshot' ? 'Copied ATS Text' : 'Copy Clean ATS Text'}</span>
                  </button>
                </div>
                <pre
                  className="rounded-md p-3.5 text-xs whitespace-pre-wrap leading-relaxed max-h-64 overflow-y-auto"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    border: '1px solid var(--border-hairline)',
                    color: 'var(--ink-secondary)',
                  }}
                >
                  {snapshotPlainText}
                </pre>
              </div>
            </section>

            {/* Tailored Outreach Kit & Send Panel (SRS Section 3.7) */}
            <section className="lg:col-span-5 surface-panel rounded-lg p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4" style={{ color: 'var(--accent)' }} strokeWidth={1.75} />
                  <h2 className="text-sm font-semibold">Tailored Outreach &amp; Copy-Ready Kit</h2>
                </div>
                {app.sentAt && (
                  <span
                    className="font-data text-[11px] rounded px-2 py-0.5"
                    style={{ backgroundColor: 'var(--success-bg)', color: 'var(--success-ink)' }}
                  >
                    Sent {new Date(app.sentAt).toLocaleDateString()}
                  </span>
                )}
              </div>

              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium">Recruiter Email</label>
                  <input
                    type="email"
                    value={recipientEmail}
                    onChange={(e) => setRecipientEmail(e.target.value)}
                    placeholder="careers@company.com (leave empty for portal copy-kit)"
                    className="input-field w-full rounded-md px-3 py-2 text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium">Subject</label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="input-field w-full rounded-md px-3 py-2 text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium">Recruiter Email Body</label>
                  <textarea
                    rows={8}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    className="input-field w-full rounded-md p-3 text-xs leading-relaxed"
                  />
                </div>

                {sendStatus && (
                  <div
                    className="rounded-md p-2.5 text-xs"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      border: '1px solid var(--accent-border)',
                      color: 'var(--accent)',
                    }}
                  >
                    {sendStatus}
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyText('email', `Subject: ${subject}\n\n${body}`)}
                    className="btn-secondary inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium"
                  >
                    {copiedId === 'email' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedId === 'email' ? 'Copied' : 'Copy Email'}</span>
                  </button>

                  {kit && (
                    <a
                      href={kit.gmailComposeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Open in Gmail</span>
                    </a>
                  )}

                  {kit?.hasSmtpConfigured ? (
                    <button
                      type="button"
                      disabled={sending || !recipientEmail.trim()}
                      onClick={() => handleSendOutreach('SMTP')}
                      className="btn-primary inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>{sending ? 'Sending...' : 'Send via SMTP'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={sending}
                      onClick={() => handleSendOutreach('MARK_SENT_EXTERNAL')}
                      className="btn-primary inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Mark Applied (+6d Reminder)</span>
                    </button>
                  )}
                </div>

                {!kit?.hasSmtpConfigured && (
                  <p className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                    Want direct 1-click sending? Connect an encrypted Gmail App Password in{' '}
                    <Link href="/settings" className="underline" style={{ color: 'var(--accent)' }}>
                      Settings
                    </Link>
                    .
                  </p>
                )}
              </div>
            </section>
          </div>
        </div>
      )}
    </AppShell>
  );
}
