"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import Link from "next/link";

export default function CreateEventPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "",
    startAt: "",
    endAt: "",
    mode: "OFFLINE",
    venue: "",
    organizerName: "",
    contactEmail: "",
    contactPhone: "",
    maxRegistrations: "",
  });

  function handleChange(
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          maxRegistrations: form.maxRegistrations
            ? Number(form.maxRegistrations)
            : undefined,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        toast.error(result.error || "Failed to create event");
        return;
      }

      toast.success("Event created successfully!");

      router.push(`/events/${result.event.id}/builder`);
      router.refresh();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-[#111118] px-4 py-3 text-white placeholder:text-gray-400 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/10 [color-scheme:dark]";

  const labelClass = "mb-2 block text-white";

  const sectionClass =
    "rounded-2xl border border-white/[0.08] bg-[#0d0d14] p-5 sm:p-6";

  return (
    <div className="min-h-screen bg-[#08080c] px-4 py-8 sm:px-6 lg:py-10">
      <div className="mx-auto max-w-4xl">
        <div className="mb-7">
          <Link
            href={"/dashboard"}
            className="mb-4 cursor-pointer flex items-center gap-2 text-gray-500 transition hover:text-white"
          >
            ← Back to dashboard
          </Link>

          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="mb-2 mx-auto text-xl font-semibold italic text-violet-400">
                Event Management
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-white">
                Create an event
              </h1>
              <p className="mt-2 text-white">
                Fill in the details to publish your next experience.
              </p>
            </div>

            <span className="w-fit rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1.5 text-sm font-medium text-violet-100">
              Draft Event
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <section className={sectionClass}>
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/10 text-violet-400">
                ✦
              </div>
              <div className="text-white">
                <h2 className="font-semibold">Basic information</h2>
                <p>Introduce your event to attendees</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className={labelClass}>Event title *</label>
                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="e.g. Tech Summit 2027"
                  minLength={3}
                  maxLength={100}
                  required
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Category *</label>
                  <select
                    name="category"
                    value={form.category}
                    onChange={handleChange}
                    className={inputClass}
                    required
                  >
                    <option value="">Select category</option>
                    {[
                      "Technology",
                      "Business",
                      "Education",
                      "Music",
                      "Sports",
                      "Workshop",
                      "Other",
                    ].map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Maximum registrations</label>
                  <input
                    type="number"
                    name="maxRegistrations"
                    value={form.maxRegistrations}
                    onChange={handleChange}
                    className={inputClass}
                    placeholder="Unlimited"
                    min={1}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Description *</label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  className={`${inputClass} resize-none`}
                  placeholder="Tell people what your event is about..."
                  rows={3}
                  minLength={10}
                  required
                />
              </div>
            </div>
          </section>

          <section className={sectionClass}>
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                ◷
              </div>
              <div className="text-white">
                <h2 className="font-semibold">Date & time</h2>
                <p>When will your event take place?</p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Start date & time *</label>
                <input
                  type="datetime-local"
                  name="startAt"
                  value={form.startAt}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className={labelClass}>End date & time *</label>
                <input
                  type="datetime-local"
                  name="endAt"
                  value={form.endAt}
                  onChange={handleChange}
                  className={inputClass}
                  min={form.startAt || undefined}
                  required
                />
              </div>
            </div>
          </section>

          <section className={sectionClass}>
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
                ◎
              </div>
              <div className="text-white">
                <h2 className="font-semibold">Location</h2>
                <p>Where will people attend?</p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Event mode *</label>
                <select
                  name="mode"
                  value={form.mode}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="OFFLINE">Offline event</option>
                  <option value="ONLINE">Online event</option>
                </select>
              </div>

              {form.mode === "OFFLINE" && (
                <div>
                  <label className={labelClass}>Venue *</label>
                  <input
                    name="venue"
                    value={form.venue}
                    onChange={handleChange}
                    className={inputClass}
                    placeholder="Enter venue or address"
                    required
                  />
                </div>
              )}
            </div>
          </section>

          <section className={sectionClass}>
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500/10 text-orange-400">
                ♙
              </div>
              <div>
                <h2 className="font-semibold text-white">
                  Organizer information
                </h2>
                <p className="text-white">Contact details for attendees</p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Organizer name *</label>
                <input
                  name="organizerName"
                  value={form.organizerName}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="Your name or organization"
                  required
                />
              </div>

              <div>
                <label className={labelClass}>Contact phone</label>
                <input
                  type="tel"
                  name="contactPhone"
                  value={form.contactPhone}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="+91 98765 43210"
                />
              </div>

              <div className="sm:col-span-2">
                <label className={labelClass}>Contact email *</label>
                <input
                  type="email"
                  name="contactEmail"
                  value={form.contactEmail}
                  onChange={handleChange}
                  className={inputClass}
                  placeholder="you@example.com"
                  required
                />
              </div>
            </div>
          </section>

          <div className="flex flex-col-reverse gap-3 border-t border-white/10 pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => router.back()}
              className="cursor-pointer rounded-xl border border-white/10 px-6 py-3 text-gray-300 transition hover:bg-white/5"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
              className="cursor-pointer rounded-xl bg-violet-600 px-7 py-3 font-semibold text-white shadow-lg shadow-violet-600/20 transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Creating event..." : "Create draft event →"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
