import React from 'react';
import Link from 'next/link';
import { Heart, Mail, Phone, ShieldCheck, Instagram, Facebook, Linkedin } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-border-soft bg-[#221B23] text-warm-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-burgundy text-white">
                <Heart className="h-5 w-5 fill-rose-pink/30" />
              </span>
              <div>
                <span className="font-heading text-xl font-bold text-white">
                  SoulMate
                </span>
                <span className="block text-[10px] uppercase tracking-[0.2em] text-champagne">
                  Curated Matrimony
                </span>
              </div>
            </Link>
            <p className="text-sm leading-relaxed text-warm-white/70">
              Connecting thoughtful individuals and families through verified
              profiles, respectful communication, and privacy-first matchmaking.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-champagne/30 bg-white/5 px-3 py-1.5 text-xs text-champagne">
              <ShieldCheck className="h-4 w-4" />
              <span>Privacy & Consent Protected</span>
            </div>
          </div>

          {/* Company Links */}
          <div>
            <h4 className="font-heading text-base font-semibold text-white">
              Discover
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-warm-white/75">
              <li>
                <Link href="/about" className="hover:text-rose-pink">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/browse" className="hover:text-rose-pink">
                  Browse Profiles
                </Link>
              </li>
              <li>
                <Link href="/#success-stories" className="hover:text-rose-pink">
                  Success Stories
                </Link>
              </li>
              <li>
                <Link href="/#membership-plans" className="hover:text-rose-pink">
                  Membership Plans
                </Link>
              </li>
            </ul>
          </div>

          {/* Support & Legal */}
          <div>
            <h4 className="font-heading text-base font-semibold text-white">
              Trust & Support
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-warm-white/75">
              <li>
                <Link href="/contact" className="hover:text-rose-pink">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link href="/faqs" className="hover:text-rose-pink">
                  FAQs
                </Link>
              </li>
              <li>
                <Link href="/privacy-policy" className="hover:text-rose-pink">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-rose-pink">
                  Terms and Conditions
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & Social */}
          <div>
            <h4 className="font-heading text-base font-semibold text-white">
              Connect With Us
            </h4>
            <ul className="mt-4 space-y-3 text-sm text-warm-white/75">
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-champagne" />
                <span>care@soulmate-matrimony.example</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-champagne" />
                <span>+977 1 555 0192</span>
              </li>
            </ul>
            <div className="mt-5 flex items-center gap-3">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label="SoulMate on Instagram"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-warm-white/80 transition hover:border-rose-pink hover:text-rose-pink"
              >
                <Instagram className="h-4 w-4" />
              </a>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                aria-label="SoulMate on Facebook"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-warm-white/80 transition hover:border-rose-pink hover:text-rose-pink"
              >
                <Facebook className="h-4 w-4" />
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noreferrer"
                aria-label="SoulMate on LinkedIn"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-warm-white/80 transition hover:border-rose-pink hover:text-rose-pink"
              >
                <Linkedin className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-warm-white/60 sm:flex-row">
          <p>
            © {new Date().getFullYear()} SoulMate Matrimonial Services. All
            rights reserved.
          </p>
          <p>
            Sample profiles and stories in development are demo content; genuine
            verification badges are awarded only after document review.
          </p>
        </div>
      </div>
    </footer>
  );
}
