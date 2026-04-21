'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { authFetch } from '@/lib/auth-fetch';

export interface UserSubscription {
  plan: string;
  status: string;
  current_period_start?: string;
  current_period_end?: string;
  credits_used: number;
  credits_limit: number;
  credits_remaining: number;
  cancel_at_period_end?: boolean;
  stripe_customer_id?: string;
  stripe_subscription_id?: string;
}

const QUERY_KEY = ['user', 'subscription'];

export function useUserData() {
  return useQuery<UserSubscription>({
    queryKey: QUERY_KEY,
    queryFn: async () => {
      const response = await authFetch('/api/user/subscription');
      if (!response.ok) {
        throw new Error('Failed to fetch user data');
      }
      return response.json();
    },
    staleTime: 30 * 1000, // 30 seconds — near-real-time for billing status
    retry: 1,
  });
}

/** Call this to force-refresh the subscription data (e.g., after Stripe redirect). */
export function useInvalidateUserData() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: QUERY_KEY });
}
