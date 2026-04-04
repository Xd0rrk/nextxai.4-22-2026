import { NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import CredentialsProvider from 'next-auth/providers/credentials';
import { supabase } from '@/lib/supabase';

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    CredentialsProvider({
      id: 'skip',
      name: 'Skip (Dev only)',
      credentials: {},
      async authorize() {
        if (process.env.NODE_ENV !== 'development') {
          return null;
        }

        const devUser = {
          id: 'dev-user-id',
          name: 'Developer Mode',
          email: 'dev@nextxai.local',
          image: null,
        };

        const { error } = await supabase
          .from('user_profiles')
          .upsert({
            id: devUser.id,
            display_name: devUser.name,
            email: devUser.email,
          });

        if (error) {
          console.error('Supabase upsert error in dev mode:', error);
        }

        return devUser;
      },
    }),
  ],
  pages: {
    signIn: '/login',
  },
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider === 'google' && profile?.email) {
        const { error } = await supabase
          .from('user_profiles')
          .upsert({
            id: user.id,
            display_name: user.name || profile.name || '',
            email: profile.email,
            avatar_url: (profile as any).image || user.image || '',
            updated_at: new Date().toISOString(),
          });

        if (error) {
          console.error('Error syncing user profile with Supabase:', error);
          return false;
        }
      }
      return true;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.sub;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};
