import { redirect } from "next/navigation";
import { getSession } from "@/lib/get-session";
import prisma from "@/lib/prisma";
import { SignOutButton } from "@/components/auth/SignOutBtn";
import Link from "next/link";

export const instant = false;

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

  const totalEvents = organization.events.length;

  const activeEvents = organization.events.filter(
    (event: any) => event.status === "PUBLISHED",
  ).length;

  const totalRegistrations = await prisma.registration.count({
    where: {
      event: {
        organizationId: organization.id,
      },
    },
  });

  return (
    <main className="min-h-screen bg-[#09090b] p-6 text-white sm:p-10">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p>Organization dashboard</p>
            <h1 className="mt-2 text-3xl font-bold">
              Welcome, {organization.name}
            </h1>
          </div>

          <SignOutButton />
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-3">
          {[
            { label: "Total Events", value: totalEvents },
            { label: "Active Events", value: activeEvents },
            { label: "Registrations", value: totalRegistrations },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-white/10 bg-white/3 p-6"
            >
              <p className=" text-zinc-400">{stat.label}</p>
              <p className="mt-3 text-3xl font-bold">{stat.value}</p>
            </div>
          ))}
        </div>

        <section className="mt-12">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Your Events</h2>
            <button className="rounded-xl bg-violet-600 px-5 py-2.5 cursor-pointer font-semibold hover:bg-violet-500">
              <Link href="/dashboard/create">Create Event</Link>
            </button>
          </div>

          {organization.events.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-white/15 p-12 text-center">
              <h3 className="text-lg font-semibold">No events yet</h3>
              <p className="mt-2  text-zinc-400">
                Your events will appear here once you create them.
              </p>
            </div>
          ) : (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {organization.events.map((event: any) => (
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

                  <div className="mt-4 flex items-center justify-between">
                    <p className="text-xs text-violet-400">{event.status}</p>
                    <span className="text-xs text-zinc-500">Manage event</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
