'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ShieldCheck, Upload } from 'lucide-react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { Button } from '@/components/ui/Button';
import { VerifiedBadge, StatusBadge } from '@/components/ui/Badge';
import { useAuth } from '@/components/providers/AuthProvider';
import { useToast } from '@/components/ui/Toast';
import { formatHeight, formatMaritalStatus } from '@/lib/demo-data';
import { getAccessToken } from '@/lib/api';

export default function MyProfilePage() {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const [docType, setDocType] = useState('national_id');
  const [uploading, setUploading] = useState(false);

  const profile = user?.profile;

  const handleVerificationUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('document', file);
      fd.append('documentType', docType);
      const apiBase =
        process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
      const res = await fetch(`${apiBase}/profiles/me/verification`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${getAccessToken() || ''}`,
        },
        body: fd,
      });
      if (!res.ok) throw new Error('Upload failed');
      await refreshUser();
      toast({
        variant: 'success',
        title: 'Verification Document Submitted',
        description:
          'Our moderation team will review your ID before issuing a Verified badge.',
      });
    } catch {
      toast({
        variant: 'error',
        title: 'Could not upload document',
        description: 'Sign in with an active backend session to submit verification.',
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <DashboardShell
      title="My Profile"
      subtitle="Review how your matrimonial profile appears and manage identity verification."
    >
      {!profile ? (
        <div className="rounded-3xl border border-border-soft bg-white p-8 text-center shadow-card">
          <p className="text-sm text-muted">
            Sign in to view your live SoulMate profile details.
          </p>
          <Link href="/login" className="mt-4 inline-block">
            <Button>Sign In</Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="rounded-3xl border border-border-soft bg-white p-6 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-soft pb-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="font-heading text-2xl font-bold text-charcoal">
                    {profile.fullName}
                  </h2>
                  {profile.isVerified ? (
                    <VerifiedBadge />
                  ) : (
                    <StatusBadge
                      label={`Verification: ${profile.verificationStatus}`}
                      tone={
                        profile.verificationStatus === 'pending'
                          ? 'warning'
                          : 'neutral'
                      }
                    />
                  )}
                </div>
                <p className="mt-1 text-xs text-muted">
                  Profile ID: {profile.profileCode} • {profile.age} yrs •{' '}
                  {[profile.city, profile.country].filter(Boolean).join(', ')}
                </p>
              </div>
              <Link href="/dashboard/edit-profile">
                <Button variant="outline" size="sm">
                  Edit Profile
                </Button>
              </Link>
            </div>

            <div className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <span className="text-xs text-muted">Height</span>
                <p className="font-medium">{formatHeight(profile.heightCm)}</p>
              </div>
              <div>
                <span className="text-xs text-muted">Marital Status</span>
                <p className="font-medium">
                  {formatMaritalStatus(profile.maritalStatus)}
                </p>
              </div>
              <div>
                <span className="text-xs text-muted">Education</span>
                <p className="font-medium">
                  {profile.highestEducation || 'Not specified'}
                </p>
              </div>
              <div>
                <span className="text-xs text-muted">Occupation</span>
                <p className="font-medium">
                  {profile.occupation || 'Not specified'}
                </p>
              </div>
            </div>

            <div className="mt-5 border-t border-border-soft pt-4">
              <span className="text-xs text-muted">About Me</span>
              <p className="mt-1 text-sm text-charcoal/90">
                {profile.aboutMe || 'Add a thoughtful bio in Edit Profile.'}
              </p>
            </div>
          </div>

          {/* Genuine Identity Verification Card */}
          <div className="rounded-3xl border border-champagne/40 bg-champagne-soft/40 p-6">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-champagne" />
              <div className="flex-1">
                <h3 className="font-heading text-xl font-semibold text-charcoal">
                  Identity Verification (Earn Your Verified Badge)
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Upload a clear photo of your government-issued ID. Documents
                  are accessible strictly to authorized moderators for
                  verification and are never shown publicly.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <select
                    aria-label="Document type"
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    className="rounded-xl border border-border-soft bg-white px-3 py-2 text-xs"
                  >
                    <option value="national_id">National ID / Citizenship</option>
                    <option value="passport">Passport</option>
                    <option value="drivers_license">Driver&apos;s License</option>
                  </select>
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-burgundy px-4 py-2 text-xs font-medium text-white hover:bg-burgundy-dark">
                    <Upload className="h-4 w-4" />
                    <span>{uploading ? 'Uploading...' : 'Upload ID Document'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleVerificationUpload}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
