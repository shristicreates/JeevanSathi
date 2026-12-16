import {
  ContactVisibility,
  ModerationStatus,
  PhotoVisibility,
  PrivacySetting,
  Profile,
  ProfilePhoto,
  ProfileVisibility,
  UserRole,
  VerificationStatus,
} from '@prisma/client';

export interface ViewerContext {
  viewerId?: string | null;
  viewerRole?: UserRole | null;
  isAcceptedMatch?: boolean;
  viewerCanViewContacts?: boolean;
}

export type ProfileWithPrivacyInput = Profile & {
  user: {
    id: string;
    email: string;
    phone: string | null;
    emailVerified: boolean;
    phoneVerified: boolean;
    lastActiveAt: Date;
    privacySetting: PrivacySetting | null;
  };
  photos: ProfilePhoto[];
};

export interface SanitizedPhoto {
  id: string;
  url: string | null;
  isPrimary: boolean;
  isLocked: boolean;
  visibility: PhotoVisibility;
}

/** Calculate whole-year age from date of birth. */
export function calculateAge(dob: Date, referenceDate = new Date()): number {
  let age = referenceDate.getUTCFullYear() - dob.getUTCFullYear();
  const monthDiff = referenceDate.getUTCMonth() - dob.getUTCMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && referenceDate.getUTCDate() < dob.getUTCDate())
  ) {
    age -= 1;
  }
  return Math.max(age, 0);
}

/** Calculate dynamic profile completion percentage (0-100). */
export function calculateProfileCompletion(
  profile: Partial<Profile>,
  approvedOrTotalPhotosCount = 0
): number {
  const checkpoints = [
    Boolean(profile.fullName && profile.gender && profile.dob),
    Boolean(profile.religion && profile.maritalStatus),
    Boolean(profile.heightCm && profile.motherTongue),
    Boolean(profile.country && profile.city),
    Boolean(profile.aboutMe && profile.aboutMe.trim().length >= 20),
    Boolean(profile.highestEducation && profile.occupation),
    Boolean(profile.annualIncome),
    Boolean(profile.fatherOccupation || profile.motherOccupation),
    Boolean(profile.familyType && profile.familyValues),
    approvedOrTotalPhotosCount > 0,
  ];

  const completed = checkpoints.filter(Boolean).length;
  return Math.round((completed / checkpoints.length) * 100);
}

function canViewProfileRecord(
  profileVisibility: ProfileVisibility,
  ctx: ViewerContext,
  isOwner: boolean,
  isAdmin: boolean
): boolean {
  if (isOwner || isAdmin) return true;
  switch (profileVisibility) {
    case 'everyone':
      return true;
    case 'registered_members':
      return Boolean(ctx.viewerId);
    case 'matches_only':
      return Boolean(ctx.isAcceptedMatch);
    case 'hidden':
      return false;
    default:
      return false;
  }
}

function canViewPhoto(
  photoVisibility: PhotoVisibility,
  globalPhotoVisibility: PhotoVisibility,
  ctx: ViewerContext,
  isOwner: boolean,
  isAdmin: boolean
): boolean {
  if (isOwner || isAdmin) return true;
  // Most restrictive rule between global setting and per-photo visibility applies
  const effective =
    globalPhotoVisibility === 'on_request' || photoVisibility === 'on_request'
      ? 'on_request'
      : globalPhotoVisibility === 'matches_only' ||
          photoVisibility === 'matches_only'
        ? 'matches_only'
        : 'everyone';

  if (effective === 'everyone') return true;
  return Boolean(ctx.isAcceptedMatch);
}

function canViewContactInfo(
  contactVisibility: ContactVisibility,
  ctx: ViewerContext,
  isOwner: boolean,
  isAdmin: boolean
): boolean {
  if (isOwner || isAdmin) return true;
  if (contactVisibility === 'hidden') return false;
  if (contactVisibility === 'accepted_matches') {
    return Boolean(ctx.isAcceptedMatch);
  }
  if (contactVisibility === 'premium_matches') {
    return Boolean(ctx.isAcceptedMatch && ctx.viewerCanViewContacts);
  }
  return false;
}

/**
 * Strip sensitive contact fields and lock restricted photos unless the viewer
 * has explicit permission via ownership, admin role, or consent rules.
 */
export function sanitizeProfileForViewer(
  record: ProfileWithPrivacyInput,
  ctx: ViewerContext = {}
) {
  const isOwner = Boolean(ctx.viewerId && ctx.viewerId === record.userId);
  const isAdmin = ctx.viewerRole === 'admin' || ctx.viewerRole === 'moderator';

  const privacy = record.user.privacySetting ?? {
    profileVisibility: 'everyone' as ProfileVisibility,
    photoVisibility: 'everyone' as PhotoVisibility,
    contactVisibility: 'accepted_matches' as ContactVisibility,
    showLastActive: true,
    showIncome: true,
  };

  if (!canViewProfileRecord(privacy.profileVisibility, ctx, isOwner, isAdmin)) {
    return null;
  }

  const visiblePhotos: SanitizedPhoto[] = record.photos
    .filter(
      (p) =>
        isOwner || isAdmin || p.moderationStatus === ModerationStatus.approved
    )
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((photo) => {
      const unlocked = canViewPhoto(
        photo.visibility,
        privacy.photoVisibility,
        ctx,
        isOwner,
        isAdmin
      );
      return {
        id: photo.id,
        url: unlocked ? photo.url : null,
        isPrimary: photo.isPrimary,
        isLocked: !unlocked,
        visibility: photo.visibility,
      };
    });

  const allowContact = canViewContactInfo(
    privacy.contactVisibility,
    ctx,
    isOwner,
    isAdmin
  );

  return {
    id: record.id,
    userId: record.userId,
    profileCode: record.profileCode,
    isDemo: record.isDemo,
    isFeatured: record.isFeatured,
    isVerified: record.verificationStatus === VerificationStatus.verified,
    verificationStatus: record.verificationStatus,
    createdBy: record.createdBy,
    fullName: record.fullName,
    gender: record.gender,
    age: calculateAge(record.dob),
    dob: isOwner || isAdmin ? record.dob : undefined,
    maritalStatus: record.maritalStatus,
    religion: record.religion,
    community: record.community,
    subCommunity: record.subCommunity,
    heightCm: record.heightCm,
    motherTongue: record.motherTongue,
    country: record.country,
    state: record.state,
    city: record.city,
    aboutMe: record.aboutMe,
    highestEducation: record.highestEducation,
    collegeUniversity: record.collegeUniversity,
    occupation: record.occupation,
    companyName: record.companyName,
    annualIncome:
      isOwner || isAdmin || privacy.showIncome ? record.annualIncome : null,
    fatherOccupation: record.fatherOccupation,
    motherOccupation: record.motherOccupation,
    familyType: record.familyType,
    familyValues: record.familyValues,
    siblingsCount: record.siblingsCount,
    familyLocation: record.familyLocation,
    diet: record.diet,
    smoking: record.smoking,
    drinking: record.drinking,
    hobbies: record.hobbies,
    completionPct: record.completionPct,
    profileViews: record.profileViews,
    lastActiveAt:
      isOwner || isAdmin || privacy.showLastActive
        ? record.user.lastActiveAt
        : null,
    contact: allowContact
      ? {
          email: record.user.email,
          phone: record.user.phone,
          emailVerified: record.user.emailVerified,
          phoneVerified: record.user.phoneVerified,
        }
      : null,
    photos: visiblePhotos,
  };
}
