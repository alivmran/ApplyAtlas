'use client';

import type { MatchScores } from '@applyatlas/shared';

export function ScoreStrip({ scores }: { scores: MatchScores }) {
  const dimensions = [
    { label: 'Skills & Stack', value: scores.skillsAndStack },
    { label: 'Responsibilities', value: scores.responsibilitiesAlignment },
    { label: 'Experience & Fit', value: scores.experienceAndLocationFit },
  ];

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-3 gap-3">
        {dimensions.map((d) => (
          <div key={d.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span style={{ color: 'var(--ink-secondary)' }}>{d.label}</span>
              <span className="font-data font-semibold" style={{ color: 'var(--ink-primary)' }}>
                {d.value}%
              </span>
            </div>
            <div
              className="h-1.5 w-full overflow-hidden rounded-full"
              style={{ backgroundColor: 'var(--bg-subtle)' }}
            >
              <div
                className="h-full rounded-full transition-all duration-200"
                style={{
                  width: `${d.value}%`,
                  backgroundColor:
                    d.value >= 75
                      ? 'var(--accent)'
                      : d.value >= 50
                        ? 'var(--warn-ink)'
                        : 'var(--danger-ink)',
                }}
              />
            </div>
          </div>
        ))}
      </div>
      {scores.rationale && (
        <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
          {scores.rationale}
        </p>
      )}
    </div>
  );
}
