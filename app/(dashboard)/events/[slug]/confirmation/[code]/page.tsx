import prisma from "@/lib/prisma";
import { notFound } from "next/navigation";

export default async function RegistrationConfirmationPage({
  params,
}: {
  params: Promise<{ slug: string; code: string }>;
}) {
  const { slug, code } = await params;

  const registration = await prisma.registration.findFirst({
    where: {
      registrationCode: code,
      event: {
        slug,
        status: "PUBLISHED",
      },
    },
    include: {
      event: {
        select: {
          title: true,
          startAt: true,
          venue: true,
          mode: true,
          organizerName: true,
        },
      },
      ticketCategory: {
        select: {
          name: true,
        },
      },
    },
  });

  if (!registration) notFound();

  if (registration.status !== "CONFIRMED") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#09090b] px-4 text-white">
        <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#111116] p-8 text-center">
          <h1 className="text-2xl font-bold">Registration cancelled</h1>
          <p className="mt-3 text-sm text-gray-400">
            This registration is no longer active.
          </p>
        </div>
      </main>
    );
  }

  const eventDate = new Intl.DateTimeFormat("en-IN", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(registration.event.startAt);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#09090b] px-4 py-12 text-white">
      <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#111116] p-7 text-center sm:p-10">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10 text-3xl text-emerald-400">
          ✓
        </div>

        <p className="mt-6 text-sm font-medium text-emerald-400">
          Registration confirmed
        </p>

        <h1 className="mt-2 text-3xl font-bold">
          You're going to {registration.event.title}!
        </h1>

        <p className="mt-3 text-sm leading-6 text-gray-400">
          Your registration has been successfully completed. Keep your
          registration code for future reference.
        </p>

        <div className="mt-8 space-y-4 rounded-xl border border-white/10 p-5 text-left">
          <div>
            <p className="text-xs text-gray-500">Participant</p>
            <p className="mt-1 font-medium">{registration.fullName}</p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Email</p>
            <p className="mt-1 font-medium">{registration.email}</p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Ticket</p>
            <p className="mt-1 font-medium">
              {registration.ticketCategory.name}
            </p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Event date</p>
            <p className="mt-1 font-medium">{eventDate}</p>
          </div>

          <div>
            <p className="text-xs text-gray-500">Registration code</p>
            <p className="mt-1 break-all font-mono font-semibold text-violet-400">
              {registration.registrationCode}
            </p>
          </div>
        </div>

        <a
          href={`/event/${slug}`}
          className="mt-8 block rounded-xl bg-violet-600 px-6 py-3.5 text-sm font-semibold transition hover:bg-violet-500"
        >
          Back to event
        </a>

        <p className="mt-5 text-xs text-gray-500">
          Organized by {registration.event.organizerName}
        </p>
      </div>
    </main>
  );
}
