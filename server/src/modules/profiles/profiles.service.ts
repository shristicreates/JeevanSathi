import {
  InterestStatus,
  ModerationStatus,
  PhotoVisibility,
  Prisma,
  SubscriptionStatus,
  UserRole,
  VerificationStatus,
} from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { ForbiddenError, NotFoundError, BadRequestError } from '../../utils/errors';
import {
  calculateProfileCompletion,
  sanitizeProfileForViewer,
} from '../../utils/privacy';
import { computeCompatibilityScore } from '../../utils/compatibility';
import { storeImageBuffer } from '../../utils/upload';
import {
  searchProfilesSchema,
  updatePreferencesSchema,
  updatePrivacySchema,
  updateProfileSchema,
} from './profiles.schema';

type SearchParams = z.infer<typeof searchProfilesSchema>;

async function getBlockedUserIds(viewerId?: string | null): Promise<string[]> {
  if (!viewerId) return [];
  const blocks = await prisma.block.findMany({
    where: { OR: [{ blockerId: viewerId }, { blockedId: viewerId }] },
    select: { blockerId: true, blockedId: true },
  });
  return blocks.map((b) =>
    b.blockerId === viewerId ? b.blockedId : b.blockerId
  );
}

async function getViewerPrivileges(viewerId?: string | null) {
  if (!viewerId) return { canViewContacts: false };
  const sub = await prisma.subscription.findFirst({
    where: { userId: viewerId, status: SubscriptionStatus.active },
    include: { plan: true },
    orderBy: { createdAt: 'desc' },
  });
  return { canViewContacts: Boolean(sub?.plan.canViewContacts) };
}

export async function searchProfiles(
  params: SearchParams,
  viewerId?: string | null,
  viewerRole?: UserRole | null
) {
  const blockedIds = await getBlockedUserIds(viewerId);
  const now = new Date();

  const dobConditions: Prisma.ProfileWhereInput = {};
  if (params.ageMax) {
    dobConditions.dob = {
      ...(dobConditions.dob as Prisma.DateTimeFilter),
      gte: new Date(
        Date.UTC(
          now.getUTCFullYear() - params.ageMax - 1,
          now.getUTCMonth(),
          now.getUTCDate()
        )
      ),
    };
  }
  if (params.ageMin) {
    dobConditions.dob = {
      ...(dobConditions.dob as Prisma.DateTimeFilter),
      lte: new Date(
        Date.UTC(
          now.getUTCFullYear() - params.ageMin,
          now.getUTCMonth(),
          now.getUTCDate()
        )
      ),
    };
  }

  const where: Prisma.ProfileWhereInput = {
    ...(viewerId ? { userId: { notIn: [viewerId, ...blockedIds] } } : {}),
    user: { isActive: true, isDeleted: false },
    ...(params.gender ? { gender: params.gender } : {}),
    ...(params.maritalStatus ? { maritalStatus: params.maritalStatus } : {}),
    ...(params.createdBy ? { createdBy: params.createdBy } : {}),
    ...(params.verifiedOnly
      ? { verificationStatus: VerificationStatus.verified }
      : {}),
    ...(params.religion
      ? { religion: { contains: params.religion, mode: 'insensitive' } }
      : {}),
    ...(params.community
      ? { community: { contains: params.community, mode: 'insensitive' } }
      : {}),
    ...(params.motherTongue
      ? { motherTongue: { contains: params.motherTongue, mode: 'insensitive' } }
      : {}),
    ...(params.education
      ? {
          highestEducation: {
            contains: params.education,
            mode: 'insensitive',
          },
        }
      : {}),
    ...(params.occupation
      ? { occupation: { contains: params.occupation, mode: 'insensitive' } }
      : {}),
    ...(params.country
      ? { country: { contains: params.country, mode: 'insensitive' } }
      : {}),
    ...(params.city
      ? {
          OR: [
            { city: { contains: params.city, mode: 'insensitive' } },
            { state: { contains: params.city, mode: 'insensitive' } },
          ],
        }
      : {}),
    ...(params.incomeMin ? { annualIncomeMin: { gte: params.incomeMin } } : {}),
    ...(params.heightMin || params.heightMax
      ? {
          heightCm: {
            ...(params.heightMin ? { gte: params.heightMin } : {}),
            ...(params.heightMax ? { lte: params.heightMax } : {}),
          },
        }
      : {}),
    ...dobConditions,
  };

  const orderBy: Prisma.ProfileOrderByWithRelationInput =
    params.sort === 'views'
      ? { profileViews: 'desc' }
      : params.sort === 'active'
        ? { user: { lastActiveAt: 'desc' } }
        : { createdAt: 'desc' };

  const skip = (params.page - 1) * params.limit;

  const [total, rawItems, acceptedInterests, viewerShortlists] =
    await Promise.all([
      prisma.profile.count({ where }),
      prisma.profile.findMany({
        where,
        include: {
          photos: true,
          user: {
            select: {
              id: true,
              email: true,
              phone: true,
              emailVerified: true,
              phoneVerified: true,
              lastActiveAt: true,
              privacySetting: true,
            },
          },
        },
        orderBy,
        skip,
        take: params.limit,
      }),
      viewerId
        ? prisma.interest.findMany({
            where: {
              OR: [{ senderId: viewerId }, { receiverId: viewerId }],
            },
          })
        : Promise.resolve([]),
      viewerId
        ? prisma.shortlist.findMany({
            where: { userId: viewerId },
            select: { targetUserId: true },
          })
        : Promise.resolve([]),
    ]);

  const shortlistedSet = new Set(viewerShortlists.map((s) => s.targetUserId));
  const priv = await getViewerPrivileges(viewerId);

  const items = rawItems
    .map((profile) => {
      const relation = acceptedInterests.find(
        (i) =>
          (i.senderId === viewerId && i.receiverId === profile.userId) ||
          (i.receiverId === viewerId && i.senderId === profile.userId)
      );
      const isAcceptedMatch = relation?.status === InterestStatus.accepted;
      const sanitized = sanitizeProfileForViewer(profile, {
        viewerId,
        viewerRole,
        isAcceptedMatch,
        viewerCanViewContacts: priv.canViewContacts,
      });
      if (!sanitized) return null;
      return {
        ...sanitized,
        isShortlisted: shortlistedSet.has(profile.userId),
        interestStatus: relation?.status ?? 'none',
      };
    })
    .filter((p): p is NonNullable<typeof p> => p !== null);

  return {
    items,
    pagination: {
      total,
      page: params.page,
      limit: params.limit,
      totalPages: Math.max(1, Math.ceil(total / params.limit)),
    },
  };
}

