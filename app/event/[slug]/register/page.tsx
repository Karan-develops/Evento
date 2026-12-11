import prisma from "@/lib/prisma";
import { notFound } from "next/navigation";
import RegistrationForm from "./RegistrationForm";

export const instant = false;

export default async function EventRegistrationPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const event = await prisma.event.findUnique({
    where: { slug },
    include: {
      registrationFields: {
        orderBy: { sortOrder: "asc" },
      },
    },
  });

  if (!event || event.status !== "PUBLISHED") {
    notFound();
  }

  const categories = await prisma.ticketCategory.findMany({
    where: { eventId: event.id },
    orderBy: { createdAt: "asc" },
  });

  const ticketCategories = await Promise.all(
    categories.map(async (category) => {
      const registered = await prisma.registration.count({
        where: {
          ticketCategoryId: category.id,
          status: "CONFIRMED",
        },
      });

      return {
        id: category.id,
        name: category.name,
        description: category.description,
        quantity: category.quantity,
        remaining: Math.max(0, category.quantity - registered),
      };
    }),
  );

  const now = new Date();

  const registrationNotStarted =
    event.registrationStartAt !== null && now < event.registrationStartAt;

  const registrationClosed =
    event.registrationEndAt !== null && now > event.registrationEndAt;

  const eventFullyBooked =
    event.maxRegistrations !== null &&
    (await prisma.registration.count({
      where: { eventId: event.id, status: "CONFIRMED" },
    })) >= event.maxRegistrations;

  const fields = event.registrationFields.map((field) => ({
    key: field.key,
    label: field.label,
    type: field.type,
    required: field.required,
    options: Array.isArray(field.options)
      ? field.options.filter(
          (option): option is string => typeof option === "string",
        )
      : [],
  }));

  return (
    <main className="min-h-screen bg-[#09090b] px-4 py-12 text-white sm:px-8">
      <div className="mx-auto max-w-2xl">
        <a
          href={`/event/${event.slug}`}
          className="text-sm text-violet-400 hover:text-violet-300"
        >
          ← Back to event
        </a>

        <div className="mb-8 mt-8">
          <p className="mb-2 text-sm font-medium text-violet-400">
            Event registration
          </p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {event.title}
          </h1>
          <p className="mt-3 text-sm text-gray-400">
            Complete the form below to reserve your place.
          </p>
        </div>

        {registrationNotStarted ? (
          <div className="rounded-2xl border border-white/10 bg-[#111116] p-6">
            Registration has not started yet.
          </div>
        ) : registrationClosed || eventFullyBooked ? (
          <div className="rounded-2xl border border-white/10 bg-[#111116] p-6">
            Registration for this event is closed.
          </div>
        ) : (
          <RegistrationForm
            slug={event.slug}
            fields={fields}
            categories={ticketCategories}
          />
        )}
      </div>
    </main>
  );
}
