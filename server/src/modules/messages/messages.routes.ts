import { Router, Request, Response, NextFunction } from 'express';
import {
  AllowMessagesFrom,
  InterestStatus,
  SubscriptionStatus,
  VerificationStatus,
} from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../../config/prisma';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from '../../utils/errors';

const router = Router();

const sendMessageSchema = z.object({
  receiverId: z.string().uuid('Valid receiverId is required'),
  content: z
    .string()
    .trim()
    .min(1, 'Message cannot be empty')
    .max(2000, 'Message is too long'),
});

function orderedPair(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a];
}

async function evaluateMessagingPermission(
  senderId: string,
  receiverId: string
): Promise<{ allowed: boolean; reason: string | null }> {
  if (senderId === receiverId) {
    return { allowed: false, reason: 'Cannot message yourself' };
  }

  const [blocked, receiver, senderSub, acceptedInterest] = await Promise.all([
    prisma.block.findFirst({
      where: {
        OR: [
          { blockerId: senderId, blockedId: receiverId },
          { blockerId: receiverId, blockedId: senderId },
        ],
      },
    }),
    prisma.user.findUnique({
      where: { id: receiverId },
      select: {
        isActive: true,
        isDeleted: true,
        privacySetting: true,
      },
    }),
    prisma.subscription.findFirst({
      where: { userId: senderId, status: SubscriptionStatus.active },
      include: { plan: true },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.interest.findFirst({
      where: {
        status: InterestStatus.accepted,
        OR: [
          { senderId, receiverId },
          { senderId: receiverId, receiverId: senderId },
        ],
      },
    }),
  ]);

  if (blocked) {
    return { allowed: false, reason: 'Messaging is unavailable due to a block' };
  }
  if (!receiver || receiver.isDeleted || !receiver.isActive) {
    return { allowed: false, reason: 'Recipient account is unavailable' };
  }

  const canDirectMessage = Boolean(senderSub?.plan.canDirectMessage);
  if (!canDirectMessage && !acceptedInterest) {
    return {
      allowed: false,
      reason:
        'Upgrade to Premium or wait for an accepted interest to start messaging.',
    };
  }

  const rule =
    receiver.privacySetting?.allowMessagesFrom ??
    AllowMessagesFrom.accepted_interests;

  if (rule === AllowMessagesFrom.accepted_interests && !acceptedInterest) {
    return {
      allowed: false,
      reason: 'This member only accepts messages from accepted interests.',
    };
  }

  if (rule === AllowMessagesFrom.premium_members && !canDirectMessage) {
    return {
      allowed: false,
      reason: 'This member accepts messages from Premium/Elite members.',
    };
  }

  return { allowed: true, reason: null };
}

router.get(
  '/conversations',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const convs = await prisma.conversation.findMany({
        where: {
          OR: [{ participantOneId: userId }, { participantTwoId: userId }],
        },
        include: {
          participantOne: {
            select: {
              id: true,
              lastActiveAt: true,
              privacySetting: true,
              profile: {
                include: { photos: { where: { isPrimary: true }, take: 1 } },
              },
            },
          },
          participantTwo: {
            select: {
              id: true,
              lastActiveAt: true,
              privacySetting: true,
              profile: {
                include: { photos: { where: { isPrimary: true }, take: 1 } },
              },
            },
          },
          messages: {
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
        },
        orderBy: { lastMessageAt: 'desc' },
      });

      const items = await Promise.all(
        convs.map(async (conv) => {
          const other =
            conv.participantOneId === userId
              ? conv.participantTwo
              : conv.participantOne;

          const [unreadCount, permission] = await Promise.all([
            prisma.message.count({
              where: {
                conversationId: conv.id,
                receiverId: userId,
                readAt: null,
              },
            }),
            evaluateMessagingPermission(userId, other.id),
          ]);

          return {
            id: conv.id,
            otherUser: {
              id: other.id,
              fullName: other.profile?.fullName ?? 'Member',
              profileCode: other.profile?.profileCode ?? '',
              city: other.profile?.city ?? null,
              country: other.profile?.country ?? '',
              photoUrl: other.profile?.photos[0]?.url ?? null,
              isVerified:
                other.profile?.verificationStatus ===
                VerificationStatus.verified,
              lastActiveAt: other.privacySetting?.showLastActive
                ? other.lastActiveAt
                : null,
            },
            lastMessage: conv.messages[0] ?? null,
            unreadCount,
            canSendMessage: permission.allowed,
            lockReason: permission.reason,
          };
        })
      );

      res.status(200).json({ success: true, data: items });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/conversations/:conversationId',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const conv = await prisma.conversation.findUnique({
        where: { id: String(req.params.conversationId) },
      });

      if (
        !conv ||
        (conv.participantOneId !== userId && conv.participantTwoId !== userId)
      ) {
        throw new NotFoundError('Conversation not found');
      }

      await prisma.message.updateMany({
        where: {
          conversationId: conv.id,
          receiverId: userId,
          readAt: null,
        },
        data: { readAt: new Date() },
      });

      const messages = await prisma.message.findMany({
        where: { conversationId: conv.id },
        orderBy: { createdAt: 'asc' },
        take: 100,
      });

      res.status(200).json({ success: true, data: messages });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/',
  authenticate,
  validate(sendMessageSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const senderId = req.user!.id;
      const { receiverId, content } = req.body;

      if (senderId === receiverId) {
        throw new BadRequestError('Cannot send a message to yourself');
      }

      const permission = await evaluateMessagingPermission(senderId, receiverId);
      if (!permission.allowed) {
        throw new ForbiddenError(
          permission.reason || 'Messaging is not permitted'
        );
      }

      const [p1, p2] = orderedPair(senderId, receiverId);
      const conversation = await prisma.conversation.upsert({
        where: {
          participantOneId_participantTwoId: {
            participantOneId: p1,
            participantTwoId: p2,
          },
        },
        update: { lastMessageAt: new Date() },
        create: {
          participantOneId: p1,
          participantTwoId: p2,
          lastMessageAt: new Date(),
        },
      });

      const message = await prisma.message.create({
        data: {
          conversationId: conversation.id,
          senderId,
          receiverId,
          content,
        },
      });

      res.status(201).json({ success: true, data: message });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
