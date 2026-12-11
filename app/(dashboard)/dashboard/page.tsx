import { redirect } from "next/navigation";
import { getSession } from "@/lib/get-session";
import prisma from "@/lib/prisma";
import { SignOutButton } from "@/components/auth/SignOutBtn";
import Link from "next/link";
import { CalendarChevronsRightIcon } from "lucide-react";

export const instant = false;

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default async function DashboardPage() {
  const session = await getSession();

  if (!session) {
    redirect("/sign-in");
  }

  const organization = await prisma.organization.findUnique({
    where: {
      ownerId: session.user.id,
    },
    include: {
      events: {
        orderBy: {
          createdAt: "desc",
        },
      },
    },
  });

  if (!organization) {
    redirect("/sign-up");
  }

  const now = new Date();

  const totalEvents = organization.events.length;

  const activeEvents = organization.events.filter(
    (event) => event.status === "PUBLISHED",
  ).length;

  const upcomingEvents = organization.events
    .filter((event) => event.startAt >= now && event.status !== "CANCELLED")
    .sort((a, b) => a.startAt.getTime() - b.startAt.getTime());

  const pastEvents = organization.events
    .filter((event) => event.endAt < now)
    .sort((a, b) => b.endAt.getTime() - a.endAt.getTime());

  const [totalRegistrations, confirmedRegistrations, recentRegistrations] =
    await prisma.$transaction([
      prisma.registration.count({
        where: {
          event: {
            organizationId: organization.id,
          },
        },
      }),
      prisma.registration.count({
        where: {
          event: {
            organizationId: organization.id,
          },
          status: "CONFIRMED",
        },
      }),
      prisma.registration.findMany({
        where: {
          event: {
            organizationId: organization.id,
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        take: 5,
        select: {
          id: true,
          fullName: true,
          email: true,
          registrationCode: true,
          status: true,
          createdAt: true,
          event: {
            select: {
              id: true,
              title: true,
            },
          },
        },
      }),
    ]);

  const stats = [
    { label: "Total Events", value: totalEvents },
    { label: "Published Events", value: activeEvents },
    { label: "Total Registrations", value: totalRegistrations },
    { label: "Confirmed Registrations", value: confirmedRegistrations },
  ];

  return (
    <main className="min-h-screen bg-[#09090b] p-6 text-white sm:p-10">
      <div className="mx-auto max-w-7xl">
        <Link href="/" className="flex items-center gap-2 text-2xl font-bold">
          Evento
          <CalendarChevronsRightIcon className="size-6 text-violet-400" />
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-zinc-400">Organization dashboard</p>
            <h1 className="mt-2 text-3xl font-bold">
              Welcome, {organization.name}
            </h1>
          </div>
          <div>
            <Link
              href="/events"
              className="rounded-xl py-2.5 text-sm font-medium text-zinc-300 transition hover:text-white"
            >
              Explore Events
            </Link>
            <Link
              href="/dashboard/create"
              className="shrink-0 rounded-xl bg-violet-600 mx-5 px-5 py-3.5 font-semibold transition hover:bg-violet-500"
            >
              Create Event
            </Link>

            <SignOutButton />
          </div>
        </div>

        {/* Dashboard statistics */}
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-white/10 bg-white/3 p-6"
            >
              <p className="text-sm text-zinc-400">{stat.label}</p>
              <p className="mt-3 text-3xl font-bold">{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Upcoming events */}
        <section className="mt-12">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold">Upcoming Events</h2>
              <p className="mt-1 text-sm text-zinc-400">
                Events that are scheduled to start.
              </p>
            </div>
            <span className="text-sm text-zinc-400">
              {upcomingEvents.length} events
            </span>
          </div>

          {upcomingEvents.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-white/15 p-8 text-center">
              <p className="text-zinc-400">No upcoming events.</p>
            </div>
          ) : (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {upcomingEvents.slice(0, 3).map((event) => (
                <Link
                  key={event.id}
                  href={`/events/${event.id}/manage`}
                  className="rounded-2xl border border-white/10 bg-white/3 p-5 transition hover:border-violet-500/40 hover:bg-white/5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-semibold">{event.title}</h3>
                    <span className="text-zinc-500">→</span>
                  </div>
                  <p className="mt-2 text-sm text-zinc-400">
                    {formatDate(event.startAt)}
                  </p>
                  <p className="mt-3 text-xs text-violet-400">{event.status}</p>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="mt-12">
          <h2 className="text-xl font-semibold">Recent Registrations</h2>
          <p className="mt-1 text-sm text-zinc-400">
            The latest people who registered for your events.
          </p>

          {recentRegistrations.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-white/15 p-8 text-center">
              <p className="text-zinc-400">No registrations yet.</p>
            </div>
          ) : (
            <div className="mt-5 overflow-x-auto rounded-2xl border border-white/10">
              <table className="w-full min-w-162.5 text-left text-sm">
                <thead className="bg-white/5 text-zinc-400">
                  <tr>
                    <th className="px-5 py-4 font-medium">Attendee</th>
                    <th className="px-5 py-4 font-medium">Event</th>
                    <th className="px-5 py-4 font-medium">Registered On</th>
                    <th className="px-5 py-4 font-medium">Status</th>
                    <th className="px-5 py-4 font-medium">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {recentRegistrations.map((registration) => (
                    <tr
                      key={registration.id}
                      className="border-t border-white/10"
                    >
                      <td className="px-5 py-4">
                        <p className="font-medium">{registration.fullName}</p>
                        <p className="mt-1 text-xs text-zinc-500">
                          {registration.email}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-zinc-300">
                        {registration.event.title}
                      </td>
                      <td className="px-5 py-4 text-zinc-400">
                        {formatDate(registration.createdAt)}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={
                            registration.status === "CONFIRMED"
                              ? "text-emerald-400"
                              : "text-red-400"
                          }
                        >
                          {registration.status}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <Link
                          href={`/events/${registration.event.id}/participants`}
                          className="text-violet-400 hover:text-violet-300"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* All events */}
        <section className="mt-12">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold">Your Events</h2>
              <p className="mt-1 text-sm text-zinc-400">
                Create and manage your events.
              </p>
            </div>

            <Link
              href="/dashboard/create"
              className="shrink-0 rounded-xl bg-violet-600 px-5 py-2.5 font-semibold transition hover:bg-violet-500"
            >
              Create Event
            </Link>
          </div>

          {organization.events.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-white/15 p-12 text-center">
              <h3 className="text-lg font-semibold">No events yet</h3>
              <p className="mt-2 text-zinc-400">
                Your events will appear here once you create them.
              </p>
            </div>
          ) : (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {organization.events.map((event) => (
                <Link
                  key={event.id}
                  href={`/events/${event.id}/manage`}
                  className="group rounded-2xl border border-white/10 bg-white/3 p-5 transition hover:border-violet-500/40 hover:bg-white/5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-semibold">{event.title}</h3>
                    <span className="text-zinc-500 transition group-hover:translate-x-1 group-hover:text-violet-400">
                      →
                    </span>
                  </div>

                  <p className="mt-2 text-zinc-400">{event.category}</p>

                  <p className="mt-2 text-sm text-zinc-500">
                    {formatDate(event.startAt)}
                  </p>

                  <div className="mt-4 flex items-center justify-between">
                    <p className="text-xs text-violet-400">{event.status}</p>
                    <span className="text-xs text-zinc-500">Manage event</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Past events */}
        <section className="mt-12">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold">Past Events</h2>
              <p className="mt-1 text-sm text-zinc-400">
                Events that have already ended.
              </p>
            </div>
            <span className="text-sm text-zinc-400">
              {pastEvents.length} events
            </span>
          </div>

          {pastEvents.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-white/15 p-8 text-center">
              <p className="text-zinc-400">No past events yet.</p>
            </div>
          ) : (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {pastEvents.slice(0, 3).map((event) => (
                <Link
                  key={event.id}
                  href={`/events/${event.id}/manage`}
                  className="rounded-2xl border border-white/10 bg-white/3 p-5 transition hover:border-violet-500/40 hover:bg-white/5"
                >
                  <h3 className="font-semibold">{event.title}</h3>
                  <p className="mt-2 text-sm text-zinc-400">
                    Ended {formatDate(event.endAt)}
                  </p>
                  <p className="mt-3 text-xs text-zinc-500">{event.status}</p>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
