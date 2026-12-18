// src/utils/supabase/public.ts
import { createClient } from '@supabase/supabase-js';

/**
 * Cookie-free public Supabase client for read-only dataset queries.
 * Avoids calling `cookies()`, enabling Next.js ISR / Edge CDN caching
 * instead of forcing per-request dynamic SSR.
 */
export function createPublicClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  return createClient(supabaseUrl, publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
