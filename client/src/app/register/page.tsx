'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  Heart,
  Lock,
  ShieldCheck,
  Upload,
  UserCheck,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/components/providers/AuthProvider';
import { apiRequest } from '@/lib/api';

const STEPS = [
  { id: 1, title: 'Basic Info', subtitle: 'Account & identity' },
  { id: 2, title: 'Personal', subtitle: 'Background & bio' },
  { id: 3, title: 'Education & Career', subtitle: 'Qualifications' },
  { id: 4, title: 'Family Details', subtitle: 'Family values' },
  { id: 5, title: 'Preferences', subtitle: 'Partner criteria' },
  { id: 6, title: 'Profile Photo', subtitle: 'Photo & privacy' },
];

interface RegistrationForm {
  // Account + Step 1
  email: string;
  phone: string;
  password: string;
  fullName: string;
  createdBy: string;
  gender: 'male' | 'female';
  dob: string;
  maritalStatus: string;
  religion: string;
  community: string;
  // Step 2
  heightCm: string;
  motherTongue: string;
  country: string;
  city: string;
  aboutMe: string;
  // Step 3
  highestEducation: string;
  collegeUniversity: string;
  occupation: string;
  annualIncome: string;
  // Step 4
  fatherOccupation: string;
  motherOccupation: string;
  familyType: string;
  familyValues: string;
  siblingsCount: string;
  // Step 5
  prefAgeMin: string;
  prefAgeMax: string;
  prefHeightMin: string;
  prefHeightMax: string;
  prefLocation: string;
  prefEducation: string;
  prefOccupation: string;
  otherPreferences: string;
  // Step 6
  photoVisibility: 'everyone' | 'matches_only' | 'on_request';
}

const INITIAL_FORM: RegistrationForm = {
  email: '',
  phone: '',
  password: '',
  fullName: '',
  createdBy: 'self',
  gender: 'female',
  dob: '',
  maritalStatus: 'never_married',
  religion: 'Hindu',
  community: '',
  heightCm: '165',
  motherTongue: 'Nepali',
  country: 'Nepal',
  city: '',
  aboutMe: '',
  highestEducation: '',
  collegeUniversity: '',
  occupation: '',
  annualIncome: '',
  fatherOccupation: '',
  motherOccupation: '',
  familyType: 'Nuclear',
  familyValues: 'Moderate',
  siblingsCount: '1',
  prefAgeMin: '24',
  prefAgeMax: '34',
  prefHeightMin: '160',
  prefHeightMax: '188',
  prefLocation: '',
  prefEducation: '',
  prefOccupation: '',
  otherPreferences: '',
  photoVisibility: 'everyone',
};

