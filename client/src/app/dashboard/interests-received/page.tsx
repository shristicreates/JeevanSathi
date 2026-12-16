'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, X } from 'lucide-react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/components/providers/AuthProvider';
import { DEMO_PROFILES } from '@/lib/demo-data';
import { apiRequest } from '@/lib/api';
import { InterestItem } from '@/types';

const SAMPLE_RECEIVED: InterestItem[] = [
  {
    id: 'demo-int-1',
    senderId: DEMO_PROFILES[0].userId,
    receiverId: 'me',
    status: 'pending',
    message: 'I admired your thoughtful profile and would love to connect.',
    createdAt: new Date().toISOString(),
    otherProfile: DEMO_PROFILES[0],
  },
];

export default function InterestsReceivedPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState<InterestItem[]>(SAMPLE_RECEIVED);

  useEffect(() => {
    if (!user) return;
    apiRequest<{ success: boolean; data: InterestItem[] }>(
      '/interests/received'
    )
      .then((res) => setItems(res.data))
      .catch(() => {});
  }, [user]);

  const respond = async (id: string, status: 'accepted' | 'rejected') => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status } : item))
    );
    if (user && !id.startsWith('demo-')) {
      await apiRequest(`/interests/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }).catch(() => {});
    }
    toast({
      variant: status === 'accepted' ? 'success' : 'info',
      title: status === 'accepted' ? 'Interest Accepted' : 'Interest Declined',
    });
  };

  return (
    <DashboardShell
      title="Interests Received"
      subtitle="Review and respond to members who expressed interest in your profile."
    >
      {items.length === 0 ? (
        <EmptyState
          title="No interests received yet"
          description="Keep your profile updated and verified to attract thoughtful matches."
        />
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between gap-4 rounded-3xl border border-border-soft bg-white p-5 shadow-card sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex items-center gap-2.5">
                  <Link
                    href={`/profiles/${item.otherProfile.id}`}
                    className="font-heading text-xl font-semibold text-charcoal hover:text-burgundy"
                  >
                    {item.otherProfile.fullName}, {item.otherProfile.age}
                  </Link>
                  <StatusBadge
                    label={item.status}
                    tone={
                      item.status === 'accepted'
                        ? 'success'
                        : item.status === 'rejected'
                          ? 'danger'
                          : 'warning'
                    }
                  />
                </div>
                <p className="mt-1 text-xs text-muted">
                  {[item.otherProfile.city, item.otherProfile.country]
                    .filter(Boolean)
                    .join(', ')}{' '}
                  • {item.otherProfile.occupation}
                </p>
                {item.message && (
                  <p className="mt-2 rounded-xl bg-warm-white px-3 py-2 text-xs text-charcoal/90">
                    “{item.message}”
                  </p>
                )}
              </div>

              {item.status === 'pending' && (
                <div className="flex gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => respond(item.id, 'accepted')}
                  >
                    <Check className="h-4 w-4" />
                    Accept
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => respond(item.id, 'rejected')}
                  >
                    <X className="h-4 w-4" />
                    Decline
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
