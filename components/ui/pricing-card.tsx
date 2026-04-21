"use client";

import * as React from 'react';
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Check, X, Sparkles, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { authFetch } from "@/lib/auth-fetch";

// --- 1. Typescript Interfaces (API) ---

type BillingCycle = 'monthly' | 'annually';

interface Feature {
  name: string;
  isIncluded: boolean;
  tooltip?: string;
}

interface PriceTier {
  id: string;
  name: string;
  description: string;
  priceMonthly: number;
  priceAnnually: number;
  stripePriceIdMonthly?: string; 
  stripePriceIdAnnually?: string; 
  isPopular: boolean;
  buttonLabel: string;
  features: Feature[];
}

interface PricingComponentProps extends React.HTMLAttributes<HTMLDivElement> {
  plans: PriceTier[];
  billingCycle: BillingCycle;
  onCycleChange: (cycle: BillingCycle) => void;
  onPlanSelect: (planId: string, stripePriceId: string | undefined, cycle: BillingCycle) => Promise<void>;
  loadingPlan: string | null;
}

// --- 2. Utility Components ---

const FeatureItem: React.FC<{ feature: Feature }> = ({ feature }) => {
  const Icon = feature.isIncluded ? Check : X;
  const iconColor = feature.isIncluded ? "text-emerald-400" : "text-muted-foreground/30";

  return (
    <li className="flex items-start space-x-2 sm:space-x-3 py-1.5 sm:py-2">
      <Icon className={cn("h-3.5 w-3.5 sm:h-4 sm:w-4 flex-shrink-0 mt-0.5", iconColor)} aria-hidden="true" />
      <span className={cn("text-xs sm:text-sm", feature.isIncluded ? "text-zinc-200" : "text-zinc-500")}>
        {feature.name}
      </span>
    </li>
  );
};

// --- 3. Main Component: PricingComponent ---

