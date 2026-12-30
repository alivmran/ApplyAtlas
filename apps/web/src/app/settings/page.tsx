'use client';

import { useEffect, useState } from 'react';
import { Bookmark, Check, Copy, KeyRound, Mail, ShieldCheck, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/components/AuthProvider';
import { api, ApiError } from '@/lib/api';

interface SmtpSummary {
  host: string;
  port: number;
  user: string;
  secure: boolean;
}

export default function SettingsPage() {
  const { user, quota, refreshUser } = useAuth();
  const [smtpSummary, setSmtpSummary] = useState<SmtpSummary | null>(null);
  const [host, setHost] = useState('smtp.gmail.com');
  const [port, setPort] = useState('465');
  const [secure, setSecure] = useState(true);
  const [smtpUser, setSmtpUser] = useState('');
  const [smtpPass, setSmtpPass] = useState('');
  const [fromName, setFromName] = useState('');
  const [smtpStatus, setSmtpStatus] = useState<string | null>(null);

  const [captureKey, setCaptureKey] = useState<string | null>(null);
  const [copiedBookmarklet, setCopiedBookmarklet] = useState(false);

  useEffect(() => {
    if (!user) return;
    api
      .get<{ smtpSummary: SmtpSummary | null }>('/api/v1/auth/me')
      .then((res) => setSmtpSummary(res.smtpSummary))
      .catch(() => {});
  }, [user]);

  const handleSaveSmtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setSmtpStatus(null);
    try {
      const res = await api.put<{ smtpSummary: SmtpSummary }>('/api/v1/auth/smtp', {
        host,
        port: Number(port),
        secure,
        user: smtpUser,
        password: smtpPass,
        fromName: fromName || undefined,
      });
      setSmtpSummary(res.smtpSummary);
      setSmtpPass('');
      setSmtpStatus('Personal SMTP encrypted with AES-256-GCM and saved.');
      await refreshUser();
    } catch (err) {
      setSmtpStatus(err instanceof ApiError ? err.message : 'Failed to save SMTP config.');
    }
  };

  const handleRemoveSmtp = async () => {
    await api.delete('/api/v1/auth/smtp');
    setSmtpSummary(null);
    setSmtpStatus('SMTP credentials removed.');
    await refreshUser();
  };

  const handleGenerateKey = async () => {
    const res = await api.post<{ apiKey: string }>('/api/v1/auth/extension-key');
    setCaptureKey(res.apiKey);
  };

  const bookmarkletCode = captureKey
    ? `javascript:(function(){var t=document.body.innerText.slice(0,12000);fetch('${api.baseUrl}/api/v1/jobs/capture',{method:'POST',headers:{'Content-Type':'application/json','X-ApplyAtlas-Key':'${captureKey}'},body:JSON.stringify({url:location.href,title:document.title,rawText:t,ingestionMethod:'EXTENSION'})}).then(function(r){return r.json()}).then(function(d){alert(d.captured?'Captured to ApplyAtlas: '+d.job.title:'Capture failed: '+(d.error||'check key'))}).catch(function(){alert('Could not reach ApplyAtlas API')});})();`
    : '';

  const copyBookmarklet = async () => {
    if (!bookmarkletCode) return;
    await navigator.clipboard.writeText(bookmarkletCode);
    setCopiedBookmarklet(true);
    setTimeout(() => setCopiedBookmarklet(false), 2000);
  };

  return (
    <AppShell
      title="Settings, Quotas & One-Click Capture"
      description="Manage daily free-tier quotas, optional encrypted personal SMTP sending, and the LinkedIn/Indeed bookmarklet."
    >
      {!user ? (
        <div className="surface-panel rounded-lg p-6 max-w-lg text-sm">
          Sign in to configure personal SMTP or generate a Capture API key.
        </div>
      ) : (
        <div className="space-y-6 max-w-4xl">
          {/* Daily Quotas */}
          {quota && (
            <section className="surface-panel rounded-lg p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">Tiered Daily Quotas</h2>
                <span
                  className="font-data rounded-full px-2.5 py-0.5 text-xs font-medium"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    border: '1px solid var(--accent-border)',
                    color: 'var(--accent)',
                  }}
                >
                  {quota.planTier} TIER
                </span>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span>AI Tailoring &amp; Grounded Q&amp;A</span>
                    <span className="font-data">
                      {quota.aiTailoringUsed} / {quota.aiTailoringLimit}
                    </span>
                  </div>
                  <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-subtle)' }}>
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(100, (quota.aiTailoringUsed / quota.aiTailoringLimit) * 100)}%`,
                        backgroundColor: 'var(--accent)',
                      }}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span>Link-Drop URL Extractions</span>
                    <span className="font-data">
                      {quota.urlExtractionsUsed} / {quota.urlExtractionsLimit}
                    </span>
                  </div>
                  <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-subtle)' }}>
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(100, (quota.urlExtractionsUsed / quota.urlExtractionsLimit) * 100)}%`,
                        backgroundColor: 'var(--accent)',
                      }}
                    />
                  </div>
                </div>
              </div>
              <p className="font-data text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                Resets daily at UTC midnight ({new Date(quota.resetsAtIso).toUTCString()})
              </p>
            </section>
          )}

          {/* One-Click Capture Bookmarklet */}
          <section className="surface-panel rounded-lg p-5 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Bookmark className="h-4 w-4" style={{ color: 'var(--accent)' }} strokeWidth={1.75} />
                  <h2 className="text-sm font-semibold">One-Click LinkedIn / Indeed Capture Bookmarklet</h2>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                  Captures the job description directly from your open browser tab and posts it to
                  your ApplyAtlas account—avoiding login walls, CAPTCHAs, and server-side scraping
                  blocks.
                </p>
              </div>
              <button
                type="button"
                onClick={handleGenerateKey}
                className="btn-secondary inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium shrink-0"
              >
                <KeyRound className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Generate Capture Key</span>
              </button>
            </div>

            {captureKey && (
              <div
                className="rounded-md p-4 space-y-3"
                style={{ backgroundColor: 'var(--bg-canvas)', border: '1px solid var(--border-hairline)' }}
              >
                <p className="text-xs font-medium">
                  Your Capture Key (shown once — stored hashed on server):
                </p>
                <code className="font-data block text-xs p-2.5 rounded break-all surface-panel">
                  {captureKey}
                </code>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={copyBookmarklet}
                    className="btn-primary inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium"
                  >
                    {copiedBookmarklet ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedBookmarklet ? 'Copied Bookmarklet JS' : 'Copy Bookmarklet URL'}</span>
                  </button>
                  <span className="text-xs" style={{ color: 'var(--ink-muted)' }}>
                    Create a browser bookmark named &ldquo;Capture to ApplyAtlas&rdquo; and paste this as the URL.
                  </span>
                </div>
              </div>
            )}
          </section>

          {/* Optional Encrypted Personal SMTP */}
          <section className="surface-panel rounded-lg p-5 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4" style={{ color: 'var(--accent)' }} strokeWidth={1.75} />
                  <h2 className="text-sm font-semibold">Direct Outreach SMTP (Optional)</h2>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                  You can always send recruiter emails with one click via our Copy-Ready Kit or
                  Gmail Compose link. Connect a Gmail App Password or personal SMTP only if you want
                  direct in-app sending. Encrypted at rest with AES-256-GCM.
                </p>
              </div>
              {smtpSummary && (
                <button
                  type="button"
                  onClick={handleRemoveSmtp}
                  className="btn-secondary inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs"
                  style={{ color: 'var(--danger-ink)' }}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Disconnect
                </button>
              )}
            </div>

            {smtpSummary && (
              <div
                className="rounded-md p-3 flex items-center gap-2 text-xs"
                style={{
                  backgroundColor: 'var(--success-bg)',
                  border: '1px solid var(--success-border)',
                  color: 'var(--success-ink)',
                }}
              >
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>
                  Connected: <strong className="font-data">{smtpSummary.user}</strong> via{' '}
                  <span className="font-data">
                    {smtpSummary.host}:{smtpSummary.port}
                  </span>
                </span>
              </div>
            )}

            {smtpStatus && (
              <p className="text-xs font-medium" style={{ color: 'var(--accent)' }}>
                {smtpStatus}
              </p>
            )}

            <form onSubmit={handleSaveSmtp} className="grid sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="SMTP Host (e.g. smtp.gmail.com)"
                value={host}
                onChange={(e) => setHost(e.target.value)}
                className="input-field rounded-md px-3 py-2 text-sm"
              />
              <input
                type="number"
                required
                placeholder="Port (465 for SSL, 587 for TLS)"
                value={port}
                onChange={(e) => setPort(e.target.value)}
                className="input-field font-data rounded-md px-3 py-2 text-sm"
              />
              <input
                type="email"
                required
                placeholder="Your Email (SMTP Username)"
                value={smtpUser}
                onChange={(e) => setSmtpUser(e.target.value)}
                className="input-field rounded-md px-3 py-2 text-sm"
              />
              <input
                type="password"
                required
                placeholder="App Password (stored encrypted)"
                value={smtpPass}
                onChange={(e) => setSmtpPass(e.target.value)}
                className="input-field rounded-md px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Display Name (optional)"
                value={fromName}
                onChange={(e) => setFromName(e.target.value)}
                className="input-field rounded-md px-3 py-2 text-sm"
              />
              <label className="flex items-center gap-2 text-xs px-1">
                <input
                  type="checkbox"
                  checked={secure}
                  onChange={(e) => setSecure(e.target.checked)}
                />
                <span>Use implicit TLS/SSL (Port 465)</span>
              </label>
              <div className="sm:col-span-2">
                <button type="submit" className="btn-primary rounded-md px-4 py-2 text-xs font-medium">
                  Encrypt &amp; Save SMTP Settings
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </AppShell>
  );
}
