'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  Eye,
  HeartHandshake,
  Inbox,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { ProfileCard } from '@/components/profiles/ProfileCard';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/components/providers/AuthProvider';
import { DEMO_PROFILES } from '@/lib/demo-data';
import { apiRequest } from '@/lib/api';
import { MemberProfile } from '@/types';

interface OverviewData {
  completionPct: number;
  profileViews: number;
  interestsReceived: number;
  matchesFound: number;
  unreadMessages: number;
  recommendedProfiles: MemberProfile[];
}

export default function DashboardOverviewPage() {
  const { user } = useAuth();
  const [data, setData] = useState<OverviewData>({
    completionPct: user?.profile?.completionPct ?? 65,
    profileViews: user?.profile?.profileViews ?? 24,
    interestsReceived: 3,
    matchesFound: DEMO_PROFILES.length,
    unreadMessages: 1,
    recommendedProfiles: DEMO_PROFILES.slice(0, 4),
  });

  useEffect(() => {
    if (!user) return;
    apiRequest<{ success: boolean; data: OverviewData }>(
      '/profiles/dashboard/overview'
    )
      .then((res) => {
        if (res.data) {
          setData({
            ...res.data,
            recommendedProfiles: res.data.recommendedProfiles?.length
              ? res.data.recommendedProfiles
              : DEMO_PROFILES.slice(0, 4),
          });
        }
      })
      .catch(() => {});
  }, [user]);

  const recentActivity = [
    'Profile visibility is set to protect contact details until mutual acceptance.',
    `${data.interestsReceived} pending interest request(s) awaiting your response.`,
    `${data.unreadMessages} unread message(s) in your private inbox.`,
  ];

  return (
    <DashboardShell
      title="Dashboard Overview"
      subtitle="Track your profile strength, incoming interests, and recommended matches."
    >
      {!user && (
        <div className="flex flex-col items-start justify-between gap-4 rounded-3xl border border-rose-pink/50 bg-rose-soft/50 p-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-burgundy">
              Previewing Member Dashboard
            </p>
            <p className="text-xs text-muted">
              Sign in or create a free profile to sync your personal matches,
              interests, and messages.
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/login">
              <Button variant="outline" size="sm">
                Login
              </Button>
            </Link>
            <Link href="/register">
              <Button variant="primary" size="sm">
                Register Free
              </Button>
            </Link>
          </div>
        </div>
      )}

      {/* Top Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-3xl border border-border-soft bg-white p-5 shadow-card">
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Profile Completion</span>
            <ShieldCheck className="h-4 w-4 text-champagne" />
          </div>
          <p className="mt-2 font-heading text-3xl font-bold text-burgundy">
            {data.completionPct}%
          </p>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-rose-soft">
            <div
              className="h-full rounded-full bg-burgundy transition-all"
              style={{ width: `${data.completionPct}%` }}
            />
          </div>
        </div>

        <StatCard
          label="Profile Views"
          value={data.profileViews}
          icon={<Eye className="h-4 w-4 text-burgundy" />}
          hint="Unique member visits"
        />
        <StatCard
          label="Interests Received"
          value={data.interestsReceived}
          icon={<Inbox className="h-4 w-4 text-burgundy" />}
          hint="Awaiting your reply"
        />
        <StatCard
          label="Matches Found"
          value={data.matchesFound}
          icon={<HeartHandshake className="h-4 w-4 text-champagne" />}
          hint="Aligned with preferences"
        />
      </div>

      {/* Recent Activity */}
      <div className="rounded-3xl border border-border-soft bg-white p-6 shadow-card">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-heading text-xl font-semibold text-charcoal">
            <Activity className="h-5 w-5 text-burgundy" />
            Recent Activity
          </h2>
          <Link
            href="/dashboard/edit-profile"
            className="text-xs font-semibold text-burgundy hover:underline"
          >
            Improve Profile →
          </Link>
        </div>
        <ul className="mt-4 space-y-2.5 text-sm text-muted">
          {recentActivity.map((item) => (
            <li
              key={item}
              className="flex items-center gap-2.5 rounded-xl bg-warm-white px-4 py-2.5 text-xs text-charcoal/90"
            >
              <Sparkles className="h-4 w-4 shrink-0 text-champagne" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Recommended Profiles */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-heading text-2xl font-semibold text-charcoal">
            Recommended Profiles
          </h2>
          <Link href="/dashboard/matches">
            <Button variant="outline" size="sm">
              View All Matches
            </Button>
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {data.recommendedProfiles.slice(0, 4).map((profile) => (
            <ProfileCard key={profile.id} profile={profile} />
          ))}
        </div>
      </div>
    </DashboardShell>
  );
}

function StatCard({
  label,
  value,
  icon,
  hint,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  hint: string;
}) {
  return (
    <div className="rounded-3xl border border-border-soft bg-white p-5 shadow-card">
      <div className="flex items-center justify-between text-xs text-muted">
        <span>{label}</span>
        {icon}
      </div>
      <p className="mt-2 font-heading text-3xl font-bold text-charcoal">
        {value}
      </p>
      <p className="mt-1 text-[11px] text-muted">{hint}</p>
    </div>
  );
}
