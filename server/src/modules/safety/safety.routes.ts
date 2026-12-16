import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { BadRequestError } from '../../utils/errors';

const router = Router();

const blockSchema = z.object({
  targetUserId: z.string().uuid('Valid targetUserId is required'),
  reason: z.string().trim().max(300).optional(),
});

const reportSchema = z.object({
  reportedUserId: z.string().uuid('Valid reportedUserId is required'),
  reason: z.string().trim().min(3).max(150),
  details: z.string().trim().max(1000).optional(),
});

router.get(
  '/blocks',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const blocks = await prisma.block.findMany({
        where: { blockerId: req.user!.id },
        include: {
          blocked: {
            select: {
              id: true,
              profile: { select: { fullName: true, profileCode: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
      res.status(200).json({ success: true, data: blocks });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/block',
  authenticate,
  validate(blockSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { targetUserId, reason } = req.body;
      if (targetUserId === req.user!.id) {
        throw new BadRequestError('Cannot block yourself');
      }

      const block = await prisma.block.upsert({
        where: {
          blockerId_blockedId: {
            blockerId: req.user!.id,
            blockedId: targetUserId,
          },
        },
        update: { reason: reason ?? null },
        create: {
          blockerId: req.user!.id,
          blockedId: targetUserId,
          reason: reason ?? null,
        },
      });

      res.status(201).json({ success: true, data: block });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/block/:targetUserId',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await prisma.block.deleteMany({
        where: {
          blockerId: req.user!.id,
          blockedId: String(req.params.targetUserId),
        },
      });
      res.status(200).json({ success: true, data: { unblocked: true } });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/report',
  authenticate,
  validate(reportSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { reportedUserId, reason, details } = req.body;
      if (reportedUserId === req.user!.id) {
        throw new BadRequestError('Cannot report yourself');
      }

      const report = await prisma.report.create({
        data: {
          reporterId: req.user!.id,
          reportedUserId,
          reason,
          details: details ?? null,
        },
      });

      res.status(201).json({
        success: true,
        message: 'Report submitted to our moderation team.',
        data: report,
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
