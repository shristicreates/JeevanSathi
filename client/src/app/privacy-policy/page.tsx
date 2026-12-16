import React from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

export default function PrivacyPolicyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-warm-white">
      <Navbar />
      <main className="mx-auto max-w-3xl flex-1 px-4 py-16 sm:px-6">
        <h1 className="font-heading text-4xl font-bold text-charcoal">
          Privacy Policy
        </h1>
        <div className="mt-8 space-y-6 rounded-3xl border border-border-soft bg-white p-8 shadow-card text-sm leading-relaxed text-muted">
          <p>
            SoulMate treats matrimonial data as deeply personal. We never sell
            member profiles or expose phone numbers, email addresses, or
            identity documents publicly.
          </p>
          <p>
            <strong className="text-charcoal">Consent & Controls:</strong>{' '}
            Members control profile visibility, photo visibility, income
            display, and contact sharing from Dashboard Privacy Settings.
          </p>
          <p>
            <strong className="text-charcoal">Account Deletion:</strong> You may
            deactivate or permanently request deletion of your account and
            personal data at any time from Account Settings.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
