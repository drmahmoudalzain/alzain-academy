const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

function readJwtRole(key: string): string | null {
  try {
    const payload = key.split(".")[1];
    if (!payload) return null;

    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
    const claims = JSON.parse(atob(padded)) as { role?: unknown };

    return typeof claims.role === "string" ? claims.role : null;
  } catch {
    return null;
  }
}

function assertPublicKey(key: string) {
  if (key.startsWith("sb_secret_") || readJwtRole(key) === "service_role") {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_ANON_KEY must be a public anon/publishable key. service_role is not allowed in the browser client.",
    );
  }
}

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local.",
  );
}

try {
  new URL(supabaseUrl);
} catch {
  throw new Error("NEXT_PUBLIC_SUPABASE_URL must be a valid absolute URL.");
}

assertPublicKey(supabaseAnonKey);

export const supabaseEnv = {
  url: supabaseUrl,
  anonKey: supabaseAnonKey,
} as const;
