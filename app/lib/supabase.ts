import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { StaffProfile } from "~/types/wedding";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes("your-project-ref") &&
    !supabaseAnonKey.includes("your-supabase")
);

const fallbackUrl = "https://placeholder.supabase.co";
const fallbackKey = "placeholder-anon-key";

export const supabase: SupabaseClient = createClient(
  supabaseUrl || fallbackUrl,
  supabaseAnonKey || fallbackKey,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);

/**
 * Creates a non-persisting Supabase client used when an admin creates a new
 * usher auth account so the admin's own session is not overwritten.
 */
export function createEphemeralClient(): SupabaseClient {
  return createClient(supabaseUrl || fallbackUrl, supabaseAnonKey || fallbackKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export async function fetchMyStaffProfile(): Promise<StaffProfile | null> {
  if (!isSupabaseConfigured) return null;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase.rpc("get_my_profile");
  if (error || !data || !Array.isArray(data) || data.length === 0) {
    return null;
  }
  return data[0] as StaffProfile;
}
