import { Router, Request, Response, NextFunction } from 'express';
import { PhotoVisibility } from '@prisma/client';
import { authenticate, optionalAuthenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { BadRequestError } from '../../utils/errors';
import { imageUploadMiddleware } from '../../utils/upload';
import * as profilesService from './profiles.service';
import {
  photoMetadataSchema,
  searchProfilesSchema,
  updatePreferencesSchema,
  updatePrivacySchema,
  updateProfileSchema,
} from './profiles.schema';

const router = Router();

router.get(
  '/search',
  optionalAuthenticate,
  validate(searchProfilesSchema, 'query'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await profilesService.searchProfiles(
        req.query as never,
        req.user?.id,
        req.user?.role
      );
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/matches',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const items = await profilesService.getRecommendedMatches(req.user!.id);
      res.status(200).json({ success: true, data: items });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/dashboard/overview',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await profilesService.getDashboardOverview(req.user!.id);
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/me',
  authenticate,
  validate(updateProfileSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const updated = await profilesService.updateMyProfile(
        req.user!.id,
        req.body
      );
      res.status(200).json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/me/preferences',
  authenticate,
  validate(updatePreferencesSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const updated = await profilesService.updateMyPartnerPreferences(
        req.user!.id,
        req.body
      );
      res.status(200).json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/me/privacy',
  authenticate,
  validate(updatePrivacySchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const updated = await profilesService.updateMyPrivacySettings(
        req.user!.id,
        req.body
      );
      res.status(200).json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/me/photos',
  authenticate,
  imageUploadMiddleware.single('photo'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.file) {
        throw new BadRequestError('Photo file is required');
      }
      const parsed = photoMetadataSchema.parse(req.body);
      const photo = await profilesService.addMyProfilePhoto(
        req.user!.id,
        req.file,
        parsed.visibility ?? PhotoVisibility.everyone,
        parsed.isPrimary ?? false
      );
      res.status(201).json({ success: true, data: photo });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/me/photos/:photoId',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await profilesService.deleteMyProfilePhoto(
        req.user!.id,
        String(req.params.photoId)
      );
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/me/verification',
  authenticate,
  imageUploadMiddleware.single('document'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.file) {
        throw new BadRequestError('Identity document image is required');
      }
      const docType = String(req.body.documentType || 'national_id');
      const verification = await profilesService.submitVerificationDocument(
        req.user!.id,
        docType,
        req.file
      );
      res.status(201).json({
        success: true,
        message: 'Verification submitted for moderation review',
        data: verification,
      });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/me/account',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await profilesService.deleteMyAccount(req.user!.id);
      res.status(200).json({
        success: true,
        message: 'Your account has been scheduled for deletion and deactivated',
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  '/:id',
  optionalAuthenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const detail = await profilesService.getProfileDetail(
        String(req.params.id),
        req.user?.id,
        req.user?.role
      );
      res.status(200).json({ success: true, data: detail });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
