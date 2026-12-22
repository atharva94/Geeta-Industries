import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const hasPlaceholder =
  url?.includes("your-project.supabase.co") ||
  key === "your-public-publishable-key";

let client = null;
let configurationError = "";

if (url && key && !hasPlaceholder) {
  try {
    client = createClient(url, key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    });
  } catch (error) {
    configurationError = `Invalid Supabase configuration: ${error.message}`;
    console.error(configurationError);
  }
}

export { client as supabase, configurationError };
