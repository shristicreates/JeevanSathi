import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../../config/prisma';
import { optionalAuthenticate } from '../../middleware/auth';
import { sanitizeProfileForViewer } from '../../utils/privacy';

const router = Router();

router.get(
  '/home',
  optionalAuthenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const [profiles, testimonials, plans] = await Promise.all([
        prisma.profile.findMany({
          where: {
            isFeatured: true,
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
          take: 8,
          orderBy: { createdAt: 'desc' },
        }),
        prisma.testimonial.findMany({
          where: { isPublished: true, consentObtained: true },
          orderBy: { createdAt: 'desc' },
          take: 6,
        }),
        prisma.membershipPlan.findMany({
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
        }),
      ]);

      const viewerId = req.user?.id ?? null;
      const viewerRole = req.user?.role ?? null;

      const featuredProfiles = profiles
        .map((p) => sanitizeProfileForViewer(p, { viewerId, viewerRole }))
        .filter((p): p is NonNullable<typeof p> => p !== null)
        .slice(0, 4);

      res.status(200).json({
        success: true,
        data: {
          featuredProfiles,
          testimonials,
          plans,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.get('/plans', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const plans = await prisma.membershipPlan.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });
    res.status(200).json({ success: true, data: plans });
  } catch (err) {
    next(err);
  }
});

router.get(
  '/pages/:slug',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const page = await prisma.cmsPage.findFirst({
        where: { slug: String(req.params.slug), isPublished: true },
      });
      if (!page) {
        res.status(404).json({
          success: false,
          code: 'NOT_FOUND',
          message: 'Page not found',
        });
        return;
      }
      res.status(200).json({ success: true, data: page });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
