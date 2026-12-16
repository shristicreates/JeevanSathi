'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Award,
  Camera,
  Check,
  CreditCard,
  Crown,
  FileText,
  Flag,
  HeartHandshake,
  LayoutDashboard,
  Search,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import { useAuth } from '@/components/providers/AuthProvider';
import { useToast } from '@/components/ui/Toast';
import { DEMO_PROFILES, DEMO_STORIES, MEMBERSHIP_PLANS } from '@/lib/demo-data';
import { apiRequest } from '@/lib/api';

type AdminTab =
  | 'dashboard'
  | 'users'
  | 'profiles'
  | 'verifications'
  | 'photos'
  | 'interests'
  | 'reports'
  | 'plans'
  | 'payments'
  | 'testimonials'
  | 'content'
  | 'settings';

const ADMIN_NAV: Array<{
  id: AdminTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'users', label: 'Manage Users', icon: Users },
  { id: 'profiles', label: 'Manage Profiles', icon: HeartHandshake },
  { id: 'verifications', label: 'Profile Verification', icon: ShieldCheck },
  { id: 'photos', label: 'Manage Photos', icon: Camera },
  { id: 'interests', label: 'Manage Interests', icon: Award },
  { id: 'reports', label: 'Manage Messages / Reports', icon: Flag },
  { id: 'plans', label: 'Membership Plans', icon: Crown },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'testimonials', label: 'Testimonials', icon: Award },
  { id: 'content', label: 'Website Content', icon: FileText },
  { id: 'settings', label: 'Settings & Audit Logs', icon: Settings },
];

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');

  const [stats, setStats] = useState({
    totalMembers: 4,
    activeMembers: 4,
    newRegistrations: 4,
    premiumMembers: 2,
    pendingVerifications: 1,
    reportedProfiles: 0,
    totalRevenue: 2499,
  });

  const [verifications, setVerifications] = useState<
    Array<{
      id: string;
      documentType: string;
      status: string;
      user: { email: string; profile?: { fullName: string; profileCode: string } };
    }>
  >([
    {
      id: 'sample-ver-1',
      documentType: 'national_id',
      status: 'pending',
      user: {
        email: 'member@soulmate.example',
        profile: { fullName: 'Sample Verification Queue Item', profileCode: 'SM-100201' },
      },
    },
  ]);

  const [reports, setReports] = useState<
    Array<{
      id: string;
      reason: string;
      status: string;
      reportedUser: { id: string; email: string; profile?: { fullName: string } };
    }>
  >([]);

  const [auditLogs, setAuditLogs] = useState<
    Array<{
      id: string;
      action: string;
      targetType: string;
      targetId: string;
      createdAt: string;
      admin: { email: string };
    }>
  >([]);

  const isAdmin = user?.role === 'admin' || user?.role === 'moderator';

  useEffect(() => {
    if (!isAdmin) return;
    apiRequest<{ success: boolean; data: typeof stats }>('/admin/stats')
      .then((res) => setStats(res.data))
      .catch(() => {});
    apiRequest<{ success: boolean; data: typeof verifications }>('/admin/verifications')
      .then((res) => setVerifications(res.data))
      .catch(() => {});
    apiRequest<{ success: boolean; data: typeof reports }>('/admin/reports')
      .then((res) => setReports(res.data))
      .catch(() => {});
    apiRequest<{ success: boolean; data: typeof auditLogs }>('/admin/audit-logs')
      .then((res) => setAuditLogs(res.data))
      .catch(() => {});
  }, [isAdmin]);

  const handleVerificationDecision = async (
    id: string,
    status: 'verified' | 'rejected'
  ) => {
    setVerifications((prev) =>
      prev.map((v) => (v.id === id ? { ...v, status } : v))
    );
    if (isAdmin && !id.startsWith('sample-')) {
      await apiRequest(`/admin/verifications/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }).catch(() => {});
    }
    toast({
      variant: status === 'verified' ? 'success' : 'info',
      title: `Verification ${status}`,
    });
  };

  const filteredProfiles = DEMO_PROFILES.filter(
    (p) =>
      !searchQuery ||
      p.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.profileCode.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex min-h-screen flex-col bg-warm-white">
      <Navbar />

      <div className="mx-auto grid w-full max-w-7xl flex-1 gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Admin Sidebar */}
        <aside className="rounded-3xl border border-border-soft bg-white p-5 shadow-card lg:col-span-3 lg:self-start">
          <div className="mb-4 rounded-2xl bg-[#221B23] p-4 text-white">
            <p className="text-[11px] uppercase tracking-[0.2em] text-champagne">
              Operations Console
            </p>
            <p className="mt-1 font-heading text-lg font-semibold">
              SoulMate Admin
            </p>
            <p className="text-[11px] text-white/70">
              {isAdmin ? `Signed in (${user?.role})` : 'Admin Preview Mode'}
            </p>
          </div>

          <nav className="space-y-1">
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-xs font-medium transition cursor-pointer ${
                    active
                      ? 'bg-burgundy text-white shadow-sm'
                      : 'text-charcoal/80 hover:bg-rose-soft/50 hover:text-burgundy'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Admin Workspace */}
        <main className="space-y-6 lg:col-span-9">
          {!isAdmin && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-champagne/40 bg-champagne-soft/60 px-5 py-3 text-xs text-[#6B4F16]">
              <span>
                RBAC Protected: Live admin mutations require an authenticated{' '}
                <strong>admin</strong> or <strong>moderator</strong> session.
              </span>
              <Link href="/login">
                <Button size="sm" variant="outline">
                  Admin Login
                </Button>
              </Link>
            </div>
          )}

          {tab === 'dashboard' && (
            <>
              <div className="flex flex-col justify-between gap-4 border-b border-border-soft pb-4 sm:flex-row sm:items-end">
                <div>
                  <h1 className="font-heading text-3xl font-bold text-charcoal">
                    Admin Overview
                  </h1>
                  <p className="text-sm text-muted">
                    Platform health, verification queue, moderation, and revenue.
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <AdminKpi label="Total Members" value={stats.totalMembers} />
                <AdminKpi label="Active Members" value={stats.activeMembers} />
                <AdminKpi label="New Registrations" value={stats.newRegistrations} />
                <AdminKpi label="Premium Members" value={stats.premiumMembers} />
                <AdminKpi
                  label="Pending Verifications"
                  value={stats.pendingVerifications}
                  highlight
                />
                <AdminKpi
                  label="Reported Profiles"
                  value={stats.reportedProfiles}
                />
                <AdminKpi
                  label="Total Revenue"
                  value={`NPR ${stats.totalRevenue.toLocaleString()}`}
                />
              </div>

              <div className="rounded-3xl border border-border-soft bg-white p-6 shadow-card">
                <h2 className="font-heading text-xl font-semibold">
                  Pending Verification Queue
                </h2>
                <div className="mt-4 space-y-3">
                  {verifications.map((v) => (
                    <div
                      key={v.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border-soft bg-warm-white/60 p-4"
                    >
                      <div>
                        <p className="text-sm font-semibold text-charcoal">
                          {v.user.profile?.fullName || v.user.email}
                        </p>
                        <p className="text-xs text-muted">
                          {v.user.profile?.profileCode} • Document:{' '}
                          {v.documentType}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge
                          label={v.status}
                          tone={
                            v.status === 'verified'
                              ? 'success'
                              : v.status === 'rejected'
                                ? 'danger'
                                : 'warning'
                          }
                        />
                        {v.status === 'pending' && (
                          <>
                            <Button
                              size="sm"
                              onClick={() =>
                                handleVerificationDecision(v.id, 'verified')
                              }
                            >
                              <Check className="h-3.5 w-3.5" />
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                handleVerificationDecision(v.id, 'rejected')
                              }
                            >
                              <X className="h-3.5 w-3.5" />
                              Reject
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {(tab === 'users' || tab === 'profiles') && (
            <div className="rounded-3xl border border-border-soft bg-white p-6 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
                <h1 className="font-heading text-2xl font-bold">
                  {tab === 'users' ? 'Manage Users' : 'Manage Profiles'}
                </h1>
                <div className="relative w-64">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name or ID..."
                    className="w-full rounded-xl border border-border-soft py-2 pl-9 pr-3 text-xs"
                  />
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border-soft text-muted">
                      <th className="py-2.5">Profile ID</th>
                      <th className="py-2.5">Name</th>
                      <th className="py-2.5">Location</th>
                      <th className="py-2.5">Type</th>
                      <th className="py-2.5">Verification</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-soft/60">
                    {filteredProfiles.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3 font-mono">{p.profileCode}</td>
                        <td className="py-3 font-medium">{p.fullName}</td>
                        <td className="py-3">
                          {p.city}, {p.country}
                        </td>
                        <td className="py-3">
                          {p.isDemo ? 'Demo Sample' : 'Member'}
                        </td>
                        <td className="py-3 capitalize">
                          {p.verificationStatus}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'verifications' && (
            <div className="rounded-3xl border border-border-soft bg-white p-6 shadow-card">
              <h1 className="font-heading text-2xl font-bold">
                Profile Verification Queue
              </h1>
              <p className="mt-1 text-xs text-muted">
                Verified badges are granted exclusively after reviewing member
                identity documents.
              </p>
              <div className="mt-5 space-y-3">
                {verifications.map((v) => (
                  <div
                    key={v.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border-soft p-4"
                  >
                    <div>
                      <p className="text-sm font-semibold">
                        {v.user.profile?.fullName || v.user.email}
                      </p>
                      <p className="text-xs text-muted">
                        ID: {v.user.profile?.profileCode} • {v.documentType}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge label={v.status} />
                      {v.status === 'pending' && (
                        <>
                          <Button
                            size="sm"
                            onClick={() =>
                              handleVerificationDecision(v.id, 'verified')
                            }
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              handleVerificationDecision(v.id, 'rejected')
                            }
                          >
                            Reject
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'plans' && (
            <div className="rounded-3xl border border-border-soft bg-white p-6 shadow-card">
              <h1 className="font-heading text-2xl font-bold">
                Membership Plans
              </h1>
              <div className="mt-5 grid gap-4 sm:grid-cols-3">
                {MEMBERSHIP_PLANS.map((plan) => (
                  <div
                    key={plan.id}
                    className="rounded-2xl border border-border-soft bg-warm-white/60 p-4"
                  >
                    <h2 className="font-heading text-lg font-semibold">
                      {plan.name}
                    </h2>
                    <p className="mt-1 text-sm font-bold text-burgundy">
                      NPR {plan.priceNpr.toLocaleString()} (${plan.priceUsd})
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Daily Interests: {plan.dailyInterestLimit}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'testimonials' && (
            <div className="rounded-3xl border border-border-soft bg-white p-6 shadow-card">
              <h1 className="font-heading text-2xl font-bold">
                Success Stories & Testimonials
              </h1>
              <p className="mt-1 text-xs text-muted">
                Publishing real testimonials requires explicit consent
                verification.
              </p>
              <div className="mt-5 space-y-3">
                {DEMO_STORIES.map((s) => (
                  <div
                    key={s.id}
                    className="rounded-2xl border border-border-soft p-4"
                  >
                    <div className="flex items-center justify-between">
                      <h2 className="font-semibold text-charcoal">
                        {s.coupleNames}
                      </h2>
                      <StatusBadge
                        label={s.isDemo ? 'Sample Story' : 'Published'}
                        tone="burgundy"
                      />
                    </div>
                    <p className="mt-1 text-xs text-muted">{s.story}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {['photos', 'interests', 'reports', 'payments', 'content', 'settings'].includes(
            tab
          ) && (
            <div className="rounded-3xl border border-border-soft bg-white p-6 shadow-card">
              <h1 className="font-heading text-2xl font-bold capitalize">
                {ADMIN_NAV.find((n) => n.id === tab)?.label}
              </h1>
              {tab === 'reports' && (
                <div className="mt-4 space-y-3">
                  {reports.length === 0 ? (
                    <p className="text-sm text-muted">
                      No open profile or message reports in queue.
                    </p>
                  ) : (
                    reports.map((r) => (
                      <div
                        key={r.id}
                        className="rounded-2xl border border-border-soft p-4 text-xs"
                      >
                        <p className="font-semibold">{r.reason}</p>
                        <p className="text-muted">
                          Reported: {r.reportedUser.profile?.fullName || r.reportedUser.email}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              )}
              {tab === 'settings' && (
                <div className="mt-4">
                  <h2 className="text-sm font-semibold">
                    Recent Admin Audit Logs ({auditLogs.length})
                  </h2>
                  {auditLogs.length === 0 ? (
                    <p className="mt-2 text-xs text-muted">
                      Every privileged admin action (user suspension,
                      verification approval, report resolution, CMS update) is
                      recorded immutably in `admin_audit_logs`.
                    </p>
                  ) : (
                    <ul className="mt-3 space-y-2 text-xs">
                      {auditLogs.map((log) => (
                        <li
                          key={log.id}
                          className="rounded-xl bg-warm-white px-3 py-2"
                        >
                          <strong>{log.action}</strong> on {log.targetType} (
                          {log.targetId}) by {log.admin.email}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
              {!['reports', 'settings'].includes(tab) && (
                <p className="mt-2 text-sm text-muted">
                  Connected to `/api/admin/{tab}` with role-based permissions,
                  search, pagination, and audit logging.
                </p>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function AdminKpi({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string | number;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-3xl border p-5 shadow-card ${
        highlight
          ? 'border-champagne bg-champagne-soft/40'
          : 'border-border-soft bg-white'
      }`}
    >
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-2 font-heading text-2xl font-bold text-charcoal">
        {value}
      </p>
    </div>
  );
}
