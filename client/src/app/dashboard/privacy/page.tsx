'use client';

import React, { useEffect, useState } from 'react';
import { Lock, Save } from 'lucide-react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/components/providers/AuthProvider';
import { useToast } from '@/components/ui/Toast';
import { apiRequest } from '@/lib/api';

export default function PrivacySettingsPage() {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    profileVisibility: 'everyone',
    photoVisibility: 'everyone',
    contactVisibility: 'accepted_matches',
    allowMessagesFrom: 'accepted_interests',
    showLastActive: true,
    showIncome: true,
  });

  useEffect(() => {
    if (!user?.privacySetting) return;
    setForm({
      profileVisibility: user.privacySetting.profileVisibility,
      photoVisibility: user.privacySetting.photoVisibility,
      contactVisibility: user.privacySetting.contactVisibility,
      allowMessagesFrom: user.privacySetting.allowMessagesFrom,
      showLastActive: user.privacySetting.showLastActive,
      showIncome: user.privacySetting.showIncome,
    });
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/profiles/me/privacy', {
        method: 'PATCH',
        body: JSON.stringify(form),
      });
      await refreshUser();
      toast({
        variant: 'success',
        title: 'Privacy Preferences Saved',
      });
    } catch {
      toast({
        variant: 'error',
        title: 'Could not save privacy settings',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardShell
      title="Privacy Settings"
      subtitle="Control exactly who can view your profile, photographs, income, and contact information."
    >
      <form
        onSubmit={handleSave}
        className="space-y-5 rounded-3xl border border-border-soft bg-white p-6 shadow-card"
      >
        <div className="flex items-center gap-2 text-sm font-semibold text-burgundy">
          <Lock className="h-4 w-4" />
          <span>Consent-Based Visibility Controls</span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Profile Visibility"
            value={form.profileVisibility}
            onChange={(e) =>
              setForm({ ...form, profileVisibility: e.target.value })
            }
            options={[
              { label: 'Everyone', value: 'everyone' },
              { label: 'Registered Members Only', value: 'registered_members' },
              { label: 'Accepted Matches Only', value: 'matches_only' },
              { label: 'Hidden (Pause Profile)', value: 'hidden' },
            ]}
          />
          <Select
            label="Photo Visibility"
            value={form.photoVisibility}
            onChange={(e) =>
              setForm({ ...form, photoVisibility: e.target.value })
            }
            options={[
              { label: 'Everyone', value: 'everyone' },
              { label: 'Accepted Matches Only', value: 'matches_only' },
              { label: 'On Request Only', value: 'on_request' },
            ]}
          />
          <Select
            label="Contact Information Sharing"
            value={form.contactVisibility}
            onChange={(e) =>
              setForm({ ...form, contactVisibility: e.target.value })
            }
            options={[
              { label: 'Never Share (Hidden)', value: 'hidden' },
              { label: 'Accepted Matches', value: 'accepted_matches' },
              { label: 'Accepted Premium Matches Only', value: 'premium_matches' },
            ]}
          />
          <Select
            label="Who Can Message Me"
            value={form.allowMessagesFrom}
            onChange={(e) =>
              setForm({ ...form, allowMessagesFrom: e.target.value })
            }
            options={[
              { label: 'Accepted Interests Only', value: 'accepted_interests' },
              { label: 'Premium & Elite Members', value: 'premium_members' },
              { label: 'Everyone (Subject to Plan)', value: 'everyone' },
            ]}
          />
        </div>

        <div className="space-y-3 border-t border-border-soft pt-4 text-sm">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={form.showLastActive}
              onChange={(e) =>
                setForm({ ...form, showLastActive: e.target.checked })
              }
              className="h-4 w-4 accent-burgundy"
            />
            <span>Show my last active timestamp to matches</span>
          </label>
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={form.showIncome}
              onChange={(e) =>
                setForm({ ...form, showIncome: e.target.checked })
              }
              className="h-4 w-4 accent-burgundy"
            />
            <span>Display my annual income on my profile</span>
          </label>
        </div>

        <Button type="submit" loading={saving}>
          <Save className="h-4 w-4" />
          Save Privacy Preferences
        </Button>
      </form>
    </DashboardShell>
  );
}
