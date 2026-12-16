import { describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { Gender, MaritalStatus, ProfileCreatedBy, VerificationStatus } from '@prisma/client';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL =
  'postgresql://soulmate:soulmate_dev_password@localhost:5432/soulmate?schema=public';
process.env.JWT_ACCESS_SECRET =
  'test-access-secret-key-with-at-least-thirty-two-characters';
process.env.JWT_REFRESH_SECRET =
  'test-refresh-secret-key-with-at-least-thirty-two-characters';

vi.mock('../src/config/prisma', () => ({
  prisma: {
    user: { findUnique: vi.fn() },
  },
}));

import { prisma } from '../src/config/prisma';
import { createApp } from '../src/app';
import { signAccessToken } from '../src/utils/jwt';
import { computeCompatibilityScore } from '../src/utils/compatibility';

const app = createApp();

describe('Compatibility scoring & RBAC security', () => {
  it('computes high compatibility when candidate matches age, religion, and location preferences', () => {
    const score = computeCompatibilityScore(
      {
        id: 'pref-1',
        profileId: 'p1',
        ageMin: 25,
        ageMax: 32,
        heightMinCm: 160,
        heightMaxCm: 185,
        religions: ['Hindu'],
        communities: [],
        motherTongues: [],
        preferredLocations: ['Kathmandu'],
        preferredEducation: ['Master'],
        preferredOccupation: [],
        maritalStatuses: [],
        otherPreferences: null,
        updatedAt: new Date(),
      },
      {
        id: 'p2',
        userId: 'u2',
        profileCode: 'SM-100101',
        isDemo: true,
        isFeatured: true,
        createdBy: ProfileCreatedBy.self,
        fullName: 'Aarav',
        gender: Gender.male,
        dob: new Date('1996-01-01'),
        maritalStatus: MaritalStatus.never_married,
        religion: 'Hindu',
        community: 'Brahmin',
        subCommunity: null,
        heightCm: 178,
        motherTongue: 'Nepali',
        country: 'Nepal',
        state: 'Bagmati',
        city: 'Kathmandu',
        aboutMe: null,
        highestEducation: 'Master of Architecture',
        collegeUniversity: null,
        occupation: 'Architect',
        companyName: null,
        annualIncome: null,
        annualIncomeMin: null,
        fatherOccupation: null,
        motherOccupation: null,
        familyType: null,
        familyValues: null,
        siblingsCount: null,
        familyLocation: null,
        diet: null,
        smoking: null,
        drinking: null,
        hobbies: [],
        verificationStatus: VerificationStatus.unverified,
        completionPct: 90,
        profileViews: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      }
    );

    expect(score).toBe(99);
  });

  it('rejects non-admin users from /api/admin/stats with 403 Forbidden', async () => {
    const memberToken = signAccessToken('member-1', 'member');
    vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({
      id: 'member-1',
      email: 'member@example.com',
      role: 'member',
      emailVerified: true,
      phoneVerified: false,
      isActive: true,
      isDeleted: false,
    } as never);

    const res = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${memberToken}`);

    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FORBIDDEN');
  });

  it('rejects unauthenticated access to protected messaging and payment endpoints', async () => {
    const msgRes = await request(app).get('/api/messages/conversations');
    const payRes = await request(app)
      .post('/api/payments/initiate')
      .send({ planSlug: 'premium', gateway: 'esewa' });

    expect(msgRes.status).toBe(401);
    expect(payRes.status).toBe(401);
  });
});
