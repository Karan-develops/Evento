import { randomBytes } from "node:crypto";
import { Prisma } from "@/lib/generated/prisma";
import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

type RouteContext = {
  params: Promise<{ slug: string }>;
};

const submissionSchema = z.object({
  ticketCategoryId: z.string().min(1),
  answers: z.record(z.string(), z.unknown()),
});

class RegistrationError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

function normalizeEmail(value: unknown) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

function validateAnswer(
  field: {
    key: string;
    label: string;
    type: string;
    required: boolean;
    options: unknown;
  },
  value: unknown,
): string | string[] | number | null {
  if (value === undefined || value === null || value === "") {
    if (field.required) {
      throw new RegistrationError(`${field.label} is required.`, 400);
    }
    return null;
  }

  const text = typeof value === "string" ? value.trim() : "";

  switch (field.type) {
    case "SHORT_TEXT":
    case "LONG_TEXT":
    case "PHONE":
    case "EMAIL":
    case "DATE": {
      if (!text) {
        if (field.required) {
          throw new RegistrationError(`${field.label} is required.`, 400);
        }
        return null;
      }

      if (field.type === "SHORT_TEXT" && text.length > 200) {
        throw new RegistrationError(`${field.label} is too long.`, 400);
      }

      if (field.type === "LONG_TEXT" && text.length > 5000) {
        throw new RegistrationError(`${field.label} is too long.`, 400);
      }

      if (field.type === "EMAIL") {
        const emailSchema = z.string().email();
        if (!emailSchema.safeParse(text).success) {
          throw new RegistrationError(`Enter a valid ${field.label}.`, 400);
        }
      }

      if (field.type === "PHONE" && !/^[+()\d\s.-]{7,20}$/.test(text)) {
        throw new RegistrationError(`Enter a valid ${field.label}.`, 400);
      }

      if (field.type === "DATE") {
        const date = new Date(`${text}T00:00:00.000Z`);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(text) || Number.isNaN(date.getTime())) {
          throw new RegistrationError(`Enter a valid ${field.label}.`, 400);
        }
      }

      return text;
    }

    case "NUMBER": {
      const number = typeof value === "number" ? value : Number(value);
      if (!Number.isFinite(number)) {
        throw new RegistrationError(`${field.label} must be a number.`, 400);
      }
      return number;
    }

    case "DROPDOWN":
    case "RADIO": {
      const options = Array.isArray(field.options)
        ? field.options.filter(
            (option): option is string => typeof option === "string",
          )
        : [];

      if (!text || !options.includes(text)) {
        throw new RegistrationError(
          `Choose a valid option for ${field.label}.`,
          400,
        );
      }

      return text;
    }

    case "CHECKBOX": {
      const options = Array.isArray(field.options)
        ? field.options.filter(
            (option): option is string => typeof option === "string",
          )
        : [];

      if (
        !Array.isArray(value) ||
        value.some(
          (item) => typeof item !== "string" || !options.includes(item),
        )
      ) {
        throw new RegistrationError(
          `Choose valid options for ${field.label}.`,
          400,
        );
      }

      const selected = [...new Set(value as string[])];

      if (field.required && selected.length === 0) {
        throw new RegistrationError(`${field.label} is required.`, 400);
      }

      return selected;
    }

    default:
      throw new RegistrationError(
        `Unsupported field type: ${field.type}.`,
        400,
      );
  }
}

