'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAuth } from '@/components/providers/AuthProvider';
import { useToast } from '@/components/ui/Toast';
import { apiRequest } from '@/lib/api';
import { InterestItem } from '@/types';

export default function InterestsSentPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState<InterestItem[]>([]);

  useEffect(() => {
    if (!user) return;
    apiRequest<{ success: boolean; data: InterestItem[] }>('/interests/sent')
      .then((res) => setItems(res.data))
      .catch(() => {});
  }, [user]);

  const withdraw = async (id: string) => {
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, status: 'withdrawn' } : i))
    );
    await apiRequest(`/interests/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'withdrawn' }),
    }).catch(() => {});
    toast({ variant: 'info', title: 'Interest Withdrawn' });
  };

  return (
    <DashboardShell
      title="Interests Sent"
      subtitle="Track the status of your outgoing interest requests."
    >
      {items.length === 0 ? (
        <EmptyState
          title="No interests sent yet"
          description="Browse compatible profiles and express interest to start meaningful conversations."
          action={
            <Link href="/browse">
              <Button>Browse Profiles</Button>
            </Link>
          }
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
                        : item.status === 'pending'
                          ? 'warning'
                          : 'neutral'
                    }
                  />
                </div>
                <p className="mt-1 text-xs text-muted">
                  {[item.otherProfile.city, item.otherProfile.country]
                    .filter(Boolean)
                    .join(', ')}{' '}
                  • {item.otherProfile.occupation}
                </p>
              </div>
              {item.status === 'pending' && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => withdraw(item.id)}
                >
                  Withdraw
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
