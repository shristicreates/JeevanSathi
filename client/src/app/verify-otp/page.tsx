'use client';

import React, { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { apiRequest } from '@/lib/api';

function VerifyOtpInner() {
  const router = useRouter();
  const search = useSearchParams();
  const { toast } = useToast();

  const initialTarget = search.get('target') || '';
  const purpose = search.get('purpose') || 'email_verify';

  const [target, setTarget] = useState(initialTarget);
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (purpose === 'password_reset') {
        router.push(
          `/reset-password?email=${encodeURIComponent(target)}&code=${encodeURIComponent(code)}`
        );
        return;
      }

      await apiRequest('/auth/verify-otp', {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({ target, purpose, code }),
      });

      toast({
        variant: 'success',
        title: 'Verification Complete',
        description: 'Your contact has been verified.',
      });
      router.push('/dashboard');
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Verification failed',
        description:
          err instanceof Error ? err.message : 'Invalid or expired OTP code.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    try {
      const res = await apiRequest<{
        success: boolean;
        data?: { devOtp?: string };
      }>('/auth/send-otp', {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({ target, purpose }),
      });
      toast({
        variant: 'info',
        title: 'New Code Sent',
        description: res.data?.devOtp
          ? `Dev OTP: ${res.data.devOtp}`
          : 'Check your inbox for a fresh 6-digit code.',
      });
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Could not resend OTP',
        description: err instanceof Error ? err.message : 'Try again shortly.',
      });
    }
  };

  return (
    <div className="w-full rounded-3xl border border-border-soft bg-white p-8 shadow-luxury">
      <div className="text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-champagne-soft text-champagne">
          <ShieldCheck className="h-6 w-6" />
        </span>
        <h1 className="mt-4 font-heading text-3xl font-bold text-charcoal">
          OTP Verification
        </h1>
        <p className="mt-2 text-sm text-muted">
          Enter the 6-digit verification code sent to your contact.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <Input
          label="Email or Phone"
          required
          value={target}
          onChange={(e) => setTarget(e.target.value)}
        />
        <Input
          label="6-Digit OTP Code"
          required
          maxLength={6}
          pattern="[0-9]{6}"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          placeholder="123456"
          className="text-center font-mono text-lg tracking-[0.4em]"
        />
        <Button type="submit" fullWidth size="lg" loading={loading}>
          Verify Code
        </Button>
      </form>

      <div className="mt-5 text-center">
        <button
          type="button"
          onClick={handleResend}
          className="text-xs font-semibold text-burgundy hover:underline cursor-pointer"
        >
          Resend verification code
        </button>
      </div>
    </div>
  );
}

export default function VerifyOtpPage() {
  return (
    <div className="flex min-h-screen flex-col bg-warm-white">
      <Navbar />
      <main className="mx-auto flex w-full max-w-md flex-1 items-center px-4 py-14">
        <Suspense fallback={<div className="h-80 w-full animate-pulse rounded-3xl bg-white" />}>
          <VerifyOtpInner />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