export async function getProfileDetail(
  idOrCode: string,
  viewerId?: string | null,
  viewerRole?: UserRole | null
) {
  const profile = await prisma.profile.findFirst({
    where: {
      OR: [{ id: idOrCode }, { profileCode: idOrCode }, { userId: idOrCode }],
    },
    include: {
      photos: true,
      partnerPreference: true,
      user: {
        select: {
          id: true,
          email: true,
          phone: true,
          emailVerified: true,
          phoneVerified: true,
          isActive: true,
          isDeleted: true,
          lastActiveAt: true,
          privacySetting: true,
        },
      },
    },
  });

  if (!profile || profile.user.isDeleted || !profile.user.isActive) {
    throw new NotFoundError('Profile not found');
  }

  if (viewerId && viewerId !== profile.userId) {
    const blocked = await prisma.block.findFirst({
      where: {
        OR: [
          { blockerId: viewerId, blockedId: profile.userId },
          { blockerId: profile.userId, blockedId: viewerId },
        ],
      },
    });
    if (blocked) {
      throw new ForbiddenError('This profile is unavailable');
    }
  }

  const relation = viewerId
    ? await prisma.interest.findFirst({
        where: {
          OR: [
            { senderId: viewerId, receiverId: profile.userId },
            { senderId: profile.userId, receiverId: viewerId },
          ],
        },
      })
    : null;

  const isAcceptedMatch = relation?.status === InterestStatus.accepted;
  const priv = await getViewerPrivileges(viewerId);
  const sanitized = sanitizeProfileForViewer(profile, {
    viewerId,
    viewerRole,
    isAcceptedMatch,
    viewerCanViewContacts: priv.canViewContacts,
  });

  if (!sanitized) {
    throw new ForbiddenError('This profile is private');
  }

  if (viewerId && viewerId !== profile.userId) {
    await prisma.profile.update({
      where: { id: profile.id },
      data: { profileViews: { increment: 1 } },
    });
  }

  const isShortlisted = viewerId
    ? Boolean(
        await prisma.shortlist.findUnique({
          where: {
            userId_targetUserId: {
              userId: viewerId,
              targetUserId: profile.userId,
            },
          },
        })
      )
    : false;

  return {
    ...sanitized,
    partnerPreference: profile.partnerPreference,
    isShortlisted,
    interestStatus: relation?.status ?? 'none',
  };
}

