'use client';

import React, { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Lock } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { apiRequest } from '@/lib/api';

function ResetPasswordInner() {
  const router = useRouter();
  const search = useSearchParams();
  const { toast } = useToast();

  const [email, setEmail] = useState(search.get('email') || '');
  const [code, setCode] = useState(search.get('code') || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast({
        variant: 'error',
        title: 'Passwords do not match',
      });
      return;
    }
    setLoading(true);
    try {
      await apiRequest('/auth/reset-password', {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({ email, code, newPassword }),
      });
      toast({
        variant: 'success',
        title: 'Password Reset Successful',
        description: 'You may now sign in with your new password.',
      });
      router.push('/login');
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Reset failed',
        description: err instanceof Error ? err.message : 'Please check OTP.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full rounded-3xl border border-border-soft bg-white p-8 shadow-luxury">
      <div className="text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-soft text-burgundy">
          <Lock className="h-6 w-6" />
        </span>
        <h1 className="mt-4 font-heading text-3xl font-bold text-charcoal">
          Reset Password
        </h1>
        <p className="mt-2 text-sm text-muted">
          Choose a strong new password for your SoulMate account.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <Input
          label="Email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Input
          label="6-Digit OTP Code"
          required
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />
        <Input
          label="New Password"
          type="password"
          required
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          hint="Min 8 chars with uppercase, lowercase, and a number"
        />
        <Input
          label="Confirm Password"
          type="password"
          required
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />
        <Button type="submit" fullWidth size="lg" loading={loading}>
          Update Password
        </Button>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-screen flex-col bg-warm-white">
      <Navbar />
      <main className="mx-auto flex w-full max-w-md flex-1 items-center px-4 py-14">
        <Suspense fallback={<div className="h-80 w-full animate-pulse rounded-3xl bg-white" />}>
          <ResetPasswordInner />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
