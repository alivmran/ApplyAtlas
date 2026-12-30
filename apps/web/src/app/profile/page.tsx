'use client';

import { useEffect, useState } from 'react';
import type {
  EducationEntry,
  ExperienceEntry,
  MasterProfileInput,
  ProjectEntry,
} from '@applyatlas/shared';
import { Lock, Plus, Save, ShieldAlert, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/components/AuthProvider';
import { api, ApiError } from '@/lib/api';

const EMPTY_PROFILE: MasterProfileInput = {
  headline: '',
  summary: '',
  city: 'Lahore',
  yearsOfExperience: 0,
  cgpa: 3.3,
  skills: ['TypeScript', 'React', 'Node.js', 'PostgreSQL'],
  education: [
    {
      id: 'edu-1',
      institution: '',
      degree: 'BS Software Engineering',
      field: 'Software Engineering',
      startYear: 2022,
      endYear: 2026,
      cgpa: 3.3,
      highlights: [],
    },
  ],
  experience: [
    {
      id: 'exp-1',
      company: '',
      role: '',
      location: 'Lahore, Pakistan',
      startDate: 'Jun 2025',
      endDate: 'Sep 2025',
      bullets: [''],
    },
  ],
  projects: [
    {
      id: 'proj-1',
      name: '',
      techStack: ['TypeScript', 'React', 'Node.js'],
      url: '',
      summary: '',
      bullets: [''],
    },
  ],
  links: { github: '', linkedin: '', portfolio: '' },
  targetCountries: ['Germany', 'United Kingdom'],
  languageTest: { test: 'NONE', score: '' },
};

export default function MasterProfilePage() {
  const { user, loading: authLoading } = useAuth();
  const [form, setForm] = useState<MasterProfileInput>(EMPTY_PROFILE);
  const [version, setVersion] = useState<number | null>(null);
  const [skillsDraft, setSkillsDraft] = useState('TypeScript, React, Node.js, PostgreSQL');
  const [countriesDraft, setCountriesDraft] = useState('Germany, United Kingdom');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }

    api
      .get<{ profile: (MasterProfileInput & { version: number }) | null }>('/api/v1/profile')
      .then((res) => {
        if (res.profile) {
          setForm({
            headline: res.profile.headline,
            summary: res.profile.summary,
            city: res.profile.city,
            yearsOfExperience: res.profile.yearsOfExperience,
            cgpa: res.profile.cgpa ?? null,
            skills: res.profile.skills,
            education: res.profile.education?.length ? res.profile.education : EMPTY_PROFILE.education,
            experience: res.profile.experience?.length ? res.profile.experience : EMPTY_PROFILE.experience,
            projects: res.profile.projects?.length ? res.profile.projects : EMPTY_PROFILE.projects,
            links: res.profile.links ?? {},
            targetCountries: res.profile.targetCountries ?? ['Germany'],
            languageTest: res.profile.languageTest ?? { test: 'NONE' },
          });
          setSkillsDraft(res.profile.skills.join(', '));
          setCountriesDraft((res.profile.targetCountries ?? []).join(', '));
          setVersion(res.profile.version);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user, authLoading]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);
    setSaving(true);
    try {
      const skills = skillsDraft
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const targetCountries = countriesDraft
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const cleanExperience: ExperienceEntry[] = form.experience
        .filter((e) => e.company.trim() && e.role.trim())
        .map((e) => ({
          ...e,
          bullets: e.bullets.map((b) => b.trim()).filter(Boolean),
        }))
        .filter((e) => e.bullets.length > 0);

      const cleanProjects: ProjectEntry[] = form.projects
        .filter((p) => p.name.trim() && p.summary.trim())
        .map((p) => ({
          ...p,
          bullets: p.bullets.map((b) => b.trim()).filter(Boolean),
        }))
        .filter((p) => p.bullets.length > 0);

      const cleanEducation: EducationEntry[] = form.education.filter(
        (ed) => ed.institution.trim() && ed.degree.trim()
      );

      const payload: MasterProfileInput = {
        ...form,
        skills: skills.length ? skills : ['Software Engineering'],
        targetCountries: targetCountries.length ? targetCountries : ['Germany'],
        education: cleanEducation,
        experience: cleanExperience,
        projects: cleanProjects,
      };

      const res = await api.put<{ profile: { version: number } }>('/api/v1/profile', payload);
      setVersion(res.profile.version);
      setStatus({
        type: 'ok',
        text: `Protected Master Profile saved (v${res.profile.version}). Existing tailored application snapshots remain safely isolated.`,
      });
    } catch (err) {
      setStatus({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Could not save Master Profile. Check required fields.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title="Protected Master Profile"
      description="Your verified baseline CV. AI tailoring creates isolated per-job snapshots and never overwrites this record."
      actions={
        version !== null ? (
          <span
            className="font-data inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium"
            style={{
              backgroundColor: 'var(--accent-soft)',
              border: '1px solid var(--accent-border)',
              color: 'var(--accent)',
            }}
          >
            <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Master v{version}</span>
          </span>
        ) : null
      }
    >
      {!authLoading && !user ? (
        <div className="surface-panel rounded-lg p-6 max-w-lg text-sm">
          Sign in to create and protect your Master Profile.
        </div>
      ) : loading ? (
        <div className="h-96 rounded-lg animate-pulse" style={{ backgroundColor: 'var(--bg-subtle)' }} />
      ) : (
        <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
          {/* Privacy Notice (SRS Section 6) */}
          <div
            className="rounded-lg p-3.5 flex items-start gap-2.5 text-xs"
            style={{
              backgroundColor: 'var(--warn-bg)',
              border: '1px solid var(--warn-border)',
              color: 'var(--warn-ink)',
            }}
          >
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.75} />
            <p>
              <strong>Privacy &amp; Honesty Guard:</strong> Only add verified skills and real
              project metrics. Never enter CNIC numbers, passport numbers, or passwords — ApplyAtlas
              also strips CNIC patterns automatically before calling free-tier AI APIs.
            </p>
          </div>

          {status && (
            <div
              className="rounded-lg p-3.5 text-xs font-medium"
              style={{
                backgroundColor: status.type === 'ok' ? 'var(--success-bg)' : 'var(--danger-bg)',
                border: `1px solid ${status.type === 'ok' ? 'var(--success-border)' : 'var(--danger-border)'}`,
                color: status.type === 'ok' ? 'var(--success-ink)' : 'var(--danger-ink)',
              }}
            >
              {status.text}
            </div>
          )}

          {/* Core Identity & Academic Metrics */}
          <section className="surface-panel rounded-lg p-5 space-y-4">
            <h2 className="text-sm font-semibold">Core Summary &amp; Credentials</h2>

            <div className="space-y-1.5">
              <label htmlFor="mp-headline" className="block text-xs font-medium">
                Headline
              </label>
              <input
                id="mp-headline"
                type="text"
                required
                value={form.headline}
                onChange={(e) => setForm({ ...form, headline: e.target.value })}
                placeholder="BS Software Engineering Graduate | TypeScript, React, Node.js & PostgreSQL"
                className="input-field w-full rounded-md px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="mp-summary" className="block text-xs font-medium">
                Verified Professional Summary
              </label>
              <textarea
                id="mp-summary"
                rows={3}
                required
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                placeholder="Summarize your verified engineering focus, stack, and shipped work..."
                className="input-field w-full rounded-md p-3 text-sm"
              />
            </div>

            <div className="grid sm:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label htmlFor="mp-city" className="block text-xs font-medium">City</label>
                <input
                  id="mp-city"
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="input-field w-full rounded-md px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="mp-years" className="block text-xs font-medium">Years Exp.</label>
                <input
                  id="mp-years"
                  type="number"
                  step="0.5"
                  min="0"
                  max="30"
                  value={form.yearsOfExperience}
                  onChange={(e) => setForm({ ...form, yearsOfExperience: Number(e.target.value) })}
                  className="input-field font-data w-full rounded-md px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="mp-cgpa" className="block text-xs font-medium">CGPA (/ 4.0)</label>
                <input
                  id="mp-cgpa"
                  type="number"
                  step="0.01"
                  min="0"
                  max="4"
                  value={form.cgpa ?? ''}
                  onChange={(e) =>
                    setForm({ ...form, cgpa: e.target.value ? Number(e.target.value) : null })
                  }
                  className="input-field font-data w-full rounded-md px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="mp-lang" className="block text-xs font-medium">Language Test</label>
                <div className="flex gap-1.5">
                  <select
                    id="mp-lang"
                    value={form.languageTest.test}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        languageTest: {
                          ...form.languageTest,
                          test: e.target.value as MasterProfileInput['languageTest']['test'],
                        },
                      })
                    }
                    className="input-field rounded-md px-2 py-2 text-xs w-1/2"
                  >
                    <option value="NONE">None</option>
                    <option value="IELTS">IELTS</option>
                    <option value="TOEFL">TOEFL</option>
                    <option value="DUOLINGO">Duolingo</option>
                    <option value="PTE">PTE</option>
                    <option value="TESTDAF">TestDaF</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Score"
                    value={form.languageTest.score ?? ''}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        languageTest: { ...form.languageTest, score: e.target.value },
                      })
                    }
                    className="input-field font-data rounded-md px-2 py-2 text-xs w-1/2"
                  />
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="mp-skills" className="block text-xs font-medium">
                  Verified Technical Skills (comma-separated)
                </label>
                <input
                  id="mp-skills"
                  type="text"
                  value={skillsDraft}
                  onChange={(e) => setSkillsDraft(e.target.value)}
                  className="input-field w-full rounded-md px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="mp-countries" className="block text-xs font-medium">
                  Target Countries (comma-separated)
                </label>
                <input
                  id="mp-countries"
                  type="text"
                  value={countriesDraft}
                  onChange={(e) => setCountriesDraft(e.target.value)}
                  className="input-field w-full rounded-md px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <input
                type="url"
                placeholder="GitHub URL"
                value={form.links.github ?? ''}
                onChange={(e) => setForm({ ...form, links: { ...form.links, github: e.target.value } })}
                className="input-field rounded-md px-3 py-2 text-sm"
              />
              <input
                type="url"
                placeholder="LinkedIn URL"
                value={form.links.linkedin ?? ''}
                onChange={(e) => setForm({ ...form, links: { ...form.links, linkedin: e.target.value } })}
                className="input-field rounded-md px-3 py-2 text-sm"
              />
              <input
                type="url"
                placeholder="Portfolio URL"
                value={form.links.portfolio ?? ''}
                onChange={(e) => setForm({ ...form, links: { ...form.links, portfolio: e.target.value } })}
                className="input-field rounded-md px-3 py-2 text-sm"
              />
            </div>
          </section>

          {/* Experience Section */}
          <section className="surface-panel rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Work Experience &amp; Internships</h2>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    experience: [
                      ...form.experience,
                      {
                        id: `exp-${Date.now()}`,
                        company: '',
                        role: '',
                        location: form.city,
                        startDate: '',
                        endDate: 'Present',
                        bullets: [''],
                      },
                    ],
                  })
                }
                className="btn-secondary inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium"
              >
                <Plus className="h-3.5 w-3.5" /> Add role
              </button>
            </div>

            {form.experience.map((exp, idx) => (
              <div
                key={exp.id}
                className="rounded-md p-4 space-y-3"
                style={{ backgroundColor: 'var(--bg-canvas)', border: '1px solid var(--border-hairline)' }}
              >
                <div className="grid sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    placeholder="Company"
                    value={exp.company}
                    onChange={(e) => {
                      const next = [...form.experience];
                      next[idx] = { ...exp, company: e.target.value };
                      setForm({ ...form, experience: next });
                    }}
                    className="input-field rounded-md px-3 py-1.5 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Role Title"
                    value={exp.role}
                    onChange={(e) => {
                      const next = [...form.experience];
                      next[idx] = { ...exp, role: e.target.value };
                      setForm({ ...form, experience: next });
                    }}
                    className="input-field rounded-md px-3 py-1.5 text-sm"
                  />
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      placeholder="Start (e.g. Jun 2025)"
                      value={exp.startDate}
                      onChange={(e) => {
                        const next = [...form.experience];
                        next[idx] = { ...exp, startDate: e.target.value };
                        setForm({ ...form, experience: next });
                      }}
                      className="input-field rounded-md px-2.5 py-1.5 text-xs w-1/2"
                    />
                    <input
                      type="text"
                      placeholder="End"
                      value={exp.endDate}
                      onChange={(e) => {
                        const next = [...form.experience];
                        next[idx] = { ...exp, endDate: e.target.value };
                        setForm({ ...form, experience: next });
                      }}
                      className="input-field rounded-md px-2.5 py-1.5 text-xs w-1/2"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs" style={{ color: 'var(--ink-secondary)' }}>
                    Impact Bullets (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={exp.bullets.join('\n')}
                    onChange={(e) => {
                      const next = [...form.experience];
                      next[idx] = { ...exp, bullets: e.target.value.split('\n') };
                      setForm({ ...form, experience: next });
                    }}
                    placeholder="Built React + TypeScript checkout screens reducing latency by 25%..."
                    className="input-field w-full rounded-md p-2.5 text-sm"
                  />
                </div>

                {form.experience.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setForm({ ...form, experience: form.experience.filter((_, i) => i !== idx) })
                    }
                    className="inline-flex items-center gap-1 text-xs"
                    style={{ color: 'var(--danger-ink)' }}
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove entry
                  </button>
                )}
              </div>
            ))}
          </section>

          {/* Projects Section */}
          <section className="surface-panel rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Shipped Engineering Projects</h2>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    projects: [
                      ...form.projects,
                      {
                        id: `proj-${Date.now()}`,
                        name: '',
                        techStack: [],
                        url: '',
                        summary: '',
                        bullets: [''],
                      },
                    ],
                  })
                }
                className="btn-secondary inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium"
              >
                <Plus className="h-3.5 w-3.5" /> Add project
              </button>
            </div>

            {form.projects.map((proj, idx) => (
              <div
                key={proj.id}
                className="rounded-md p-4 space-y-3"
                style={{ backgroundColor: 'var(--bg-canvas)', border: '1px solid var(--border-hairline)' }}
              >
                <div className="grid sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    placeholder="Project Name"
                    value={proj.name}
                    onChange={(e) => {
                      const next = [...form.projects];
                      next[idx] = { ...proj, name: e.target.value };
                      setForm({ ...form, projects: next });
                    }}
                    className="input-field rounded-md px-3 py-1.5 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Tech Stack (comma-separated)"
                    value={proj.techStack.join(', ')}
                    onChange={(e) => {
                      const next = [...form.projects];
                      next[idx] = {
                        ...proj,
                        techStack: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      };
                      setForm({ ...form, projects: next });
                    }}
                    className="input-field rounded-md px-3 py-1.5 text-sm"
                  />
                </div>
                <input
                  type="text"
                  placeholder="One-line summary"
                  value={proj.summary}
                  onChange={(e) => {
                    const next = [...form.projects];
                    next[idx] = { ...proj, summary: e.target.value };
                    setForm({ ...form, projects: next });
                  }}
                  className="input-field w-full rounded-md px-3 py-1.5 text-sm"
                />
                <textarea
                  rows={2}
                  placeholder="Key engineering bullets (one per line)"
                  value={proj.bullets.join('\n')}
                  onChange={(e) => {
                    const next = [...form.projects];
                    next[idx] = { ...proj, bullets: e.target.value.split('\n') };
                    setForm({ ...form, projects: next });
                  }}
                  className="input-field w-full rounded-md p-2.5 text-sm"
                />
              </div>
            ))}
          </section>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="btn-primary inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-sm font-medium"
            >
              <Save className="h-4 w-4" strokeWidth={1.75} />
              <span>{saving ? 'Saving Master Profile...' : 'Save Master Profile'}</span>
            </button>
          </div>
        </form>
      )}
    </AppShell>
  );
}
