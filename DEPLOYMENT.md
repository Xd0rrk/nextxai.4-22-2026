# Deployment Guide

## Environment Variables
The application requires the following environment variables. In Vercel, set these in the project settings.

```env
# Supabase (Public & Admin)
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key # NEVER expose to client

# Cloudflare R2
CLOUDFLARE_R2_ACCOUNT_ID=your_account_id
CLOUDFLARE_R2_ACCESS_KEY_ID=your_access_key
CLOUDFLARE_R2_SECRET_ACCESS_KEY=your_secret_key
CLOUDFLARE_R2_BUCKET_NAME=your_bucket_name

# AI Providers
GOOGLE_AI_API_KEY=your_google_ai_key # Sourced ONLY inside src/lib/ai-clients/google-client.ts

# Stripe
STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key
```

## Build Process
NexTxAi is a standard Next.js application.
- **Local Dev:** `npm run dev`
- **Build:** `npm run build`
- **Start:** `npm run start`

Deploy automatically by connecting the GitHub repository to **Vercel**. The API routes are strictly stateless and designed to run well on Vercel's serverless infrastructure.

## Hosting Instructions

### 1. Database & Auth (Supabase)
- **Authentication**: Enable Google OAuth & Email/Password providers.
- **Security**: Ensure RLS (Row Level Security) policies are active and properly map to `auth.uid()`.
- **Functions**: Ensure RPC functions like `deduct_credits` and `grant_credits` are deployed via SQL scripts to handle atomic transactions.

### 2. Media Storage (Cloudflare R2)
- Do NOT make the bucket publicly writable.
- Use a custom domain or Cloudflare Workers mapped to the bucket to serve generated images securely over CDN.
- Ensure the API backend retains sole write access.

### 3. Payments (Stripe)
- Register webhook endpoints in your Stripe dashboard pointing to `https://your-domain.com/api/stripe/webhook`.
- Copy the Stripe Webhook Secret back into your environment variables.

## Troubleshooting
- **API Key Leaks**: Ensure `GOOGLE_AI_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are never returned in JSON responses or errors.
- **CORS or Auth Issues**: Verify the Supabase Client uses `localStorage` handling appropriately for Next.js, and that client-side components correctly listen to `onAuthStateChange`.
- **Webhook Not Firing**: Check the Vercel logs and Stripe Dashboard events. Ensure the webhook secret matches to pass Stripe Signature validation.
