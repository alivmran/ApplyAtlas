'use client';

import type { RealismBadge } from '@applyatlas/shared';
import {
  AlertTriangle,
  Globe2,
  HelpCircle,
  MapPin,
  PlaneTakeoff,
} from 'lucide-react';

const BADGE_CONFIG: Record<
  RealismBadge,
  { label: string; bg: string; border: string; color: string; Icon: typeof MapPin }
> = {
  LOCAL_PK: {
    label: 'Local PK',
    bg: 'var(--success-bg)',
    border: 'var(--success-border)',
    color: 'var(--success-ink)',
    Icon: MapPin,
  },
  REMOTE_GLOBAL: {
    label: 'Remote Global',
    bg: 'var(--info-bg)',
    border: 'var(--info-border)',
    color: 'var(--info-ink)',
    Icon: Globe2,
  },
  SPONSOR_FRIENDLY: {
    label: 'Sponsor-Friendly',
    bg: 'var(--accent-soft)',
    border: 'var(--accent-border)',
    color: 'var(--accent)',
    Icon: PlaneTakeoff,
  },
  WORK_PERMIT_REQUIRED: {
    label: 'Work Permit Required',
    bg: 'var(--danger-bg)',
    border: 'var(--danger-border)',
    color: 'var(--danger-ink)',
    Icon: AlertTriangle,
  },
  UNCLEAR: {
    label: 'Unclear',
    bg: 'var(--warn-bg)',
    border: 'var(--warn-border)',
    color: 'var(--warn-ink)',
    Icon: HelpCircle,
  },
};

export function RealismBadgePill({
  badge,
  reason,
}: {
  badge: RealismBadge;
  reason?: string;
}) {
  const cfg = BADGE_CONFIG[badge] ?? BADGE_CONFIG.UNCLEAR;
  const Icon = cfg.Icon;

  return (
    <span
      title={reason}
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium"
      style={{
        backgroundColor: cfg.bg,
        border: `1px solid ${cfg.border}`,
        color: cfg.color,
      }}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
      <span>{cfg.label}</span>
    </span>
  );
}
