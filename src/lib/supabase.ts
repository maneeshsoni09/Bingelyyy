import { createClient } from "@/utils/supabase/client";

export const supabase = createClient();

export const isSupabaseConfigured = () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return (
    !!url &&
    !!anonKey &&
    !url.includes("placeholder") &&
    anonKey !== "placeholder-key"
  );
};

