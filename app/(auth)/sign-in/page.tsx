"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signIn } from "@/lib/auth-client";
import { toast } from "sonner";
import { CalendarRss } from "lucide-react";

export default function SignInPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setErrorMessage("");

    try {
      const result = await signIn.email({ email, password });

      if (result.error) {
        throw new Error(result.error.message || "Invalid email or password");
      }

      toast.success("Welcome back!");
      router.push("/dashboard");
      router.refresh();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to sign in";

      setErrorMessage(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition focus:border-violet-500";

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#09090b] px-4 text-white">
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="flex mb-8 text-center text-2xl font-bold justify-center gap-2"
        >
          Evento
          <CalendarRss className="size-5 mt-1.5" />
        </Link>

        <div className="rounded-2xl border border-white/10 bg-white/3 p-6 sm:p-8">
          <h1 className="text-2xl font-bold">Welcome back</h1>
          <p>Sign in to manage your events.</p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            <div>
              <label className="mb-2 block">Email address</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block">Password</label>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Your password"
                className={inputClass}
              />
            </div>

            {errorMessage && (
              <p
                role="alert"
                className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400"
              >
                {errorMessage}
              </p>
            )}

            <button
              disabled={loading}
              className="w-full cursor-pointer rounded-xl bg-violet-600 py-3 font-semibold transition hover:bg-violet-800 disabled:opacity-50"
            >
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <p className="mt-6 text-center text-zinc-400">
            Don't have an account?{" "}
            <Link href="/sign-up" className="text-violet-400 hover:underline">
              Create one
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
