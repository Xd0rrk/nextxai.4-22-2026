/**
 * This NextAuth API handler is no longer active.
 * Authentication has been migrated to native Supabase Auth (localStorage-based).
 * 
 * The handler is kept as a placeholder to avoid 404s from any cached links,
 * but returns a 410 Gone to signal the endpoint is retired.
 */
import { NextResponse } from 'next/server';

export function GET() {
  return NextResponse.json(
    { error: 'NextAuth endpoint retired. Using Supabase Auth.' },
    { status: 410 }
  );
}

export function POST() {
  return NextResponse.json(
    { error: 'NextAuth endpoint retired. Using Supabase Auth.' },
    { status: 410 }
  );
}