export default function RegisterPage() {
  const { toast } = useToast();
  const { setSession } = useAuth();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<RegistrationForm>(INITIAL_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState<{
    profileCode: string;
    fullName: string;
    email: string;
    devOtp?: string;
    offlineDemo?: boolean;
  } | null>(null);

  const update = <K extends keyof RegistrationForm>(
    key: K,
    value: RegistrationForm[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const validateStep = (targetStep: number): boolean => {
    const nextErrors: Record<string, string> = {};

    if (targetStep === 1) {
      if (!form.fullName.trim() || form.fullName.trim().length < 2) {
        nextErrors.fullName = 'Please enter full name (at least 2 characters)';
      }
      if (!form.email.includes('@')) {
        nextErrors.email = 'Please enter a valid email address';
      }
      if (
        form.password.length < 8 ||
        !/[A-Z]/.test(form.password) ||
        !/[a-z]/.test(form.password) ||
        !/[0-9]/.test(form.password)
      ) {
        nextErrors.password =
          'Use at least 8 characters with uppercase, lowercase, and a number';
      }
      if (!form.dob) {
        nextErrors.dob = 'Date of birth is required';
      } else {
        const dobDate = new Date(form.dob);
        const ageDiff = Date.now() - dobDate.getTime();
        const ageYears = ageDiff / (1000 * 60 * 60 * 24 * 365.25);
        if (ageYears < 18) {
          nextErrors.dob = 'Members must be at least 18 years old';
        }
      }
      if (!form.religion.trim()) {
        nextErrors.religion = 'Religion is required';
      }
    } else if (targetStep === 2) {
      if (!form.country.trim()) nextErrors.country = 'Country is required';
      if (!form.city.trim()) nextErrors.city = 'City is required';
      if (!form.motherTongue.trim()) {
        nextErrors.motherTongue = 'Mother tongue is required';
      }
    } else if (targetStep === 3) {
      if (!form.highestEducation.trim()) {
        nextErrors.highestEducation = 'Highest education is required';
      }
      if (!form.occupation.trim()) {
        nextErrors.occupation = 'Occupation is required';
      }
    } else if (targetStep === 5) {
      const min = Number(form.prefAgeMin);
      const max = Number(form.prefAgeMax);
      if (min < 18 || max < min) {
        nextErrors.prefAgeMax = 'Preferred max age must be >= min age (18+)';
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep((s) => Math.min(6, s + 1));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleBack = () => {
    setStep((s) => Math.max(1, s - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast({
        variant: 'error',
        title: 'Invalid image format',
        description: 'Please upload a JPEG, PNG, or WebP photo.',
      });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast({
        variant: 'error',
        title: 'File too large',
        description: 'Maximum photo size is 5 MB.',
      });
      return;
    }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep(6)) return;
    setSubmitting(true);

    try {
      const regRes = await apiRequest<{
        success: boolean;
        data: {
          user: { email: string; profileCode?: string };
          accessToken: string;
          devEmailOtp?: string;
        };
      }>('/auth/register', {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({
          email: form.email,
          phone: form.phone || undefined,
          password: form.password,
          createdBy: form.createdBy,
          fullName: form.fullName,
          gender: form.gender,
          dob: form.dob,
          maritalStatus: form.maritalStatus,
          religion: form.religion,
          community: form.community || undefined,
          heightCm: form.heightCm ? Number(form.heightCm) : undefined,
          motherTongue: form.motherTongue || undefined,
          country: form.country,
          city: form.city || undefined,
          aboutMe: form.aboutMe || undefined,
          highestEducation: form.highestEducation || undefined,
          collegeUniversity: form.collegeUniversity || undefined,
          occupation: form.occupation || undefined,
          annualIncome: form.annualIncome || undefined,
        }),
      });

      await setSession(regRes.data.accessToken);

      // Update Step 4 (Family), Step 5 (Preferences), and Step 6 (Privacy + Photo)
      await Promise.allSettled([
        apiRequest('/profiles/me', {
          method: 'PATCH',
          body: JSON.stringify({
            fatherOccupation: form.fatherOccupation || null,
            motherOccupation: form.motherOccupation || null,
            familyType: form.familyType || null,
            familyValues: form.familyValues || null,
            siblingsCount: form.siblingsCount ? Number(form.siblingsCount) : null,
          }),
        }),
        apiRequest('/profiles/me/preferences', {
          method: 'PATCH',
          body: JSON.stringify({
            ageMin: Number(form.prefAgeMin) || 21,
            ageMax: Number(form.prefAgeMax) || 35,
            heightMinCm: Number(form.prefHeightMin) || null,
            heightMaxCm: Number(form.prefHeightMax) || null,
            preferredLocations: form.prefLocation
              ? form.prefLocation.split(',').map((s) => s.trim())
              : [],
            preferredEducation: form.prefEducation
              ? form.prefEducation.split(',').map((s) => s.trim())
              : [],
            preferredOccupation: form.prefOccupation
              ? form.prefOccupation.split(',').map((s) => s.trim())
              : [],
            otherPreferences: form.otherPreferences || null,
          }),
        }),
        apiRequest('/profiles/me/privacy', {
          method: 'PATCH',
          body: JSON.stringify({
            photoVisibility: form.photoVisibility,
          }),
        }),
      ]);

      if (photoFile) {
        const fd = new FormData();
        fd.append('photo', photoFile);
        fd.append('visibility', form.photoVisibility);
        fd.append('isPrimary', 'true');
        const apiBase =
          process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
        await fetch(`${apiBase}/profiles/me/photos`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${regRes.data.accessToken}` },
          body: fd,
        }).catch(() => {});
      }

      setCompleted({
        profileCode: regRes.data.user.profileCode || 'SM-100999',
        fullName: form.fullName,
        email: form.email,
        devOtp: regRes.data.devEmailOtp,
      });

      toast({
        variant: 'success',
        title: 'Welcome to SoulMate!',
        description: 'Your matrimonial profile has been created.',
      });
    } catch (err) {
      // Allow graceful local preview confirmation if backend DB is offline
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('fetch') || !msg) {
        setCompleted({
          profileCode: 'SM-PREVIEW',
          fullName: form.fullName,
          email: form.email,
          offlineDemo: true,
        });
        toast({
          variant: 'info',
          title: 'Preview Mode',
          description:
            'Backend database is offline; displaying registration completion preview.',
        });
      } else {
        toast({
          variant: 'error',
          title: 'Registration failed',
          description: msg,
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-warm-white">
      <Navbar />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6">
        {completed ? (
          <div className="rounded-3xl border border-border-soft bg-white p-8 text-center shadow-luxury sm:p-12">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <h1 className="mt-5 font-heading text-3xl font-bold text-charcoal sm:text-4xl">
              Profile Created Successfully
            </h1>
            <p className="mx-auto mt-3 max-w-lg text-sm text-muted">
              Welcome, <strong className="text-charcoal">{completed.fullName}</strong>.
              Your SoulMate Profile ID is{' '}
              <span className="font-semibold text-burgundy">
                {completed.profileCode}
              </span>
              .
            </p>
            {completed.devOtp && (
              <div className="mx-auto mt-5 max-w-md rounded-2xl border border-champagne/40 bg-champagne-soft p-4 text-xs text-[#6B4F16]">
                Development Verification OTP for <strong>{completed.email}</strong>:{' '}
                <span className="font-mono text-sm font-bold">
                  {completed.devOtp}
                </span>
              </div>
            )}
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href={`/verify-otp?target=${encodeURIComponent(completed.email)}&purpose=email_verify`}>
                <Button variant="primary" size="lg">
                  <ShieldCheck className="h-4 w-4" />
                  Verify Email Address
                </Button>
              </Link>
              <Link href="/dashboard">
                <Button variant="outline" size="lg">
                  Go to My Dashboard
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-soft px-3.5 py-1 text-xs font-medium text-burgundy">
                <Heart className="h-3.5 w-3.5 fill-burgundy" />
                Guided 6-Step Profile Creation
              </span>
              <h1 className="mt-3 font-heading text-3xl font-bold text-charcoal sm:text-4xl">
                Create Your SoulMate Profile
              </h1>
              <p className="mt-2 text-sm text-muted">
                Step {step} of {STEPS.length}: {STEPS[step - 1].title} —{' '}
                {STEPS[step - 1].subtitle}
              </p>
            </div>

            {/* Stepper Progress Bar */}
            <nav aria-label="Registration steps" className="rounded-2xl border border-border-soft bg-white p-4 shadow-card">
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {STEPS.map((item) => {
                  const isCurrent = item.id === step;
                  const isDone = item.id < step;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        if (item.id < step) setStep(item.id);
                      }}
                      className={`flex flex-col items-center rounded-xl p-2 text-center transition ${
                        isCurrent
                          ? 'bg-burgundy text-white shadow-sm'
                          : isDone
                            ? 'bg-rose-soft/70 text-burgundy cursor-pointer'
                            : 'bg-warm-white text-muted'
                      }`}
                    >
                      <span className="text-[11px] font-bold">
                        {isDone ? '✓' : `0${item.id}`}
                      </span>
                      <span className="mt-0.5 line-clamp-1 text-[11px] font-medium">
                        {item.title}
                      </span>
                    </button>
                  );
                })}
              </div>
            </nav>

            {/* Step Form Card */}
            <form
              onSubmit={handleComplete}
              className="rounded-3xl border border-border-soft bg-white p-6 shadow-luxury sm:p-10"
            >
              {step === 1 && (
                <div className="space-y-5">
                  <h2 className="font-heading text-2xl font-semibold text-charcoal">
                    Step 1: Basic Information
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Select
                      label="Profile Created By"
                      value={form.createdBy}
                      onChange={(e) => update('createdBy', e.target.value)}
                      options={[
                        { label: 'Self', value: 'self' },
                        { label: 'Parent', value: 'parent' },
                        { label: 'Sibling', value: 'sibling' },
                        { label: 'Relative', value: 'relative' },
                        { label: 'Friend', value: 'friend' },
                      ]}
                    />
                    <Select
                      label="Gender"
                      required
                      value={form.gender}
                      onChange={(e) =>
                        update('gender', e.target.value as 'male' | 'female')
                      }
                      options={[
                        { label: 'Female (Bride)', value: 'female' },
                        { label: 'Male (Groom)', value: 'male' },
                      ]}
                    />
                    <Input
                      label="Full Name"
                      required
                      value={form.fullName}
                      error={errors.fullName}
                      onChange={(e) => update('fullName', e.target.value)}
                      placeholder="Enter full name"
                    />
                    <Input
                      label="Date of Birth"
                      type="date"
                      required
                      value={form.dob}
                      error={errors.dob}
                      onChange={(e) => update('dob', e.target.value)}
                    />
                    <Select
                      label="Marital Status"
                      value={form.maritalStatus}
                      onChange={(e) => update('maritalStatus', e.target.value)}
                      options={[
                        { label: 'Never Married', value: 'never_married' },
                        { label: 'Divorced', value: 'divorced' },
                        { label: 'Widowed', value: 'widowed' },
                        { label: 'Awaiting Divorce', value: 'awaiting_divorce' },
                      ]}
                    />
                    <Select
                      label="Religion"
                      required
                      value={form.religion}
                      error={errors.religion}
                      onChange={(e) => update('religion', e.target.value)}
                      options={[
                        { label: 'Hindu', value: 'Hindu' },
                        { label: 'Buddhist', value: 'Buddhist' },
                        { label: 'Muslim', value: 'Muslim' },
                        { label: 'Christian', value: 'Christian' },
                        { label: 'Sikh', value: 'Sikh' },
                        { label: 'Jain', value: 'Jain' },
                        { label: 'Other', value: 'Other' },
                      ]}
                    />
                    <Input
                      label="Community"
                      value={form.community}
                      onChange={(e) => update('community', e.target.value)}
                      placeholder="e.g. Brahmin, Newar, Khatri"
                    />
                    <Input
                      label="Mobile Number (Optional)"
                      value={form.phone}
                      onChange={(e) => update('phone', e.target.value)}
                      placeholder="+9779800000000"
                    />
                    <Input
                      label="Email Address"
                      type="email"
                      required
                      value={form.email}
                      error={errors.email}
                      onChange={(e) => update('email', e.target.value)}
                      placeholder="you@example.com"
                    />
                    <Input
                      label="Password"
                      type="password"
                      required
                      value={form.password}
                      error={errors.password}
                      onChange={(e) => update('password', e.target.value)}
                      hint="Min 8 chars with uppercase, lowercase, and a number"
                    />
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-5">
                  <h2 className="font-heading text-2xl font-semibold text-charcoal">
                    Step 2: Personal Information
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                      label="Height (in cm)"
                      type="number"
                      min={120}
                      max={230}
                      value={form.heightCm}
                      onChange={(e) => update('heightCm', e.target.value)}
                    />
                    <Input
                      label="Mother Tongue"
                      required
                      value={form.motherTongue}
                      error={errors.motherTongue}
                      onChange={(e) => update('motherTongue', e.target.value)}
                      placeholder="e.g. Nepali, Hindi, Newari"
                    />
                    <Input
                      label="Country"
                      required
                      value={form.country}
                      error={errors.country}
                      onChange={(e) => update('country', e.target.value)}
                      placeholder="e.g. Nepal, India"
                    />
                    <Input
                      label="City"
                      required
                      value={form.city}
                      error={errors.city}
                      onChange={(e) => update('city', e.target.value)}
                      placeholder="e.g. Kathmandu, Mumbai"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label
                      htmlFor="aboutMe"
                      className="block text-xs font-medium text-charcoal/90"
                    >
                      About Yourself
                    </label>
                    <textarea
                      id="aboutMe"
                      rows={4}
                      value={form.aboutMe}
                      onChange={(e) => update('aboutMe', e.target.value)}
                      placeholder="Share your personality, interests, and what matters most in a life partner..."
                      className="w-full rounded-xl border border-border-soft bg-white px-3.5 py-2.5 text-sm text-charcoal focus:border-burgundy focus:outline-none focus:ring-2 focus:ring-burgundy/15"
                    />
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-5">
                  <h2 className="font-heading text-2xl font-semibold text-charcoal">
                    Step 3: Education & Career
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                      label="Highest Education"
                      required
                      value={form.highestEducation}
                      error={errors.highestEducation}
                      onChange={(e) =>
                        update('highestEducation', e.target.value)
                      }
                      placeholder="e.g. MBA, MSc, MD"
                    />
                    <Input
                      label="College / University"
                      value={form.collegeUniversity}
                      onChange={(e) =>
                        update('collegeUniversity', e.target.value)
                      }
                      placeholder="e.g. Tribhuvan University"
                    />
                    <Input
                      label="Occupation"
                      required
                      value={form.occupation}
                      error={errors.occupation}
                      onChange={(e) => update('occupation', e.target.value)}
                      placeholder="e.g. Software Engineer, Doctor"
                    />
                    <Input
                      label="Annual Income"
                      value={form.annualIncome}
                      onChange={(e) => update('annualIncome', e.target.value)}
                      placeholder="e.g. NPR 18L - 25L"
                    />
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-5">
                  <h2 className="font-heading text-2xl font-semibold text-charcoal">
                    Step 4: Family Details
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                      label="Father's Occupation"
                      value={form.fatherOccupation}
                      onChange={(e) =>
                        update('fatherOccupation', e.target.value)
                      }
                      placeholder="e.g. Civil Engineer"
                    />
                    <Input
                      label="Mother's Occupation"
                      value={form.motherOccupation}
                      onChange={(e) =>
                        update('motherOccupation', e.target.value)
                      }
                      placeholder="e.g. Educator, Homemaker"
                    />
                    <Select
                      label="Family Type"
                      value={form.familyType}
                      onChange={(e) => update('familyType', e.target.value)}
                      options={[
                        { label: 'Nuclear', value: 'Nuclear' },
                        { label: 'Joint', value: 'Joint' },
                        { label: 'Extended', value: 'Extended' },
                      ]}
                    />
                    <Select
                      label="Family Values"
                      value={form.familyValues}
                      onChange={(e) => update('familyValues', e.target.value)}
                      options={[
                        { label: 'Traditional', value: 'Traditional' },
                        { label: 'Moderate', value: 'Moderate' },
                        { label: 'Liberal', value: 'Liberal' },
                      ]}
                    />
                    <Input
                      label="Number of Siblings"
                      type="number"
                      min={0}
                      max={15}
                      value={form.siblingsCount}
                      onChange={(e) => update('siblingsCount', e.target.value)}
                    />
                  </div>
                </div>
              )}

              {step === 5 && (
                <div className="space-y-5">
                  <h2 className="font-heading text-2xl font-semibold text-charcoal">
                    Step 5: Partner Preferences
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                      label="Preferred Age From"
                      type="number"
                      min={18}
                      max={75}
                      value={form.prefAgeMin}
                      onChange={(e) => update('prefAgeMin', e.target.value)}
                    />
                    <Input
                      label="Preferred Age To"
                      type="number"
                      min={18}
                      max={80}
                      value={form.prefAgeMax}
                      error={errors.prefAgeMax}
                      onChange={(e) => update('prefAgeMax', e.target.value)}
                    />
                    <Input
                      label="Preferred Height Min (cm)"
                      type="number"
                      min={120}
                      max={220}
                      value={form.prefHeightMin}
                      onChange={(e) => update('prefHeightMin', e.target.value)}
                    />
                    <Input
                      label="Preferred Height Max (cm)"
                      type="number"
                      min={120}
                      max={230}
                      value={form.prefHeightMax}
                      onChange={(e) => update('prefHeightMax', e.target.value)}
                    />
                    <Input
                      label="Preferred Location(s)"
                      value={form.prefLocation}
                      onChange={(e) => update('prefLocation', e.target.value)}
                      placeholder="Kathmandu, Pokhara, Mumbai"
                    />
                    <Input
                      label="Education Preference"
                      value={form.prefEducation}
                      onChange={(e) => update('prefEducation', e.target.value)}
                      placeholder="Bachelors, Masters, MD"
                    />
                    <Input
                      label="Occupation Preference"
                      value={form.prefOccupation}
                      onChange={(e) => update('prefOccupation', e.target.value)}
                      placeholder="Engineer, Doctor, Architect"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label
                      htmlFor="otherPreferences"
                      className="block text-xs font-medium text-charcoal/90"
                    >
                      Other Preferences
                    </label>
                    <textarea
                      id="otherPreferences"
                      rows={3}
                      value={form.otherPreferences}
                      onChange={(e) =>
                        update('otherPreferences', e.target.value)
                      }
                      placeholder="Any lifestyle, family, or personal expectations..."
                      className="w-full rounded-xl border border-border-soft bg-white px-3.5 py-2.5 text-sm text-charcoal focus:border-burgundy focus:outline-none focus:ring-2 focus:ring-burgundy/15"
                    />
                  </div>
                </div>
              )}

              {step === 6 && (
                <div className="space-y-6">
                  <h2 className="font-heading text-2xl font-semibold text-charcoal">
                    Step 6: Profile Photo & Privacy
                  </h2>

                  <div className="grid gap-6 sm:grid-cols-2">
                    <label className="flex cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed border-rose-pink/60 bg-warm-white p-8 text-center transition hover:border-burgundy">
                      <Upload className="h-8 w-8 text-burgundy" />
                      <span className="mt-3 text-sm font-semibold text-charcoal">
                        Upload Profile Photo
                      </span>
                      <span className="mt-1 text-xs text-muted">
                        JPEG, PNG, or WebP (max 5 MB)
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handlePhotoChange}
                        className="sr-only"
                      />
                    </label>

                    <div className="flex flex-col items-center justify-center rounded-3xl border border-border-soft bg-warm-white/60 p-6">
                      {photoPreview ? (
                        <img
                          src={photoPreview}
                          alt="Profile photo preview"
                          className="h-44 w-44 rounded-2xl object-cover shadow-md"
                        />
                      ) : (
                        <div className="flex h-44 w-44 flex-col items-center justify-center rounded-2xl bg-rose-soft/40 text-xs text-muted">
                          <Eye className="mb-2 h-6 w-6 text-burgundy/60" />
                          <span>Photo preview appears here</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-border-soft bg-warm-white/70 p-5">
                    <div className="flex items-center gap-2 text-sm font-semibold text-charcoal">
                      <Lock className="h-4 w-4 text-burgundy" />
                      <span>Photo Privacy Settings</span>
                    </div>
                    <div className="mt-3 grid gap-3 sm:grid-cols-3">
                      {[
                        {
                          value: 'everyone',
                          label: 'Visible to Members',
                          desc: 'Shown on browse & profile cards',
                        },
                        {
                          value: 'matches_only',
                          label: 'Accepted Matches Only',
                          desc: 'Blurred until you accept an interest',
                        },
                        {
                          value: 'on_request',
                          label: 'On Request Only',
                          desc: 'Protected behind explicit request',
                        },
                      ].map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() =>
                            update(
                              'photoVisibility',
                              opt.value as RegistrationForm['photoVisibility']
                            )
                          }
                          className={`rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                            form.photoVisibility === opt.value
                              ? 'border-burgundy bg-rose-soft/50'
                              : 'border-border-soft bg-white hover:border-rose-pink'
                          }`}
                        >
                          <p className="text-xs font-semibold text-charcoal">
                            {opt.label}
                          </p>
                          <p className="mt-1 text-[11px] text-muted">
                            {opt.desc}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Navigation Footer */}
              <div className="mt-8 flex items-center justify-between border-t border-border-soft pt-6">
                {step > 1 ? (
                  <Button type="button" variant="outline" onClick={handleBack}>
                    <ArrowLeft className="h-4 w-4" />
                    Previous
                  </Button>
                ) : (
                  <p className="text-xs text-muted">
                    Already registered?{' '}
                    <Link
                      href="/login"
                      className="font-semibold text-burgundy hover:underline"
                    >
                      Sign in
                    </Link>
                  </p>
                )}

                {step < 6 ? (
                  <Button type="button" variant="primary" onClick={handleNext}>
                    Continue
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    loading={submitting}
                  >
                    <UserCheck className="h-4 w-4" />
                    Complete Registration
                  </Button>
                )}
              </div>
            </form>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
