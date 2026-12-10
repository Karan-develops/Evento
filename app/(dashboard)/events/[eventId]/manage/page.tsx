"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";

type PageProps = {
  params: Promise<{ eventId: string }>;
};

type EventData = {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  startAt: string;
  endAt: string;
  mode: "ONLINE" | "OFFLINE";
  venue: string | null;
  organizerName: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  bannerUrl: string | null;
  logoUrl: string | null;
  maxRegistrations: number | null;
  registrationStartAt: string | null;
  registrationEndAt: string | null;
  status: "DRAFT" | "PUBLISHED" | "CANCELLED";
  slug: string;
};

type EventForm = {
  title: string;
  description: string;
  category: string;
  startAt: string;
  endAt: string;
  mode: "ONLINE" | "OFFLINE";
  venue: string;
  organizerName: string;
  contactEmail: string;
  contactPhone: string;
  bannerUrl: string;
  logoUrl: string;
  maxRegistrations: string;
  registrationStartAt: string;
  registrationEndAt: string;
};

const emptyForm: EventForm = {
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
  bannerUrl: "",
  logoUrl: "",
  maxRegistrations: "",
  registrationStartAt: "",
  registrationEndAt: "",
};

function toLocalDateTime(value: string | null) {
  if (!value) return "";

  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60000;

  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function inputClass() {
  return "w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-zinc-500 focus:border-blue-500";
}

function labelClass() {
  return "mb-1.5 block text-sm font-medium text-zinc-300";
}

export default function ManageEventPage({ params }: PageProps) {
  const router = useRouter();
  const [eventId, setEventId] = useState("");

  useEffect(() => {
    let active = true;

    params.then(({ eventId }) => {
      if (active) setEventId(eventId);
    });

    return () => {
      active = false;
    };
  }, [params]);

  const [form, setForm] = useState<EventForm>(emptyForm);
  const [event, setEvent] = useState<EventData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadEvent = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`/api/events/${eventId}`, {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to load event");
      }

      const current: EventData = result.event;
      setEvent(current);

      setForm({
        title: current.title,
        description: current.description ?? "",
        category: current.category ?? "",
        startAt: toLocalDateTime(current.startAt),
        endAt: toLocalDateTime(current.endAt),
        mode: current.mode,
        venue: current.venue ?? "",
        organizerName: current.organizerName ?? "",
        contactEmail: current.contactEmail ?? "",
        contactPhone: current.contactPhone ?? "",
        bannerUrl: current.bannerUrl ?? "",
        logoUrl: current.logoUrl ?? "",
        maxRegistrations:
          current.maxRegistrations == null
            ? ""
            : String(current.maxRegistrations),
        registrationStartAt: toLocalDateTime(current.registrationStartAt),
        registrationEndAt: toLocalDateTime(current.registrationEndAt),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load event");
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    if (!eventId) return;

    loadEvent();
  }, [loadEvent]);

  function updateField<K extends keyof EventForm>(key: K, value: EventForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);

    try {
      const payload = {
        ...form,
        startAt: new Date(form.startAt).toISOString(),
        endAt: new Date(form.endAt).toISOString(),
        description: form.description.trim() || null,
        category: form.category.trim() || null,
        venue: form.venue.trim() || null,
        organizerName: form.organizerName.trim() || null,
        contactEmail: form.contactEmail.trim() || null,
        contactPhone: form.contactPhone.trim() || null,
        bannerUrl: form.bannerUrl.trim() || null,
        logoUrl: form.logoUrl.trim() || null,
        maxRegistrations:
          form.maxRegistrations === "" ? null : Number(form.maxRegistrations),
        registrationStartAt: form.registrationStartAt
          ? new Date(form.registrationStartAt).toISOString()
          : null,
        registrationEndAt: form.registrationEndAt
          ? new Date(form.registrationEndAt).toISOString()
          : null,
      };

      const response = await fetch(`/api/events/${eventId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to update event");
      }

      toast.success("Event details updated successfully");
      await loadEvent();
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update event",
      );
    } finally {
      setSaving(false);
    }
  }

  const navigation = [
    {
      title: "Landing page builder",
      description: "Customize your public event page.",
      href: `/events/${eventId}/builder`,
    },
    {
      title: "Registration form builder",
      description: "Manage participant registration fields.",
      href: `/events/${eventId}/form-builder`,
    },
    {
      title: "Ticket categories",
      description: "Manage ticket quantities and capacity.",
      href: `/events/${eventId}/tickets`,
    },
    {
      title: "Participants",
      description: "View registrations and export participants.",
      href: `/events/${eventId}/participants`,
    },
  ];

  if (loading) {
    return (
      <div className="p-8 text-center text-sm text-zinc-400">
        Loading event details...
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="mx-auto max-w-3xl p-8 text-center">
        <p className="text-red-400">{error || "Event not found"}</p>
        <button
          onClick={loadEvent}
          className="mt-4 rounded-lg border border-zinc-700 px-4 py-2 text-sm text-white hover:bg-zinc-800"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <main className="mx-auto bg-black space-y-8 p-4 sm:p-6 lg:p-8">
      <div>
        <Link
          href="/dashboard"
          className="text-zinc-400 hover:text-white"
        >
          ← Back to dashboard
        </Link>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Manage event</h1>
            <p className="mt-1 text-sm text-zinc-400">
              Edit your event details and manage its components.
            </p>
          </div>

          <span
            className={`w-fit rounded-full px-3 py-1 text-xs font-medium ${
              event.status === "PUBLISHED"
                ? "bg-emerald-500/10 text-emerald-400"
                : event.status === "CANCELLED"
                  ? "bg-red-500/10 text-red-400"
                  : "bg-zinc-800 text-zinc-300"
            }`}
          >
            {event.status}
          </span>
        </div>
      </div>

      <section className="grid gap-3 sm:grid-cols-2">
        {navigation.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 transition hover:border-zinc-600 hover:bg-zinc-900"
          >
            <h2 className="font-semibold text-white">{item.title}</h2>
            <p className="mt-1 text-sm text-zinc-400">{item.description}</p>
            <p className="mt-4 text-sm text-blue-400">Manage →</p>
          </Link>
        ))}
      </section>

      <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
        <p className="text-sm font-medium text-white">Public event URL</p>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center">
          <code className="min-w-0 flex-1 break-all rounded-lg bg-zinc-950 p-3 text-sm text-zinc-300">
            /event/{event.slug}
          </code>
          <button
            type="button"
            onClick={() =>
              navigator.clipboard
                .writeText(`${window.location.origin}/event/${event.slug}`)
                .then(() => toast.success("Event link copied"))
                .catch(() => toast.error("Could not copy event link"))
            }
            className="rounded-lg border border-zinc-700 px-4 py-2.5 text-sm text-white hover:bg-zinc-800"
          >
            Copy link
          </button>
        </div>
      </section>

      {/* Event details form */}
      <form
        onSubmit={handleSave}
        className="space-y-6 rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 sm:p-6"
      >
        <div>
          <h2 className="text-lg font-semibold text-white">Event details</h2>
          <p className="mt-1 text-sm text-zinc-400">
            Update the information displayed on your event page.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="sm:col-span-2">
            <span className={labelClass()}>Event title *</span>
            <input
              required
              minLength={3}
              maxLength={150}
              value={form.title}
              onChange={(e) => updateField("title", e.target.value)}
              className={inputClass()}
            />
          </label>

          <label className="sm:col-span-2">
            <span className={labelClass()}>Description</span>
            <textarea
              rows={4}
              maxLength={5000}
              value={form.description}
              onChange={(e) => updateField("description", e.target.value)}
              className={inputClass()}
            />
          </label>

          <label>
            <span className={labelClass()}>Category</span>
            <input
              value={form.category}
              onChange={(e) => updateField("category", e.target.value)}
              className={inputClass()}
            />
          </label>

          <label>
            <span className={labelClass()}>Event mode *</span>
            <select
              value={form.mode}
              onChange={(e) =>
                updateField("mode", e.target.value as EventForm["mode"])
              }
              className={inputClass()}
            >
              <option value="OFFLINE">Offline</option>
              <option value="ONLINE">Online</option>
            </select>
          </label>

          <label>
            <span className={labelClass()}>Start date and time *</span>
            <input
              required
              type="datetime-local"
              value={form.startAt}
              onChange={(e) => updateField("startAt", e.target.value)}
              className={inputClass()}
            />
          </label>

          <label>
            <span className={labelClass()}>End date and time *</span>
            <input
              required
              type="datetime-local"
              value={form.endAt}
              onChange={(e) => updateField("endAt", e.target.value)}
              className={inputClass()}
            />
          </label>

          <label className="sm:col-span-2">
            <span className={labelClass()}>Venue / Location</span>
            <input
              value={form.venue}
              onChange={(e) => updateField("venue", e.target.value)}
              className={inputClass()}
            />
          </label>

          <label>
            <span className={labelClass()}>Organizer name</span>
            <input
              value={form.organizerName}
              onChange={(e) => updateField("organizerName", e.target.value)}
              className={inputClass()}
            />
          </label>

          <label>
            <span className={labelClass()}>Contact email</span>
            <input
              type="email"
              value={form.contactEmail}
              onChange={(e) => updateField("contactEmail", e.target.value)}
              className={inputClass()}
            />
          </label>

          <label>
            <span className={labelClass()}>Contact phone</span>
            <input
              type="tel"
              value={form.contactPhone}
              onChange={(e) => updateField("contactPhone", e.target.value)}
              className={inputClass()}
            />
          </label>

          <label>
            <span className={labelClass()}>Maximum registrations</span>
            <input
              type="number"
              min={1}
              step={1}
              value={form.maxRegistrations}
              onChange={(e) => updateField("maxRegistrations", e.target.value)}
              placeholder="Leave empty for unlimited"
              className={inputClass()}
            />
          </label>

          <label>
            <span className={labelClass()}>Banner image URL</span>
            <input
              type="url"
              value={form.bannerUrl}
              onChange={(e) => updateField("bannerUrl", e.target.value)}
              className={inputClass()}
            />
          </label>

          <label>
            <span className={labelClass()}>Event logo URL</span>
            <input
              type="url"
              value={form.logoUrl}
              onChange={(e) => updateField("logoUrl", e.target.value)}
              className={inputClass()}
            />
          </label>
        </div>

        <div className="border-t border-zinc-800 pt-5">
          <h3 className="font-semibold text-white">Registration window</h3>
          <p className="mt-1 text-sm text-zinc-400">
            Set when participants can register. Leave both empty for no date
            restriction.
          </p>

          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            <label>
              <span className={labelClass()}>Registration opens</span>
              <input
                type="datetime-local"
                value={form.registrationStartAt}
                onChange={(e) =>
                  updateField("registrationStartAt", e.target.value)
                }
                className={inputClass()}
              />
            </label>

            <label>
              <span className={labelClass()}>Registration closes</span>
              <input
                type="datetime-local"
                value={form.registrationEndAt}
                onChange={(e) =>
                  updateField("registrationEndAt", e.target.value)
                }
                className={inputClass()}
              />
            </label>
          </div>
        </div>

        <div className="flex justify-end border-t border-zinc-800 pt-5">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Saving changes..." : "Save changes"}
          </button>
        </div>
      </form>
    </main>
  );
}
