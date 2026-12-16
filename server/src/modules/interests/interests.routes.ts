import { Router, Request, Response, NextFunction } from 'express';
import { InterestStatus, SubscriptionStatus } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../utils/errors';
import { sanitizeProfileForViewer } from '../../utils/privacy';

const router = Router();

const createInterestSchema = z.object({
  receiverId: z.string().uuid('Valid receiverId is required'),
  message: z.string().trim().max(500).optional(),
});

const respondInterestSchema = z.object({
  status: z.enum(['accepted', 'rejected', 'withdrawn']),
});

router.get(
  '/received',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const rows = await prisma.interest.findMany({
        where: { receiverId: req.user!.id },
        include: {
          sender: {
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
          if (!row.sender.profile) return null;
          const otherProfile = sanitizeProfileForViewer(
            {
              ...row.sender.profile,
              user: {
                id: row.sender.id,
                email: row.sender.email,
                phone: row.sender.phone,
                emailVerified: row.sender.emailVerified,
                phoneVerified: row.sender.phoneVerified,
                lastActiveAt: row.sender.lastActiveAt,
                privacySetting: row.sender.privacySetting,
              },
            },
            {
              viewerId: req.user!.id,
              viewerRole: req.user!.role,
              isAcceptedMatch: row.status === InterestStatus.accepted,
            }
          );
          if (!otherProfile) return null;
          return {
            id: row.id,
            senderId: row.senderId,
            receiverId: row.receiverId,
            status: row.status,
            message: row.message,
            createdAt: row.createdAt,
            respondedAt: row.respondedAt,
            otherProfile,
          };
        })
        .filter((i): i is NonNullable<typeof i> => i !== null);

      res.status(200).json({ success: true, data: items });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/sent',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const rows = await prisma.interest.findMany({
        where: { senderId: req.user!.id },
        include: {
          receiver: {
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
          if (!row.receiver.profile) return null;
          const otherProfile = sanitizeProfileForViewer(
            {
              ...row.receiver.profile,
              user: {
                id: row.receiver.id,
                email: row.receiver.email,
                phone: row.receiver.phone,
                emailVerified: row.receiver.emailVerified,
                phoneVerified: row.receiver.phoneVerified,
                lastActiveAt: row.receiver.lastActiveAt,
                privacySetting: row.receiver.privacySetting,
              },
            },
            {
              viewerId: req.user!.id,
              viewerRole: req.user!.role,
              isAcceptedMatch: row.status === InterestStatus.accepted,
            }
          );
          if (!otherProfile) return null;
          return {
            id: row.id,
            senderId: row.senderId,
            receiverId: row.receiverId,
            status: row.status,
            message: row.message,
            createdAt: row.createdAt,
            respondedAt: row.respondedAt,
            otherProfile,
          };
        })
        .filter((i): i is NonNullable<typeof i> => i !== null);

      res.status(200).json({ success: true, data: items });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/',
  authenticate,
  validate(createInterestSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const senderId = req.user!.id;
      const { receiverId, message } = req.body;

      if (senderId === receiverId) {
        throw new BadRequestError('You cannot express interest in yourself');
      }

      const [blocked, existing, sub, sentToday] = await Promise.all([
        prisma.block.findFirst({
          where: {
            OR: [
              { blockerId: senderId, blockedId: receiverId },
              { blockerId: receiverId, blockedId: senderId },
            ],
          },
        }),
        prisma.interest.findUnique({
          where: { senderId_receiverId: { senderId, receiverId } },
        }),
        prisma.subscription.findFirst({
          where: { userId: senderId, status: SubscriptionStatus.active },
          include: { plan: true },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.interest.count({
          where: {
            senderId,
            createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
          },
        }),
      ]);

      if (blocked) {
        throw new ForbiddenError('Cannot interact with this member');
      }
      if (existing) {
        throw new ConflictError('Interest already sent to this member');
      }

      const dailyLimit = sub?.plan.dailyInterestLimit ?? 5;
      if (sentToday >= dailyLimit) {
        throw new ForbiddenError(
          `Daily interest limit (${dailyLimit}) reached. Upgrade your membership to send more interests.`
        );
      }

      const interest = await prisma.interest.create({
        data: {
          senderId,
          receiverId,
          message: message ?? null,
          status: InterestStatus.pending,
        },
      });

      res.status(201).json({ success: true, data: interest });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/:id',
  authenticate,
  validate(respondInterestSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const interest = await prisma.interest.findUnique({
        where: { id: String(req.params.id) },
      });
      if (!interest) {
        throw new NotFoundError('Interest request not found');
      }

      const nextStatus = req.body.status as InterestStatus;
      const userId = req.user!.id;

      if (nextStatus === InterestStatus.withdrawn) {
        if (interest.senderId !== userId) {
          throw new ForbiddenError('Only the sender can withdraw an interest');
        }
      } else {
        if (interest.receiverId !== userId) {
          throw new ForbiddenError(
            'Only the recipient can accept or reject an interest'
          );
        }
      }

      const updated = await prisma.interest.update({
        where: { id: interest.id },
        data: {
          status: nextStatus,
          respondedAt: new Date(),
        },
      });

      res.status(200).json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
