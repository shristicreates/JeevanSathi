import crypto from 'crypto';
import { OtpPurpose, SubscriptionStatus } from '@prisma/client';
import { env } from '../../config/env';
import { prisma } from '../../config/prisma';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
  UnauthorizedError,
} from '../../utils/errors';
import {
  generateOpaqueToken,
  generateOtpCode,
  hashPassword,
  safeCompareHashes,
  sha256,
  verifyPassword,
} from '../../utils/crypto';
import { signAccessToken } from '../../utils/jwt';
import {
  calculateProfileCompletion,
  sanitizeProfileForViewer,
} from '../../utils/privacy';
import { z } from 'zod';
import { registerSchema } from './auth.schema';

const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

function generateProfileCode(): string {
  return `SM-${crypto.randomInt(100000, 999999)}`;
}

async function issueOtpToken(
  target: string,
  purpose: OtpPurpose,
  userId?: string | null
): Promise<{ code: string; expiresAt: Date }> {
  const code = generateOtpCode();
  const expiresAt = new Date(Date.now() + OTP_TTL_MS);

  await prisma.otpToken.create({
    data: {
      userId: userId ?? null,
      target: target.toLowerCase(),
      purpose,
      codeHash: sha256(code),
      expiresAt,
    },
  });

  return { code, expiresAt };
}

async function createRefreshSession(
  userId: string,
  familyId?: string,
  meta?: { userAgent?: string; ipAddress?: string }
) {
  const rawToken = generateOpaqueToken();
  const expiresAt = new Date(
    Date.now() + env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000
  );

  await prisma.refreshToken.create({
    data: {
      userId,
      tokenHash: sha256(rawToken),
      familyId: familyId ?? crypto.randomUUID(),
      userAgent: meta?.userAgent ?? null,
      ipAddress: meta?.ipAddress ?? null,
      expiresAt,
    },
  });

  return { rawToken, expiresAt };
}

export type RegisterInput = z.infer<typeof registerSchema>;

export async function registerUser(
  input: RegisterInput,
  meta?: { userAgent?: string; ipAddress?: string }
) {
  const existing = await prisma.user.findFirst({
    where: {
      OR: [
        { email: input.email },
        ...(input.phone ? [{ phone: input.phone }] : []),
      ],
    },
    select: { id: true, email: true, phone: true },
  });

  if (existing) {
    throw new ConflictError(
      existing.email === input.email
        ? 'An account with this email already exists'
        : 'An account with this phone number already exists'
    );
  }

  const passwordHash = await hashPassword(input.password);
  const profileCode = generateProfileCode();
  const completionPct = calculateProfileCompletion(input, 0);

  const user = await prisma.$transaction(async (tx) => {
    const createdUser = await tx.user.create({
      data: {
        email: input.email,
        phone: input.phone ?? null,
        passwordHash,
        profile: {
          create: {
            profileCode,
            isDemo: false,
            createdBy: input.createdBy,
            fullName: input.fullName,
            gender: input.gender,
            dob: input.dob,
            maritalStatus: input.maritalStatus,
            religion: input.religion,
            community: input.community ?? null,
            heightCm: input.heightCm ?? null,
            motherTongue: input.motherTongue ?? null,
            country: input.country,
            state: input.state ?? null,
            city: input.city ?? null,
            aboutMe: input.aboutMe ?? null,
            highestEducation: input.highestEducation ?? null,
            collegeUniversity: input.collegeUniversity ?? null,
            occupation: input.occupation ?? null,
            annualIncome: input.annualIncome ?? null,
            completionPct,
            partnerPreference: {
              create: {},
            },
          },
        },
        privacySetting: {
          create: {},
        },
      },
      include: {
        profile: {
          include: {
            photos: true,
          },
        },
        privacySetting: true,
      },
    });

    const freePlan = await tx.membershipPlan.findUnique({
      where: { slug: 'free' },
    });

    if (freePlan) {
      await tx.subscription.create({
        data: {
          userId: createdUser.id,
          planId: freePlan.id,
          status: SubscriptionStatus.active,
        },
      });
    }

    return createdUser;
  });

  const accessToken = signAccessToken(user.id, user.role);
  const refreshSession = await createRefreshSession(user.id, undefined, meta);
  const otp = await issueOtpToken(user.email, OtpPurpose.email_verify, user.id);

  return {
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      emailVerified: user.emailVerified,
      phoneVerified: user.phoneVerified,
      profileCode: user.profile?.profileCode,
    },
    accessToken,
    refreshToken: refreshSession.rawToken,
    refreshExpiresAt: refreshSession.expiresAt,
    ...(env.NODE_ENV !== 'production' ? { devEmailOtp: otp.code } : {}),
  };
}

export async function loginUser(
  identifier: string,
  password: string,
  meta?: { userAgent?: string; ipAddress?: string }
) {
  const normalized = identifier.trim().toLowerCase();
  const user = await prisma.user.findFirst({
    where: {
      OR: [{ email: normalized }, { phone: identifier.trim() }],
    },
    include: {
      profile: {
        select: { id: true, profileCode: true, fullName: true },
      },
    },
  });

  if (!user || user.isDeleted) {
    throw new UnauthorizedError('Invalid credentials');
  }
  if (!user.isActive) {
    throw new UnauthorizedError('This account has been deactivated');
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    throw new UnauthorizedError('Invalid credentials');
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { lastActiveAt: new Date() },
  });

  const accessToken = signAccessToken(user.id, user.role);
  const refreshSession = await createRefreshSession(user.id, undefined, meta);

  return {
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      emailVerified: user.emailVerified,
      phoneVerified: user.phoneVerified,
      profile: user.profile,
    },
    accessToken,
    refreshToken: refreshSession.rawToken,
    refreshExpiresAt: refreshSession.expiresAt,
  };
}

