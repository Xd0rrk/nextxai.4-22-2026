'use client';

import { useQuery } from '@tanstack/react-query';
import { authFetch } from '@/lib/auth-fetch';

export interface UserSubscription {
  plan: string;
  status: string;
  current_period_start?: string;
  current_period_end?: string;
  credits_used: number;
  credits_limit: number;
  cancel_at_period_end?: boolean;
  stripe_customer_id?: string;
}

export function useUserData() {
  return useQuery<UserSubscription>({
    queryKey: ['user', 'subscription'],
    queryFn: async () => {
      const response = await authFetch('/api/user/subscription');
      if (!response.ok) {
        throw new Error('Failed to fetch user data');
      }
      return response.json();
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 1,
  });
}