export const PricingComponent: React.FC<PricingComponentProps> = ({
  plans,
  billingCycle,
  onCycleChange,
  onPlanSelect,
  loadingPlan,
  className,
  ...props
}) => {
  if (plans.length !== 5) {
    console.error("PricingComponent requires exactly 5 pricing tiers.");
    return null;
  }

  // --- 3.1. Billing Toggle ---
  const CycleToggle = (
    <div className="flex justify-center mb-8 mt-2">
      <ToggleGroup
        type="single"
        value={billingCycle}
        onValueChange={(value) => {
          if (value && (value === 'monthly' || value === 'annually')) {
            onCycleChange(value);
          }
        }}
        aria-label="Select billing cycle"
        className="border border-white/10 rounded-lg p-1 bg-white/5 backdrop-blur-sm"
      >
        <ToggleGroupItem
          value="monthly"
          aria-label="Monthly Billing"
          className="px-4 md:px-6 py-1.5 text-xs md:text-sm font-medium data-[state=on]:bg-white/10 data-[state=on]:text-emerald-400 rounded-md transition-colors"
        >
          Monthly
        </ToggleGroupItem>
        <ToggleGroupItem
          value="annually"
          aria-label="Annual Billing"
          className="px-4 md:px-6 py-1.5 text-xs md:text-sm font-medium data-[state=on]:bg-white/10 data-[state=on]:text-emerald-400 rounded-md transition-colors"
        >
          Annually
        </ToggleGroupItem>
      </ToggleGroup>
    </div>
  );

  const allFeatures = Array.from(new Set(plans.flatMap(p => p.features.map(f => f.name))));
  
  const PricingCards = (
    <div className="grid gap-3 sm:gap-4 md:gap-6 grid-cols-2 md:grid-cols-6 lg:grid-cols-5 relative z-10 w-full max-w-[1500px] mx-auto">
      {plans.map((plan, index) => {
        const isFeatured = plan.isPopular;
        const currentPrice = billingCycle === 'monthly' ? plan.priceMonthly : plan.priceAnnually;
        const priceSuffix = billingCycle === 'monthly' ? '/mo' : '/yr';
        const isLoading = loadingPlan === plan.id;

        // Custom column widths: 2x on mobile, centered 3+remainder on tablet, 5 on Desktop
        const gridClasses = cn(
            "col-span-1 md:col-span-2 lg:col-span-1 h-full",
            // On tablet (6 cols): last item (index 4) = 5th plan, center it
            index === 4 && "md:col-start-3 lg:col-start-auto"
        );

        return (
          <div key={plan.id} className={gridClasses}>
            <Card
              className={cn(
                "flex flex-col h-full transition-all duration-300 shadow-md bg-black/40 border-white/10 backdrop-blur-md relative overflow-hidden group hover:border-white/20",
                isFeatured && "border-emerald-500/50 shadow-[0_0_20px_rgba(52,211,153,0.15)] md:transform md:scale-[1.02] lg:scale-[1.05] z-10 hover:border-emerald-400"
              )}
            >
              {isFeatured && (
                 <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_15px_rgba(52,211,153,0.8)]" />
              )}

              <CardHeader className="p-4 sm:p-5 lg:p-6 pb-2! lg:pb-4!">
                <div className="flex flex-col sm:flex-row justify-between items-start gap-2">
                  <CardTitle className={cn("text-lg sm:text-xl lg:text-2xl font-bold break-words", isFeatured ? "text-emerald-400" : "text-white")}>
                    {plan.name}
                  </CardTitle>
                  {isFeatured && (
                    <span className="inline-flex items-center gap-1 text-[8px] sm:text-[9px] lg:text-[10px] uppercase tracking-wider font-semibold px-2 lg:px-2.5 py-0.5 lg:py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full whitespace-nowrap">
                      <Sparkles className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                      Popular
                    </span>
                  )}
                </div>
                <CardDescription className="text-xs sm:text-sm mt-1 text-zinc-400 min-h-[40px] sm:min-h-0">
                  {plan.description}
                </CardDescription>
                <div className="mt-2 lg:mt-4">
                  <p className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white">
                    ${currentPrice}
                    <span className="text-xs sm:text-sm lg:text-base font-normal text-zinc-500 ml-1">{priceSuffix}</span>
                  </p>
                </div>
              </CardHeader>
              <CardContent className="flex-grow p-4 sm:p-5 lg:p-6 pt-0">
                <h4 className="text-xs sm:text-sm font-semibold mb-2 mt-2 lg:mt-4 text-zinc-300">Features:</h4>
                <ul className="list-none space-y-0 text-zinc-300">
                  {plan.features.slice(0, 6).map((feature) => (
                    <FeatureItem key={feature.name} feature={feature} />
                  ))}
                  {plan.features.length > 6 && (
                      <li className="text-[10px] sm:text-xs text-zinc-500 mt-2">
                          + {plan.features.length - 6} more features
                      </li>
                  )}
                </ul>
              </CardContent>
              <CardFooter className="p-4 sm:p-5 lg:p-6 pt-0 mt-auto">
                <Button
                  onClick={() => onPlanSelect(
                    plan.id, 
                    billingCycle === 'monthly' ? plan.stripePriceIdMonthly : plan.stripePriceIdAnnually, 
                    billingCycle
                  )}
                  disabled={loadingPlan !== null}
                  className={cn(
                    "w-full transition-all duration-300 rounded-full font-medium h-9 sm:h-10 lg:h-12 text-xs sm:text-[15px]",
                    isFeatured
                      ? "bg-emerald-500 hover:bg-emerald-400 text-black shadow-[0_0_20px_rgba(52,211,153,0.3)]"
                      : "bg-white/5 text-white hover:bg-white/10 border border-white/10"
                  )}
                  size="lg"
                >
                  {isLoading ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                    </span>
                  ) : (
                    plan.buttonLabel
                  )}
                </Button>
              </CardFooter>
            </Card>
          </div>
        );
      })}
    </div>
  );

  const ComparisonTable = (
    <div className="mt-16 lg:mt-24 hidden md:block border border-white/10 rounded-xl overflow-x-auto shadow-sm backdrop-blur-md bg-black/20 relative z-10 w-full max-w-[1400px] mx-auto">
      <table className="min-w-full divide-y divide-white/5">
        <thead>
          <tr className="bg-white/5">
            <th scope="col" className="px-6 py-5 text-left text-sm font-semibold text-zinc-300 w-[200px] whitespace-nowrap">
              Feature
            </th>
            {plans.map((plan) => (
              <th
                key={`th-${plan.id}`}
                scope="col"
                className={cn(
                  "px-4 py-5 text-center text-sm font-semibold whitespace-nowrap",
                  plan.isPopular ? "text-emerald-400 bg-emerald-500/5" : "text-zinc-300"
                )}
              >
                {plan.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5 bg-transparent">
          {allFeatures.map((featureName) => (
            <tr key={featureName} className="transition-colors hover:bg-white/[0.02]">
              <td className="px-6 py-4 text-left text-sm font-medium text-zinc-300 whitespace-nowrap">
                {featureName}
              </td>
              {plans.map((plan) => {
                const feature = plan.features.find(f => f.name === featureName);
                const isIncluded = feature?.isIncluded ?? false;
                const Icon = isIncluded ? Check : X;
                const iconColor = isIncluded ? "text-emerald-400" : "text-zinc-600";

                return (
                  <td
                    key={`${plan.id}-${featureName}`}
                    className={cn(
                      "px-4 py-4 text-center",
                      plan.isPopular && "bg-emerald-500/[0.02]"
                    )}
                  >
                    <Icon className={cn("h-4 w-4 lg:h-5 lg:w-5 mx-auto", iconColor)} aria-hidden="true" />
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className={cn("w-full py-16 md:py-32 w-full mx-auto px-3 sm:px-6 lg:px-8 relative", className)} {...props}>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-emerald-500/10 rounded-full blur-[100px] pointer-events-none" />
      
      <header className="text-center mb-8 md:mb-12 relative z-10 max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-6">
          <Sparkles className="w-3.5 h-3.5" />
          Transparent Pricing
        </div>
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-white mb-4">
          Choose the right plan for your business.
        </h2>
        <p className="text-sm sm:text-base lg:text-lg text-zinc-400 max-w-2xl mx-auto px-4 sm:px-0">
          Scale effortlessly with features designed for growth, from startups to enterprise.
        </p>
      </header>
      
      {CycleToggle}
      
      <section aria-labelledby="pricing-plans" className="w-full">
        {PricingCards}
      </section>

      <section aria-label="Feature Comparison Table" className="mt-16 md:mt-24 w-full">
        <h3 className="text-xl sm:text-2xl font-bold mb-6 lg:mb-8 hidden md:block text-center text-white">
          Detailed Feature Comparison
        </h3>
        {ComparisonTable}
      </section>
    </div>
  );
};


const examplePlans: PriceTier[] = [
  {
    id: 'free',
    name: 'Free',
    description: 'Try the platform with 2 generations per day — no credit card required.',
    priceMonthly: 0,
    priceAnnually: 0,
    stripePriceIdMonthly: undefined,
    stripePriceIdAnnually: undefined,
    isPopular: false,
    buttonLabel: 'Try For Free',
    features: [
      { name: '2 Generations / Day', isIncluded: true },
      { name: 'Standard Resolution Only', isIncluded: true },
      { name: 'Base Models Only', isIncluded: true },
      { name: 'Community Support', isIncluded: true },
      { name: 'Premium Models', isIncluded: false },
      { name: '4K Ultra Resolution', isIncluded: false },
    ],
  },
  {
    id: 'starter',
    name: 'Starter',
    description: 'For casual creators who want reliable monthly credits.',
    priceMonthly: 4.99,
    priceAnnually: 47.90,
    stripePriceIdMonthly: process.env.NEXT_PUBLIC_STRIPE_PRICE_STARTER || "price_1TJIRkG1TsdGpAhnUcs645Ji",
    stripePriceIdAnnually: process.env.NEXT_PUBLIC_STRIPE_PRICE_STARTER_ANNUAL || "price_1TJIRkG1TsdGpAhnUcs645Ji_annual",
    isPopular: false,
    buttonLabel: 'Start Creating',
    features: [
      { name: '250 Credits / Month', isIncluded: true },
      { name: 'Standard & HD Resolution', isIncluded: true },
      { name: 'All Base & Mid-Tier Models', isIncluded: true },
      { name: 'Community Support', isIncluded: true },
      { name: 'Priority Support', isIncluded: false },
      { name: '4K Ultra Resolution', isIncluded: false },
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    description: 'Everything a growing business needs — with a volume bonus.',
    priceMonthly: 9.99,
    priceAnnually: 95.90,
    stripePriceIdMonthly: process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO || "price_1TJIRkG1TsdGpAhn060MjVfB",
    stripePriceIdAnnually: process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO_ANNUAL || "price_1TJIRkG1TsdGpAhn060MjVfB_annual",
    isPopular: true,
    buttonLabel: 'Choose Pro',
    features: [
      { name: '550 Credits / Month', isIncluded: true },
      { name: 'HD & 4K Ultra Resolution', isIncluded: true },
      { name: 'All Models incl. Flux & DALL-E', isIncluded: true },
      { name: 'Priority Email Support', isIncluded: true },
      { name: 'Early Access Features', isIncluded: true },
      { name: 'Dedicated Account Manager', isIncluded: false },
    ],
  },
  {
    id: 'agency',
    name: 'Agency',
    description: 'High-volume credits for teams and professional studios.',
    priceMonthly: 19.99,
    priceAnnually: 191.90,
    stripePriceIdMonthly: process.env.NEXT_PUBLIC_STRIPE_PRICE_AGENCY || "price_1TLS2gG1TsdGpAhnECIJ0M2G",
    stripePriceIdAnnually: process.env.NEXT_PUBLIC_STRIPE_PRICE_AGENCY_ANNUAL || "price_1TLS2gG1TsdGpAhnECIJ0M2G_annual",
    isPopular: false,
    buttonLabel: 'Scale Up',
    features: [
      { name: '1,200 Credits / Month', isIncluded: true },
      { name: 'All Resolutions incl. 4K Ultra', isIncluded: true },
      { name: 'All Premium Models', isIncluded: true },
      { name: 'Priority 24/7 Support', isIncluded: true },
      { name: 'Early Access Features', isIncluded: true },
      { name: 'Dedicated Account Manager', isIncluded: true },
    ],
  },
  {
    id: 'ultimate',
    name: 'Ultimate',
    description: 'Maximum credits and full access to every capability on the platform.',
    priceMonthly: 39.99,
    priceAnnually: 383.90,
    stripePriceIdMonthly: process.env.NEXT_PUBLIC_STRIPE_PRICE_ULTIMATE || "price_1TJIRlG1TsdGpAhnXlCAhkH2",
    stripePriceIdAnnually: process.env.NEXT_PUBLIC_STRIPE_PRICE_ULTIMATE_ANNUAL || "price_1TJIRlG1TsdGpAhnXlCAhkH2_annual",
    isPopular: false,
    buttonLabel: 'Go Ultimate',
    features: [
      { name: '2,600 Credits / Month', isIncluded: true },
      { name: 'All Resolutions incl. 4K Ultra', isIncluded: true },
      { name: 'All Premium Models incl. Ideogram', isIncluded: true },
      { name: 'Premium 24/7 Priority Support', isIncluded: true },
      { name: 'Early Access Features', isIncluded: true },
      { name: 'Dedicated Account Manager', isIncluded: true },
    ],
  },
];

export default function PricingSection() {
  const [cycle, setCycle] = React.useState<BillingCycle>('monthly');
  const [loading, setLoading] = React.useState<string | null>(null);
  const router = useRouter();

  const handleCycleChange = (newCycle: BillingCycle) => {
    setCycle(newCycle);
  };

  const handlePlanSelect = async (planId: string, stripePriceId: string | undefined, currentCycle: BillingCycle) => {
    try {
      setLoading(planId);

      // 1. Verify User State First (authFetch attaches JWT automatically)
      const subRes = await authFetch('/api/user/subscription');

      // If unauthorized, redirect to signup
      if (subRes.status === 401) {
        router.push('/signup?redirect=pricing');
        return;
      }

      if (!subRes.ok) {
        alert('Failed to verify account state. Please try again later.');
        setLoading(null);
        return;
      }

      const subData = await subRes.json();
      const isSubscribed = subData.plan !== 'free' && subData.status === 'active';

      // 2. Route based on selection
      if (planId === 'free' || !stripePriceId) {
        // Free plan → send straight to dashboard
        router.push('/dashboard');
        return;
      }

      // Paid plan flow
      if (isSubscribed) {
        // Already subscribed → open Stripe Customer Portal for upgrade/downgrade/cancel
        const portalRes = await authFetch('/api/stripe/portal', { method: 'POST' });

        if (portalRes.status === 401) {
          router.push('/signup?redirect=pricing');
          return;
        }

        const portalData = await portalRes.json();
        if (portalData.url) {
          window.location.href = portalData.url;
        } else {
          console.error('Portal Error:', portalData);
          alert(portalData.error || 'Could not launch billing portal.');
          setLoading(null);
        }
      } else {
        // New subscription → Stripe Checkout
        const checkoutRes = await authFetch('/api/stripe/checkout', {
          method: 'POST',
          body: JSON.stringify({ priceId: stripePriceId, mode: 'subscription' }),
        });

        if (checkoutRes.status === 401) {
          router.push('/signup?redirect=pricing');
          return;
        }

        const checkoutData = await checkoutRes.json();
        if (checkoutData.url) {
          window.location.href = checkoutData.url;
        } else {
          console.error('Checkout Error:', checkoutData);
          alert(checkoutData.error || 'Could not initiate checkout. Please try again.');
          setLoading(null);
        }
      }
    } catch (e) {
      console.error('Failed to checkout:', e);
      setLoading(null);
    }
  };

  return (
    <PricingComponent
      plans={examplePlans}
      billingCycle={cycle}
      onCycleChange={handleCycleChange}
      onPlanSelect={handlePlanSelect}
      loadingPlan={loading}
    />
  );
}
