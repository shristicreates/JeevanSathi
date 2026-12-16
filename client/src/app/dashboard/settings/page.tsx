'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertTriangle, ShieldCheck } from 'lucide-react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { useAuth } from '@/components/providers/AuthProvider';
import { useToast } from '@/components/ui/Toast';
import { apiRequest } from '@/lib/api';

export default function AccountSettingsPage() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const [deleteOpen, setDeleteOpen] = useState(false);

  const handleDeleteAccount = async () => {
    try {
      await apiRequest('/profiles/me/account', { method: 'DELETE' });
      await logout();
      toast({
        variant: 'info',
        title: 'Account Deleted',
        description: 'Your account has been deactivated and scheduled for removal.',
      });
      router.push('/');
    } catch {
      toast({
        variant: 'error',
        title: 'Action failed',
        description: 'Please sign in to delete your account.',
      });
    }
  };

  return (
    <DashboardShell
      title="Account Settings"
      subtitle="Manage email/mobile verification, password security, and account deletion."
    >
      <div className="space-y-6">
        <div className="rounded-3xl border border-border-soft bg-white p-6 shadow-card">
          <h2 className="flex items-center gap-2 font-heading text-xl font-semibold">
            <ShieldCheck className="h-5 w-5 text-champagne" />
            Contact Verification Status
          </h2>
          <div className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between rounded-2xl bg-warm-white px-4 py-3">
              <div>
                <p className="font-medium text-charcoal">
                  Email: {user?.email || 'Not signed in'}
                </p>
              </div>
              {user?.emailVerified ? (
                <StatusBadge label="Verified" tone="success" />
              ) : (
                <Link
                  href={`/verify-otp?target=${encodeURIComponent(user?.email || '')}&purpose=email_verify`}
                >
                  <Button size="sm" variant="outline">
                    Verify Email
                  </Button>
                </Link>
              )}
            </div>
            <div className="flex items-center justify-between rounded-2xl bg-warm-white px-4 py-3">
              <div>
                <p className="font-medium text-charcoal">
                  Mobile: {user?.phone || 'Not provided'}
                </p>
              </div>
              {user?.phoneVerified ? (
                <StatusBadge label="Verified" tone="success" />
              ) : (
                <StatusBadge label="Unverified" tone="neutral" />
              )}
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-red-200 bg-red-50/50 p-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <div className="flex-1">
              <h2 className="font-heading text-xl font-semibold text-red-900">
                Delete Account
              </h2>
              <p className="mt-1 text-xs text-red-700">
                Deleting your account immediately hides your profile, revokes
                all active sessions, and schedules personal data removal.
              </p>
              <Button
                variant="danger"
                size="sm"
                className="mt-4"
                onClick={() => setDeleteOpen(true)}
              >
                Delete My Account
              </Button>
            </div>
          </div>
        </div>
      </div>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Confirm Account Deletion"
        subtitle="This action immediately deactivates your SoulMate profile."
      >
        <p className="text-sm text-muted">
          Are you sure you want to delete your account? Active matches and
          conversations will no longer be accessible.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setDeleteOpen(false)}>
            Keep Account
          </Button>
          <Button variant="danger" onClick={handleDeleteAccount}>
            Confirm Delete
          </Button>
        </div>
      </Modal>
    </DashboardShell>
  );
}
