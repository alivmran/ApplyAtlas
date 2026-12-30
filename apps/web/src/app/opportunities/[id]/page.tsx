'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import type { ChecklistItem, EligibilityRules } from '@applyatlas/shared';
import {
  ArrowLeft,
  Bell,
  CheckSquare,
  ExternalLink,
  MessageSquareText,
  Send,
  Square,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/components/AuthProvider';
import { api, ApiError } from '@/lib/api';

interface OpportunityDetail {
  id: string;
  title: string;
  country: string;
  region: string;
  trackType: string;
  summary: string;
  deadlineLabel: string;
  officialSourceUrl: string;
  lastVerifiedAt: string;
  eligibilityRules: EligibilityRules;
  checklistItems: ChecklistItem[];
}

interface QaMessage {
  role: 'user' | 'assistant';
  text: string;
  provider?: string;
}

export default function OpportunityDetailPage() {
  const params = useParams<{ id: string }>();
  const { user, refreshQuota } = useAuth();

  const [opp, setOpp] = useState<OpportunityDetail | null>(null);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [savedNotes, setSavedNotes] = useState('');
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  // Grounded Q&A state
  const [question, setQuestion] = useState('');
  const [qaMessages, setQaMessages] = useState<QaMessage[]>([]);
  const [asking, setAsking] = useState(false);

  const loadOpportunity = useCallback(async () => {
    if (!params?.id) return;
    setLoading(true);
    try {
      const res = await api.get<{
        opportunity: OpportunityDetail;
        savedRoadmap: {
          completedChecklistIds: string[];
          savedNotes: string;
          reminderEnabled: boolean;
        } | null;
      }>(`/api/v1/opportunities/${params.id}`);
      setOpp(res.opportunity);
      if (res.savedRoadmap) {
        setCompletedIds(res.savedRoadmap.completedChecklistIds);
        setSavedNotes(res.savedRoadmap.savedNotes);
        setReminderEnabled(res.savedRoadmap.reminderEnabled);
      }
    } finally {
      setLoading(false);
    }
  }, [params?.id]);

  useEffect(() => {
    loadOpportunity();
  }, [loadOpportunity]);

  const persistRoadmap = async (
    nextCompleted: string[],
    nextNotes = savedNotes,
    nextReminder = reminderEnabled
  ) => {
    if (!opp || !user) return;
    try {
      await api.put('/api/v1/opportunities/roadmaps', {
        opportunityId: opp.id,
        completedChecklistIds: nextCompleted,
        savedNotes: nextNotes,
        reminderEnabled: nextReminder,
      });
      setSaveFeedback('Checklist progress saved to PostgreSQL.');
      setTimeout(() => setSaveFeedback(null), 2000);
    } catch {
      setSaveFeedback('Could not save progress. Sign in to persist checkboxes.');
    }
  };

  const toggleItem = async (itemId: string) => {
    const next = completedIds.includes(itemId)
      ? completedIds.filter((id) => id !== itemId)
      : [...completedIds, itemId];
    setCompletedIds(next);
    await persistRoadmap(next);
  };

  const handleAskGroundedQa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!opp || !question.trim()) return;
    const q = question.trim();
    setQuestion('');
    setQaMessages((prev) => [...prev, { role: 'user', text: q }]);
    setAsking(true);
    try {
      const res = await api.post<{ answer: string; providerUsed: string }>(
        `/api/v1/opportunities/${opp.id}/qa`,
        { question: q }
      );
      setQaMessages((prev) => [
        ...prev,
        { role: 'assistant', text: res.answer, provider: res.providerUsed },
      ]);
      await refreshQuota();
    } catch (err) {
      setQaMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text:
            err instanceof ApiError
              ? err.message
              : 'Sign in to ask grounded questions on this opportunity.',
        },
      ]);
    } finally {
      setAsking(false);
    }
  };

  return (
    <AppShell
      title={opp ? opp.title : 'Global Opportunity Roadmap'}
      description={opp ? `${opp.country} · ${opp.deadlineLabel}` : 'Verified requirements, HEC attestation steps, and grounded Q&A.'}
      actions={
        <Link
          href="/opportunities"
          className="btn-secondary inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>All Roadmaps</span>
        </Link>
      }
    >
      {loading || !opp ? (
        <div className="h-96 rounded-lg animate-pulse" style={{ backgroundColor: 'var(--bg-subtle)' }} />
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Left: Verified Rules & Trackable Checklist */}
          <div className="lg:col-span-7 space-y-5">
            <section className="surface-panel rounded-lg p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold">Verified Funding &amp; Eligibility Rules</h2>
                <a
                  href={opp.officialSourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium underline"
                  style={{ color: 'var(--accent)' }}
                >
                  <span>Official Source</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                {opp.eligibilityRules.fundingCoverage}
              </p>
              <ul className="space-y-1.5 text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                {opp.eligibilityRules.keyNotes.map((note, idx) => (
                  <li key={idx}>• {note}</li>
                ))}
              </ul>
              <p className="font-data text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                Last verified: {new Date(opp.lastVerifiedAt).toLocaleDateString()}
              </p>
            </section>

            <section className="surface-panel rounded-lg p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold">Requirements &amp; Document Checklist</h2>
                  <p className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                    {user
                      ? 'Toggle items as you complete HEC attestation, IELTS, and applications.'
                      : 'Sign in to save your checkbox progress across sessions.'}
                  </p>
                </div>
                <span className="font-data text-xs font-semibold" style={{ color: 'var(--accent)' }}>
                  {completedIds.length}/{opp.checklistItems.length} done
                </span>
              </div>

              {saveFeedback && (
                <p className="text-xs font-medium" style={{ color: 'var(--success-ink)' }}>
                  {saveFeedback}
                </p>
              )}

              <div className="space-y-2.5">
                {opp.checklistItems.map((item) => {
                  const checked = completedIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleItem(item.id)}
                      className="w-full text-left rounded-md p-3.5 flex items-start gap-3 transition-colors"
                      style={{
                        backgroundColor: checked ? 'var(--success-bg)' : 'var(--bg-canvas)',
                        border: `1px solid ${checked ? 'var(--success-border)' : 'var(--border-hairline)'}`,
                      }}
                    >
                      {checked ? (
                        <CheckSquare
                          className="h-4 w-4 shrink-0 mt-0.5"
                          style={{ color: 'var(--success-ink)' }}
                        />
                      ) : (
                        <Square
                          className="h-4 w-4 shrink-0 mt-0.5"
                          style={{ color: 'var(--ink-muted)' }}
                        />
                      )}
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className={`text-xs font-semibold ${checked ? 'line-through' : ''}`}>
                            {item.title}
                          </span>
                          <span className="font-data text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                            {item.category}
                            {item.estimatedCostUsd !== undefined
                              ? ` · ~$${item.estimatedCostUsd.toLocaleString()}`
                              : ''}
                          </span>
                        </div>
                        <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                          {item.notes}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {user && (
                <div
                  className="pt-4 border-t space-y-3"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={reminderEnabled}
                      onChange={(e) => {
                        setReminderEnabled(e.target.checked);
                        persistRoadmap(completedIds, savedNotes, e.target.checked);
                      }}
                    />
                    <Bell className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                    <span>Enable approaching deadline alerts for this roadmap</span>
                  </label>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium">Personal Notes</label>
                    <textarea
                      rows={3}
                      value={savedNotes}
                      onChange={(e) => setSavedNotes(e.target.value)}
                      onBlur={() => persistRoadmap(completedIds, savedNotes, reminderEnabled)}
                      placeholder="Track your embassy waitlist number, shortlist universities, or referee names..."
                      className="input-field w-full rounded-md p-2.5 text-xs"
                    />
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Right: Scoped Grounded Opportunity Q&A (SRS Section 3.8) */}
          <section className="lg:col-span-5 surface-panel rounded-lg p-5 space-y-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <MessageSquareText
                  className="h-4 w-4"
                  style={{ color: 'var(--accent)' }}
                  strokeWidth={1.75}
                />
                <h2 className="text-sm font-semibold">Grounded Opportunity Q&amp;A</h2>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                Anchored strictly to the verified eligibility rules and checklist for{' '}
                <strong>{opp.country}</strong>. Never fabricates fees or visa exceptions.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                'Is HEC attestation required before applying?',
                'What CGPA and IELTS score do I need?',
                'Do I need a blocked account?',
              ].map((sampleQ) => (
                <button
                  key={sampleQ}
                  type="button"
                  onClick={() => setQuestion(sampleQ)}
                  className="btn-secondary rounded-full px-2.5 py-1 text-[11px]"
                >
                  {sampleQ}
                </button>
              ))}
            </div>

            <div
              className="rounded-md p-3.5 min-h-[220px] max-h-[380px] overflow-y-auto space-y-3"
              style={{ backgroundColor: 'var(--bg-canvas)', border: '1px solid var(--border-hairline)' }}
            >
              {qaMessages.length === 0 ? (
                <p className="text-xs py-12 text-center" style={{ color: 'var(--ink-muted)' }}>
                  Ask a specific eligibility, attestation, or cost question to get a grounded answer.
                </p>
              ) : (
                qaMessages.map((msg, i) => (
                  <div
                    key={i}
                    className="rounded-md p-3 text-xs whitespace-pre-wrap leading-relaxed"
                    style={{
                      backgroundColor:
                        msg.role === 'user' ? 'var(--accent-soft)' : 'var(--bg-surface)',
                      border: `1px solid ${
                        msg.role === 'user' ? 'var(--accent-border)' : 'var(--border-hairline)'
                      }`,
                    }}
                  >
                    <p className="font-semibold mb-1">
                      {msg.role === 'user' ? 'You' : 'ApplyAtlas Advisor'}
                    </p>
                    <p>{msg.text}</p>
                    {msg.provider && (
                      <p className="font-data text-[10px] mt-2" style={{ color: 'var(--ink-muted)' }}>
                        Source: {msg.provider}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleAskGroundedQa} className="flex gap-2">
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={user ? 'Ask about CGPA, HEC, IELTS, or blocked account...' : 'Sign in to ask grounded Q&A'}
                disabled={!user || asking}
                className="input-field flex-1 rounded-md px-3 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={!user || asking || !question.trim()}
                className="btn-primary inline-flex items-center gap-1 rounded-md px-3.5 py-2 text-xs font-medium"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{asking ? '...' : 'Ask'}</span>
              </button>
            </form>
          </section>
        </div>
      )}
    </AppShell>
  );
}
