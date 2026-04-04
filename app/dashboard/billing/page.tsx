'use client';

import { Check, CreditCard, Zap, Receipt } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useUserData } from '@/lib/hooks/use-user-data';

const availablePlans = [
  {
    name: 'Starter',
    price: '$9',
    interval: 'month',
    credits: '100',
    priceId: 'price_starter_mock_id',
    description: 'Perfect for exploring and casual generation.',
    features: ['100 Image Generations', 'Standard Resolution', 'Commercial Use', 'Community Support'],
    current: false,
  },
  {
    name: 'Pro',
    price: '$29',
    interval: 'month',
    credits: '500',
    priceId: 'price_pro_mock_id',
    description: 'For professionals needing heavy daily volume.',
    features: ['500 Image Generations', 'High Resolution Outputs', 'Priority Processing', 'Early Access to Models'],
  },
];

const getNormalizedPlanName = (rawPlan: string | undefined): 'Starter' | 'Pro' => {
  if (!rawPlan) return 'Starter';
  return rawPlan.toLowerCase().includes('pro') ? 'Pro' : 'Starter';
};

export default function BillingPage() {
  const [isActionLoading, setIsActionLoading] = useState<string | null>(null);
  const { data: subData, isLoading: isDataLoading } = useUserData();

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
        console.error(data.error);
        alert('Failed to start checkout. Ensure Stripe API keys are configured properly.');
      }
    } catch (error) {
      console.error('Checkout error:', error);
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
        console.error(data.error);
        alert('Failed to open billing portal. You may not have an active Stripe subscription yet.');
      }
    } catch (error) {
      console.error('Portal error:', error);
    } finally {
      setIsActionLoading(null);
    }
  };

  return (
    <div className="p-8 space-y-12 pb-20 max-w-5xl mx-auto w-full">
      {/* Header */}
      <div className="border-b border-white/5 pb-6">
        <h1 className="text-3xl font-display font-medium tracking-tight mb-2">Billing & Credits</h1>
        <p className="text-white/60">Manage your subscription plan, view credit usage, and download invoices.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Current Plan Summary */}
        <div className="lg:col-span-1 space-y-6">
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-400/10 blur-[40px] rounded-full translate-x-1/2 -translate-y-1/2 pointer-events-none" />
            
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] uppercase font-bold tracking-wider">Current Plan</span>
            </div>
            
            <h2 className="text-2xl font-medium mb-4">{isDataLoading ? 'Loading...' : subData?.plan}</h2>
            
            <div className="space-y-4 mb-6">
              <div>
                <div className="flex justify-between text-sm mb-2 mt-4">
                  <span className="text-white/60">Credits Used</span>
                  <span className="text-white">
                    {isDataLoading ? '...' : `${subData?.generation_count} / ${subData?.generation_limit}`}
                  </span>
                </div>
                <div className="h-2 bg-black/50 rounded-full overflow-hidden">
                  <div 
                    className={`h-full bg-emerald-500 rounded-full transition-all duration-1000 ${isDataLoading ? 'animate-pulse opacity-50' : ''}`} 
                    style={{ 
                        width: subData && subData.generation_limit > 0 
                            ? `${Math.min(100, (subData.generation_count / subData.generation_limit) * 100)}%` 
                            : '0%' 
                    }} 
                  />
                </div>
              </div>
              {subData?.current_period_end && (
                <p className="text-xs text-white/40">
                    Your billing cycle renews on {new Date(subData.current_period_end).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric'})}.
                </p>
              )}
            </div>

            <button 
              onClick={handleManageBilling}
              disabled={isActionLoading === 'portal' || isDataLoading}
              className="w-full py-2.5 bg-white/10 hover:bg-white/15 text-white text-sm font-medium rounded-xl transition-colors disabled:opacity-50"
            >
              {isActionLoading === 'portal' ? 'Redirecting...' : 'Manage Subscription'}
            </button>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-6">
             <div className="flex items-center gap-3 mb-4">
                <CreditCard className="w-5 h-5 text-white/60" />
                <div>
                  <h3 className="font-medium text-sm">Payment Method</h3>
                  <p className="text-xs text-emerald-400 mt-1 cursor-pointer hover:text-emerald-300 transition-colors" onClick={handleManageBilling}>Via Stripe Portal</p>
                </div>
             </div>
          </div>
        </div>

        {/* Available Plans */}
        <div className="lg:col-span-2">
          <h2 className="text-xl font-medium mb-6">Upgrade Plan</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {availablePlans.map((plan) => {
              const isCurrent = getNormalizedPlanName(subData?.plan) === plan.name;
              
              return (
              <div 
                key={plan.name}
                className={`rounded-2xl p-6 border ${isCurrent ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-white/10 bg-white/[0.02]'} flex flex-col`}
              >
                <div className="mb-4">
                  <div className="flex justify-between items-center mb-2">
                    <h3 className="text-lg font-medium">{plan.name}</h3>
                    {isCurrent && !isDataLoading && <span className="text-[10px] text-emerald-400 uppercase tracking-wider font-bold">Active</span>}
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-display font-medium">{plan.price}</span>
                    <span className="text-white/50 text-sm">/{plan.interval}</span>
                  </div>
                  <p className="text-sm text-white/60 mt-2">{plan.description}</p>
                </div>

                <ul className="space-y-3 mb-8 flex-1">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-3 text-sm text-white/80">
                      <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      {feature}
                    </li>
                  ))}
                </ul>

                <button 
                   disabled={isCurrent || isActionLoading !== null || isDataLoading}
                  onClick={() => handleCheckout(plan.priceId)}
                  className={`w-full py-3 rounded-xl text-sm font-medium transition-all ${
                    isCurrent 
                    ? 'bg-white/5 text-white/40 cursor-not-allowed' 
                    : 'bg-white text-black hover:bg-zinc-200 disabled:opacity-50'
                  }`}
                >
                  {isActionLoading === plan.priceId ? 'Processing...' : (isCurrent ? 'Current Plan' : `Upgrade to ${plan.name}`)}
                </button>
              </div>
            )})}
          </div>
        </div>

      </div>

      {/* Invoice History */}
      <div className="border-t border-white/5 pt-12">
        <h2 className="text-xl font-medium mb-6">Billing History</h2>
        
        <div className="rounded-xl border border-white/10 overflow-hidden bg-black/20">
          <table className="w-full text-sm text-left">
            <thead className="bg-white/5 text-white/60 text-xs uppercase font-medium">
              <tr>
                <th className="px-6 py-4 font-medium tracking-wider">Date</th>
                <th className="px-6 py-4 font-medium tracking-wider">Description</th>
                <th className="px-6 py-4 font-medium tracking-wider">Amount</th>
                <th className="px-6 py-4 font-medium tracking-wider text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              <tr className="hover:bg-white/[0.02] transition-colors">
                <td className="px-6 py-4 text-white/80">Oct 15, 2026</td>
                <td className="px-6 py-4 text-white">Pro Plan Subscription</td>
                <td className="px-6 py-4 text-white/80">$29.00</td>
                <td className="px-6 py-4 text-right">
                  <button className="text-emerald-400 hover:text-emerald-300 transition-colors inline-flex items-center gap-1 text-xs">
                    <Receipt className="w-3 h-3" /> PDF
                  </button>
                </td>
              </tr>
              <tr className="hover:bg-white/[0.02] transition-colors">
                <td className="px-6 py-4 text-white/80">Sep 15, 2026</td>
                <td className="px-6 py-4 text-white">Starter Plan Subscription</td>
                <td className="px-6 py-4 text-white/80">$9.00</td>
                <td className="px-6 py-4 text-right">
                  <button className="text-emerald-400 hover:text-emerald-300 transition-colors inline-flex items-center gap-1 text-xs">
                    <Receipt className="w-3 h-3" /> PDF
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
