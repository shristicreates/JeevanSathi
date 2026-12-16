'use client';

import React, { useEffect, useState } from 'react';
import { Check, CreditCard, Crown, ShieldCheck } from 'lucide-react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import { useAuth } from '@/components/providers/AuthProvider';
import { useToast } from '@/components/ui/Toast';
import { MEMBERSHIP_PLANS } from '@/lib/demo-data';
import { apiRequest } from '@/lib/api';

interface PaymentHistoryItem {
  id: string;
  gateway: string;
  amount: number;
  currency: string;
  transactionRef: string;
  status: string;
  createdAt: string;
  plan: { name: string };
}

export default function MembershipCheckoutPage() {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const [selectedPlan, setSelectedPlan] = useState<'premium' | 'elite'>('premium');
  const [gateway, setGateway] = useState<'esewa' | 'khalti' | 'stripe'>('esewa');
  const [processing, setProcessing] = useState(false);
  const [history, setHistory] = useState<PaymentHistoryItem[]>([]);

  useEffect(() => {
    if (!user) return;
    apiRequest<{ success: boolean; data: PaymentHistoryItem[] }>(
      '/payments/history'
    )
      .then((res) => setHistory(res.data))
      .catch(() => {});
  }, [user]);

  const handleCheckout = async () => {
    setProcessing(true);
    try {
      const initRes = await apiRequest<{
        success: boolean;
        data: {
          payment: { transactionRef: string };
          gatewayPayload: {
            mode: string;
            paymentUrl?: string;
            checkoutUrl?: string;
          };
        };
      }>('/payments/initiate', {
        method: 'POST',
        body: JSON.stringify({ planSlug: selectedPlan, gateway }),
      });

      if (initRes.data.gatewayPayload.paymentUrl) {
        window.location.href = initRes.data.gatewayPayload.paymentUrl;
        return;
      }
      if (initRes.data.gatewayPayload.checkoutUrl) {
        window.location.href = initRes.data.gatewayPayload.checkoutUrl;
        return;
      }

      // Sandbox verification flow in dev mode when gateway API keys are not configured
      await apiRequest('/payments/verify', {
        method: 'POST',
        body: JSON.stringify({
          transactionRef: initRes.data.payment.transactionRef,
          sandboxConfirm: true,
        }),
      });

      await refreshUser();
      toast({
        variant: 'success',
        title: 'Membership Activated',
        description: `Your ${selectedPlan.toUpperCase()} subscription via ${gateway.toUpperCase()} is now active.`,
      });
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Checkout failed',
        description:
          err instanceof Error
            ? err.message
            : 'Please sign in before upgrading your membership.',
      });
    } finally {
      setProcessing(false);
    }
  };

  const currentPlanName =
    user?.activeSubscription?.plan?.name || 'Free Membership';

  return (
    <DashboardShell
      title="Membership & Payments"
      subtitle="Upgrade cleanly via eSewa, Khalti, or Stripe with server-verified activation."
    >
      <div className="rounded-3xl border border-champagne/40 bg-champagne-soft/40 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Crown className="h-6 w-6 text-champagne" />
            <div>
              <p className="text-xs text-muted">Current Active Plan</p>
              <p className="font-heading text-2xl font-bold text-charcoal">
                {currentPlanName}
              </p>
            </div>
          </div>
          <StatusBadge label="Active" tone="success" />
        </div>
      </div>

      {/* Plan Selection */}
      <div className="grid gap-6 md:grid-cols-2">
        {MEMBERSHIP_PLANS.filter((p) => p.slug !== 'free').map((plan) => {
          const isSelected = selectedPlan === plan.slug;
          return (
            <button
              key={plan.id}
              type="button"
              onClick={() =>
                setSelectedPlan(plan.slug as 'premium' | 'elite')
              }
              className={`rounded-3xl border-2 p-6 text-left transition cursor-pointer ${
                isSelected
                  ? 'border-burgundy bg-white shadow-luxury'
                  : 'border-border-soft bg-white/80 hover:border-rose-pink'
              }`}
            >
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-2xl font-bold text-charcoal">
                  {plan.name}
                </h2>
                <span className="font-heading text-2xl font-bold text-burgundy">
                  NPR {plan.priceNpr.toLocaleString()}
                </span>
              </div>
              <p className="mt-1 text-xs text-muted">
                ${plan.priceUsd} USD • {Math.round(plan.durationDays / 30)} months
              </p>
              <ul className="mt-4 space-y-2 text-xs text-charcoal/90">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-burgundy" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </button>
          );
        })}
      </div>

      {/* Gateway Selector */}
      <div className="rounded-3xl border border-border-soft bg-white p-6 shadow-card">
        <h3 className="flex items-center gap-2 font-heading text-xl font-semibold">
          <CreditCard className="h-5 w-5 text-burgundy" />
          Select Payment Gateway
        </h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            { id: 'esewa', label: 'eSewa', desc: 'NPR • Nepal Digital Wallet' },
            { id: 'khalti', label: 'Khalti', desc: 'NPR • ePayment v2' },
            { id: 'stripe', label: 'Stripe', desc: 'USD • International Cards' },
          ].map((gw) => (
            <button
              key={gw.id}
              type="button"
              onClick={() => setGateway(gw.id as typeof gateway)}
              className={`rounded-2xl border p-4 text-left transition cursor-pointer ${
                gateway === gw.id
                  ? 'border-burgundy bg-rose-soft/50'
                  : 'border-border-soft hover:border-rose-pink'
              }`}
            >
              <p className="text-sm font-semibold text-charcoal">{gw.label}</p>
              <p className="mt-0.5 text-xs text-muted">{gw.desc}</p>
            </button>
          ))}
        </div>

        <div className="mt-6 flex flex-col items-start justify-between gap-4 border-t border-border-soft pt-5 sm:flex-row sm:items-center">
          <span className="inline-flex items-center gap-1.5 text-xs text-muted">
            <ShieldCheck className="h-4 w-4 text-champagne" />
            All transactions verified server-side before activation.
          </span>
          <Button size="lg" loading={processing} onClick={handleCheckout}>
            Proceed with {gateway.toUpperCase()}
          </Button>
        </div>
      </div>

      {/* Billing History */}
      {history.length > 0 && (
        <div className="rounded-3xl border border-border-soft bg-white p-6 shadow-card">
          <h3 className="font-heading text-xl font-semibold">
            Payment History
          </h3>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border-soft text-muted">
                  <th className="py-2">Reference</th>
                  <th className="py-2">Plan</th>
                  <th className="py-2">Gateway</th>
                  <th className="py-2">Amount</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-soft/60">
                {history.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 font-mono">{item.transactionRef}</td>
                    <td className="py-2.5">{item.plan?.name}</td>
                    <td className="py-2.5 uppercase">{item.gateway}</td>
                    <td className="py-2.5">
                      {item.currency} {item.amount}
                    </td>
                    <td className="py-2.5 capitalize">{item.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
