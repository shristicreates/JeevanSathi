import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { BadRequestError } from '../../utils/errors';
import { sanitizeProfileForViewer } from '../../utils/privacy';

const router = Router();

const toggleSchema = z.object({
  targetUserId: z.string().uuid('Valid targetUserId is required'),
});

router.get(
  '/',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const rows = await prisma.shortlist.findMany({
        where: { userId: req.user!.id },
        include: {
          target: {
            select: {
              id: true,
              email: true,
              phone: true,
              emailVerified: true,
              phoneVerified: true,
              lastActiveAt: true,
              privacySetting: true,
              profile: { include: { photos: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      const items = rows
        .map((row) => {
          if (!row.target.profile) return null;
          return sanitizeProfileForViewer(
            {
              ...row.target.profile,
              user: {
                id: row.target.id,
                email: row.target.email,
                phone: row.target.phone,
                emailVerified: row.target.emailVerified,
                phoneVerified: row.target.phoneVerified,
                lastActiveAt: row.target.lastActiveAt,
                privacySetting: row.target.privacySetting,
              },
            },
            { viewerId: req.user!.id, viewerRole: req.user!.role }
          );
        })
        .filter((p): p is NonNullable<typeof p> => p !== null);

      res.status(200).json({ success: true, data: items });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/toggle',
  authenticate,
  validate(toggleSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { targetUserId } = req.body;
      if (targetUserId === req.user!.id) {
        throw new BadRequestError('You cannot shortlist your own profile');
      }

      const existing = await prisma.shortlist.findUnique({
        where: {
          userId_targetUserId: {
            userId: req.user!.id,
            targetUserId,
          },
        },
      });

      if (existing) {
        await prisma.shortlist.delete({ where: { id: existing.id } });
        res.status(200).json({ success: true, data: { shortlisted: false } });
        return;
      }

      await prisma.shortlist.create({
        data: { userId: req.user!.id, targetUserId },
      });
      res.status(201).json({ success: true, data: { shortlisted: true } });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
