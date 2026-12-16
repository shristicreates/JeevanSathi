'use client';

import React, { useEffect, useState } from 'react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { ProfileCard } from '@/components/profiles/ProfileCard';
import { ProfileCardSkeleton } from '@/components/ui/Skeleton';
import { DEMO_PROFILES } from '@/lib/demo-data';
import { apiRequest } from '@/lib/api';
import { MemberProfile } from '@/types';
import { useAuth } from '@/components/providers/AuthProvider';

export default function MyMatchesPage() {
  const { user } = useAuth();
  const [matches, setMatches] = useState<MemberProfile[]>(DEMO_PROFILES);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    apiRequest<{ success: boolean; data: MemberProfile[] }>('/profiles/matches')
      .then((res) => {
        if (res.data?.length) setMatches(res.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <DashboardShell
      title="My Matches"
      subtitle="Profiles ranked by compatibility with your partner preferences."
    >
      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2">
          <ProfileCardSkeleton />
          <ProfileCardSkeleton />
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          {matches.map((profile) => (
            <div key={profile.id} className="space-y-2">
              {profile.compatibilityScore && (
                <div className="inline-flex items-center rounded-full bg-champagne-soft px-3 py-0.5 text-[11px] font-semibold text-[#7A5B1C]">
                  {profile.compatibilityScore}% Compatibility Match
                </div>
              )}
              <ProfileCard profile={profile} />
            </div>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
