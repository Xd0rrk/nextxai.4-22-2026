# Secure Supabase Authentication Implementation Plan (LocalStorage Edition)

This document outlines the systematic plan for implementing a complete authentication system using Supabase in the existing frontend application. Per your requirements, this architecture utilizes native browser **localStorage** for session management.

## 1. Supabase Initialization & Session Storage
**Objective:** Establish a robust connection to the Supabase backend.
- Create a dedicated file for the Supabase client initialization (e.g., `lib/supabase/client.ts`).
- Utilize the standard `@supabase/supabase-js` library.
- By default, Supabase automatically provisions and manages the user session token inside the browser's **`localStorage`**.
- Utilize environment variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`) for secure environment targeting.

## 2. Google OAuth Login with PKCE
**Objective:** Allow users to authenticate via their Google accounts securely.
- Implement login utilizing `supabase.auth.signInWithOAuth({ provider: 'google' })`.
- Make sure the application implements the **PKCE (Proof Key for Code Exchange)** flow (enabled by default in modern Supabase JS clients) to prevent authorization code interception during redirects.
- Configure the correct callback URL route.

## 3. Email & Password Auth & Verification
**Objective:** Support standard native email/password authentication safely.
- **Sign Up:** Implement `supabase.auth.signUp()`. 
- **SECURITY ENHANCEMENT:** Enforce strong password policies on the frontend (minimum character limits, complexity).
- **SECURITY ENHANCEMENT:** Turn ON **Email Confirmations** in the Supabase Dashboard. Users must click a verification link before they are granted a valid session, mitigating spam and fake account creation.
- **Log In:** Implement `supabase.auth.signInWithPassword()` with UI error handling.

## 4. Forgot Password Flow & Anti-Abuse
**Objective:** Enable users to request a password reset loop securely.
- Implement a "Forgot Password" UI that triggers `supabase.auth.resetPasswordForEmail()`.
- **SECURITY ENHANCEMENT:** Implement UI/backend debouncing and rely on Supabase's built-in **Rate Limiting** to prevent brute-force email spamming/enumeration.
- **SECURITY ENHANCEMENT:** **Prevent Open Redirects.** Ensure any `redirectTo` parameter used is strictly validated against a known whitelist (e.g., your production URL and localhost).

## 5. Reset Password Page (The Return Flow)
**Objective:** Allow the user to finalize setting their new password securely.
- Create a dedicated `/reset-password` route.
- Handle token expiration manually and gracefully in the UI. Error messages should be generic enough so as not to leak explicit system state.
- Implement `supabase.auth.updateUser({ password: 'new_password' })`.

## 6. Session Management & Enforcement
**Objective:** Persistently track the user's authentication state via localStorage.
- Use `supabase.auth.getUser()` and `supabase.auth.getSession()` to fetch the active user securely from `localStorage`.
- **SECURITY ENHANCEMENT (1-Week Inactivity Logout):** Configure the Supabase **Refresh Token Inactivity Timeout** to **604,800 seconds (1 week)**. This implements an "Inactivity" logout: the user stays logged in as long as they open the app at least once every 7 days. If the app is not touched for 8+ days, the session expires. The Supabase client will seamlessly handle token refreshes during active use.
- Implement **Client-Side Route Protection**: Because the token is stored in `localStorage`, server-side Middleware cannot easily access it. You will create wrapper components or `useEffect` hooks in Next.js to intercept requests to protected dashboard routes and redirect them if no token exists in `localStorage`.
- Implement an event listener via `supabase.auth.onAuthStateChange()` for automatic cross-tab synchronization and native token refresh handling.

## 7. Logout Mechanism
**Objective:** Safely terminate a user session without leaving ghost tokens.
- Implement `supabase.auth.signOut()`.
- Explicitly ensure that invoking logout shreds the session token from `localStorage`, entirely invalidating their state, and forcing a client-side redirect back to the login page.

## 8. Global User State Handling
**Objective:** Manage auth state consistently throughout the React application.
- Establish a global React Context or state management store specifically for Auth (`UserProvider`).
- Expose `user`, `isLoading`, and `error` states to strictly differentiate a "loading" state from an "unauthenticated" state to prevent rendering flashes of protected content while `localStorage` is verifying the token.

## 9. Database Security (RLS)
**Objective:** Protect the data layer using Supabase native policies.
- **Row Level Security (RLS)** is mandatory. All tables interacting with user data must have RLS heavily enabled.
- Ensure policies strictly map back to `auth.uid()`. Since the browser will attach the `localStorage` JWT to Supabase backend calls automatically, the database can cleanly read the user's identity and block unauthorized data access.

## 10. Edge-Cases handling
**Objective:** Create a resilient user experience that doesn't leak info.
- Detect if a user signed in via Google vs. email and dynamically restrict them from resetting a non-existent email password.
- Output generic UI errors for invalid credentials (e.g., "Invalid login credentials", rather than "Username does not exist").
