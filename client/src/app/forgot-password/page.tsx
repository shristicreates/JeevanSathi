'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { KeyRound } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { apiRequest } from '@/lib/api';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiRequest<{
        success: boolean;
        data?: { devOtp?: string };
      }>('/auth/forgot-password', {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({ email }),
      });
      toast({
        variant: 'success',
        title: 'Reset Code Sent',
        description: res.data?.devOtp
          ? `Dev OTP: ${res.data.devOtp}`
          : 'Check your email for the 6-digit verification code.',
      });
      router.push(
        `/verify-otp?target=${encodeURIComponent(email)}&purpose=password_reset`
      );
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Request failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-warm-white">
      <Navbar />
      <main className="mx-auto flex w-full max-w-md flex-1 items-center px-4 py-14">
        <div className="w-full rounded-3xl border border-border-soft bg-white p-8 shadow-luxury">
          <div className="text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-soft text-burgundy">
              <KeyRound className="h-6 w-6" />
            </span>
            <h1 className="mt-4 font-heading text-3xl font-bold text-charcoal">
              Forgot Password
            </h1>
            <p className="mt-2 text-sm text-muted">
              Enter your registered email to receive a 6-digit OTP code.
            </p>
          </div>
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <Input
              label="Registered Email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
            <Button type="submit" fullWidth size="lg" loading={loading}>
              Send OTP Code
            </Button>
          </form>
          <p className="mt-6 text-center text-xs text-muted">
            Remembered your password?{' '}
            <Link href="/login" className="font-semibold text-burgundy hover:underline">
              Back to Login
            </Link>
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
