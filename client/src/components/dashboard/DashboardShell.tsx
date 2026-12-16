'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bookmark,
  Camera,
  Crown,
  Edit3,
  HeartHandshake,
  Inbox,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  MessageCircleHeart,
  Send,
  Settings,
  User,
  X,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { useAuth } from '@/components/providers/AuthProvider';

const MENU_ITEMS = [
  { label: 'Overview', href: '/dashboard', icon: LayoutDashboard },
  { label: 'My Profile', href: '/dashboard/profile', icon: User },
  { label: 'Edit Profile', href: '/dashboard/edit-profile', icon: Edit3 },
  { label: 'Profile Photos', href: '/dashboard/photos', icon: Camera },
  { label: 'My Matches', href: '/dashboard/matches', icon: HeartHandshake },
  { label: 'Interests Received', href: '/dashboard/interests-received', icon: Inbox },
  { label: 'Interests Sent', href: '/dashboard/interests-sent', icon: Send },
  { label: 'Shortlisted Profiles', href: '/dashboard/shortlisted', icon: Bookmark },
  { label: 'Messages', href: '/dashboard/messages', icon: MessageCircleHeart },
  { label: 'Membership', href: '/dashboard/membership', icon: Crown },
  { label: 'Privacy Settings', href: '/dashboard/privacy', icon: Lock },
  { label: 'Account Settings', href: '/dashboard/settings', icon: Settings },
];

export function DashboardShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    router.push('/');
  };

  const navContent = (
    <div className="flex flex-col space-y-1">
      <div className="mb-4 rounded-2xl bg-rose-soft/60 p-4">
        <p className="text-xs font-medium text-burgundy">Member Space</p>
        <p className="mt-0.5 truncate font-heading text-lg font-semibold text-charcoal">
          {user?.profile?.fullName || 'Guest Preview'}
        </p>
        <p className="text-[11px] text-muted">
          {user?.profile?.profileCode || 'Sign in to sync your account'}
        </p>
      </div>

      {MENU_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setSidebarOpen(false)}
            className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
              active
                ? 'bg-burgundy text-white shadow-sm'
                : 'text-charcoal/80 hover:bg-rose-soft/50 hover:text-burgundy'
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{item.label}</span>
          </Link>
        );
      })}

      <button
        type="button"
        onClick={handleLogout}
        className="mt-3 flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-red-600 transition hover:bg-red-50 cursor-pointer"
      >
        <LogOut className="h-4 w-4 shrink-0" />
        <span>Logout</span>
      </button>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-warm-white">
      <Navbar />
      <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between gap-4 lg:hidden">
          <div>
            <h1 className="font-heading text-2xl font-bold text-charcoal">
              {title}
            </h1>
            {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl border border-border-soft bg-white px-3.5 py-2 text-xs font-medium text-charcoal shadow-xs"
          >
            {sidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            Menu
          </button>
        </div>

        {sidebarOpen && (
          <aside className="mb-6 rounded-3xl border border-border-soft bg-white p-5 shadow-card lg:hidden">
            {navContent}
          </aside>
        )}

        <div className="grid gap-8 lg:grid-cols-12">
          <aside className="hidden rounded-3xl border border-border-soft bg-white p-5 shadow-card lg:col-span-3 lg:block lg:self-start">
            {navContent}
          </aside>

          <main className="space-y-6 lg:col-span-9">
            <div className="hidden border-b border-border-soft pb-4 lg:block">
              <h1 className="font-heading text-3xl font-bold text-charcoal">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-1 text-sm text-muted">{subtitle}</p>
              )}
            </div>
            {children}
          </main>
        </div>
      </div>
      <Footer />
    </div>
  );
}
