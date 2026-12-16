import React from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

const FAQS = [
  {
    q: 'How does SoulMate protect my photos and contact number?',
    a: 'You can restrict photo visibility to Everyone, Accepted Matches Only, or On Request. Phone numbers and email addresses are never displayed publicly and require both your privacy consent and a verified match or eligible plan.',
  },
  {
    q: 'What does the Verified badge mean?',
    a: 'A Verified badge is awarded only after a member submits an official identity document and passes manual moderation review. Sample development profiles are explicitly marked as Sample Profiles and never display false verification ticks.',
  },
  {
    q: 'Who can send me messages?',
    a: 'By default, only accepted matches can start a one-to-one conversation, and only when membership and privacy rules permit. You can block or report any account at any time.',
  },
  {
    q: 'Can parents or siblings create a profile on behalf of someone?',
    a: 'Yes. Step 1 of registration lets you indicate whether the profile is created by Self, Parent, Sibling, Relative, or Friend.',
  },
];

export default function FaqsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-warm-white">
      <Navbar />
      <main className="mx-auto max-w-3xl flex-1 px-4 py-16 sm:px-6">
        <span className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne">
          Help Center
        </span>
        <h1 className="mt-2 font-heading text-4xl font-bold text-charcoal">
          Frequently Asked Questions
        </h1>
        <div className="mt-10 space-y-5">
          {FAQS.map((item) => (
            <div
              key={item.q}
              className="rounded-3xl border border-border-soft bg-white p-6 shadow-card"
            >
              <h2 className="font-heading text-lg font-semibold text-charcoal">
                {item.q}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {item.a}
              </p>
            </div>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
