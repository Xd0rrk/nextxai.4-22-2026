'use client';

import { Check, CreditCard, Zap, Plus, Sparkles } from 'lucide-react';
import { useState, useEffect, Suspense } from 'react';
import { useUserData } from '@/lib/hooks/use-user-data';
import { useSearchParams } from 'next/navigation';

// ─── Plan §9.2: Subscription Tiers ───────────────────────────────────────────
const PLANS = [
  {
    name: 'Starter',
    planKey: 'starter',
    price: '$2.99',
    interval: 'month',
    credits: 80,
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_STARTER || 'price_starter',
    description: 'Perfect for exploring and casual use.',
    features: [
      '80 Credits/month',
      'All presets unlocked',
      'All resolutions unlocked',
      'No watermark',
      'Dynamic credit scaling',
    ],
  },
  {
    name: 'Pro',
    planKey: 'pro',
    price: '$9.99',
    interval: 'month',
    credits: 300,
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO || 'price_pro',
    description: 'For professionals needing consistent daily volume.',
    features: [
      '300 Credits/month',
      'All presets unlocked',
      'All resolutions unlocked',
      'No watermark',
      'Priority processing queue',
    ],
    popular: true,
  },
  {
    name: 'Ultimate',
    planKey: 'ultimate',
    price: '$14.99',
    interval: 'month',
    credits: 700,
    priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_ULTIMATE || 'price_ultimate',
    description: 'Maximum output for power users and agencies.',
    features: [
      '700 Credits/month',
      'All presets unlocked',
      'All resolutions unlocked',
      'No watermark',
      'Ultra-priority processing',
    ],
  },
];

// ─── Plan §9.3: Credit Add-ons ─────────────────────────────────────────────
const ADDONS = [
  { id: 'addon_100', credits: 100, price: '$4.99', label: '100 Credits' },
  { id: 'addon_250', credits: 250, price: '$9.99', label: '250 Credits' },
  { id: 'addon_500', credits: 500, price: '$18.99', label: '500 Credits', best: true },
];