export async function getRecommendedMatches(userId: string) {
  const [viewerProfile, blockedIds] = await Promise.all([
    prisma.profile.findUnique({
      where: { userId },
      include: { partnerPreference: true },
    }),
    getBlockedUserIds(userId),
  ]);

  if (!viewerProfile) {
    throw new NotFoundError('Your profile was not found');
  }

  const targetGender = viewerProfile.gender === 'male' ? 'female' : 'male';
  const candidates = await prisma.profile.findMany({
    where: {
      userId: { notIn: [userId, ...blockedIds] },
      gender: targetGender,
      user: { isActive: true, isDeleted: false },
    },
    include: {
      photos: true,
      user: {
        select: {
          id: true,
          email: true,
          phone: true,
          emailVerified: true,
          phoneVerified: true,
          lastActiveAt: true,
          privacySetting: true,
        },
      },
    },
    take: 24,
  });

  return candidates
    .map((candidate) => {
      const sanitized = sanitizeProfileForViewer(candidate, {
        viewerId: userId,
        viewerRole: UserRole.member,
      });
      if (!sanitized) return null;
      return {
        ...sanitized,
        compatibilityScore: computeCompatibilityScore(
          viewerProfile.partnerPreference,
          candidate
        ),
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => b.compatibilityScore - a.compatibilityScore);
}

export async function updateMyProfile(
  userId: string,
  data: z.infer<typeof updateProfileSchema>
) {
  const existing = await prisma.profile.findUnique({
    where: { userId },
    include: { photos: true },
  });
  if (!existing) throw new NotFoundError('Profile not found');

  const merged = { ...existing, ...data };
  const completionPct = calculateProfileCompletion(
    merged,
    existing.photos.length
  );

  return prisma.profile.update({
    where: { userId },
    data: {
      ...data,
      completionPct,
    },
  });
}

export async function updateMyPartnerPreferences(
  userId: string,
  data: z.infer<typeof updatePreferencesSchema>
) {
  const profile = await prisma.profile.findUnique({
    where: { userId },
    select: { id: true },
  });
  if (!profile) throw new NotFoundError('Profile not found');

  return prisma.partnerPreference.upsert({
    where: { profileId: profile.id },
    update: data,
    create: { profileId: profile.id, ...data },
  });
}

export async function updateMyPrivacySettings(
  userId: string,
  data: z.infer<typeof updatePrivacySchema>
) {
  return prisma.privacySetting.upsert({
    where: { userId },
    update: data,
    create: { userId, ...data },
  });
}

export async function addMyProfilePhoto(
  userId: string,
  file: Express.Multer.File,
  visibility: PhotoVisibility = PhotoVisibility.everyone,
  isPrimary = false
) {
  const profile = await prisma.profile.findUnique({
    where: { userId },
    include: { photos: true },
  });
  if (!profile) throw new NotFoundError('Profile not found');
  if (profile.photos.length >= 6) {
    throw new BadRequestError('Maximum 6 photos allowed per profile');
  }

  const stored = await storeImageBuffer(file.buffer, file.mimetype, 'profiles');
  const shouldBePrimary = isPrimary || profile.photos.length === 0;

  const photo = await prisma.$transaction(async (tx) => {
    if (shouldBePrimary) {
      await tx.profilePhoto.updateMany({
        where: { profileId: profile.id },
        data: { isPrimary: false },
      });
    }
    const created = await tx.profilePhoto.create({
      data: {
        profileId: profile.id,
        url: stored.url,
        publicId: stored.publicId,
        isPrimary: shouldBePrimary,
        visibility,
        moderationStatus: ModerationStatus.approved,
        sortOrder: profile.photos.length,
      },
    });
    const completionPct = calculateProfileCompletion(
      profile,
      profile.photos.length + 1
    );
    await tx.profile.update({
      where: { id: profile.id },
      data: { completionPct },
    });
    return created;
  });

  return photo;
}

export async function deleteMyProfilePhoto(userId: string, photoId: string) {
  const profile = await prisma.profile.findUnique({
    where: { userId },
    include: { photos: true },
  });
  if (!profile) throw new NotFoundError('Profile not found');

  const photo = profile.photos.find((p) => p.id === photoId);
  if (!photo) throw new NotFoundError('Photo not found');

  await prisma.profilePhoto.delete({ where: { id: photoId } });
  return { deleted: true };
}

export async function submitVerificationDocument(
  userId: string,
  documentType: string,
  file: Express.Multer.File
) {
  const stored = await storeImageBuffer(
    file.buffer,
    file.mimetype,
    'verifications'
  );

  const verification = await prisma.$transaction(async (tx) => {
    const created = await tx.verification.create({
      data: {
        userId,
        documentType,
        documentUrl: stored.url,
        documentPublicId: stored.publicId,
        status: VerificationStatus.pending,
      },
    });
    await tx.profile.update({
      where: { userId },
      data: { verificationStatus: VerificationStatus.pending },
    });
    return created;
  });

  return verification;
}

export async function getDashboardOverview(userId: string) {
  const [profile, receivedCount, sentCount, shortlistCount, unreadMessages, matches] =
    await Promise.all([
      prisma.profile.findUnique({
        where: { userId },
        include: { photos: true },
      }),
      prisma.interest.count({
        where: { receiverId: userId, status: InterestStatus.pending },
      }),
      prisma.interest.count({ where: { senderId: userId } }),
      prisma.shortlist.count({ where: { userId } }),
      prisma.message.count({ where: { receiverId: userId, readAt: null } }),
      getRecommendedMatches(userId),
    ]);

  return {
    completionPct: profile?.completionPct ?? 0,
    profileViews: profile?.profileViews ?? 0,
    interestsReceived: receivedCount,
    interestsSent: sentCount,
    shortlistedCount: shortlistCount,
    unreadMessages,
    matchesFound: matches.length,
    recommendedProfiles: matches.slice(0, 4),
  };
}

export async function deleteMyAccount(userId: string) {
  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: {
        isActive: false,
        isDeleted: true,
        deletedAt: new Date(),
      },
    }),
    prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);
  return { deleted: true };
}
