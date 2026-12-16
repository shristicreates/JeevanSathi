'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Heart, Lock } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/components/providers/AuthProvider';
import { apiRequest } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { setSession } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{
        success: boolean;
        data: {
          accessToken: string;
          user: { role: string };
        };
      }>('/auth/login', {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({ identifier, password }),
      });

      await setSession(res.data.accessToken);
      toast({
        variant: 'success',
        title: 'Welcome back',
        description: 'You are now signed in to SoulMate.',
      });
      router.push(res.data.user.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to sign in. Please check your credentials.'
      );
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
              <Heart className="h-6 w-6 fill-burgundy/20" />
            </span>
            <h1 className="mt-4 font-heading text-3xl font-bold text-charcoal">
              Welcome Back
            </h1>
            <p className="mt-1.5 text-sm text-muted">
              Sign in to view your matches and messages
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <Input
              label="Email or Phone Number"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="you@example.com"
            />
            <Input
              label="Password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
            />
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1 text-muted">
                <Lock className="h-3.5 w-3.5" />
                Encrypted session
              </span>
              <Link
                href="/forgot-password"
                className="font-medium text-burgundy hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <Button type="submit" fullWidth size="lg" loading={loading}>
              Sign In
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-muted">
            New to SoulMate?{' '}
            <Link
              href="/register"
              className="font-semibold text-burgundy hover:underline"
            >
              Register Free
            </Link>
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
