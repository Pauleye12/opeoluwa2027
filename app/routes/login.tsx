import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { motion } from "framer-motion";
import { Lock, Mail, Sparkles } from "lucide-react";
import type { Route } from "./+types/login";
import { fetchMyStaffProfile, isSupabaseConfigured, supabase } from "~/lib/supabase";

export function meta({}: Route.MetaArgs) {
  return [{ title: "Staff Sign In — Ope 2027" }];
}

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const checkExisting = async () => {
      if (!isSupabaseConfigured) {
        setCheckingSession(false);
        return;
      }
      const profile = await fetchMyStaffProfile();
      if (profile && profile.is_active) {
        navigate(profile.role === "admin" ? "/admin" : "/checkin", { replace: true });
        return;
      }
      setCheckingSession(false);
    };
    void checkExisting();
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured) {
      setError("Supabase environment variables are not configured yet.");
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError) {
        setError(authError.message);
        return;
      }

      const profile = await fetchMyStaffProfile();
      if (!profile) {
        await supabase.auth.signOut();
        setError(
          "Your account does not have an assigned staff profile. Contact the wedding administrator."
        );
        return;
      }

      if (!profile.is_active) {
        await supabase.auth.signOut();
        setError("This staff account has been deactivated.");
        return;
      }

      navigate(profile.role === "admin" ? "/admin" : "/checkin", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setLoading(false);
    }
  };

  if (checkingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF8F5]">
        <p className="text-sm text-[#6E6A63]">Checking session...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF8F5] px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="w-full max-w-md rounded-3xl border border-[#E5DEC9] bg-white p-8 shadow-sm"
      >
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#FAF6EE] text-[#B08D57]">
            <Sparkles className="h-5 w-5" />
          </div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#8C6D46]">
            Ope 2027 • Venue & Guest Portal
          </p>
          <h1 className="mt-1.5 font-serif text-3xl font-semibold text-[#181715]">
            Staff Sign In
          </h1>
          <p className="mt-1 text-xs text-[#6E6A63]">
            Sign in with your Administrator or Usher credentials
          </p>
        </div>

        {!isSupabaseConfigured && (
          <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-800">
            Supabase is not configured yet. Add <code>VITE_SUPABASE_URL</code> and{" "}
            <code>VITE_SUPABASE_ANON_KEY</code> to your <code>.env</code> file.
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="block text-xs font-medium text-[#55514B]"
            >
              Email Address
            </label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9C958B]" />
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@ope2027.com"
                className="w-full rounded-xl border border-[#D8CFC0] bg-[#FAF8F5] py-2.5 pl-10 pr-4 text-sm text-[#181715] focus:border-[#B08D57] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-xs font-medium text-[#55514B]"
            >
              Password
            </label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9C958B]" />
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-[#D8CFC0] bg-[#FAF8F5] py-2.5 pl-10 pr-4 text-sm text-[#181715] focus:border-[#B08D57] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#181715] py-3 text-sm font-medium text-[#FAF8F5] transition hover:bg-[#2C2A27] disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
