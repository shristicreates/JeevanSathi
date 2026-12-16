'use client';

import React, { useState } from 'react';
import { Trash2, Upload, Lock } from 'lucide-react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { useAuth } from '@/components/providers/AuthProvider';
import { useToast } from '@/components/ui/Toast';
import { apiRequest, getAccessToken } from '@/lib/api';

export default function ProfilePhotosPage() {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const [visibility, setVisibility] = useState<'everyone' | 'matches_only' | 'on_request'>('everyone');
  const [uploading, setUploading] = useState(false);

  const photos = user?.profile?.photos || [];

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('photo', file);
      fd.append('visibility', visibility);
      const apiBase =
        process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
      const res = await fetch(`${apiBase}/profiles/me/photos`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${getAccessToken() || ''}` },
        body: fd,
      });
      if (!res.ok) throw new Error('Upload failed');
      await refreshUser();
      toast({ variant: 'success', title: 'Photo Uploaded' });
    } catch {
      toast({
        variant: 'error',
        title: 'Upload failed',
        description: 'Ensure you are signed in and the file is under 5 MB.',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (photoId: string) => {
    try {
      await apiRequest(`/profiles/me/photos/${photoId}`, { method: 'DELETE' });
      await refreshUser();
      toast({ variant: 'info', title: 'Photo Removed' });
    } catch {
      toast({ variant: 'error', title: 'Could not delete photo' });
    }
  };

  return (
    <DashboardShell
      title="Profile Photos"
      subtitle="Upload up to 6 photos and control who can view them."
    >
      <div className="rounded-3xl border border-border-soft bg-white p-6 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Lock className="h-4 w-4 text-burgundy" />
            <select
              aria-label="New photo visibility"
              value={visibility}
              onChange={(e) => setVisibility(e.target.value as typeof visibility)}
              className="rounded-xl border border-border-soft px-3 py-2 text-xs"
            >
              <option value="everyone">Visible to Everyone</option>
              <option value="matches_only">Accepted Matches Only</option>
              <option value="on_request">On Request Only</option>
            </select>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-burgundy px-4 py-2.5 text-xs font-medium text-white hover:bg-burgundy-dark">
            <Upload className="h-4 w-4" />
            <span>{uploading ? 'Uploading...' : 'Add New Photo'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleUpload}
              className="sr-only"
            />
          </label>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
          {photos.map((photo) => (
            <div
              key={photo.id}
              className="group relative overflow-hidden rounded-2xl border border-border-soft bg-warm-white"
            >
              {photo.url && (
                <img
                  src={photo.url}
                  alt="Profile upload"
                  className="aspect-square w-full object-cover"
                />
              )}
              <div className="flex items-center justify-between p-2.5 text-[11px]">
                <span className="font-medium capitalize text-muted">
                  {photo.isPrimary ? 'Primary' : photo.visibility.replace('_', ' ')}
                </span>
                <button
                  type="button"
                  onClick={() => handleDelete(photo.id)}
                  aria-label="Delete photo"
                  className="rounded-lg p-1 text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {photos.length === 0 && (
          <p className="mt-8 text-center text-sm text-muted">
            No photos uploaded yet. Adding a clear portrait increases mutual
            interests significantly.
          </p>
        )}
      </div>
    </DashboardShell>
  );
}
