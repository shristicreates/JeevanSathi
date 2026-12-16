'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  Crown,
  Heart,
  Lock,
  MessageCircleHeart,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { PartnerSearchBar } from '@/components/home/PartnerSearchBar';
import { ProfileCard } from '@/components/profiles/ProfileCard';
import { Button } from '@/components/ui/Button';
import { ProfileCardSkeleton } from '@/components/ui/Skeleton';
import {
  DEMO_PROFILES,
  DEMO_STORIES,
  MEMBERSHIP_PLANS,
} from '@/lib/demo-data';
import { apiRequest } from '@/lib/api';
import { MemberProfile, MembershipPlan, SuccessStory } from '@/types';

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Create Your Profile',
    description:
      'Share your story, family background, education, and partner preferences through our thoughtful 6-step guided onboarding with granular privacy controls.',
    icon: UserPlus,
    accent: 'bg-rose-soft text-burgundy',
  },
  {
    step: '02',
    title: 'Discover Compatible Matches',
    description:
      'Explore curated recommendations tailored to your values, lifestyle, and aspirations—or refine your search with intelligent filters.',
    icon: Users,
    accent: 'bg-champagne-soft text-[#7A5B1C]',
  },
  {
    step: '03',
    title: 'Connect and Find Your Partner',
    description:
      'Express interest respectfully, unlock protected conversations upon mutual acceptance, and take the next step with confidence and family trust.',
    icon: MessageCircleHeart,
    accent: 'bg-burgundy/10 text-burgundy',
  },
];

