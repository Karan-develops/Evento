import prisma from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

export const instant = false;

type SectionType =
  | "HERO"
  | "ABOUT"
  | "SCHEDULE"
  | "SPEAKERS"
  | "SPONSORS"
  | "FAQ"
  | "VENUE"
  | "CONTACT";

type LandingSection = {
  id: string;
  type: SectionType;
  title: string;
  content: string;
  enabled: boolean;
};

type LandingTheme = {
  primaryColor: string;
  backgroundColor: string;
  textColor: string;
  font: "sans" | "serif" | "mono";
};

const defaultTheme: LandingTheme = {
  primaryColor: "#6366f1",
  backgroundColor: "#09090b",
  textColor: "#fafafa",
  font: "sans",
};

const validSectionTypes: SectionType[] = [
  "HERO",
  "ABOUT",
  "SCHEDULE",
  "SPEAKERS",
  "SPONSORS",
  "FAQ",
  "VENUE",
  "CONTACT",
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getSections(value: unknown): LandingSection[] {
  if (!Array.isArray(value)) return [];

  return value.filter((item): item is LandingSection => {
    if (!isRecord(item)) return false;

    return (
      typeof item.id === "string" &&
      typeof item.type === "string" &&
      validSectionTypes.includes(item.type as SectionType) &&
      typeof item.title === "string" &&
      typeof item.content === "string" &&
      typeof item.enabled === "boolean"
    );
  });
}

function getTheme(value: unknown): LandingTheme {
  if (!isRecord(value)) return defaultTheme;

  const isHexColor = (color: unknown): color is string =>
    typeof color === "string" && /^#[0-9a-fA-F]{6}$/.test(color);

  return {
    primaryColor: isHexColor(value.primaryColor)
      ? value.primaryColor
      : defaultTheme.primaryColor,
    backgroundColor: isHexColor(value.backgroundColor)
      ? value.backgroundColor
      : defaultTheme.backgroundColor,
    textColor: isHexColor(value.textColor)
      ? value.textColor
      : defaultTheme.textColor,
    font: value.font === "serif" || value.font === "mono" ? value.font : "sans",
  };
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export default async function PublicEventPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  await connection();

  const event = await prisma.event.findUnique({
    where: { slug },
    include: {
      landingPage: true,
    },
  });

  // Only published events are publicly accessible.
  if (!event || event.status !== "PUBLISHED") {
    notFound();
  }

  const sections = getSections(event.landingPage?.sections);
  const theme = getTheme(event.landingPage?.theme);

  const enabledSections = sections.filter((section) => section.enabled);

  const fontFamily = {
    sans: "Arial, Helvetica, sans-serif",
    serif: "Georgia, serif",
    mono: "monospace",
  }[theme.font];

  return (
    <main
      className="min-h-screen"
      style={{
        backgroundColor: theme.backgroundColor,
        color: theme.textColor,
        fontFamily,
      }}
    >
      <nav className="border-b border-white/10">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <span className="text-xl font-bold tracking-tight">
            {event.organizerName || "Event"}
          </span>

          <Link
            href={`/event/${event.slug}/register`}
            className="rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-80"
            style={{ backgroundColor: theme.primaryColor }}
          >
            Register Now
          </Link>
        </div>
      </nav>

      <div className="mx-auto max-w-6xl px-6">
        {enabledSections.map((section) => {
          if (section.type === "HERO") {
            return (
              <section key={section.id} className="py-24 text-center md:py-32">
                {event.bannerUrl && (
                  <div className="mb-10 overflow-hidden rounded-2xl">
                    <img
                      src={event.bannerUrl}
                      alt={event.title}
                      className="max-h-120 w-full object-cover"
                    />
                  </div>
                )}

                <p
                  className="mb-5 text-sm font-semibold uppercase tracking-[0.25em]"
                  style={{ color: theme.primaryColor }}
                >
                  {event.category}
                </p>

                <h1 className="mx-auto max-w-4xl text-4xl font-bold tracking-tight md:text-6xl">
                  {event.title}
                </h1>

                <p className="mx-auto mt-6 max-w-2xl text-base leading-8 opacity-70 md:text-lg">
                  {section.content || event.description}
                </p>

                <Link
                  href={`/event/${event.slug}/register`}
                  className="mt-9 inline-flex rounded-xl px-8 py-3.5 font-semibold text-white transition-opacity hover:opacity-80"
                  style={{ backgroundColor: theme.primaryColor }}
                >
                  Register for Event
                </Link>
              </section>
            );
          }

          return (
            <section
              key={section.id}
              className="border-t border-white/10 py-16 md:py-20"
            >
              <div className="mx-auto max-w-3xl">
                <h2
                  className="mb-6 text-2xl font-bold md:text-3xl"
                  style={{ color: theme.primaryColor }}
                >
                  {section.title}
                </h2>

                {section.type === "SCHEDULE" && (
                  <div className="mb-6 space-y-3 rounded-xl border border-white/10 p-5">
                    <p className="font-medium">{formatDate(event.startAt)}</p>
                    <p className="text-sm opacity-60">
                      Ends: {formatDate(event.endAt)}
                    </p>
                  </div>
                )}

                {section.type === "VENUE" && (
                  <p className="mb-4 text-sm opacity-70">
                    {event.mode === "ONLINE"
                      ? "Online event"
                      : event.venue || "Venue to be announced"}
                  </p>
                )}

                {section.type === "CONTACT" && (
                  <div className="mb-4 space-y-2 text-sm opacity-70">
                    {event.contactEmail && <p>Email: {event.contactEmail}</p>}
                    {event.contactPhone && <p>Phone: {event.contactPhone}</p>}
                  </div>
                )}

                <p className="whitespace-pre-line leading-8 opacity-75">
                  {section.content}
                </p>
              </div>
            </section>
          );
        })}

        <section className="border-t border-white/10 py-12">
          <div className="grid gap-6 rounded-2xl border border-white/10 p-6 md:grid-cols-3">
            <div>
              <p className="text-sm opacity-50">Starts</p>
              <p className="mt-2 font-medium">{formatDate(event.startAt)}</p>
            </div>

            <div>
              <p className="text-sm opacity-50">Event mode</p>
              <p className="mt-2 font-medium">
                {event.mode === "ONLINE" ? "Online" : "Offline"}
              </p>
            </div>

            <div>
              <p className="text-sm opacity-50">Organized by</p>
              <p className="mt-2 font-medium">{event.organizerName}</p>
            </div>
          </div>
        </section>

        <section
          id="register"
          className="border-t border-white/10 py-20 text-center"
        >
          <h2 className="text-3xl font-bold">Ready to join us?</h2>

          <p className="mt-4 opacity-60">
            Reserve your place at {event.title}.
          </p>

          <Link
            href={`/event/${event.slug}/register`}
            className="mt-8 inline-flex rounded-xl px-8 py-3.5 font-semibold text-white transition-opacity hover:opacity-80"
            style={{ backgroundColor: theme.primaryColor }}
          >
            Register Now →
          </Link>
        </section>
      </div>

      <footer className="border-t border-white/10 px-6 py-8 text-center text-sm opacity-50">
        © {new Date().getFullYear()} {event.organizerName}. All rights reserved.
      </footer>
    </main>
  );
}
