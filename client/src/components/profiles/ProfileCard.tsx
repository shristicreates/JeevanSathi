'use client';

import React from 'react';
import Link from 'next/link';
import {
  Briefcase,
  GraduationCap,
  Heart,
  Lock,
  MapPin,
  Send,
  UserCheck,
} from 'lucide-react';
import { MemberProfile } from '@/types';
import { formatHeight, formatMaritalStatus } from '@/lib/demo-data';
import { DemoBadge, VerifiedBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/components/providers/AuthProvider';
import { useToast } from '@/components/ui/Toast';
import { apiRequest } from '@/lib/api';

interface ProfileCardProps {
  profile: MemberProfile;
}

export function ProfileCard({ profile }: ProfileCardProps) {
  const {
    user,
    shortlistedIds,
    interestIds,
    toggleShortlistLocal,
    markInterestSentLocal,
  } = useAuth();
  const { toast } = useToast();

  const primaryPhoto =
    profile.photos.find((p) => p.isPrimary) ?? profile.photos[0];
  const isShortlisted =
    profile.isShortlisted || shortlistedIds.includes(profile.userId);
  const interestSent =
    profile.interestStatus === 'pending' ||
    profile.interestStatus === 'accepted' ||
    interestIds.includes(profile.userId);

  const handleShortlist = async () => {
    toggleShortlistLocal(profile.userId);
    if (user && !profile.isDemo) {
      try {
        await apiRequest('/shortlists/toggle', {
          method: 'POST',
          body: JSON.stringify({ targetUserId: profile.userId }),
        });
      } catch {
        // Optimistic UI already updated
      }
    }
    toast({
      variant: isShortlisted ? 'info' : 'success',
      title: isShortlisted ? 'Removed from Shortlist' : 'Profile Shortlisted',
      description: `${profile.fullName} (${profile.profileCode})`,
    });
  };

  const handleExpressInterest = async () => {
    if (!user) {
      toast({
        variant: 'info',
        title: 'Sign in to Express Interest',
        description: 'Create a free profile or log in to connect with matches.',
      });
      return;
    }
    markInterestSentLocal(profile.userId);
    if (!profile.isDemo) {
      try {
        await apiRequest('/interests', {
          method: 'POST',
          body: JSON.stringify({ receiverId: profile.userId }),
        });
      } catch (err) {
        toast({
          variant: 'error',
          title: 'Could not send interest',
          description:
            err instanceof Error ? err.message : 'Please try again shortly.',
        });
        return;
      }
    }
    toast({
      variant: 'success',
      title: 'Interest Sent',
      description: `Your interest request has been sent to ${profile.fullName}.`,
    });
  };

  const locationText = [profile.city, profile.country].filter(Boolean).join(', ');

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-border-soft bg-white shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-luxury">
      {/* Profile Photo */}
      <div className="relative aspect-[4/4.3] w-full overflow-hidden bg-rose-soft/30">
        {primaryPhoto?.url && !primaryPhoto.isLocked ? (
          <img
            src={primaryPhoto.url}
            alt={`${profile.fullName} portrait`}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-rose-soft via-warm-white to-champagne-soft p-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-burgundy shadow-sm">
              <Lock className="h-5 w-5" />
            </div>
            <p className="mt-3 text-xs font-medium text-charcoal">
              Photo Protected
            </p>
            <p className="mt-1 text-[11px] text-muted">
              Visible to accepted matches
            </p>
          </div>
        )}

        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-charcoal/70 via-charcoal/20 to-transparent" />

        {/* Top Badges */}
        <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {profile.isVerified && <VerifiedBadge />}
            {profile.isDemo && <DemoBadge />}
          </div>
          <button
            type="button"
            onClick={handleShortlist}
            aria-label={
              isShortlisted
                ? `Remove ${profile.fullName} from shortlist`
                : `Shortlist ${profile.fullName}`
            }
            className={`flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-md transition cursor-pointer ${
              isShortlisted
                ? 'bg-burgundy text-white shadow-md'
                : 'bg-white/85 text-charcoal hover:bg-white hover:text-burgundy'
            }`}
          >
            <Heart
              className={`h-4 w-4 ${isShortlisted ? 'fill-white' : ''}`}
            />
          </button>
        </div>

        {/* Name Overlay */}
        <div className="absolute bottom-3 left-4 right-4 text-white">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="truncate font-heading text-xl font-semibold">
              {profile.fullName}
            </h3>
            <span className="shrink-0 text-xs font-medium text-white/90">
              {profile.age} yrs
            </span>
          </div>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-white/85">
            <MapPin className="h-3.5 w-3.5 text-rose-pink" />
            <span className="truncate">{locationText}</span>
          </p>
        </div>
      </div>

      {/* Details */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div className="space-y-2.5 text-xs text-muted">
          <div className="flex items-center justify-between border-b border-border-soft/70 pb-2 text-[11px]">
            <span>{formatHeight(profile.heightCm)}</span>
            <span className="font-medium text-charcoal">
              {formatMaritalStatus(profile.maritalStatus)}
            </span>
          </div>
          <div className="flex items-center gap-2 text-charcoal/90">
            <GraduationCap className="h-4 w-4 shrink-0 text-burgundy/80" />
            <span className="truncate">
              {profile.highestEducation || 'Degree Verified Later'}
            </span>
          </div>
          <div className="flex items-center gap-2 text-charcoal/90">
            <Briefcase className="h-4 w-4 shrink-0 text-burgundy/80" />
            <span className="truncate">
              {profile.occupation || 'Professional'}
            </span>
          </div>
          <p className="text-[11px] text-muted">
            {profile.religion}
            {profile.community ? ` • ${profile.community}` : ''} •{' '}
            {profile.profileCode}
          </p>
        </div>

        {/* Actions */}
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <Link href={`/profiles/${profile.id}`} className="block">
            <Button variant="outline" size="sm" fullWidth>
              View Profile
            </Button>
          </Link>
          <Button
            variant={interestSent ? 'secondary' : 'primary'}
            size="sm"
            fullWidth
            onClick={handleExpressInterest}
            disabled={interestSent}
          >
            {interestSent ? (
              <>
                <UserCheck className="h-3.5 w-3.5" />
                Interested
              </>
            ) : (
              <>
                <Send className="h-3.5 w-3.5" />
                Interest
              </>
            )}
          </Button>
        </div>
      </div>
    </article>
  );
}
