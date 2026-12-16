import path from 'path';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env';
import { apiLimiter } from './middleware/rateLimit';
import { errorHandler } from './middleware/errorHandler';
import authRoutes from './modules/auth/auth.routes';
import publicRoutes from './modules/public/public.routes';
import profilesRoutes from './modules/profiles/profiles.routes';
import shortlistsRoutes from './modules/shortlists/shortlists.routes';
import interestsRoutes from './modules/interests/interests.routes';
import messagesRoutes from './modules/messages/messages.routes';
import safetyRoutes from './modules/safety/safety.routes';
import paymentsRoutes from './modules/payments/payments.routes';
import adminRoutes from './modules/admin/admin.routes';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  app.use(
    cors({
      origin: env.CLIENT_URL,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  // Serve local dev uploads safely when Cloudinary isn't configured
  app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

  app.use('/api', apiLimiter);

  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      success: true,
      service: 'soulmate-api',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/public', publicRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/profiles', profilesRoutes);
  app.use('/api/shortlists', shortlistsRoutes);
  app.use('/api/interests', interestsRoutes);
  app.use('/api/messages', messagesRoutes);
  app.use('/api/safety', safetyRoutes);
  app.use('/api/payments', paymentsRoutes);
  app.use('/api/admin', adminRoutes);

  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      code: 'NOT_FOUND',
      message: 'API route not found',
    });
  });

  app.use(errorHandler);

  return app;
}
