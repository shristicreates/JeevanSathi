'use client';

import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/components/providers/AuthProvider';
import { useToast } from '@/components/ui/Toast';
import { apiRequest } from '@/lib/api';

export default function EditProfilePage() {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    religion: 'Hindu',
    community: '',
    motherTongue: '',
    heightCm: '',
    country: '',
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
    diet: 'Vegetarian',
    smoking: 'No',
    drinking: 'No',
    prefAgeMin: '23',
    prefAgeMax: '34',
    prefLocations: '',
    otherPreferences: '',
  });

  useEffect(() => {
    if (!user?.profile) return;
    const p = user.profile;
    const pref = user.partnerPreference;
    setForm({
      fullName: p.fullName || '',
      religion: p.religion || 'Hindu',
      community: p.community || '',
      motherTongue: p.motherTongue || '',
      heightCm: p.heightCm ? String(p.heightCm) : '',
      country: p.country || '',
      city: p.city || '',
      aboutMe: p.aboutMe || '',
      highestEducation: p.highestEducation || '',
      collegeUniversity: p.collegeUniversity || '',
      occupation: p.occupation || '',
      annualIncome: p.annualIncome || '',
      fatherOccupation: p.fatherOccupation || '',
      motherOccupation: p.motherOccupation || '',
      familyType: p.familyType || 'Nuclear',
      familyValues: p.familyValues || 'Moderate',
      siblingsCount: p.siblingsCount != null ? String(p.siblingsCount) : '1',
      diet: p.diet || 'Vegetarian',
      smoking: p.smoking || 'No',
      drinking: p.drinking || 'No',
      prefAgeMin: pref?.ageMin ? String(pref.ageMin) : '23',
      prefAgeMax: pref?.ageMax ? String(pref.ageMax) : '34',
      prefLocations: pref?.preferredLocations?.join(', ') || '',
      otherPreferences: pref?.otherPreferences || '',
    });
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await Promise.all([
        apiRequest('/profiles/me', {
          method: 'PATCH',
          body: JSON.stringify({
            fullName: form.fullName,
            religion: form.religion,
            community: form.community || null,
            motherTongue: form.motherTongue || null,
            heightCm: form.heightCm ? Number(form.heightCm) : null,
            country: form.country,
            city: form.city || null,
            aboutMe: form.aboutMe || null,
            highestEducation: form.highestEducation || null,
            collegeUniversity: form.collegeUniversity || null,
            occupation: form.occupation || null,
            annualIncome: form.annualIncome || null,
            fatherOccupation: form.fatherOccupation || null,
            motherOccupation: form.motherOccupation || null,
            familyType: form.familyType || null,
            familyValues: form.familyValues || null,
            siblingsCount: Number(form.siblingsCount),
            diet: form.diet,
            smoking: form.smoking,
            drinking: form.drinking,
          }),
        }),
        apiRequest('/profiles/me/preferences', {
          method: 'PATCH',
          body: JSON.stringify({
            ageMin: Number(form.prefAgeMin),
            ageMax: Number(form.prefAgeMax),
            preferredLocations: form.prefLocations
              ? form.prefLocations.split(',').map((s) => s.trim())
              : [],
            otherPreferences: form.otherPreferences || null,
          }),
        }),
      ]);
      await refreshUser();
      toast({
        variant: 'success',
        title: 'Profile Updated',
        description: 'Your profile and partner preferences have been saved.',
      });
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Save failed',
        description:
          err instanceof Error ? err.message : 'Sign in to save changes.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardShell
      title="Edit Profile"
      subtitle="Keep your personal, career, family, and preference details up to date."
    >
      <form onSubmit={handleSave} className="space-y-6">
        <div className="rounded-3xl border border-border-soft bg-white p-6 shadow-card">
          <h2 className="font-heading text-xl font-semibold">
            Personal & Background
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Input
              label="Full Name"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            />
            <Input
              label="Religion"
              value={form.religion}
              onChange={(e) => setForm({ ...form, religion: e.target.value })}
            />
            <Input
              label="Community"
              value={form.community}
              onChange={(e) => setForm({ ...form, community: e.target.value })}
            />
            <Input
              label="Mother Tongue"
              value={form.motherTongue}
              onChange={(e) =>
                setForm({ ...form, motherTongue: e.target.value })
              }
            />
            <Input
              label="Height (cm)"
              type="number"
              value={form.heightCm}
              onChange={(e) => setForm({ ...form, heightCm: e.target.value })}
            />
            <Input
              label="Country"
              value={form.country}
              onChange={(e) => setForm({ ...form, country: e.target.value })}
            />
            <Input
              label="City"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
            />
          </div>
          <div className="mt-4">
            <label className="block text-xs font-medium text-charcoal/90">
              About Me
            </label>
            <textarea
              rows={3}
              value={form.aboutMe}
              onChange={(e) => setForm({ ...form, aboutMe: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-border-soft p-3 text-sm"
            />
          </div>
        </div>

        <div className="rounded-3xl border border-border-soft bg-white p-6 shadow-card">
          <h2 className="font-heading text-xl font-semibold">
            Education, Career & Family
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Input
              label="Highest Education"
              value={form.highestEducation}
              onChange={(e) =>
                setForm({ ...form, highestEducation: e.target.value })
              }
            />
            <Input
              label="College / University"
              value={form.collegeUniversity}
              onChange={(e) =>
                setForm({ ...form, collegeUniversity: e.target.value })
              }
            />
            <Input
              label="Occupation"
              value={form.occupation}
              onChange={(e) => setForm({ ...form, occupation: e.target.value })}
            />
            <Input
              label="Annual Income"
              value={form.annualIncome}
              onChange={(e) =>
                setForm({ ...form, annualIncome: e.target.value })
              }
            />
            <Input
              label="Father's Occupation"
              value={form.fatherOccupation}
              onChange={(e) =>
                setForm({ ...form, fatherOccupation: e.target.value })
              }
            />
            <Input
              label="Mother's Occupation"
              value={form.motherOccupation}
              onChange={(e) =>
                setForm({ ...form, motherOccupation: e.target.value })
              }
            />
            <Select
              label="Family Type"
              value={form.familyType}
              onChange={(e) => setForm({ ...form, familyType: e.target.value })}
              options={[
                { label: 'Nuclear', value: 'Nuclear' },
                { label: 'Joint', value: 'Joint' },
                { label: 'Extended', value: 'Extended' },
              ]}
            />
            <Select
              label="Family Values"
              value={form.familyValues}
              onChange={(e) =>
                setForm({ ...form, familyValues: e.target.value })
              }
              options={[
                { label: 'Traditional', value: 'Traditional' },
                { label: 'Moderate', value: 'Moderate' },
                { label: 'Liberal', value: 'Liberal' },
              ]}
            />
          </div>
        </div>

        <div className="rounded-3xl border border-border-soft bg-white p-6 shadow-card">
          <h2 className="font-heading text-xl font-semibold">
            Partner Preferences
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Input
              label="Preferred Min Age"
              type="number"
              value={form.prefAgeMin}
              onChange={(e) => setForm({ ...form, prefAgeMin: e.target.value })}
            />
            <Input
              label="Preferred Max Age"
              type="number"
              value={form.prefAgeMax}
              onChange={(e) => setForm({ ...form, prefAgeMax: e.target.value })}
            />
            <Input
              label="Preferred Locations"
              value={form.prefLocations}
              onChange={(e) =>
                setForm({ ...form, prefLocations: e.target.value })
              }
              placeholder="Kathmandu, Pokhara, Mumbai"
            />
            <Input
              label="Preference Notes"
              value={form.otherPreferences}
              onChange={(e) =>
                setForm({ ...form, otherPreferences: e.target.value })
              }
            />
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit" size="lg" loading={saving}>
            <Save className="h-4 w-4" />
            Save All Changes
          </Button>
        </div>
      </form>
    </DashboardShell>
  );
}
