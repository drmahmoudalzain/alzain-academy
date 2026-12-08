"use client";

import type { User } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { getSupabaseClient } from "@/lib/supabase";

export type AuthStatus = "loading" | "authenticated" | "anonymous";

export type AuthProfile = {
  id: number;
  role: string;
  name: string;
  email: string | null;
  platform_id: string | null;
  track: string | null;
  level: string | null;
  must_change_password: boolean;
  avatar_path: string | null;
};

type AuthContextValue = {
  status: AuthStatus;
  user: User | null;
  profile: AuthProfile | null;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function fallbackProfile(user: User): AuthProfile | null {
  const role = user.app_metadata?.role;
  const name = user.user_metadata?.full_name;
  const platformId = user.user_metadata?.platform_id;
  const academyUserId = user.app_metadata?.academy_user_id;

  if (typeof role !== "string" || typeof name !== "string") {
    return null;
  }

  return {
    id: typeof academyUserId === "number" ? academyUserId : 0,
    role,
    name,
    email: null,
    platform_id: typeof platformId === "string" ? platformId : null,
    track: null,
    level: null,
    must_change_password: false,
    avatar_path: null,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<AuthProfile | null>(null);

  useEffect(() => {
    let active = true;
    const supabase = getSupabaseClient();

    async function applySession(sessionUser: User | null, loadProfile: boolean) {
      if (!active) return;

      if (!sessionUser) {
        setUser(null);
        setProfile(null);
        setStatus("anonymous");
        return;
      }

      setUser(sessionUser);
      setStatus("authenticated");

      if (!loadProfile) return;

      const { data, error } = await supabase.rpc("my_profile");
      if (!active) return;

      setProfile(
        error ? fallbackProfile(sessionUser) : (data?.[0] ?? fallbackProfile(sessionUser)),
      );
    }

    supabase.auth
      .getSession()
      .then(({ data }) => applySession(data.session?.user ?? null, true));

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === "INITIAL_SESSION" || event === "TOKEN_REFRESHED") {
          return;
        }

        if (event === "SIGNED_OUT") {
          void applySession(null, false);
          return;
        }

        void applySession(session?.user ?? null, event === "SIGNED_IN" || event === "USER_UPDATED");
      },
    );

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const refreshProfile = useCallback(async () => {
    const supabase = getSupabaseClient();
    const {
      data: { user: sessionUser },
    } = await supabase.auth.getUser();

    if (!sessionUser) return;

    const { data, error } = await supabase.rpc("my_profile");
    setProfile(
      error ? fallbackProfile(sessionUser) : (data?.[0] ?? fallbackProfile(sessionUser)),
    );
  }, []);

  const signOut = useCallback(async () => {
    const supabase = getSupabaseClient();
    const { error } = await supabase.auth.signOut();

    // إن تعذّر إنهاء الجلسة عالميًا (شبكة مثلًا) نُنهيها محليًا على الأقل.
    if (error) {
      await supabase.auth.signOut({ scope: "local" });
    }

    setUser(null);
    setProfile(null);
    setStatus("anonymous");
    router.replace("/login");
  }, [router]);

  return (
    <AuthContext.Provider value={{ status, user, profile, refreshProfile, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }
  return context;
}
