import { NextFunction, Request, Response } from 'express';
import { UserRole } from '@prisma/client';
import { prisma } from '../config/prisma';
import { ForbiddenError, UnauthorizedError } from '../utils/errors';
import { verifyAccessToken } from '../utils/jwt';

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return null;
  }
  return header.slice(7).trim();
}

/** Require a valid Bearer access token and active non-deleted account. */
export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      throw new UnauthorizedError('Missing Bearer authorization token');
    }

    const payload = verifyAccessToken(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        role: true,
        emailVerified: true,
        phoneVerified: true,
        isActive: true,
        isDeleted: true,
      },
    });

    if (!user || user.isDeleted || !user.isActive) {
      throw new UnauthorizedError('Account is inactive or unavailable');
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

/** Attach req.user if a valid Bearer token is present; otherwise continue anonymously. */
export async function optionalAuthenticate(
  req: Request,
  _res: Response,
  next: NextFunction
) {
  const token = extractBearerToken(req);
  if (!token) {
    next();
    return;
  }

  try {
    const payload = verifyAccessToken(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        role: true,
        emailVerified: true,
        phoneVerified: true,
        isActive: true,
        isDeleted: true,
      },
    });
    if (user && !user.isDeleted && user.isActive) {
      req.user = user;
    }
  } catch {
    // Ignore invalid optional tokens on public endpoints
  }
  next();
}

/** Enforce role-based access control (RBAC). */
export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      next(new UnauthorizedError());
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      next(new ForbiddenError('Insufficient role permissions'));
      return;
    }
    next();
  };
}

/** Require at least email or phone verification for sensitive member actions. */
export function requireVerifiedContact(
  req: Request,
  _res: Response,
  next: NextFunction
) {
  if (!req.user) {
    next(new UnauthorizedError());
    return;
  }
  if (!req.user.emailVerified && !req.user.phoneVerified) {
    next(
      new ForbiddenError(
        'Please verify your email or mobile number to perform this action'
      )
    );
    return;
  }
  next();
}