export default function HomePage() {
  const [featuredProfiles, setFeaturedProfiles] = useState<MemberProfile[]>(
    DEMO_PROFILES.slice(0, 4)
  );
  const [stories, setStories] = useState<SuccessStory[]>(DEMO_STORIES);
  const [plans, setPlans] = useState<MembershipPlan[]>(MEMBERSHIP_PLANS);
  const [loadingProfiles, setLoadingProfiles] = useState(false);

  useEffect(() => {
    let active = true;
    const loadPublicData = async () => {
      setLoadingProfiles(true);
      try {
        const res = await apiRequest<{
          success: boolean;
          data: {
            featuredProfiles?: MemberProfile[];
            testimonials?: SuccessStory[];
            plans?: MembershipPlan[];
          };
        }>('/public/home', { skipAuth: true });

        if (!active) return;
        if (res.data.featuredProfiles?.length) {
          setFeaturedProfiles(res.data.featuredProfiles.slice(0, 4));
        }
        if (res.data.testimonials?.length) {
          setStories(res.data.testimonials);
        }
        if (res.data.plans?.length) {
          setPlans(res.data.plans);
        }
      } catch {
        // Fallback smoothly to clearly marked demo profiles & sample stories
      } finally {
        if (active) setLoadingProfiles(false);
      }
    };

    loadPublicData();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-warm-white">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#FFF9F7] via-[#FDF0F3] to-[#F6E5EA] pb-24 pt-12 sm:pt-16 lg:pb-28 lg:pt-20">
          {/* Decorative Ambient Glows */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-rose-pink/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-champagne/15 blur-3xl"
          />

          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
            {/* Hero Copy */}
            <div className="space-y-7 lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-champagne/40 bg-white/80 px-4 py-1.5 text-xs font-medium text-burgundy shadow-xs backdrop-blur-xs">
                <ShieldCheck className="h-4 w-4 text-champagne" />
                <span>Trusted & Privacy-First Matrimonial Experience</span>
              </div>

              <h1 className="font-heading text-4xl font-bold leading-[1.12] tracking-tight text-charcoal sm:text-5xl lg:text-6xl">
                Two Hearts.{' '}
                <span className="text-burgundy">One Beautiful Journey.</span>
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-muted sm:text-lg">
                Find your perfect life partner and begin your happily ever
                after. Designed for meaningful compatibility, verified trust,
                and complete personal privacy.
              </p>

              <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center">
                <Link href="/register">
                  <Button variant="primary" size="lg" className="w-full sm:w-auto">
                    Create Your Profile
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/browse">
                  <Button variant="outline" size="lg" className="w-full sm:w-auto">
                    Explore Matches
                  </Button>
                </Link>
              </div>

              {/* Trust Highlights */}
              <div className="grid grid-cols-3 gap-4 border-t border-border-soft/90 pt-6 sm:max-w-lg">
                <div>
                  <p className="font-heading text-2xl font-bold text-burgundy">
                    100%
                  </p>
                  <p className="text-xs text-muted">Consent-Based Privacy</p>
                </div>
                <div>
                  <p className="font-heading text-2xl font-bold text-burgundy">
                    ID Checked
                  </p>
                  <p className="text-xs text-muted">Genuine Verification</p>
                </div>
                <div>
                  <p className="font-heading text-2xl font-bold text-burgundy">
                    24/7
                  </p>
                  <p className="text-xs text-muted">Moderated Community</p>
                </div>
              </div>
            </div>

            {/* Hero Imagery */}
            <div className="relative lg:col-span-6">
              <div className="relative mx-auto max-w-lg lg:max-w-none">
                <div className="overflow-hidden rounded-[2.25rem] border-4 border-white shadow-luxury">
                  <img
                    src="https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=1200&q=85"
                    alt="Happy newlywed couple smiling together"
                    className="aspect-[4/3.6] w-full object-cover"
                  />
                </div>

                {/* Floating Privacy Card */}
                <div className="absolute -bottom-5 left-4 right-4 flex items-center gap-3.5 rounded-2xl border border-border-soft bg-white/95 p-4 shadow-luxury backdrop-blur-md sm:left-6 sm:right-auto sm:max-w-xs">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-champagne-soft text-champagne">
                    <Lock className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-charcoal">
                      Protected Photos & Contacts
                    </p>
                    <p className="text-[11px] text-muted">
                      You choose who sees your photos & details.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Partner Search Section */}
        <PartnerSearchBar />

        {/* Featured Profiles */}
        <section
          aria-labelledby="featured-heading"
          className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8"
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne">
                Curated Introductions
              </span>
              <h2
                id="featured-heading"
                className="mt-2 font-heading text-3xl font-bold text-charcoal sm:text-4xl"
              >
                Featured Profiles
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-muted">
                Meet thoughtful individuals seeking genuine companionship. Sample
                development profiles are clearly marked and kept distinct from
                document-verified members.
              </p>
            </div>
            <Link href="/browse">
              <Button variant="outline" size="sm">
                View All Profiles
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {loadingProfiles
              ? Array.from({ length: 4 }).map((_, idx) => (
                  <ProfileCardSkeleton key={idx} />
                ))
              : featuredProfiles.map((profile) => (
                  <ProfileCard key={profile.id} profile={profile} />
                ))}
          </div>
        </section>

        {/* How It Works */}
        <section
          id="how-it-works"
          aria-labelledby="how-it-works-heading"
          className="border-y border-border-soft bg-white py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne">
                Simple & Dignified
              </span>
              <h2
                id="how-it-works-heading"
                className="mt-2 font-heading text-3xl font-bold text-charcoal sm:text-4xl"
              >
                How SoulMate Works
              </h2>
              <p className="mt-3 text-sm text-muted sm:text-base">
                Three thoughtful steps designed to help you connect with
                compatible partners at your own pace.
              </p>
            </div>

            <div className="mt-14 grid gap-8 md:grid-cols-3">
              {HOW_IT_WORKS_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="relative rounded-3xl border border-border-soft bg-warm-white/70 p-8 shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-luxury"
                  >
                    <div className="flex items-center justify-between">
                      <div
                        className={`flex h-14 w-14 items-center justify-center rounded-2xl ${item.accent}`}
                      >
                        <Icon className="h-7 w-7" />
                      </div>
                      <span className="font-heading text-4xl font-bold text-rose-pink/40">
                        {item.step}
                      </span>
                    </div>
                    <h3 className="mt-6 font-heading text-xl font-semibold text-charcoal">
                      {item.title}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-muted">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Success Stories */}
        <section
          id="success-stories"
          aria-labelledby="stories-heading"
          className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8"
        >
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne">
              Celebrated Unions
            </span>
            <h2
              id="stories-heading"
              className="mt-2 font-heading text-3xl font-bold text-charcoal sm:text-4xl"
            >
              Heartfelt Success Stories
            </h2>
            <p className="mt-3 text-sm text-muted">
              Stories of respect, shared values, and lasting companionship.
              (Sample stories shown for development; real member stories are
              published only with explicit couple consent.)
            </p>
          </div>

          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {stories.map((story) => (
              <article
                key={story.id}
                className="flex flex-col overflow-hidden rounded-3xl border border-border-soft bg-white shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-luxury"
              >
                <div className="relative aspect-[16/11] overflow-hidden">
                  <img
                    src={story.photoUrl}
                    alt={story.coupleNames}
                    className="h-full w-full object-cover"
                  />
                  {story.isDemo && (
                    <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-medium text-burgundy backdrop-blur-xs">
                      Sample Testimonial
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-heading text-xl font-semibold text-charcoal">
                        {story.coupleNames}
                      </h3>
                      <Heart className="h-4 w-4 fill-rose-pink text-burgundy" />
                    </div>
                    <p className="mt-1 text-xs font-medium text-champagne">
                      {story.location} • {story.marriedDate}
                    </p>
                    <p className="mt-4 text-sm leading-relaxed text-muted">
                      “{story.story}”
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Membership Plans */}
        <section
          id="membership-plans"
          aria-labelledby="plans-heading"
          className="border-t border-border-soft bg-gradient-to-b from-white to-rose-soft/30 py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-champagne">
                Transparent Tiers
              </span>
              <h2
                id="plans-heading"
                className="mt-2 font-heading text-3xl font-bold text-charcoal sm:text-4xl"
              >
                Membership Plans
              </h2>
              <p className="mt-3 text-sm text-muted sm:text-base">
                Start free and upgrade whenever you are ready to unlock direct
                conversations and priority visibility.
              </p>
            </div>

            <div className="mt-12 grid gap-8 lg:grid-cols-3">
              {plans.map((plan) => {
                const isPremium = plan.slug === 'premium';
                const isElite = plan.slug === 'elite';
                return (
                  <div
                    key={plan.id}
                    className={`relative flex flex-col justify-between rounded-3xl p-8 transition-all duration-300 ${
                      isPremium
                        ? 'border-2 border-burgundy bg-white shadow-luxury lg:-translate-y-2'
                        : isElite
                          ? 'border border-champagne/60 bg-gradient-to-b from-[#FFFDF8] to-white shadow-card'
                          : 'border border-border-soft bg-white shadow-card'
                    }`}
                  >
                    {isPremium && (
                      <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-burgundy px-4 py-1 text-xs font-semibold text-white shadow-sm">
                        Most Popular
                      </span>
                    )}
                    {isElite && (
                      <span className="absolute -top-3.5 left-1/2 inline-flex -translate-x-1/2 items-center gap-1 rounded-full bg-champagne px-4 py-1 text-xs font-semibold text-white shadow-sm">
                        <Crown className="h-3.5 w-3.5" />
                        Concierge Tier
                      </span>
                    )}

                    <div>
                      <h3 className="font-heading text-2xl font-bold text-charcoal">
                        {plan.name}
                      </h3>
                      <p className="mt-2 text-xs text-muted">{plan.tagline}</p>

                      <div className="mt-6 flex items-baseline gap-2 border-b border-border-soft pb-6">
                        <span className="font-heading text-4xl font-bold text-burgundy">
                          {plan.priceNpr === 0
                            ? 'Free'
                            : `NPR ${plan.priceNpr.toLocaleString()}`}
                        </span>
                        {plan.priceUsd > 0 && (
                          <span className="text-xs text-muted">
                            (${plan.priceUsd} USD / {Math.round(plan.durationDays / 30)}{' '}
                            months)
                          </span>
                        )}
                      </div>

                      <ul className="mt-6 space-y-3.5 text-sm text-charcoal/90">
                        {plan.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2.5">
                            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-soft text-burgundy">
                              <Check className="h-3.5 w-3.5" />
                            </span>
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-8">
                      <Link
                        href={
                          plan.slug === 'free'
                            ? '/register'
                            : `/dashboard/membership?plan=${plan.slug}`
                        }
                      >
                        <Button
                          variant={
                            isPremium
                              ? 'primary'
                              : isElite
                                ? 'gold'
                                : 'outline'
                          }
                          fullWidth
                          size="lg"
                        >
                          {plan.slug === 'free'
                            ? 'Get Started Free'
                            : `Choose ${plan.name.replace(' Membership', '')}`}
                        </Button>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Final Romantic CTA Banner */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-[2.25rem] bg-burgundy px-6 py-14 text-center text-white shadow-luxury sm:px-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-rose-pink/20 blur-3xl"
            />
            <Sparkles className="mx-auto h-7 w-7 text-champagne" />
            <h2 className="mt-4 font-heading text-3xl font-bold sm:text-4xl">
              Ready to Write Your Own Story?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-white/80 sm:text-base">
              Join SoulMate today—create a verified profile in minutes with
              complete control over who views your photos and personal details.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3.5 sm:flex-row">
              <Link href="/register">
                <Button variant="gold" size="lg">
                  Create Your Free Profile
                </Button>
              </Link>
              <Link href="/browse">
                <Button
                  variant="outline"
                  size="lg"
                  className="border-white/30 bg-white/10 text-white hover:bg-white/20"
                >
                  Browse Profiles
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
