import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    console.warn(
      `Supabase environment variables are missing on the client! URL configured: ${!!url}, Anon Key configured: ${!!anonKey}. Using placeholders.`
    );
  }

  return createBrowserClient(
    url || "https://placeholder-url.supabase.co",
    anonKey || "placeholder-key"
  );
}