function BillingContent() {
  const [isActionLoading, setIsActionLoading] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const { data: subData, isLoading: isDataLoading } = useUserData();
  const searchParams = useSearchParams();

  // Handle redirect messages from Stripe
  useEffect(() => {
    if (searchParams.get('success') === 'true') {
      setSuccessMsg('🎉 Subscription activated! Your credits have been added.');
    }
    if (searchParams.get('addon_success') === 'true') {
      const credits = searchParams.get('credits');
      setSuccessMsg(`✅ ${credits} credits added to your account!`);
    }
  }, [searchParams]);

  const handleCheckout = async (priceId: string) => {
    try {
      setIsActionLoading(priceId);
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priceId }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        alert(data.error || 'Failed to start checkout.');
      }
    } catch (err) {
      console.error('Checkout error:', err);
    } finally {
      setIsActionLoading(null);
    }
  };

  const handleManageBilling = async () => {
    try {
      setIsActionLoading('portal');
      const res = await fetch('/api/stripe/portal', { method: 'POST' });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        alert(data.error || 'Failed to open billing portal. Subscribe to a plan first.');
      }
    } catch (err) {
      console.error('Portal error:', err);
    } finally {
      setIsActionLoading(null);
    }
  };

  const handleAddonPurchase = async (addonId: string) => {
    try {
      setIsActionLoading(addonId);
      const res = await fetch('/api/credits/addons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ addonId }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        alert(data.error || 'Failed to start credit purchase.');
      }
    } catch (err) {
      console.error('Addon error:', err);
    } finally {
      setIsActionLoading(null);
    }
  };

  const currentPlan = subData?.plan ?? 'free';
  const creditsUsed = subData?.credits_used ?? 0;
  const creditsLimit = subData?.credits_limit ?? 0;
  const creditsRemaining = Math.max(0, creditsLimit - creditsUsed);
  const creditPct = creditsLimit > 0 ? Math.min(100, (creditsUsed / creditsLimit) * 100) : 0;
  const isPaidUser = currentPlan !== 'free';

  return (
    <div className="p-8 space-y-12 pb-20 max-w-5xl mx-auto w-full">

      {/* Header */}
      <div className="border-b border-white/5 pb-6">
        <h1 className="text-3xl font-display font-medium tracking-tight mb-2">Billing & Credits</h1>
        <p className="text-white/60">Manage your subscription plan and credit balance.</p>
      </div>

      {/* Success Banner */}
      {successMsg && (
        <div className="flex items-center gap-3 p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl">
          <Sparkles className="w-5 h-5 text-emerald-400 shrink-0" />
          <p className="text-emerald-400 text-sm font-medium">{successMsg}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* ── Current Plan Summary ──────────────────────────────────────────── */}
        <div className="lg:col-span-1 space-y-4">
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-400/10 blur-[40px] rounded-full translate-x-1/2 -translate-y-1/2 pointer-events-none" />

            <div className="flex items-center gap-2 mb-3">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] uppercase font-bold tracking-wider">
                Current Plan
              </span>
            </div>

            <h2 className="text-2xl font-medium capitalize mb-5">
              {isDataLoading ? 'Loading...' : currentPlan}
            </h2>

            {/* Credits Bar */}
            {isPaidUser && (
              <div className="space-y-3 mb-6">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                    <span className="text-sm text-white/60">Credits</span>
                  </div>
                  <span className="text-sm font-medium">
                    {isDataLoading ? '...' : `${creditsRemaining} remaining`}
                  </span>
                </div>
                <div className="h-2 bg-black/50 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-1000 ${
                      creditPct > 80 ? 'bg-red-500' : creditPct > 60 ? 'bg-amber-500' : 'bg-emerald-500'
                    } ${isDataLoading ? 'animate-pulse opacity-50' : ''}`}
                    style={{ width: `${creditPct}%` }}
                  />
                </div>
                <p className="text-xs text-white/30">
                  {isDataLoading ? '' : `${creditsUsed} / ${creditsLimit} credits used`}
                </p>
                {subData?.current_period_end && (
                  <p className="text-xs text-white/30">
                    Resets {new Date(subData.current_period_end).toLocaleDateString('en-US', {
                      month: 'short', day: 'numeric', year: 'numeric'
                    })}
                  </p>
                )}
              </div>
            )}

            {!isPaidUser && (
              <div className="mb-6">
                <p className="text-sm text-white/40">
                  Free tier — upgrade to unlock all resolutions and remove watermarks.
                </p>
              </div>
            )}

            <button
              onClick={handleManageBilling}
              disabled={isActionLoading === 'portal' || isDataLoading}
              className="w-full py-2.5 bg-white/10 hover:bg-white/15 text-white text-sm font-medium rounded-xl transition-colors disabled:opacity-50"
            >
              {isActionLoading === 'portal' ? 'Redirecting...' : 'Manage Subscription'}
            </button>
          </div>

          {/* Payment Method */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
            <div className="flex items-center gap-3">
              <CreditCard className="w-5 h-5 text-white/40" />
              <div>
                <h3 className="font-medium text-sm">Payment Method</h3>
                <button
                  onClick={handleManageBilling}
                  className="text-xs text-emerald-400 mt-1 hover:text-emerald-300 transition-colors"
                >
                  Manage via Stripe →
                </button>
              </div>
            </div>
          </div>

          {/* Credit Add-ons (only for paid users) */}
          {isPaidUser && (
            <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
              <h3 className="font-medium text-sm mb-4 flex items-center gap-2">
                <Plus className="w-4 h-4 text-white/40" />
                Top-Up Credits
              </h3>
              <div className="space-y-2">
                {ADDONS.map((addon) => (
                  <button
                    key={addon.id}
                    onClick={() => handleAddonPurchase(addon.id)}
                    disabled={isActionLoading === addon.id}
                    className="w-full flex items-center justify-between p-3 rounded-xl border border-white/5 hover:border-emerald-500/30 hover:bg-emerald-500/5 transition-all group disabled:opacity-50"
                  >
                    <div className="flex items-center gap-2">
                      <Zap className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                      <span className="text-sm font-medium">{addon.label}</span>
                      {addon.best && (
                        <span className="text-[9px] text-emerald-400 font-bold uppercase tracking-wider bg-emerald-400/10 px-1.5 py-0.5 rounded">
                          Best Value
                        </span>
                      )}
                    </div>
                    <span className="text-sm text-white/60 group-hover:text-white transition-colors">
                      {isActionLoading === addon.id ? '...' : addon.price}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── Available Plans ───────────────────────────────────────────────── */}
        <div className="lg:col-span-2">
          <h2 className="text-xl font-medium mb-6">
            {isPaidUser ? 'Change Plan' : 'Upgrade Plan'}
          </h2>

          <div className="grid grid-cols-1 gap-4">
            {PLANS.map((plan) => {
              const isCurrent = currentPlan === plan.planKey;

              return (
                <div
                  key={plan.name}
                  className={`rounded-2xl p-6 border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    plan.popular && !isCurrent
                      ? 'border-emerald-500/30 bg-emerald-500/[0.03]'
                      : isCurrent
                        ? 'border-emerald-500/50 bg-emerald-500/5'
                        : 'border-white/10 bg-white/[0.02]'
                  }`}
                >
                  {/* Plan Info */}
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-lg font-medium">{plan.name}</h3>
                      {isCurrent && !isDataLoading && (
                        <span className="text-[10px] text-emerald-400 uppercase tracking-wider font-bold bg-emerald-400/10 px-2 py-0.5 rounded">
                          Active
                        </span>
                      )}
                      {plan.popular && !isCurrent && (
                        <span className="text-[10px] text-amber-400 uppercase tracking-wider font-bold bg-amber-400/10 px-2 py-0.5 rounded">
                          Popular
                        </span>
                      )}
                    </div>
                    <div className="flex items-baseline gap-1 mb-2">
                      <span className="text-2xl font-display font-medium">{plan.price}</span>
                      <span className="text-white/40 text-sm">/{plan.interval}</span>
                      <span className="ml-3 flex items-center gap-1 text-amber-400 text-sm font-medium">
                        <Zap className="w-3.5 h-3.5 fill-amber-400" />
                        {plan.credits} credits
                      </span>
                    </div>
                    <p className="text-sm text-white/50 mb-3">{plan.description}</p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1">
                      {plan.features.map((feat) => (
                        <div key={feat} className="flex items-center gap-1.5 text-xs text-white/60">
                          <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                          {feat}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* CTA */}
                  <div className="shrink-0">
                    <button
                      disabled={isCurrent || isActionLoading !== null || isDataLoading}
                      onClick={() => handleCheckout(plan.priceId)}
                      className={`px-6 py-3 rounded-xl text-sm font-bold transition-all whitespace-nowrap ${
                        isCurrent
                          ? 'bg-white/5 text-white/30 cursor-not-allowed'
                          : 'bg-white text-black hover:bg-zinc-100 disabled:opacity-50'
                      }`}
                    >
                      {isActionLoading === plan.priceId
                        ? 'Processing...'
                        : isCurrent
                          ? 'Current Plan'
                          : currentPlan !== 'free'
                            ? `Switch to ${plan.name}`
                            : `Upgrade to ${plan.name}`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
}

export default function BillingPage() {
  return (
    <Suspense fallback={<div className="p-8 text-white/40 text-sm">Loading billing...</div>}>
      <BillingContent />
    </Suspense>
  );
}
