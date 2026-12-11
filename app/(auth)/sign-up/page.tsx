"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signUp } from "@/lib/auth-client";
import { toast } from "sonner";
import { CalendarRss } from "lucide-react";

export default function SignUpPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState("");

  const [form, setForm] = useState({
    ownerName: "",
    organizationName: "",
    email: "",
    phone: "",
    password: "",
    description: "",
  });

  function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Only JPG, PNG and WebP images are allowed");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be smaller than 5 MB");
      e.target.value = "";
      return;
    }

    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  }

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);

    try {
      const result = await signUp.email({
        name: form.ownerName,
        email: form.email,
        password: form.password,
      });

      if (result.error) {
        throw new Error(result.error.message || "Signup failed");
      }

      const response = await fetch("/api/organizations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.organizationName,
          phone: form.phone,
          description: form.description,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Organization creation failed");
      }

      if (logoFile) {
        try {
          const uploadData = new FormData();
          uploadData.append("file", logoFile);
          uploadData.append("type", "organization-logo");

          const uploadResponse = await fetch("/api/uploads", {
            method: "POST",
            body: uploadData,
          });

          const uploadResult = await uploadResponse.json();

          if (!uploadResponse.ok) {
            throw new Error(uploadResult.message || "Logo upload failed");
          }
        } catch (error) {
          toast.warning(
            error instanceof Error
              ? `Account created, but logo upload failed: ${error.message}`
              : "Account created, but logo upload failed",
          );

          router.push("/dashboard");
          router.refresh();
          return;
        }
      }

      toast.success("Account created successfully!");
      router.push("/dashboard");
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Something went wrong",
      );
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-md text-white outline-none transition focus:border-violet-500";

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#09090b] px-4 py-12 text-white">
      <div className="w-full max-w-lg">
        <Link
          href="/"
          className="flex mb-8 text-center text-2xl font-bold justify-center gap-2"
        >
          Evento
          <CalendarRss className="size-5 mt-1.5" />
        </Link>

        <div className="rounded-2xl border border-white/10 bg-white/3 p-6 sm:p-8">
          <h1 className="text-2xl font-bold">Create your organization</h1>
          <p>Get started with managing your events.</p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <div>
              <label className="mb-2 block">Your name</label>
              <input
                required
                name="ownerName"
                value={form.ownerName}
                onChange={handleChange}
                placeholder="John Doe"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block">Organization name</label>
              <input
                required
                name="organizationName"
                value={form.organizationName}
                onChange={handleChange}
                placeholder="Addon Shareware :)"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block">Email address</label>
              <input
                required
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="you@example.com"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block">Phone number</label>
              <input
                required
                type="tel"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="+91 9876543210"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block">Password</label>
              <input
                required
                type="password"
                minLength={8}
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Minimum 8 characters"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block">Organization logo (optional)</label>

              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleLogoChange}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-zinc-300 file:mr-4 file:rounded-lg file:border-0 file:bg-violet-600 file:px-3 file:py-2 file:text-white"
              />

              {logoPreview && (
                <div className="mt-3">
                  <img
                    src={logoPreview}
                    alt="Organization logo preview"
                    className="size-20 rounded-xl border border-white/10 object-cover"
                  />
                </div>
              )}

              <p className="mt-2 text-xs text-zinc-500">
                JPG, PNG or WebP. Maximum size: 5 MB.
              </p>
            </div>

            <div>
              <label className="mb-2 block">Organization description</label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Tell us about your organization..."
                rows={3}
                className={inputClass}
              />
            </div>

            <button
              disabled={loading}
              className="w-full cursor-pointer rounded-xl bg-violet-600 py-3 font-semibold transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Creating account..." : "Create account"}
            </button>
          </form>

          <p className="mt-6 text-center text-zinc-400">
            Already have an account?{" "}
            <Link href="/sign-in" className="text-violet-400 hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
