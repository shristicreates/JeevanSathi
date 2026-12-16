import { z } from 'zod';
import {
  Gender,
  MaritalStatus,
  OtpPurpose,
  ProfileCreatedBy,
} from '@prisma/client';
import { calculateAge } from '../../utils/privacy';

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must not exceed 72 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

export const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please provide a valid email'),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{7,15}$/, 'Please provide a valid phone number')
    .optional(),
  password: passwordSchema,
  createdBy: z.nativeEnum(ProfileCreatedBy).default(ProfileCreatedBy.self),
  fullName: z.string().trim().min(2, 'Full name is required').max(100),
  gender: z.nativeEnum(Gender),
  dob: z.coerce.date().refine((date) => calculateAge(date) >= 18, {
    message: 'You must be at least 18 years old to register',
  }),
  maritalStatus: z.nativeEnum(MaritalStatus).default(MaritalStatus.never_married),
  religion: z.string().trim().min(2).max(60),
  community: z.string().trim().max(80).optional(),
  heightCm: z.coerce.number().int().min(120).max(230).optional(),
  motherTongue: z.string().trim().max(60).optional(),
  country: z.string().trim().min(2).max(80),
  state: z.string().trim().max(80).optional(),
  city: z.string().trim().max(80).optional(),
  aboutMe: z.string().trim().max(2000).optional(),
  highestEducation: z.string().trim().max(120).optional(),
  collegeUniversity: z.string().trim().max(150).optional(),
  occupation: z.string().trim().max(120).optional(),
  annualIncome: z.string().trim().max(80).optional(),
});

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(3, 'Email or phone number is required'),
  password: z.string().min(1, 'Password is required'),
});

export const sendOtpSchema = z.object({
  target: z.string().trim().min(3, 'Email or phone is required'),
  purpose: z.nativeEnum(OtpPurpose),
});

export const verifyOtpSchema = z.object({
  target: z.string().trim().min(3),
  purpose: z.nativeEnum(OtpPurpose),
  code: z
    .string()
    .trim()
    .regex(/^[0-9]{6}$/, 'OTP must be a 6-digit numeric code'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please provide a valid email'),
});

export const resetPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  code: z
    .string()
    .trim()
    .regex(/^[0-9]{6}$/, 'OTP must be a 6-digit numeric code'),
  newPassword: passwordSchema,
});
