import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';

export interface AuditLogInput {
  adminId: string;
  action: string;
  targetType: string;
  targetId: string;
  details?: Prisma.InputJsonValue;
  ipAddress?: string | null;
}

/** Persist an immutable audit entry for privileged administrative actions. */
export async function recordAdminAuditLog(input: AuditLogInput): Promise<void> {
  await prisma.adminAuditLog.create({
    data: {
      adminId: input.adminId,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId,
      details: input.details ?? undefined,
      ipAddress: input.ipAddress ?? null,
    },
  });
}
