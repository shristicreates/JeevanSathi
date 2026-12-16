import React from 'react';
import { ShieldCheck, Sparkles } from 'lucide-react';

export function VerifiedBadge({ compact = false }: { compact?: boolean }) {
  return (
    <span
      title="ID & Profile Genuinely Verified"
      className="inline-flex items-center gap-1 rounded-full border border-champagne/40 bg-champagne-soft px-2.5 py-0.5 text-[11px] font-semibold text-[#7A5B1C]"
    >
      <ShieldCheck className="h-3.5 w-3.5 text-champagne" />
      {!compact && <span>Verified</span>}
    </span>
  );
}

export function DemoBadge() {
  return (
    <span
      title="Sample demonstration profile for preview"
      className="inline-flex items-center gap-1 rounded-full border border-rose-pink/40 bg-rose-soft/80 px-2.5 py-0.5 text-[11px] font-medium text-burgundy"
    >
      <Sparkles className="h-3 w-3" />
      <span>Sample Profile</span>
    </span>
  );
}

export function StatusBadge({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'burgundy';
}) {
  const tones = {
    neutral: 'bg-gray-100 text-gray-700 border-gray-200',
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    warning: 'bg-amber-50 text-amber-800 border-amber-200',
    danger: 'bg-red-50 text-red-700 border-red-200',
    burgundy: 'bg-rose-soft text-burgundy border-rose-pink/40',
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}
    >
      {label}
    </span>
  );
}