function isPrismaError(error: unknown, code: string) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === code
  );
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { slug } = await context.params;

    const body = await request.json().catch(() => null);
    const parsed = submissionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { message: "Invalid registration details." },
        { status: 400 },
      );
    }

    const { ticketCategoryId, answers } = parsed.data;

    const event = await prisma.event.findUnique({
      where: { slug },
      include: {
        registrationFields: { orderBy: { sortOrder: "asc" } },
      },
    });

    if (!event || event.status !== "PUBLISHED") {
      return NextResponse.json(
        { message: "This event is not available for registration." },
        { status: 404 },
      );
    }

    if (event.registrationClosed) {
      return NextResponse.json(
        {
          message:
            "Registration for this event has been closed by the organizer.",
        },
        { status: 400 },
      );
    }

    const now = new Date();

    if (event.registrationStartAt && now < event.registrationStartAt) {
      return NextResponse.json(
        { message: "Registration has not started yet." },
        { status: 400 },
      );
    }

    if (event.registrationEndAt && now > event.registrationEndAt) {
      return NextResponse.json(
        { message: "Registration for this event has closed." },
        { status: 400 },
      );
    }

    if (event.registrationFields.length === 0) {
      return NextResponse.json(
        { message: "The organizer has not configured the registration form." },
        { status: 400 },
      );
    }

    const normalizedAnswers: Record<string, string | string[] | number | null> =
      {};

    for (const field of event.registrationFields) {
      normalizedAnswers[field.key] = validateAnswer(field, answers[field.key]);
    }

    // These values are required by the Registration database model.
    const fullName = normalizedAnswers.full_name;
    const email = normalizeEmail(normalizedAnswers.email);
    const phone = normalizedAnswers.phone;

    if (
      typeof fullName !== "string" ||
      !fullName ||
      !email ||
      typeof phone !== "string" ||
      !phone
    ) {
      return NextResponse.json(
        {
          message:
            "The event form must include required Full Name, Email Address, and Phone Number fields.",
        },
        { status: 400 },
      );
    }

    const registrationCode = `EVT-${randomBytes(16).toString("hex").toUpperCase()}`;

    // Serializable transactions prevent concurrent registrations from
    // exceeding ticket or event capacity.
    let registration;

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        registration = await prisma.$transaction(
          async (tx) => {
            const currentEvent = await tx.event.findUnique({
              where: { id: event.id },
              select: {
                status: true,
                registrationClosed: true,
                registrationStartAt: true,
                registrationEndAt: true,
                maxRegistrations: true,
              },
            });

            if (!currentEvent || currentEvent.status !== "PUBLISHED") {
              throw new RegistrationError("This event is not available.", 404);
            }

            if (currentEvent.registrationClosed) {
              throw new RegistrationError(
                "Registration for this event has been closed by the organizer.",
                400,
              );
            }

            const transactionNow = new Date();

            if (
              currentEvent.registrationStartAt &&
              transactionNow < currentEvent.registrationStartAt
            ) {
              throw new RegistrationError(
                "Registration has not started yet.",
                400,
              );
            }

            if (
              currentEvent.registrationEndAt &&
              transactionNow > currentEvent.registrationEndAt
            ) {
              throw new RegistrationError("Registration has closed.", 400);
            }

            const category = await tx.ticketCategory.findFirst({
              where: {
                id: ticketCategoryId,
                eventId: event.id,
              },
              select: { id: true, quantity: true },
            });

            if (!category) {
              throw new RegistrationError("Invalid ticket category.", 400);
            }

            const [categoryCount, eventCount] = await Promise.all([
              tx.registration.count({
                where: {
                  ticketCategoryId: category.id,
                  status: "CONFIRMED",
                },
              }),
              tx.registration.count({
                where: {
                  eventId: event.id,
                  status: "CONFIRMED",
                },
              }),
            ]);

            if (categoryCount >= category.quantity) {
              throw new RegistrationError(
                "This ticket category is sold out.",
                409,
              );
            }

            if (
              currentEvent.maxRegistrations !== null &&
              eventCount >= currentEvent.maxRegistrations
            ) {
              throw new RegistrationError("This event is fully booked.", 409);
            }

            return tx.registration.create({
              data: {
                registrationCode,
                eventId: event.id,
                ticketCategoryId: category.id,
                fullName,
                email,
                phone,
                answers: normalizedAnswers as Prisma.InputJsonValue,
                status: "CONFIRMED",
              },
              select: {
                registrationCode: true,
                fullName: true,
                email: true,
              },
            });
          },
          { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
        );

        break;
      } catch (error) {
        if (error instanceof RegistrationError) throw error;

        if (isPrismaError(error, "P2034") && attempt < 2) {
          continue;
        }

        throw error;
      }
    }

    if (!registration) {
      throw new RegistrationError(
        "Registration is busy right now. Please try again.",
        503,
      );
    }

    return NextResponse.json(
      {
        message: "Registration successful.",
        registration,
        redirectUrl: `/event/${slug}/confirmation/${registration.registrationCode}`,
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof RegistrationError) {
      return NextResponse.json(
        { message: error.message },
        { status: error.status },
      );
    }

    console.error("Public registration error:", error);

    return NextResponse.json(
      { message: "Unable to complete registration. Please try again." },
      { status: 500 },
    );
  }
}
