import { Suspense } from "react";
import Link from "next/link";
import {
  CalendarDays,
  ArrowRight,
  Users,
  Ticket,
  CalendarChevronsRightIcon,
} from "lucide-react";
import { getSession } from "@/lib/get-session";
import { SignOutButton } from "@/components/auth/SignOutBtn";

export default function Home() {
  return (
    <Suspense fallback={<HomeFallback />}>
      <HomeContent />
    </Suspense>
  );
}

function HomeFallback() {
  return (
    <main className="min-h-screen bg-[#09090b] text-white">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 sm:px-10">
        <Link href="/" className="flex items-center gap-2 text-2xl font-bold">
          Evento
          <CalendarChevronsRightIcon className="size-6 text-violet-400" />
        </Link>
      </nav>
    </main>
  );
}

async function HomeContent() {
  const session = await getSession();

  return (
    <main className="min-h-screen overflow-hidden bg-[#09090b] text-white">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 sm:px-10">
        <Link href="/" className="flex items-center gap-2 text-2xl font-bold">
          Evento
          <CalendarChevronsRightIcon className="size-6 text-violet-400" />
        </Link>

        <div className="flex items-center gap-3">
          <Link
            href="/events"
            className="rounded-xl px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:text-white"
          >
            Explore Events
          </Link>
          {session ? (
            <>
              <Link
                href="/dashboard"
                className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium transition hover:bg-white/5"
              >
                Dashboard
              </Link>
              <SignOutButton />
            </>
          ) : (
            <>
              <Link
                href="/sign-in"
                className="rounded-xl px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:text-white"
              >
                Sign in
              </Link>
              <Link
                href="/sign-up"
                className="rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold transition hover:bg-violet-500"
              >
                Get Started
              </Link>
            </>
          )}
        </div>
      </nav>

      {/* Hero */}
      <section className="relative mx-auto flex max-w-7xl flex-col items-center px-6 pb-24 pt-24 text-center sm:px-10 sm:pt-32">
        <div className="pointer-events-none absolute left-1/2 top-10 z-0 h-80 w-80 -translate-x-1/2 rounded-full bg-violet-600/15 blur-[120px]" />

        <div className="relative z-10">
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-violet-500/20 bg-violet-500/10 px-4 py-2 text-sm text-violet-300">
            <CalendarDays className="size-4" />
            Your events, organized in one place
          </div>

          <h1 className="mx-auto max-w-4xl text-5xl font-bold leading-tight tracking-tight sm:text-6xl lg:text-7xl">
            Plan events.
            <span className="block bg-linear-to-r from-violet-400 to-fuchsia-400 bg-clip-text text-transparent">
              Bring people together.
            </span>
          </h1>

          <p className="mx-auto mt-7 max-w-2xl text-base leading-8 text-zinc-400 sm:text-lg">
            Evento helps organizations create beautiful event pages, manage
            registrations, configure ticket categories, and keep track of
            attendees — all from one dashboard.
          </p>

          <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
            <Link
              href={session ? "/dashboard/create" : "/sign-up"}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-7 py-3.5 font-semibold transition hover:bg-violet-500"
            >
              {session ? "Create an Event" : "Organizer ? Get Started"}
              <ArrowRight className="size-4" />
            </Link>

            <Link
              href={session ? "/dashboard" : "/events"}
              className="inline-flex items-center justify-center rounded-xl border border-white/10 px-7 py-3.5 font-semibold transition hover:bg-white/5"
            >
              {session ? "Manage Events" : "Events"}
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-6 pb-24 sm:px-10">
        <div className="mb-12 text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-violet-400">
            Everything you need
          </p>
          <h2 className="mt-3 text-3xl font-bold sm:text-4xl">
            One platform. Complete event management.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-zinc-400">
            From creating an event to managing registrations, Evento keeps your
            entire workflow connected.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-white/3 p-7 transition hover:border-violet-500/30">
            <div className="mb-5 flex size-12 items-center justify-center rounded-xl bg-violet-500/10 text-violet-400">
              <CalendarDays className="size-6" />
            </div>
            <h3 className="text-lg font-semibold">Create & Publish Events</h3>
            <p className="mt-3 leading-7 text-zinc-400">
              Create events and build public landing pages with customizable
              sections and themes.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/3 p-7 transition hover:border-violet-500/30">
            <div className="mb-5 flex size-12 items-center justify-center rounded-xl bg-violet-500/10 text-violet-400">
              <Ticket className="size-6" />
            </div>
            <h3 className="text-lg font-semibold">Manage Registrations</h3>
            <p className="mt-3 leading-7 text-zinc-400">
              Configure registration forms and ticket categories, and let
              attendees register online.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/3 p-7 transition hover:border-violet-500/30">
            <div className="mb-5 flex size-12 items-center justify-center rounded-xl bg-violet-500/10 text-violet-400">
              <Users className="size-6" />
            </div>
            <h3 className="text-lg font-semibold">Track Your Attendees</h3>
            <p className="mt-3 leading-7 text-zinc-400">
              View participants, monitor registration activity, and export
              attendee information.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-6 mb-20 rounded-3xl border border-violet-500/20 bg-linear-to-r from-violet-600/15 to-fuchsia-600/5 px-6 py-16 text-center sm:mx-10">
        <h2 className="text-3xl font-bold sm:text-4xl">
          Ready to organize your next event?
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-zinc-400">
          Get started with Evento and manage your events from creation to
          registration.
        </p>
        <Link
          href={session ? "/dashboard/create" : "/sign-up"}
          className="mt-8 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-7 py-3.5 font-semibold transition hover:bg-violet-500"
        >
          {session ? "Create an Event" : "Create Your Organization"}
          <ArrowRight className="size-4" />
        </Link>
      </section>
    </main>
  );
}
