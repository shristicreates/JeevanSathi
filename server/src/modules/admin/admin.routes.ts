import { Router, Request, Response, NextFunction } from 'express';
import {
  ModerationStatus,
  PaymentStatus,
  ReportStatus,
  SubscriptionStatus,
  UserRole,
  VerificationStatus,
} from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { authenticate, requireRole } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { recordAdminAuditLog } from '../../utils/audit';
import { BadRequestError, NotFoundError } from '../../utils/errors';

const router = Router();

// All admin endpoints require authenticated admin or moderator role
router.use(authenticate, requireRole(UserRole.admin, UserRole.moderator));

router.get(
  '/stats',
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const [
        totalMembers,
        activeMembers,
        newRegistrations,
        premiumMembers,
        pendingVerifications,
        reportedProfiles,
        revenueAgg,
      ] = await Promise.all([
        prisma.user.count({ where: { isDeleted: false, role: UserRole.member } }),
        prisma.user.count({
          where: { isDeleted: false, isActive: true, role: UserRole.member },
        }),
        prisma.user.count({
          where: {
            isDeleted: false,
            role: UserRole.member,
            createdAt: { gte: thirtyDaysAgo },
          },
        }),
        prisma.subscription.count({
          where: {
            status: SubscriptionStatus.active,
            plan: { slug: { in: ['premium', 'elite'] } },
          },
        }),
        prisma.verification.count({
          where: { status: VerificationStatus.pending },
        }),
        prisma.report.count({ where: { status: ReportStatus.open } }),
        prisma.payment.aggregate({
          where: { status: PaymentStatus.completed },
          _sum: { amount: true },
        }),
      ]);

      res.status(200).json({
        success: true,
        data: {
          totalMembers,
          activeMembers,
          newRegistrations,
          premiumMembers,
          pendingVerifications,
          reportedProfiles,
          totalRevenue: revenueAgg._sum.amount ?? 0,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.get('/users', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const q = String(req.query.q || '').trim();
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 15)));

    const where = {
      isDeleted: false,
      ...(q
        ? {
            OR: [
              { email: { contains: q, mode: 'insensitive' as const } },
              {
                profile: {
                  fullName: { contains: q, mode: 'insensitive' as const },
                },
              },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          phone: true,
          role: true,
          emailVerified: true,
          phoneVerified: true,
          isActive: true,
          createdAt: true,
          lastActiveAt: true,
          profile: {
            select: {
              id: true,
              profileCode: true,
              fullName: true,
              verificationStatus: true,
              isDemo: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    res.status(200).json({
      success: true,
      data: { items, total, page, limit },
    });
  } catch (err) {
    next(err);
  }
});

const toggleUserStatusSchema = z.object({
  isActive: z.boolean(),
});

router.patch(
  '/users/:id/status',
  requireRole(UserRole.admin),
  validate(toggleUserStatusSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const targetId = String(req.params.id);
      const updated = await prisma.user.update({
        where: { id: targetId },
        data: { isActive: req.body.isActive },
        select: { id: true, email: true, isActive: true },
      });

      await recordAdminAuditLog({
        adminId: req.user!.id,
        action: req.body.isActive ? 'USER_ACTIVATED' : 'USER_SUSPENDED',
        targetType: 'User',
        targetId,
        details: { isActive: req.body.isActive },
        ipAddress: req.ip,
      });

      res.status(200).json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/profiles',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const q = String(req.query.q || '').trim();
      const page = Math.max(1, Number(req.query.page || 1));
      const limit = 15;
      const where = q
        ? {
            OR: [
              { fullName: { contains: q, mode: 'insensitive' as const } },
              { profileCode: { contains: q, mode: 'insensitive' as const } },
            ],
          }
        : {};

      const [total, items] = await Promise.all([
        prisma.profile.count({ where }),
        prisma.profile.findMany({
          where,
          include: { photos: { where: { isPrimary: true }, take: 1 } },
          orderBy: { createdAt: 'desc' },
          skip: (page - 1) * limit,
          take: limit,
        }),
      ]);
      res.status(200).json({
        success: true,
        data: { items, total, page, limit },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/verifications',
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const items = await prisma.verification.findMany({
        include: {
          user: {
            select: {
              id: true,
              email: true,
              profile: { select: { fullName: true, profileCode: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
      res.status(200).json({ success: true, data: items });
    } catch (err) {
      next(err);
    }
  }
);

const verificationReviewSchema = z.object({
  status: z.enum(['verified', 'rejected']),
  rejectionReason: z.string().trim().max(300).optional(),
});

router.patch(
  '/verifications/:id',
  validate(verificationReviewSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id);
      const verification = await prisma.verification.findUnique({
        where: { id },
      });
      if (!verification) {
        throw new NotFoundError('Verification request not found');
      }

      const nextStatus = req.body.status as VerificationStatus;
      const updated = await prisma.$transaction(async (tx) => {
        const v = await tx.verification.update({
          where: { id },
          data: {
            status: nextStatus,
            reviewedById: req.user!.id,
            reviewedAt: new Date(),
            rejectionReason:
              nextStatus === VerificationStatus.rejected
                ? req.body.rejectionReason ?? 'Document unclear'
                : null,
          },
        });
        await tx.profile.update({
          where: { userId: verification.userId },
          data: { verificationStatus: nextStatus },
        });
        return v;
      });

      await recordAdminAuditLog({
        adminId: req.user!.id,
        action: `VERIFICATION_${nextStatus.toUpperCase()}`,
        targetType: 'Verification',
        targetId: id,
        details: { userId: verification.userId, status: nextStatus },
        ipAddress: req.ip,
      });

      res.status(200).json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/photos',
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const items = await prisma.profilePhoto.findMany({
        include: {
          profile: { select: { fullName: true, profileCode: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 40,
      });
      res.status(200).json({ success: true, data: items });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/photos/:id',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const status = req.body.moderationStatus as ModerationStatus;
      if (!Object.values(ModerationStatus).includes(status)) {
        throw new BadRequestError('Invalid moderation status');
      }
      const photo = await prisma.profilePhoto.update({
        where: { id: String(req.params.id) },
        data: { moderationStatus: status },
      });

      await recordAdminAuditLog({
        adminId: req.user!.id,
        action: `PHOTO_${status.toUpperCase()}`,
        targetType: 'ProfilePhoto',
        targetId: photo.id,
        ipAddress: req.ip,
      });

      res.status(200).json({ success: true, data: photo });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/interests',
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const items = await prisma.interest.findMany({
        include: {
          sender: { select: { profile: { select: { fullName: true, profileCode: true } } } },
          receiver: { select: { profile: { select: { fullName: true, profileCode: true } } } },
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
      });
      res.status(200).json({ success: true, data: items });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/reports',
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const items = await prisma.report.findMany({
        include: {
          reporter: { select: { email: true, profile: { select: { fullName: true } } } },
          reportedUser: { select: { id: true, email: true, isActive: true, profile: { select: { fullName: true, profileCode: true } } } },
        },
        orderBy: { createdAt: 'desc' },
      });
      res.status(200).json({ success: true, data: items });
    } catch (err) {
      next(err);
    }
  }
);

const resolveReportSchema = z.object({
  status: z.nativeEnum(ReportStatus),
  adminNotes: z.string().trim().max(500).optional(),
  suspendReportedUser: z.boolean().optional(),
});

router.patch(
  '/reports/:id',
  validate(resolveReportSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id);
      const report = await prisma.report.findUnique({ where: { id } });
      if (!report) throw new NotFoundError('Report not found');

      const updated = await prisma.$transaction(async (tx) => {
        const r = await tx.report.update({
          where: { id },
          data: {
            status: req.body.status,
            adminNotes: req.body.adminNotes ?? null,
            reviewedById: req.user!.id,
            resolvedAt: new Date(),
          },
        });
        if (req.body.suspendReportedUser) {
          await tx.user.update({
            where: { id: report.reportedUserId },
            data: { isActive: false },
          });
        }
        return r;
      });

      await recordAdminAuditLog({
        adminId: req.user!.id,
        action: 'REPORT_REVIEWED',
        targetType: 'Report',
        targetId: id,
        details: req.body,
        ipAddress: req.ip,
      });

      res.status(200).json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/payments',
  requireRole(UserRole.admin),
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const items = await prisma.payment.findMany({
        include: {
          user: { select: { email: true } },
          plan: { select: { name: true, slug: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
      });
      res.status(200).json({ success: true, data: items });
    } catch (err) {
      next(err);
    }
  }
);

const createTestimonialSchema = z.object({
  coupleNames: z.string().trim().min(2).max(120),
  location: z.string().trim().min(2).max(120),
  story: z.string().trim().min(10).max(1500),
  photoUrl: z.string().url().optional(),
  marriedDate: z.string().trim().max(60).optional(),
  consentObtained: z.boolean(),
  isPublished: z.boolean().default(false),
});

router.get(
  '/testimonials',
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const items = await prisma.testimonial.findMany({
        orderBy: { createdAt: 'desc' },
      });
      res.status(200).json({ success: true, data: items });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/testimonials',
  validate(createTestimonialSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (req.body.isPublished && !req.body.consentObtained) {
        throw new BadRequestError(
          'Explicit couple consent must be confirmed before publishing a testimonial'
        );
      }
      const created = await prisma.testimonial.create({
        data: { ...req.body, isDemo: false },
      });
      await recordAdminAuditLog({
        adminId: req.user!.id,
        action: 'TESTIMONIAL_CREATED',
        targetType: 'Testimonial',
        targetId: created.id,
        ipAddress: req.ip,
      });
      res.status(201).json({ success: true, data: created });
    } catch (err) {
      next(err);
    }
  }
);

router.get('/cms', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const pages = await prisma.cmsPage.findMany({ orderBy: { slug: 'asc' } });
    res.status(200).json({ success: true, data: pages });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/cms/:slug',
  requireRole(UserRole.admin),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const slug = String(req.params.slug);
      const updated = await prisma.cmsPage.update({
        where: { slug },
        data: {
          title: req.body.title,
          content: req.body.content,
          isPublished: req.body.isPublished,
          updatedById: req.user!.id,
        },
      });
      await recordAdminAuditLog({
        adminId: req.user!.id,
        action: 'CMS_PAGE_UPDATED',
        targetType: 'CmsPage',
        targetId: slug,
        ipAddress: req.ip,
      });
      res.status(200).json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/audit-logs',
  requireRole(UserRole.admin),
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const logs = await prisma.adminAuditLog.findMany({
        include: { admin: { select: { email: true } } },
        orderBy: { createdAt: 'desc' },
        take: 100,
      });
      res.status(200).json({ success: true, data: logs });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