export async function rotateRefreshToken(
  rawRefreshToken: string,
  meta?: { userAgent?: string; ipAddress?: string }
) {
  const tokenHash = sha256(rawRefreshToken);
  const existing = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
          role: true,
          isActive: true,
          isDeleted: true,
        },
      },
    },
  });

  if (!existing) {
    throw new UnauthorizedError('Invalid refresh token');
  }

  // Detect refresh token reuse and revoke entire token family
  if (existing.revokedAt) {
    await prisma.refreshToken.updateMany({
      where: { familyId: existing.familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    throw new UnauthorizedError('Refresh token reuse detected. Please log in again.');
  }

  if (existing.expiresAt < new Date()) {
    throw new UnauthorizedError('Refresh token has expired');
  }

  if (!existing.user.isActive || existing.user.isDeleted) {
    throw new UnauthorizedError('Account is inactive or unavailable');
  }

  await prisma.refreshToken.update({
    where: { id: existing.id },
    data: { revokedAt: new Date() },
  });

  const nextSession = await createRefreshSession(
    existing.userId,
    existing.familyId,
    meta
  );
  const accessToken = signAccessToken(existing.user.id, existing.user.role);

  return {
    accessToken,
    refreshToken: nextSession.rawToken,
    refreshExpiresAt: nextSession.expiresAt,
  };
}

export async function revokeRefreshToken(rawRefreshToken: string): Promise<void> {
  const tokenHash = sha256(rawRefreshToken);
  await prisma.refreshToken.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function sendOtp(target: string, purpose: OtpPurpose) {
  const normalizedTarget = target.trim().toLowerCase();
  const user = await prisma.user.findFirst({
    where: {
      OR: [{ email: normalizedTarget }, { phone: target.trim() }],
      isDeleted: false,
    },
    select: { id: true },
  });

  if (purpose === OtpPurpose.password_reset && !user) {
    // Avoid disclosing whether an email exists during password reset requests
    return {
      sent: true,
      expiresInSeconds: OTP_TTL_MS / 1000,
    };
  }

  const otp = await issueOtpToken(normalizedTarget, purpose, user?.id);
  return {
    sent: true,
    expiresInSeconds: OTP_TTL_MS / 1000,
    ...(env.NODE_ENV !== 'production' ? { devOtp: otp.code } : {}),
  };
}

export async function verifyOtp(
  target: string,
  purpose: OtpPurpose,
  code: string
) {
  const normalizedTarget = target.trim().toLowerCase();
  const latest = await prisma.otpToken.findFirst({
    where: {
      target: normalizedTarget,
      purpose,
      consumedAt: null,
    },
    orderBy: { createdAt: 'desc' },
  });

  if (!latest) {
    throw new BadRequestError('No active verification code found');
  }

  if (latest.expiresAt < new Date()) {
    throw new BadRequestError('Verification code has expired');
  }

  if (latest.attempts >= MAX_OTP_ATTEMPTS) {
    throw new BadRequestError(
      'Maximum verification attempts exceeded. Please request a new code.'
    );
  }

  const incomingHash = sha256(code);
  if (!safeCompareHashes(latest.codeHash, incomingHash)) {
    await prisma.otpToken.update({
      where: { id: latest.id },
      data: { attempts: { increment: 1 } },
    });
    throw new BadRequestError('Invalid verification code');
  }

  await prisma.$transaction(async (tx) => {
    await tx.otpToken.update({
      where: { id: latest.id },
      data: { consumedAt: new Date() },
    });

    if (latest.userId) {
      if (purpose === OtpPurpose.email_verify) {
        await tx.user.update({
          where: { id: latest.userId },
          data: { emailVerified: true },
        });
      } else if (purpose === OtpPurpose.phone_verify) {
        await tx.user.update({
          where: { id: latest.userId },
          data: { phoneVerified: true },
        });
      }
    }
  });

  return { verified: true, purpose };
}

export async function resetPasswordWithOtp(
  email: string,
  code: string,
  newPassword: string
) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true, isDeleted: true },
  });

  if (!user || user.isDeleted) {
    throw new BadRequestError('Invalid verification code or email');
  }

  await verifyOtp(normalizedEmail, OtpPurpose.password_reset, code);

  const newHash = await hashPassword(newPassword);
  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: newHash },
    }),
    prisma.refreshToken.updateMany({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);

  return { passwordReset: true };
}

export async function getCurrentUserContext(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      phone: true,
      role: true,
      emailVerified: true,
      phoneVerified: true,
      lastActiveAt: true,
      createdAt: true,
      privacySetting: true,
      profile: {
        include: {
          photos: true,
          partnerPreference: true,
        },
      },
      subscriptions: {
        where: { status: SubscriptionStatus.active },
        orderBy: { createdAt: 'desc' },
        take: 1,
        include: { plan: true },
      },
    },
  });

  if (!user) {
    throw new NotFoundError('User account not found');
  }

  const sanitizedProfile = user.profile
    ? sanitizeProfileForViewer(
        {
          ...user.profile,
          user: {
            id: user.id,
            email: user.email,
            phone: user.phone,
            emailVerified: user.emailVerified,
            phoneVerified: user.phoneVerified,
            lastActiveAt: user.lastActiveAt,
            privacySetting: user.privacySetting,
          },
        },
        { viewerId: user.id, viewerRole: user.role }
      )
    : null;

  return {
    id: user.id,
    email: user.email,
    phone: user.phone,
    role: user.role,
    emailVerified: user.emailVerified,
    phoneVerified: user.phoneVerified,
    privacySetting: user.privacySetting,
    profile: sanitizedProfile,
    partnerPreference: user.profile?.partnerPreference ?? null,
    activeSubscription: user.subscriptions[0] ?? null,
  };
}
