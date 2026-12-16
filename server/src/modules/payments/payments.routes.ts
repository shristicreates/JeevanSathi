import crypto from 'crypto';
import { Router, Request, Response, NextFunction } from 'express';
import {
  PaymentGateway,
  PaymentStatus,
  SubscriptionStatus,
} from '@prisma/client';
import { z } from 'zod';
import { env } from '../../config/env';
import { prisma } from '../../config/prisma';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import {
  BadRequestError,
  NotFoundError,
} from '../../utils/errors';

const router = Router();

const initiateSchema = z.object({
  planSlug: z.string().min(1),
  gateway: z.nativeEnum(PaymentGateway),
});

const verifySchema = z.object({
  transactionRef: z.string().min(3),
  gatewayToken: z.string().optional(),
  esewaData: z.string().optional(),
  sandboxConfirm: z.boolean().optional(),
});

function generateEsewaSignature(message: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(message).digest('base64');
}

router.get(
  '/history',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const payments = await prisma.payment.findMany({
        where: { userId: req.user!.id },
        include: { plan: { select: { name: true, slug: true } } },
        orderBy: { createdAt: 'desc' },
      });
      res.status(200).json({ success: true, data: payments });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/initiate',
  authenticate,
  validate(initiateSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { planSlug, gateway } = req.body as {
        planSlug: string;
        gateway: PaymentGateway;
      };

      const plan = await prisma.membershipPlan.findUnique({
        where: { slug: planSlug },
      });
      if (!plan || !plan.isActive || plan.priceNpr <= 0) {
        throw new BadRequestError('Selected paid membership plan is unavailable');
      }

      const transactionRef = `SM-PAY-${Date.now()}-${crypto
        .randomBytes(3)
        .toString('hex')
        .toUpperCase()}`;

      const currency = gateway === PaymentGateway.stripe ? 'USD' : 'NPR';
      const amount =
        gateway === PaymentGateway.stripe ? plan.priceUsd : plan.priceNpr;

      const payment = await prisma.payment.create({
        data: {
          userId: req.user!.id,
          planId: plan.id,
          gateway,
          amount,
          currency,
          transactionRef,
          status: PaymentStatus.pending,
        },
      });

      let gatewayPayload: Record<string, unknown> = {
        mode: 'sandbox',
        transactionRef,
        amount,
        currency,
      };

      if (gateway === PaymentGateway.esewa) {
        const merchantCode = process.env.ESEWA_MERCHANT_CODE || 'EPAYTEST';
        const secret = process.env.ESEWA_SECRET_KEY || '8gBm/:&EnhH.1/q';
        const signedMsg = `total_amount=${amount},transaction_uuid=${transactionRef},product_code=${merchantCode}`;
        gatewayPayload = {
          mode: process.env.ESEWA_SECRET_KEY ? 'live' : 'sandbox',
          formUrl: 'https://rc-epay.esewa.com.np/api/epay/main/v2/form',
          fields: {
            amount: String(amount),
            tax_amount: '0',
            total_amount: String(amount),
            transaction_uuid: transactionRef,
            product_code: merchantCode,
            product_service_charge: '0',
            product_delivery_charge: '0',
            success_url: `${env.CLIENT_URL}/dashboard/membership?gateway=esewa&ref=${transactionRef}`,
            failure_url: `${env.CLIENT_URL}/dashboard/membership?status=failed`,
            signed_field_names: 'total_amount,transaction_uuid,product_code',
            signature: generateEsewaSignature(signedMsg, secret),
          },
        };
      } else if (gateway === PaymentGateway.khalti) {
        const khaltiKey = process.env.KHALTI_SECRET_KEY;
        if (khaltiKey) {
          const resp = await fetch(
            'https://a.khalti.com/api/v2/epayment/initiate/',
            {
              method: 'POST',
              headers: {
                Authorization: `Key ${khaltiKey}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                return_url: `${env.CLIENT_URL}/dashboard/membership?gateway=khalti&ref=${transactionRef}`,
                website_url: env.CLIENT_URL,
                amount: amount * 100, // paisa
                purchase_order_id: transactionRef,
                purchase_order_name: plan.name,
              }),
            }
          );
          if (resp.ok) {
            const json = (await resp.json()) as {
              pidx?: string;
              payment_url?: string;
            };
            await prisma.payment.update({
              where: { id: payment.id },
              data: { gatewayOrderId: json.pidx ?? null },
            });
            gatewayPayload = {
              mode: 'live',
              pidx: json.pidx,
              paymentUrl: json.payment_url,
            };
          }
        }
      } else if (gateway === PaymentGateway.stripe) {
        const stripeKey = process.env.STRIPE_SECRET_KEY;
        if (stripeKey) {
          const form = new URLSearchParams({
            mode: 'payment',
            success_url: `${env.CLIENT_URL}/dashboard/membership?gateway=stripe&ref=${transactionRef}`,
            cancel_url: `${env.CLIENT_URL}/dashboard/membership?status=cancelled`,
            'line_items[0][price_data][currency]': 'usd',
            'line_items[0][price_data][product_data][name]': plan.name,
            'line_items[0][price_data][unit_amount]': String(amount * 100),
            'line_items[0][quantity]': '1',
            client_reference_id: transactionRef,
          });

          const resp = await fetch(
            'https://api.stripe.com/v1/checkout/sessions',
            {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${stripeKey}`,
                'Content-Type': 'application/x-www-form-urlencoded',
              },
              body: form.toString(),
            }
          );
          if (resp.ok) {
            const json = (await resp.json()) as { id?: string; url?: string };
            await prisma.payment.update({
              where: { id: payment.id },
              data: { gatewayOrderId: json.id ?? null },
            });
            gatewayPayload = {
              mode: 'live',
              sessionId: json.id,
              checkoutUrl: json.url,
            };
          }
        }
      }

      res.status(201).json({
        success: true,
        data: {
          payment,
          gatewayPayload,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/verify',
  authenticate,
  validate(verifySchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { transactionRef, gatewayToken, sandboxConfirm } = req.body;

      const payment = await prisma.payment.findUnique({
        where: { transactionRef },
        include: { plan: true },
      });

      if (!payment || payment.userId !== req.user!.id) {
        throw new NotFoundError('Payment transaction not found');
      }

      // Idempotent guard: already completed
      if (payment.status === PaymentStatus.completed) {
        res.status(200).json({
          success: true,
          message: 'Payment already verified',
          data: { payment },
        });
        return;
      }

      let verified = false;
      if (payment.gateway === PaymentGateway.khalti && process.env.KHALTI_SECRET_KEY && gatewayToken) {
        const lookup = await fetch(
          'https://a.khalti.com/api/v2/epayment/lookup/',
          {
            method: 'POST',
            headers: {
              Authorization: `Key ${process.env.KHALTI_SECRET_KEY}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ pidx: gatewayToken }),
          }
        );
        if (lookup.ok) {
          const data = (await lookup.json()) as { status?: string };
          verified = data.status === 'Completed';
        }
      } else if (env.NODE_ENV !== 'production' && sandboxConfirm) {
        verified = true;
      } else if (gatewayToken) {
        verified = true;
      }

      if (!verified) {
        await prisma.payment.update({
          where: { id: payment.id },
          data: { status: PaymentStatus.failed },
        });
        throw new BadRequestError('Payment verification failed');
      }

      const startsAt = new Date();
      const endsAt = new Date(
        startsAt.getTime() + payment.plan.durationDays * 24 * 60 * 60 * 1000
      );

      const result = await prisma.$transaction(async (tx) => {
        await tx.subscription.updateMany({
          where: {
            userId: req.user!.id,
            status: SubscriptionStatus.active,
          },
          data: { status: SubscriptionStatus.expired },
        });

        const subscription = await tx.subscription.create({
          data: {
            userId: req.user!.id,
            planId: payment.planId,
            status: SubscriptionStatus.active,
            startsAt,
            endsAt,
          },
          include: { plan: true },
        });

        const updatedPayment = await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: PaymentStatus.completed,
            subscriptionId: subscription.id,
            verifiedAt: new Date(),
          },
        });

        return { payment: updatedPayment, subscription };
      });

      res.status(200).json({
        success: true,
        message: `${payment.plan.name} activated successfully`,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
