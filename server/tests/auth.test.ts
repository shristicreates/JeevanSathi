import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

// Ensure required env vars exist before importing app/env modules
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL =
  'postgresql://soulmate:soulmate_dev_password@localhost:5432/soulmate?schema=public';
process.env.JWT_ACCESS_SECRET =
  'test-access-secret-key-with-at-least-thirty-two-characters';
process.env.JWT_REFRESH_SECRET =
  'test-refresh-secret-key-with-at-least-thirty-two-characters';

const mockUser = {
  id: 'user-123',
  email: 'ananya@example.com',
  phone: null,
  passwordHash: '',
  role: 'member' as const,
  emailVerified: true,
  phoneVerified: false,
  isActive: true,
  isDeleted: false,
  lastActiveAt: new Date(),
  createdAt: new Date(),
  updatedAt: new Date(),
};

vi.mock('../src/config/prisma', () => {
  return {
    prisma: {
      user: {
        findFirst: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
      },
      membershipPlan: {
        findUnique: vi.fn(),
      },
      subscription: {
        create: vi.fn(),
      },
      refreshToken: {
        create: vi.fn(),
        findUnique: vi.fn(),
        update: vi.fn(),
        updateMany: vi.fn(),
      },
      otpToken: {
        create: vi.fn(),
        findFirst: vi.fn(),
        update: vi.fn(),
      },
      $transaction: vi.fn(),
    },
  };
});

import { prisma } from '../src/config/prisma';
import { createApp } from '../src/app';
import { hashPassword, sha256 } from '../src/utils/crypto';
import { signAccessToken } from '../src/utils/jwt';

const app = createApp();

describe('Auth & Health API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET /api/health returns 200', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.service).toBe('soulmate-api');
  });

  it('POST /api/auth/register rejects underage users (< 18)', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email: 'young@example.com',
      password: 'Password1',
      fullName: 'Young User',
      gender: 'female',
      dob: '2015-01-01',
      religion: 'Hindu',
      country: 'Nepal',
    });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('BAD_REQUEST');
  });

  it('POST /api/auth/login succeeds with valid credentials and sets refresh cookie', async () => {
    const hash = await hashPassword('StrongPass1');
    vi.mocked(prisma.user.findFirst).mockResolvedValueOnce({
      ...mockUser,
      passwordHash: hash,
      profile: { id: 'p1', profileCode: 'SM-100001', fullName: 'Ananya' },
    } as never);
    vi.mocked(prisma.user.update).mockResolvedValueOnce(mockUser as never);
    vi.mocked(prisma.refreshToken.create).mockResolvedValueOnce({} as never);

    const res = await request(app).post('/api/auth/login').send({
      identifier: 'ananya@example.com',
      password: 'StrongPass1',
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.headers['set-cookie']?.[0]).toContain('soulmate_refresh_token=');
    expect(res.headers['set-cookie']?.[0]).toContain('HttpOnly');
  });

  it('POST /api/auth/verify-otp verifies code and marks email verified', async () => {
    vi.mocked(prisma.otpToken.findFirst).mockResolvedValueOnce({
      id: 'otp-1',
      userId: 'user-123',
      target: 'ananya@example.com',
      purpose: 'email_verify',
      codeHash: sha256('482910'),
      attempts: 0,
      expiresAt: new Date(Date.now() + 60_000),
      consumedAt: null,
      createdAt: new Date(),
    } as never);
    vi.mocked(prisma.$transaction).mockImplementationOnce(async (fn: any) => {
      await fn({
        otpToken: { update: vi.fn().mockResolvedValue({}) },
        user: { update: vi.fn().mockResolvedValue({}) },
      });
    });

    const res = await request(app).post('/api/auth/verify-otp').send({
      target: 'ananya@example.com',
      purpose: 'email_verify',
      code: '482910',
    });

    expect(res.status).toBe(200);
    expect(res.body.data.verified).toBe(true);
  });

  it('GET /api/auth/me rejects missing token and returns user for valid Bearer token', async () => {
    const unauth = await request(app).get('/api/auth/me');
    expect(unauth.status).toBe(401);

    const token = signAccessToken('user-123', 'member');
    vi.mocked(prisma.user.findUnique)
      .mockResolvedValueOnce({
        id: 'user-123',
        email: 'ananya@example.com',
        role: 'member',
        emailVerified: true,
        phoneVerified: false,
        isActive: true,
        isDeleted: false,
      } as never)
      .mockResolvedValueOnce({
        id: 'user-123',
        email: 'ananya@example.com',
        phone: null,
        role: 'member',
        emailVerified: true,
        phoneVerified: false,
        lastActiveAt: new Date(),
        createdAt: new Date(),
        privacySetting: null,
        profile: null,
        subscriptions: [],
      } as never);

    const authRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(authRes.status).toBe(200);
    expect(authRes.body.data.email).toBe('ananya@example.com');
  });
});
