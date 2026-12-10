"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { Suspense } from "react";
import Link from "next/link";

type SectionType =
  | "HERO"
  | "ABOUT"
  | "SCHEDULE"
  | "SPEAKERS"
  | "SPONSORS"
  | "FAQ"
  | "VENUE"
  | "CONTACT";

type Section = {
  id: string;
  type: SectionType;
  title: string;
  content: string;
  enabled: boolean;
};

type Theme = {
  primaryColor: string;
  backgroundColor: string;
  textColor: string;
  font: "sans" | "serif" | "mono";
};

const sectionTypes: { type: SectionType; label: string }[] = [
  { type: "ABOUT", label: "About the Event" },
  { type: "SCHEDULE", label: "Event Schedule" },
  { type: "SPEAKERS", label: "Speakers / Guests" },
  { type: "SPONSORS", label: "Sponsors" },
  { type: "FAQ", label: "FAQs" },
  { type: "VENUE", label: "Venue Details" },
  { type: "CONTACT", label: "Contact Information" },
];

const initialTheme: Theme = {
  primaryColor: "#7c3aed",
  backgroundColor: "#09090b",
  textColor: "#ffffff",
  font: "sans",
};

function LandingPageBuilderContent() {
  const params = useParams<{ eventId: string }>();
  const eventId = params.eventId;

  const [sections, setSections] = useState<Section[]>([]);
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [template, setTemplate] = useState("default");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(false);

  async function publishEvent() {
    try {
      await savePage();

      const response = await fetch(
        `/api/events/${encodeURIComponent(eventId)}/publish`,
        { method: "POST" },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to publish event");
      }

      toast.success("Event published successfully!");

      window.open(
        `/event/${encodeURIComponent(result.slug)}`,
        "_blank",
        "noopener,noreferrer",
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to publish event",
      );
    }
  }

  const loadPage = useCallback(async () => {
    try {
      const response = await fetch(
        `/api/events/${encodeURIComponent(eventId)}/landing-page`,
        { cache: "no-store" },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to load builder");
      }

      const page = result.landingPage;

      setSections(page.sections as Section[]);
      setTheme(page.theme as Theme);
      setTemplate(page.template);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to load builder",
      );
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    void loadPage();
  }, [loadPage]);

  function updateSection(id: string, updates: Partial<Section>) {
    setSections((previous) =>
      previous.map((section) =>
        section.id === id ? { ...section, ...updates } : section,
      ),
    );
  }

  function addSection(type: SectionType) {
    if (sections.length >= 20) {
      toast.error("Maximum 20 sections allowed");
      return;
    }

    if (sections.some((section) => section.type === type)) {
      toast.error("This section already exists");
      return;
    }

    const label = sectionTypes.find((item) => item.type === type)?.label;

    setSections((previous) => [
      ...previous,
      {
        id: crypto.randomUUID(),
        type,
        title: label || type,
        content: "",
        enabled: true,
      },
    ]);

    toast.success("Section added");
  }

  function removeSection(id: string) {
    setSections((previous) => previous.filter((section) => section.id !== id));
  }

  function moveSection(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;

    if (targetIndex < 0 || targetIndex >= sections.length) return;

    setSections((previous) => {
      const updated = [...previous];

      [updated[index], updated[targetIndex]] = [
        updated[targetIndex],
        updated[index],
      ];

      return updated;
    });
  }

  async function savePage() {
    setSaving(true);

    try {
      const response = await fetch(
        `/api/events/${encodeURIComponent(eventId)}/landing-page`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            template,
            sections,
            theme,
          }),
        },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to save landing page");
      }

      toast.success("Landing page saved successfully!");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to save landing page",
      );
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-[#111118] px-4 py-3  text-white outline-none focus:border-violet-500";

  const sectionClass = "rounded-2xl border border-white/10 bg-[#0d0d14] p-5";

  const fontFamily =
    theme.font === "serif"
      ? "Georgia, serif"
      : theme.font === "mono"
        ? "monospace"
        : "Arial, sans-serif";

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#08080c] text-gray-400">
        Loading landing page builder...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#08080c] px-4 py-8 text-white sm:px-6">
      <div className="mx-auto max-w-7xl">
        <Link
          href={"/dashboard"}
          className="mb-4 cursor-pointer flex items-center gap-2 text-gray-500 transition hover:text-white"
        >
          ← Back to dashboard
        </Link>
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="mb-2  font-medium text-violet-400">
              EVENT MANAGEMENT / PAGE BUILDER
            </p>

            <h1 className="text-3xl font-bold tracking-tight">
              Landing Page Builder
            </h1>

            <p className="mt-2  text-gray-400">
              Design your event page without writing code.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => setPreview(!preview)}
              className="rounded-xl border border-white/10 px-5 py-3  font-medium transition hover:bg-white/5"
            >
              {preview ? "← Back to editor" : "Preview page"}
            </button>

            <button
              onClick={savePage}
              disabled={saving}
              className="rounded-xl bg-violet-600 px-6 py-3  font-semibold transition hover:bg-violet-500 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save changes"}
            </button>

            <button
              onClick={publishEvent}
              className="rounded-xl bg-emerald-600 px-6 py-3 font-semibold transition hover:bg-emerald-500"
            >
              Publish Event
            </button>
          </div>
        </div>

        {preview ? (
          /* Live Preview */
          <div
            className="mx-auto max-w-5xl overflow-hidden rounded-2xl border border-white/10"
            style={{
              backgroundColor: theme.backgroundColor,
              color: theme.textColor,
              fontFamily,
            }}
          >
            {sections
              .filter((section) => section.enabled)
              .map((section) => (
                <section
                  key={section.id}
                  className="border-b border-white/10 px-6 py-14 text-center sm:px-12"
                >
                  {section.type === "HERO" ? (
                    <>
                      <span
                        className="mb-5 inline-block rounded-full px-4 py-2 "
                        style={{
                          backgroundColor: theme.primaryColor,
                        }}
                      >
                        You're invited
                      </span>

                      <h2 className="mb-5 text-4xl font-bold sm:text-6xl">
                        {section.title}
                      </h2>
                    </>
                  ) : (
                    <h2 className="mb-5 text-3xl font-bold">{section.title}</h2>
                  )}

                  <p className="mx-auto max-w-2xl whitespace-pre-wrap text-base opacity-75">
                    {section.content}
                  </p>

                  {section.type === "HERO" && (
                    <button
                      className="mt-8 rounded-xl px-8 py-3 font-semibold text-white"
                      style={{ backgroundColor: theme.primaryColor }}
                    >
                      Register Now
                    </button>
                  )}
                </section>
              ))}
          </div>
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-[1fr_320px]">
            {/* Sections editor */}
            <div className="space-y-5">
              <section className={sectionClass}>
                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <h2 className="font-semibold">Page sections</h2>
                    <p className="mt-1 text-xs text-gray-400">
                      Edit and organize your event page.
                    </p>
                  </div>

                  <span className="text-xs text-gray-400">
                    {sections.length}/20
                  </span>
                </div>

                <div className="space-y-4">
                  {sections.map((section, index) => (
                    <div
                      key={section.id}
                      className="rounded-xl border border-white/10 bg-[#111118] p-4"
                    >
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/10  font-bold text-violet-400">
                            {index + 1}
                          </span>

                          <div>
                            <p className=" font-semibold">
                              {sectionTypes.find(
                                (item) => item.type === section.type,
                              )?.label || "Hero Banner"}
                            </p>

                            <p className="text-xs text-gray-500">
                              {section.enabled ? "Visible" : "Hidden"}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => moveSection(index, -1)}
                            disabled={index === 0}
                            aria-label="Move section up"
                            className="rounded-lg border border-white/10 px-3 py-2  disabled:opacity-30"
                          >
                            ↑
                          </button>

                          <button
                            onClick={() => moveSection(index, 1)}
                            disabled={index === sections.length - 1}
                            aria-label="Move section down"
                            className="rounded-lg border border-white/10 px-3 py-2  disabled:opacity-30"
                          >
                            ↓
                          </button>

                          <button
                            onClick={() =>
                              updateSection(section.id, {
                                enabled: !section.enabled,
                              })
                            }
                            className="rounded-lg border border-white/10 px-3 py-2 text-xs"
                          >
                            {section.enabled ? "Hide" : "Show"}
                          </button>

                          <button
                            onClick={() => removeSection(section.id)}
                            className="rounded-lg border border-red-500/20 px-3 py-2 text-xs text-red-400 hover:bg-red-500/10"
                          >
                            Remove
                          </button>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div>
                          <label className="mb-2 block text-xs text-gray-400">
                            Section heading
                          </label>

                          <input
                            className={inputClass}
                            value={section.title}
                            maxLength={150}
                            onChange={(e) =>
                              updateSection(section.id, {
                                title: e.target.value,
                              })
                            }
                          />
                        </div>

                        <div>
                          <label className="mb-2 block text-xs text-gray-400">
                            Section content
                          </label>

                          <textarea
                            className={`${inputClass} resize-y`}
                            rows={3}
                            maxLength={10000}
                            value={section.content}
                            onChange={(e) =>
                              updateSection(section.id, {
                                content: e.target.value,
                              })
                            }
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            {/* Customization sidebar */}
            <aside className="space-y-5 lg:sticky lg:top-6">
              <section className={sectionClass}>
                <h2 className="mb-4 font-semibold">Add a section</h2>

                <div className="space-y-2">
                  {sectionTypes.map((item) => {
                    const exists = sections.some(
                      (section) => section.type === item.type,
                    );

                    return (
                      <button
                        key={item.type}
                        disabled={exists || sections.length >= 20}
                        onClick={() => addSection(item.type)}
                        className="flex w-full items-center justify-between rounded-xl border border-white/10 px-4 py-3 text-left  transition hover:border-violet-500/40 hover:bg-violet-500/5 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {item.label}
                        <span className="text-violet-400">
                          {exists ? "✓" : "+"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className={sectionClass}>
                <h2 className="mb-4 font-semibold">Appearance</h2>

                <div className="space-y-4">
                  <div>
                    <label className="mb-2 block text-xs text-gray-400">
                      Primary color
                    </label>

                    <input
                      type="color"
                      value={theme.primaryColor}
                      onChange={(e) =>
                        setTheme((previous) => ({
                          ...previous,
                          primaryColor: e.target.value,
                        }))
                      }
                      className="h-11 w-full cursor-pointer rounded-lg bg-transparent"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-xs text-gray-400">
                      Background color
                    </label>

                    <input
                      type="color"
                      value={theme.backgroundColor}
                      onChange={(e) =>
                        setTheme((previous) => ({
                          ...previous,
                          backgroundColor: e.target.value,
                        }))
                      }
                      className="h-11 w-full cursor-pointer rounded-lg bg-transparent"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-xs text-gray-400">
                      Text color
                    </label>

                    <input
                      type="color"
                      value={theme.textColor}
                      onChange={(e) =>
                        setTheme((previous) => ({
                          ...previous,
                          textColor: e.target.value,
                        }))
                      }
                      className="h-11 w-full cursor-pointer rounded-lg bg-transparent"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-xs text-gray-400">
                      Font family
                    </label>

                    <select
                      value={theme.font}
                      onChange={(e) =>
                        setTheme((previous) => ({
                          ...previous,
                          font: e.target.value as Theme["font"],
                        }))
                      }
                      className={inputClass}
                    >
                      <option value="sans">Sans Serif</option>
                      <option value="serif">Serif</option>
                      <option value="mono">Monospace</option>
                    </select>
                  </div>
                </div>
              </section>

              <section className={sectionClass}>
                <h2 className="mb-3 font-semibold">Template</h2>

                <select
                  value={template}
                  onChange={(e) => setTemplate(e.target.value)}
                  className={inputClass}
                  disabled
                >
                  <option value="default">Default Template</option>
                </select>

                <p className="mt-2 text-xs text-gray-500">
                  More templates can be added later.
                </p>
              </section>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}

export default function LandingPageBuilder() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#08080c] text-gray-400">
          Loading landing page builder...
        </div>
      }
    >
      <LandingPageBuilderContent />
    </Suspense>
  );
}
