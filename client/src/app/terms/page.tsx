import React from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-warm-white">
      <Navbar />
      <main className="mx-auto max-w-3xl flex-1 px-4 py-16 sm:px-6">
        <h1 className="font-heading text-4xl font-bold text-charcoal">
          Terms and Conditions
        </h1>
        <div className="mt-8 space-y-6 rounded-3xl border border-border-soft bg-white p-8 shadow-card text-sm leading-relaxed text-muted">
          <p>
            Members must be at least 18 years old and legally eligible for
            marriage under applicable laws.
          </p>
          <p>
            Harassment, misrepresentation, spam, or unauthorized scraping of
            member data results in immediate suspension or permanent removal.
          </p>
          <p>
            Membership fees processed via eSewa, Khalti, or Stripe are verified
            server-side before activating Premium or Elite benefits.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
