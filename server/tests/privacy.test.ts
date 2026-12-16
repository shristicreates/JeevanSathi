import { describe, expect, it } from 'vitest';
import {
  ContactVisibility,
  Gender,
  MaritalStatus,
  ModerationStatus,
  PhotoVisibility,
  ProfileCreatedBy,
  ProfileVisibility,
  UserRole,
  VerificationStatus,
} from '@prisma/client';
import {
  calculateAge,
  calculateProfileCompletion,
  sanitizeProfileForViewer,
  ProfileWithPrivacyInput,
} from '../src/utils/privacy';

function createMockProfile(
  overrides: Partial<ProfileWithPrivacyInput> = {}
): ProfileWithPrivacyInput {
  return {
    id: 'profile-1',
    userId: 'user-owner',
    profileCode: 'SM-100500',
    isDemo: false,
    isFeatured: false,
    createdBy: ProfileCreatedBy.self,
    fullName: 'Priya Basnet',
    gender: Gender.female,
    dob: new Date('1997-06-10'),
    maritalStatus: MaritalStatus.never_married,
    religion: 'Hindu',
    community: 'Chhetri',
    subCommunity: null,
    heightCm: 165,
    motherTongue: 'Nepali',
    country: 'Nepal',
    state: 'Bagmati',
    city: 'Kathmandu',
    aboutMe: 'Software engineer who enjoys trekking, literature, and family dinners.',
    highestEducation: 'BSc Computer Science',
    collegeUniversity: 'Kathmandu University',
    occupation: 'Software Engineer',
    companyName: 'TechCorp',
    annualIncome: 'NPR 20L',
    annualIncomeMin: 2000000,
    fatherOccupation: 'Doctor',
    motherOccupation: 'Teacher',
    familyType: 'Nuclear',
    familyValues: 'Moderate',
    siblingsCount: 1,
    familyLocation: 'Kathmandu',
    diet: 'Vegetarian',
    smoking: 'No',
    drinking: 'No',
    hobbies: ['Reading', 'Trekking'],
    verificationStatus: VerificationStatus.verified,
    completionPct: 90,
    profileViews: 12,
    createdAt: new Date(),
    updatedAt: new Date(),
    user: {
      id: 'user-owner',
      email: 'priya@example.com',
      phone: '+9779800000001',
      emailVerified: true,
      phoneVerified: true,
      lastActiveAt: new Date('2026-12-15T10:00:00Z'),
      privacySetting: {
        id: 'priv-1',
        userId: 'user-owner',
        profileVisibility: ProfileVisibility.everyone,
        photoVisibility: PhotoVisibility.everyone,
        contactVisibility: ContactVisibility.accepted_matches,
        allowMessagesFrom: 'accepted_interests',
        showLastActive: true,
        showIncome: true,
        updatedAt: new Date(),
      },
    },
    photos: [
      {
        id: 'photo-public',
        profileId: 'profile-1',
        url: 'https://cdn.example.com/public.jpg',
        publicId: 'pub1',
        isPrimary: true,
        visibility: PhotoVisibility.everyone,
        moderationStatus: ModerationStatus.approved,
        sortOrder: 0,
        createdAt: new Date(),
      },
      {
        id: 'photo-private',
        profileId: 'profile-1',
        url: 'https://cdn.example.com/private.jpg',
        publicId: 'priv1',
        isPrimary: false,
        visibility: PhotoVisibility.matches_only,
        moderationStatus: ModerationStatus.approved,
        sortOrder: 1,
        createdAt: new Date(),
      },
    ],
    ...overrides,
  };
}

describe('privacy & profile helpers', () => {
  it('calculates accurate age across birthday boundary', () => {
    const dob = new Date('1996-12-20');
    expect(calculateAge(dob, new Date('2026-12-16'))).toBe(29);
    expect(calculateAge(dob, new Date('2026-12-21'))).toBe(30);
  });

  it('calculates profile completion percentage cleanly', () => {
    const profile = createMockProfile();
    expect(calculateProfileCompletion(profile, 1)).toBe(100);
    expect(calculateProfileCompletion({ fullName: 'Test' }, 0)).toBe(0);
  });

  it('never exposes contact details or locked photos to unauthenticated/non-matched viewers', () => {
    const record = createMockProfile();
    const sanitized = sanitizeProfileForViewer(record, {
      viewerId: 'other-user',
      viewerRole: UserRole.member,
      isAcceptedMatch: false,
    });

    expect(sanitized).not.toBeNull();
    expect(sanitized?.contact).toBeNull();
    expect(sanitized?.dob).toBeUndefined();
    expect(sanitized?.isVerified).toBe(true);
    expect(sanitized?.photos[0]).toMatchObject({
      id: 'photo-public',
      url: 'https://cdn.example.com/public.jpg',
      isLocked: false,
    });
    expect(sanitized?.photos[1]).toMatchObject({
      id: 'photo-private',
      url: null,
      isLocked: true,
    });
  });

  it('reveals contact and matched photos when viewer is an accepted match', () => {
    const record = createMockProfile();
    const sanitized = sanitizeProfileForViewer(record, {
      viewerId: 'matched-user',
      viewerRole: UserRole.member,
      isAcceptedMatch: true,
    });

    expect(sanitized?.contact).toEqual({
      email: 'priya@example.com',
      phone: '+9779800000001',
      emailVerified: true,
      phoneVerified: true,
    });
    expect(sanitized?.photos[1].url).toBe('https://cdn.example.com/private.jpg');
    expect(sanitized?.photos[1].isLocked).toBe(false);
  });

  it('hides entire profile when profileVisibility is hidden for non-owners', () => {
    const base = createMockProfile();
    base.user.privacySetting!.profileVisibility = ProfileVisibility.hidden;

    expect(
      sanitizeProfileForViewer(base, {
        viewerId: 'other-user',
        viewerRole: UserRole.member,
      })
    ).toBeNull();

    expect(
      sanitizeProfileForViewer(base, {
        viewerId: 'user-owner',
        viewerRole: UserRole.member,
      })
    ).not.toBeNull();
  });
});
