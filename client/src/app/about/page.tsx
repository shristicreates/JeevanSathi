import React from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { ShieldCheck, Heart, EyeOff } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-warm-white">
      <Navbar />
      <main className="mx-auto max-w-4xl flex-1 px-4 py-16 sm:px-6">
        <span className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne">
          Our Philosophy
        </span>
        <h1 className="mt-2 font-heading text-4xl font-bold text-charcoal">
          About SoulMate
        </h1>
        <p className="mt-4 text-base leading-relaxed text-muted">
          SoulMate was designed to replace noisy, overwhelming matchmaking
          portals with a serene, trustworthy space where individuals and
          families can find genuine life partners with dignity.
        </p>

        <div className="mt-10 grid gap-6 sm:grid-cols-3">
          <div className="rounded-3xl border border-border-soft bg-white p-6 shadow-card">
            <ShieldCheck className="h-7 w-7 text-burgundy" />
            <h2 className="mt-4 font-heading text-xl font-semibold">
              Genuine Verification
            </h2>
            <p className="mt-2 text-sm text-muted">
              Verified badges are granted strictly after manual review of
              government-issued identity documents.
            </p>
          </div>
          <div className="rounded-3xl border border-border-soft bg-white p-6 shadow-card">
            <EyeOff className="h-7 w-7 text-burgundy" />
            <h2 className="mt-4 font-heading text-xl font-semibold">
              Consent-First Privacy
            </h2>
            <p className="mt-2 text-sm text-muted">
              Your phone number, email, and restricted photographs remain
              protected unless you explicitly permit access.
            </p>
          </div>
          <div className="rounded-3xl border border-border-soft bg-white p-6 shadow-card">
            <Heart className="h-7 w-7 text-burgundy" />
            <h2 className="mt-4 font-heading text-xl font-semibold">
              Meaningful Compatibility
            </h2>
            <p className="mt-2 text-sm text-muted">
              Matching considers life values, family outlook, education, and
              personal preferences—never just surface filters.
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
