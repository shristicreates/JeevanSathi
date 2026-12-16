'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { ProfileCard } from '@/components/profiles/ProfileCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/components/providers/AuthProvider';
import { DEMO_PROFILES } from '@/lib/demo-data';
import { apiRequest } from '@/lib/api';
import { MemberProfile } from '@/types';

export default function ShortlistedProfilesPage() {
  const { user, shortlistedIds } = useAuth();
  const [items, setItems] = useState<MemberProfile[]>([]);

  useEffect(() => {
    if (user) {
      apiRequest<{ success: boolean; data: MemberProfile[] }>('/shortlists')
        .then((res) => setItems(res.data))
        .catch(() => {
          setItems(
            DEMO_PROFILES.filter((p) => shortlistedIds.includes(p.userId))
          );
        });
    } else {
      setItems(DEMO_PROFILES.filter((p) => shortlistedIds.includes(p.userId)));
    }
  }, [user, shortlistedIds]);

  return (
    <DashboardShell
      title="Shortlisted Profiles"
      subtitle="Members you saved to revisit and compare."
    >
      {items.length === 0 ? (
        <EmptyState
          title="Your shortlist is empty"
          description="Tap the heart icon on any profile card while browsing to save matches here."
          action={
            <Link href="/browse">
              <Button>Explore Profiles</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          {items.map((p) => (
            <ProfileCard key={p.id} profile={p} />
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
