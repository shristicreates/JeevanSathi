import { Request, Response, NextFunction } from 'express';
import { OtpPurpose } from '@prisma/client';
import { env } from '../../config/env';
import { UnauthorizedError } from '../../utils/errors';
import * as authService from './auth.service';

const REFRESH_COOKIE_NAME = 'soulmate_refresh_token';

function setRefreshCookie(res: Response, token: string, expiresAt: Date) {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    expires: expiresAt,
    path: '/api/auth',
  });
}

function clearRefreshCookie(res: Response) {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api/auth',
  });
}

export async function register(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await authService.registerUser(req.body, {
      userAgent: req.get('user-agent'),
      ipAddress: req.ip,
    });
    setRefreshCookie(res, result.refreshToken, result.refreshExpiresAt);

    res.status(201).json({
      success: true,
      message: 'Account created successfully. Please verify your email.',
      data: {
        user: result.user,
        accessToken: result.accessToken,
        ...(result.devEmailOtp ? { devEmailOtp: result.devEmailOtp } : {}),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await authService.loginUser(
      req.body.identifier,
      req.body.password,
      {
        userAgent: req.get('user-agent'),
        ipAddress: req.ip,
      }
    );
    setRefreshCookie(res, result.refreshToken, result.refreshExpiresAt);

    res.status(200).json({
      success: true,
      message: 'Logged in successfully',
      data: {
        user: result.user,
        accessToken: result.accessToken,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function refresh(req: Request, res: Response, next: NextFunction) {
  try {
    const token =
      req.cookies?.[REFRESH_COOKIE_NAME] || req.body?.refreshToken;
    if (!token || typeof token !== 'string') {
      throw new UnauthorizedError('Refresh token is missing');
    }

    const result = await authService.rotateRefreshToken(token, {
      userAgent: req.get('user-agent'),
      ipAddress: req.ip,
    });
    setRefreshCookie(res, result.refreshToken, result.refreshExpiresAt);

    res.status(200).json({
      success: true,
      data: {
        accessToken: result.accessToken,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function logout(req: Request, res: Response, next: NextFunction) {
  try {
    const token = req.cookies?.[REFRESH_COOKIE_NAME];
    if (token && typeof token === 'string') {
      await authService.revokeRefreshToken(token);
    }
    clearRefreshCookie(res);

    res.status(200).json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (err) {
    next(err);
  }
}

export async function sendOtp(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await authService.sendOtp(req.body.target, req.body.purpose);
    res.status(200).json({
      success: true,
      message: 'Verification code sent if the account is eligible',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function verifyOtp(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await authService.verifyOtp(
      req.body.target,
      req.body.purpose,
      req.body.code
    );
    res.status(200).json({
      success: true,
      message: 'Verification completed successfully',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function forgotPassword(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await authService.sendOtp(
      req.body.email,
      OtpPurpose.password_reset
    );
    res.status(200).json({
      success: true,
      message: 'If an account matches this email, a reset OTP has been sent.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function resetPassword(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await authService.resetPasswordWithOtp(
      req.body.email,
      req.body.code,
      req.body.newPassword
    );
    clearRefreshCookie(res);

    res.status(200).json({
      success: true,
      message: 'Password has been reset successfully. Please log in again.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function me(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      throw new UnauthorizedError();
    }
    const data = await authService.getCurrentUserContext(req.user.id);
    res.status(200).json({
      success: true,
      data,
    });
  } catch (err) {
    next(err);
  }
}
