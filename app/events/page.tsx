import Link from "next/link";
import prisma from "@/lib/prisma";
import { CalendarDays, MapPin, ArrowRight } from "lucide-react";
import { connection } from "next/server";

export const instant = false;

export default async function EventsPage() {
  await connection();

  const events = await prisma.event.findMany({
    where: {
      status: "PUBLISHED",
      endAt: { gte: new Date() },
    },
    select: {
      id: true,
      title: true,
      slug: true,
      description: true,
      category: true,
      startAt: true,
      mode: true,
      venue: true,
      bannerUrl: true,
      logoUrl: true,
      organizerName: true,
      organization: {
        select: {
          name: true,
          logoUrl: true,
        },
      },
    },
    orderBy: { startAt: "asc" },
  });

  const formatDate = (date: Date) =>
    new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Kolkata",
    }).format(date);

  return (
    <main className="min-h-screen bg-[#09090b] text-white">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6">
        <Link href="/" className="text-2xl font-bold">
          Evento
        </Link>
        <Link
          href="/"
          className="rounded-xl border border-white/10 px-4 py-2 text-sm hover:bg-white/5"
        >
          Home
        </Link>
      </nav>

      <section className="mx-auto max-w-7xl px-6 pb-20 pt-12">
        <p className="text-sm font-semibold uppercase tracking-widest text-violet-400">
          Discover
        </p>
        <h1 className="mt-3 text-4xl font-bold sm:text-5xl">Explore Events</h1>
        <p className="mt-4 max-w-xl text-zinc-400">
          Find events worth attending and reserve your spot.
        </p>

        {events.length === 0 ? (
          <div className="mt-14 rounded-2xl border border-white/10 p-12 text-center">
            <CalendarDays className="mx-auto size-10 text-zinc-500" />
            <h2 className="mt-5 text-xl font-semibold">
              No upcoming events yet
            </h2>
            <p className="mt-2 text-zinc-400">
              Check back soon for newly published events.
            </p>
          </div>
        ) : (
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <article
                key={event.id}
                className="overflow-hidden rounded-2xl border border-white/10 bg-white/3 transition hover:border-violet-500/40"
              >
                <div className="relative">
                  {event.bannerUrl ? (
                    <img
                      src={event.bannerUrl}
                      alt={`${event.title} banner`}
                      className="h-48 w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-48 items-center justify-center bg-violet-500/10">
                      <CalendarDays className="size-12 text-violet-400" />
                    </div>
                  )}

                  {event.logoUrl && (
                    <div className="absolute bottom-3 left-4 size-16 overflow-hidden rounded-xl border-2 border-white/20 bg-zinc-900">
                      <img
                        src={event.logoUrl}
                        alt={`${event.title} logo`}
                        className="h-full w-full object-contain"
                      />
                    </div>
                  )}
                </div>

                <div className="p-6">
                  <span className="rounded-full bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-300">
                    {event.category}
                  </span>

                  <h2 className="mt-4 text-xl font-semibold">{event.title}</h2>

                  <p className="mt-2 line-clamp-2 text-sm leading-6 text-zinc-400">
                    {event.description}
                  </p>

                  <div className="mt-5 space-y-2 text-sm text-zinc-400">
                    <p className="flex items-center gap-2">
                      <CalendarDays className="size-4 shrink-0" />
                      {formatDate(event.startAt)}
                    </p>
                    <p className="flex items-center gap-2">
                      <MapPin className="size-4 shrink-0" />
                      {event.mode === "ONLINE"
                        ? "Online event"
                        : event.venue || "Venue to be announced"}
                    </p>
                  </div>

                  <p className="mt-4 flex items-center gap-2 text-xs text-zinc-500">
                    {event.organization.logoUrl && (
                      <img
                        src={event.organization.logoUrl}
                        alt={event.organization.name}
                        className="size-7 rounded-full border border-white/10 object-cover"
                      />
                    )}
                    Organized by{" "}
                    {event.organization.name || event.organizerName}
                  </p>

                  <Link
                    href={`/event/${event.slug}`}
                    className="mt-6 inline-flex items-center gap-2 font-semibold text-violet-400 hover:text-violet-300"
                  >
                    View Event <ArrowRight className="size-4" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
