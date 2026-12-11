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
  registrationClosed: boolean;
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
  const [actionLoading, setActionLoading] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [bannerPreview, setBannerPreview] = useState("");
  const [logoPreview, setLogoPreview] = useState("");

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

  async function handleImageUpload(
    file: File,
    type: "event-logo" | "event-banner",
  ) {
    const setUploading =
      type === "event-logo" ? setUploadingLogo : setUploadingBanner;

    const setPreview =
      type === "event-logo" ? setLogoPreview : setBannerPreview;

    const field = type === "event-logo" ? "logoUrl" : "bannerUrl";

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Only JPG, PNG and WebP images are allowed");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be smaller than 5 MB");
      return;
    }

    setUploading(true);

    try {
      const uploadData = new FormData();
      uploadData.append("file", file);
      uploadData.append("type", type);
      uploadData.append("eventId", eventId);

      const response = await fetch("/api/uploads", {
        method: "POST",
        body: uploadData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Image upload failed");
      }

      updateField(field, result.url);

      setPreview(result.url);
      toast.success(
        type === "event-logo"
          ? "Event logo uploaded successfully"
          : "Event banner uploaded successfully",
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Image upload failed",
      );
    } finally {
      setUploading(false);
    }
  }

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

  async function handleRegistrationToggle() {
    if (!event) return;

    setActionLoading(true);

    try {
      const response = await fetch(`/api/events/${eventId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          registrationClosed: !event.registrationClosed,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Failed to update registration status",
        );
      }

      toast.success(
        event.registrationClosed
          ? "Registrations reopened"
          : "Registrations closed",
      );

      await loadEvent();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Something went wrong",
      );
    } finally {
      setActionLoading(false);
    }
  }

  async function handlePublishToggle() {
    if (!event) return;

    const isPublished = event.status === "PUBLISHED";

    if (
      isPublished &&
      !window.confirm(
        "Unpublish this event? Its public page will become unavailable.",
      )
    ) {
      return;
    }

    setActionLoading(true);

    try {
      const response = await fetch(`/api/events/${eventId}/publish`, {
        method: isPublished ? "PATCH" : "POST",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || result.message || "Publish action failed",
        );
      }

      toast.success(result.message || "Event status updated");
      await loadEvent();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Action failed");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleCancelEvent() {
    if (
      !window.confirm(
        "Cancel this event? Registrations will be closed and confirmed participants will be marked as cancelled.",
      )
    ) {
      return;
    }

    setActionLoading(true);

    try {
      const response = await fetch(`/api/events/${eventId}/cancel`, {
        method: "POST",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to cancel event");
      }

      toast.success(
        `Event cancelled. ${result.cancelledRegistrations} registrations cancelled.`,
      );

      await loadEvent();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Action failed");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleDeleteEvent() {
    if (
      !window.confirm(
        "Permanently delete this event and ALL its registration records? This cannot be undone.",
      )
    ) {
      return;
    }

    setActionLoading(true);

    try {
      const response = await fetch(`/api/events/${eventId}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to delete event");
      }

      toast.success("Event deleted successfully");
      router.push("/dashboard");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Action failed");
      setActionLoading(false);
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
      <div className="p-8 text-center text-zinc-400">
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
    <main className="mx-auto w-full bg-black space-y-8 p-4 sm:p-6 lg:p-8">
      <div>
        <Link href="/dashboard" className="text-zinc-400 hover:text-white">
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

      <section className="space-y-5 rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
        <div>
          <h2 className="text-lg font-semibold text-white">Event actions</h2>
          <p className="mt-1 text-sm text-zinc-400">
            Control registrations and manage your event's publishing status.
          </p>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-medium text-white">Registration status</p>
            <p className="mt-1 text-sm text-zinc-400">
              {event.registrationClosed
                ? "New registrations are currently blocked."
                : "Participants can register when the event is published and within its registration window."}
            </p>
          </div>

          <button
            type="button"
            disabled={actionLoading || event.status === "CANCELLED"}
            onClick={handleRegistrationToggle}
            className="rounded-lg border border-zinc-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
          >
            {event.registrationClosed
              ? "Reopen registrations"
              : "Close registrations"}
          </button>
        </div>

        <div className="border-t border-zinc-800 pt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-medium text-white">Publishing</p>
            <p className="mt-1 text-sm text-zinc-400">
              {event.status === "PUBLISHED"
                ? "Your event is publicly visible."
                : event.status === "CANCELLED"
                  ? "Cancelled events cannot be published."
                  : "Your event is currently a draft."}
            </p>
          </div>

          <button
            type="button"
            disabled={actionLoading || event.status === "CANCELLED"}
            onClick={handlePublishToggle}
            className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
          >
            {event.status === "PUBLISHED" ? "Unpublish event" : "Publish event"}
          </button>
        </div>

        <div className="border-t border-red-900/50 pt-4">
          <h3 className="font-semibold text-red-400">Danger zone</h3>
          <p className="mt-1 text-sm text-zinc-400">
            Cancelling preserves participant records. Deleting permanently
            removes the event and its registrations.
          </p>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={actionLoading || event.status === "CANCELLED"}
              onClick={handleCancelEvent}
              className="rounded-lg border border-red-500/50 px-4 py-2.5 text-sm font-medium text-red-400 hover:bg-red-500/10 disabled:opacity-50"
            >
              Cancel event
            </button>

            <button
              type="button"
              disabled={actionLoading}
              onClick={handleDeleteEvent}
              className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50"
            >
              Delete permanently
            </button>
          </div>
        </div>

        {actionLoading && (
          <p className="text-xs text-zinc-500">Processing event action...</p>
        )}
      </section>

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

          <div>
            <label className={labelClass()}>Event banner</label>

            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={uploadingBanner}
              onChange={(e) => {
                const file = e.target.files?.[0];

                if (file) {
                  handleImageUpload(file, "event-banner");
                }

                e.target.value = "";
              }}
              className={inputClass()}
            />

            {(bannerPreview || form.bannerUrl) && (
              <img
                src={bannerPreview || form.bannerUrl}
                alt="Event banner preview"
                className="mt-3 h-32 w-full rounded-lg border border-zinc-700 object-cover"
              />
            )}

            <p className="mt-1 text-xs text-zinc-500">
              {uploadingBanner
                ? "Uploading banner..."
                : "JPG, PNG or WebP · Max 5 MB"}
            </p>
          </div>

          <div>
            <label className={labelClass()}>Event logo</label>

            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={uploadingLogo}
              onChange={(e) => {
                const file = e.target.files?.[0];

                if (file) {
                  handleImageUpload(file, "event-logo");
                }

                e.target.value = "";
              }}
              className={inputClass()}
            />

            {(logoPreview || form.logoUrl) && (
              <img
                src={logoPreview || form.logoUrl}
                alt="Event logo preview"
                className="mt-3 size-24 rounded-lg border border-zinc-700 object-cover"
              />
            )}

            <p className="mt-1 text-xs text-zinc-500">
              {uploadingLogo
                ? "Uploading logo..."
                : "JPG, PNG or WebP · Max 5 MB"}
            </p>
          </div>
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
            disabled={saving || uploadingBanner || uploadingLogo}
            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Saving changes..." : "Save changes"}
          </button>
        </div>
      </form>
    </main>
  );
}
