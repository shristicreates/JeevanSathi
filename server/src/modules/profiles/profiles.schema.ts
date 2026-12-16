import { z } from 'zod';
import {
  AllowMessagesFrom,
  ContactVisibility,
  Gender,
  MaritalStatus,
  PhotoVisibility,
  ProfileCreatedBy,
  ProfileVisibility,
} from '@prisma/client';

export const searchProfilesSchema = z.object({
  gender: z.nativeEnum(Gender).optional(),
  ageMin: z.coerce.number().int().min(18).max(80).optional(),
  ageMax: z.coerce.number().int().min(18).max(85).optional(),
  heightMin: z.coerce.number().int().min(120).max(230).optional(),
  heightMax: z.coerce.number().int().min(120).max(230).optional(),
  religion: z.string().trim().optional(),
  community: z.string().trim().optional(),
  motherTongue: z.string().trim().optional(),
  education: z.string().trim().optional(),
  occupation: z.string().trim().optional(),
  incomeMin: z.coerce.number().int().nonnegative().optional(),
  country: z.string().trim().optional(),
  city: z.string().trim().optional(),
  maritalStatus: z.nativeEnum(MaritalStatus).optional(),
  createdBy: z.nativeEnum(ProfileCreatedBy).optional(),
  verifiedOnly: z.coerce.boolean().optional(),
  sort: z.enum(['newest', 'active', 'views']).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(24).default(12),
});

export const updateProfileSchema = z.object({
  createdBy: z.nativeEnum(ProfileCreatedBy).optional(),
  fullName: z.string().trim().min(2).max(100).optional(),
  maritalStatus: z.nativeEnum(MaritalStatus).optional(),
  religion: z.string().trim().min(2).max(60).optional(),
  community: z.string().trim().max(80).nullable().optional(),
  subCommunity: z.string().trim().max(80).nullable().optional(),
  heightCm: z.coerce.number().int().min(120).max(230).nullable().optional(),
  motherTongue: z.string().trim().max(60).nullable().optional(),
  country: z.string().trim().min(2).max(80).optional(),
  state: z.string().trim().max(80).nullable().optional(),
  city: z.string().trim().max(80).nullable().optional(),
  aboutMe: z.string().trim().max(2000).nullable().optional(),
  highestEducation: z.string().trim().max(120).nullable().optional(),
  collegeUniversity: z.string().trim().max(150).nullable().optional(),
  occupation: z.string().trim().max(120).nullable().optional(),
  companyName: z.string().trim().max(120).nullable().optional(),
  annualIncome: z.string().trim().max(80).nullable().optional(),
  annualIncomeMin: z.coerce.number().int().nonnegative().nullable().optional(),
  fatherOccupation: z.string().trim().max(120).nullable().optional(),
  motherOccupation: z.string().trim().max(120).nullable().optional(),
  familyType: z.string().trim().max(60).nullable().optional(),
  familyValues: z.string().trim().max(60).nullable().optional(),
  siblingsCount: z.coerce.number().int().min(0).max(15).nullable().optional(),
  familyLocation: z.string().trim().max(120).nullable().optional(),
  diet: z.string().trim().max(60).nullable().optional(),
  smoking: z.string().trim().max(40).nullable().optional(),
  drinking: z.string().trim().max(40).nullable().optional(),
  hobbies: z.array(z.string().trim().max(40)).max(15).optional(),
});

export const updatePreferencesSchema = z.object({
  ageMin: z.coerce.number().int().min(18).max(80).nullable().optional(),
  ageMax: z.coerce.number().int().min(18).max(85).nullable().optional(),
  heightMinCm: z.coerce.number().int().min(120).max(230).nullable().optional(),
  heightMaxCm: z.coerce.number().int().min(120).max(230).nullable().optional(),
  religions: z.array(z.string().trim()).max(10).optional(),
  communities: z.array(z.string().trim()).max(15).optional(),
  motherTongues: z.array(z.string().trim()).max(10).optional(),
  preferredLocations: z.array(z.string().trim()).max(15).optional(),
  preferredEducation: z.array(z.string().trim()).max(10).optional(),
  preferredOccupation: z.array(z.string().trim()).max(10).optional(),
  maritalStatuses: z.array(z.string().trim()).max(6).optional(),
  otherPreferences: z.string().trim().max(1000).nullable().optional(),
});

export const updatePrivacySchema = z.object({
  profileVisibility: z.nativeEnum(ProfileVisibility).optional(),
  photoVisibility: z.nativeEnum(PhotoVisibility).optional(),
  contactVisibility: z.nativeEnum(ContactVisibility).optional(),
  allowMessagesFrom: z.nativeEnum(AllowMessagesFrom).optional(),
  showLastActive: z.boolean().optional(),
  showIncome: z.boolean().optional(),
});

export const photoMetadataSchema = z.object({
  visibility: z.nativeEnum(PhotoVisibility).optional(),
  isPrimary: z.coerce.boolean().optional(),
});
