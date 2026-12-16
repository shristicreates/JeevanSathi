'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Ban,
  Briefcase,
  Flag,
  GraduationCap,
  Heart,
  Home,
  Lock,
  Mail,
  MapPin,
  MessageCircleHeart,
  Phone,
  Send,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { DemoBadge, VerifiedBadge } from '@/components/ui/Badge';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/components/providers/AuthProvider';
import {
  DEMO_PROFILES,
  formatHeight,
  formatMaritalStatus,
} from '@/lib/demo-data';
import { apiRequest } from '@/lib/api';
import { MemberProfile } from '@/types';

export default function ProfileDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const {
    user,
    shortlistedIds,
    interestIds,
    toggleShortlistLocal,
    markInterestSentLocal,
  } = useAuth();

  const id = String(params.id || '');
  const [profile, setProfile] = useState<MemberProfile | null>(() =>
    DEMO_PROFILES.find((p) => p.id === id || p.profileCode === id) ?? null
  );
  const [loading, setLoading] = useState(true);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Fake or misleading profile');
  const [reportDetails, setReportDetails] = useState('');

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      setLoading(true);
      try {
        const res = await apiRequest<{ success: boolean; data: MemberProfile }>(
          `/profiles/${encodeURIComponent(id)}`
        );
        if (active && res.data) {
          setProfile(res.data);
        }
      } catch {
        // Retain demo profile match if available
      } finally {
        if (active) setLoading(false);
      }
    };
    loadProfile();
    return () => {
      active = false;
    };
  }, [id]);

  if (!loading && !profile) {
    return (
      <div className="flex min-h-screen flex-col bg-warm-white">
        <Navbar />
        <main className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center px-4 text-center">
          <h1 className="font-heading text-3xl font-bold text-charcoal">
            Profile Unavailable
          </h1>
          <p className="mt-2 text-sm text-muted">
            This profile may be private, removed, or unavailable.
          </p>
          <Link href="/browse" className="mt-6">
            <Button variant="primary">Back to Browse Profiles</Button>
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex min-h-screen flex-col bg-warm-white">
        <Navbar />
        <main className="mx-auto max-w-6xl flex-1 p-8">
          <div className="h-96 animate-pulse rounded-3xl bg-white" />
        </main>
        <Footer />
      </div>
    );
  }

  const isShortlisted =
    profile.isShortlisted || shortlistedIds.includes(profile.userId);
  const interestSent =
    profile.interestStatus === 'pending' ||
    profile.interestStatus === 'accepted' ||
    interestIds.includes(profile.userId);

  const handleShortlist = async () => {
    toggleShortlistLocal(profile.userId);
    if (user && !profile.isDemo) {
      await apiRequest('/shortlists/toggle', {
        method: 'POST',
        body: JSON.stringify({ targetUserId: profile.userId }),
      }).catch(() => {});
    }
    toast({
      variant: isShortlisted ? 'info' : 'success',
      title: isShortlisted ? 'Removed from Shortlist' : 'Profile Shortlisted',
    });
  };

  const handleInterest = async () => {
    if (!user) {
      toast({
        variant: 'info',
        title: 'Sign in Required',
        description: 'Please log in or register to express interest.',
      });
      router.push('/login');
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
          title: 'Action failed',
          description: err instanceof Error ? err.message : 'Unable to send interest',
        });
        return;
      }
    }
    toast({
      variant: 'success',
      title: 'Interest Sent',
      description: `Interest sent to ${profile.fullName}.`,
    });
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (user && !profile.isDemo) {
      await apiRequest('/safety/report', {
        method: 'POST',
        body: JSON.stringify({
          reportedUserId: profile.userId,
          reason: reportReason,
          details: reportDetails,
        }),
      }).catch(() => {});
    }
    setReportOpen(false);
    setReportDetails('');
    toast({
      variant: 'success',
      title: 'Report Submitted',
      description: 'Our trust & safety team will review this profile promptly.',
    });
  };

  const handleBlock = async () => {
    if (user && !profile.isDemo) {
      await apiRequest('/safety/block', {
        method: 'POST',
        body: JSON.stringify({ targetUserId: profile.userId }),
      }).catch(() => {});
    }
    toast({
      variant: 'info',
      title: 'Member Blocked',
      description: `${profile.fullName} can no longer contact or view you.`,
    });
    router.push('/browse');
  };

  const activePhoto = profile.photos[activePhotoIdx] ?? profile.photos[0];

  return (
    <div className="flex min-h-screen flex-col bg-warm-white">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <Link
          href="/browse"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-burgundy"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Browse Profiles
        </Link>

        {/* Top Summary Card */}
        <section className="mt-5 grid gap-8 rounded-3xl border border-border-soft bg-white p-6 shadow-luxury lg:grid-cols-12 lg:p-8">
          {/* Photo Gallery */}
          <div className="space-y-3 lg:col-span-5">
            <div className="relative aspect-[4/4.5] overflow-hidden rounded-3xl bg-rose-soft/30">
              {activePhoto?.url && !activePhoto.isLocked ? (
                <img
                  src={activePhoto.url}
                  alt={profile.fullName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center p-8 text-center">
                  <Lock className="h-10 w-10 text-burgundy" />
                  <p className="mt-3 text-sm font-semibold text-charcoal">
                    Protected Photograph
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Photos are visible after mutual interest acceptance.
                  </p>
                </div>
              )}
              <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                {profile.isVerified && <VerifiedBadge />}
                {profile.isDemo && <DemoBadge />}
              </div>
            </div>

            {profile.photos.length > 1 && (
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {profile.photos.map((photo, idx) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => setActivePhotoIdx(idx)}
                    className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 cursor-pointer ${
                      idx === activePhotoIdx
                        ? 'border-burgundy'
                        : 'border-transparent opacity-70'
                    }`}
                  >
                    {photo.url && !photo.isLocked ? (
                      <img
                        src={photo.url}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-rose-soft text-burgundy">
                        <Lock className="h-4 w-4" />
                      </div>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Core Identity & Actions */}
          <div className="flex flex-col justify-between lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-rose-soft px-3 py-1 text-xs font-semibold text-burgundy">
                  Profile ID: {profile.profileCode}
                </span>
                <span className="text-xs text-muted">
                  Verification:{' '}
                  <strong className="capitalize text-charcoal">
                    {profile.verificationStatus}
                  </strong>
                </span>
              </div>

              <h1 className="mt-4 font-heading text-3xl font-bold text-charcoal sm:text-4xl">
                {profile.fullName}, {profile.age}
              </h1>

              <p className="mt-2 flex items-center gap-1.5 text-sm text-muted">
                <MapPin className="h-4 w-4 text-burgundy" />
                {[profile.city, profile.state, profile.country]
                  .filter(Boolean)
                  .join(', ')}
              </p>

              <div className="mt-6 grid grid-cols-2 gap-3 rounded-2xl border border-border-soft bg-warm-white/60 p-4 text-xs sm:grid-cols-3">
                <div>
                  <span className="text-muted">Height</span>
                  <p className="mt-0.5 font-semibold text-charcoal">
                    {formatHeight(profile.heightCm)}
                  </p>
                </div>
                <div>
                  <span className="text-muted">Marital Status</span>
                  <p className="mt-0.5 font-semibold text-charcoal">
                    {formatMaritalStatus(profile.maritalStatus)}
                  </p>
                </div>
                <div>
                  <span className="text-muted">Religion</span>
                  <p className="mt-0.5 font-semibold text-charcoal">
                    {profile.religion}
                    {profile.community ? ` (${profile.community})` : ''}
                  </p>
                </div>
                <div>
                  <span className="text-muted">Mother Tongue</span>
                  <p className="mt-0.5 font-semibold text-charcoal">
                    {profile.motherTongue || 'Not specified'}
                  </p>
                </div>
                <div>
                  <span className="text-muted">Education</span>
                  <p className="mt-0.5 font-semibold text-charcoal">
                    {profile.highestEducation || 'Not specified'}
                  </p>
                </div>
                <div>
                  <span className="text-muted">Occupation</span>
                  <p className="mt-0.5 font-semibold text-charcoal">
                    {profile.occupation || 'Not specified'}
                  </p>
                </div>
              </div>

              {/* About Me */}
              <div className="mt-6">
                <h2 className="font-heading text-xl font-semibold text-charcoal">
                  About Me
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {profile.aboutMe || 'No bio added yet.'}
                </p>
              </div>
            </div>

            {/* Primary Action Buttons */}
            <div className="mt-8 space-y-3 border-t border-border-soft pt-6">
              <div className="flex flex-wrap gap-3">
                <Button
                  variant={interestSent ? 'secondary' : 'primary'}
                  onClick={handleInterest}
                  disabled={interestSent}
                >
                  {interestSent ? (
                    <>
                      <UserCheck className="h-4 w-4" />
                      Interest Sent
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Express Interest
                    </>
                  )}
                </Button>

                <Button variant="outline" onClick={handleShortlist}>
                  <Heart
                    className={`h-4 w-4 ${
                      isShortlisted ? 'fill-burgundy text-burgundy' : ''
                    }`}
                  />
                  {isShortlisted ? 'Shortlisted' : 'Shortlist Profile'}
                </Button>

                <Link href={`/dashboard/messages?userId=${profile.userId}`}>
                  <Button variant="gold">
                    <MessageCircleHeart className="h-4 w-4" />
                    Send Message
                  </Button>
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-muted">
                <button
                  type="button"
                  onClick={() => setReportOpen(true)}
                  className="inline-flex items-center gap-1 hover:text-burgundy cursor-pointer"
                >
                  <Flag className="h-3.5 w-3.5" />
                  Report Profile
                </button>
                <button
                  type="button"
                  onClick={handleBlock}
                  className="inline-flex items-center gap-1 hover:text-red-600 cursor-pointer"
                >
                  <Ban className="h-3.5 w-3.5" />
                  Block Member
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Detailed Profile Sections */}
        <section className="mt-8 grid gap-6 md:grid-cols-2">
          <DetailCard icon={<Sparkles className="h-5 w-5 text-burgundy" />} title="Basic & Religious Background">
            <DetailRow label="Profile Created By" value={profile.createdBy} capitalize />
            <DetailRow label="Religion" value={profile.religion} />
            <DetailRow label="Community" value={profile.community || 'Not specified'} />
            <DetailRow label="Mother Tongue" value={profile.motherTongue || 'Not specified'} />
          </DetailCard>

          <DetailCard icon={<GraduationCap className="h-5 w-5 text-burgundy" />} title="Education & Career">
            <DetailRow label="Highest Education" value={profile.highestEducation || 'Not specified'} />
            <DetailRow label="College / University" value={profile.collegeUniversity || 'Not specified'} />
            <DetailRow label="Occupation" value={profile.occupation || 'Not specified'} />
            <DetailRow label="Annual Income" value={profile.annualIncome || 'Private / Hidden'} />
          </DetailCard>

          <DetailCard icon={<Home className="h-5 w-5 text-burgundy" />} title="Family Background">
            <DetailRow label="Father's Occupation" value={profile.fatherOccupation || 'Not specified'} />
            <DetailRow label="Mother's Occupation" value={profile.motherOccupation || 'Not specified'} />
            <DetailRow label="Family Type" value={profile.familyType || 'Not specified'} />
            <DetailRow label="Family Values" value={profile.familyValues || 'Not specified'} />
            <DetailRow
              label="Siblings"
              value={
                profile.siblingsCount != null
                  ? String(profile.siblingsCount)
                  : 'Not specified'
              }
            />
          </DetailCard>

          <DetailCard icon={<Briefcase className="h-5 w-5 text-burgundy" />} title="Lifestyle & Hobbies">
            <DetailRow label="Diet" value={profile.diet || 'Not specified'} />
            <DetailRow label="Smoking" value={profile.smoking || 'Not specified'} />
            <DetailRow label="Drinking" value={profile.drinking || 'Not specified'} />
            <DetailRow
              label="Hobbies"
              value={
                profile.hobbies?.length
                  ? profile.hobbies.join(', ')
                  : 'Not specified'
              }
            />
          </DetailCard>
        </section>

        {/* Partner Preferences & Protected Contact */}
        <section className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="rounded-3xl border border-border-soft bg-white p-6 shadow-card">
            <h2 className="font-heading text-xl font-semibold text-charcoal">
              Partner Preferences
            </h2>
            <dl className="mt-4 space-y-2.5 text-sm">
              <DetailRow
                label="Preferred Age"
                value={
                  profile.partnerPreference?.ageMin
                    ? `${profile.partnerPreference.ageMin} - ${profile.partnerPreference.ageMax} yrs`
                    : 'Flexible'
                }
              />
              <DetailRow
                label="Preferred Locations"
                value={
                  profile.partnerPreference?.preferredLocations?.length
                    ? profile.partnerPreference.preferredLocations.join(', ')
                    : 'Any'
                }
              />
              <DetailRow
                label="Education"
                value={
                  profile.partnerPreference?.preferredEducation?.length
                    ? profile.partnerPreference.preferredEducation.join(', ')
                    : 'Any'
                }
              />
              <DetailRow
                label="Notes"
                value={
                  profile.partnerPreference?.otherPreferences ||
                  'Values mutual respect and kindness.'
                }
              />
            </dl>
          </div>

          <div className="rounded-3xl border border-border-soft bg-white p-6 shadow-card">
            <h2 className="flex items-center gap-2 font-heading text-xl font-semibold text-charcoal">
              <Lock className="h-5 w-5 text-champagne" />
              Protected Contact Information
            </h2>
            {profile.contact ? (
              <div className="mt-4 space-y-3 text-sm">
                <div className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 text-burgundy" />
                  <span>{profile.contact.email}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 text-burgundy" />
                  <span>{profile.contact.phone || 'Not provided'}</span>
                </div>
              </div>
            ) : (
              <div className="mt-4 rounded-2xl border border-dashed border-rose-pink/60 bg-warm-white p-5 text-xs leading-relaxed text-muted">
                Contact information is strictly protected. Email and phone
                details are shared only with mutual consent after an accepted
                interest (and eligible membership when configured by the
                member).
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Report Modal */}
      <Modal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Report Profile"
        subtitle="Help keep SoulMate safe and respectful. Reports are confidential."
      >
        <form onSubmit={handleReportSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="report-reason"
              className="block text-xs font-medium text-charcoal"
            >
              Reason
            </label>
            <select
              id="report-reason"
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="w-full rounded-xl border border-border-soft bg-white px-3.5 py-2.5 text-sm"
            >
              <option>Fake or misleading profile</option>
              <option>Inappropriate photos or content</option>
              <option>Harassment or spam</option>
              <option>Soliciting money</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="report-details"
              className="block text-xs font-medium text-charcoal"
            >
              Additional Details
            </label>
            <textarea
              id="report-details"
              rows={3}
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder="Provide any context for our moderation team..."
              className="w-full rounded-xl border border-border-soft bg-white px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setReportOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="danger">
              Submit Report
            </Button>
          </div>
        </form>
      </Modal>

      <Footer />
    </div>
  );
}

function DetailCard({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-3xl border border-border-soft bg-white p-6 shadow-card">
      <h2 className="flex items-center gap-2 font-heading text-xl font-semibold text-charcoal">
        {icon}
        {title}
      </h2>
      <dl className="mt-4 space-y-2.5 text-sm">{children}</dl>
    </div>
  );
}

function DetailRow({
  label,
  value,
  capitalize = false,
}: {
  label: string;
  value: string;
  capitalize?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border-soft/60 pb-2 last:border-none last:pb-0">
      <dt className="text-xs text-muted">{label}</dt>
      <dd
        className={`text-right text-xs font-medium text-charcoal ${
          capitalize ? 'capitalize' : ''
        }`}
      >
        {value}
      </dd>
    </div>
  );
}
