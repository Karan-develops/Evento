import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { Prisma } from "@/lib/generated/prisma";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const fieldTypes = [
  "SHORT_TEXT",
  "LONG_TEXT",
  "EMAIL",
  "PHONE",
  "NUMBER",
  "DROPDOWN",
  "RADIO",
  "CHECKBOX",
  "DATE",
] as const;

const fieldSchema = z.object({
  label: z.string().trim().min(1).max(80),
  type: z.enum(fieldTypes),
  required: z.boolean(),
  options: z.array(z.string().trim().min(1).max(100)).max(30).optional(),
});

const payloadSchema = z.object({
  fields: z.array(fieldSchema).min(1).max(40),
});

type RouteContext = {
  params: Promise<{ eventId: string }>;
};

async function getOwnedEvent(request: NextRequest, eventId: string) {
  const session = await auth.api.getSession({
    headers: request.headers,
  });

  if (!session) return { error: "Unauthorized", status: 401 as const };

  const organization = await prisma.organization.findUnique({
    where: { ownerId: session.user.id },
    select: { id: true },
  });

  if (!organization) {
    return { error: "Organization not found", status: 404 as const };
  }

  const event = await prisma.event.findFirst({
    where: {
      id: eventId,
      organizationId: organization.id,
    },
    select: { id: true },
  });

  if (!event) return { error: "Event not found", status: 404 as const };

  return { event };
}

function createFieldKey(label: string) {
  return label
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { eventId } = await context.params;
    const result = await getOwnedEvent(request, eventId);

    if ("error" in result) {
      return NextResponse.json(
        { message: result.error },
        { status: result.status },
      );
    }

    let fields = await prisma.registrationField.findMany({
      where: { eventId },
      orderBy: { sortOrder: "asc" },
    });

    // Create the standard attendee fields the first time the builder is opened.
    if (fields.length === 0) {
      await prisma.registrationField.createMany({
        data: [
          {
            eventId,
            label: "Full Name",
            key: "full_name",
            type: "SHORT_TEXT",
            required: true,
            sortOrder: 0,
          },
          {
            eventId,
            label: "Email Address",
            key: "email",
            type: "EMAIL",
            required: true,
            sortOrder: 1,
          },
          {
            eventId,
            label: "Phone Number",
            key: "phone",
            type: "PHONE",
            required: true,
            sortOrder: 2,
          },
        ],
      });

      fields = await prisma.registrationField.findMany({
        where: { eventId },
        orderBy: { sortOrder: "asc" },
      });
    }

    return NextResponse.json({ fields });
  } catch (error) {
    console.error("GET registration fields error:", error);
    return NextResponse.json(
      { message: "Unable to load registration fields." },
      { status: 500 },
    );
  }
}

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    const { eventId } = await context.params;
    const result = await getOwnedEvent(request, eventId);

    if ("error" in result) {
      return NextResponse.json(
        { message: result.error },
        { status: result.status },
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = payloadSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          message: "Invalid registration fields.",
          errors: parsed.error.flatten(),
        },
        { status: 400 },
      );
    }

    const fields = parsed.data.fields;
    const usedKeys = new Set<string>();

    for (const field of fields) {
      const key = createFieldKey(field.label);

      if (!key) {
        return NextResponse.json(
          { message: `Invalid field label: ${field.label}` },
          { status: 400 },
        );
      }

      if (usedKeys.has(key)) {
        return NextResponse.json(
          { message: `Duplicate field labels are not allowed: ${field.label}` },
          { status: 400 },
        );
      }

      usedKeys.add(key);

      const needsOptions = ["DROPDOWN", "RADIO", "CHECKBOX"].includes(
        field.type,
      );

      if (needsOptions && (!field.options || field.options.length < 2)) {
        return NextResponse.json(
          {
            message: `${field.label} needs at least two options.`,
          },
          { status: 400 },
        );
      }

      if (!needsOptions && field.options?.length) {
        return NextResponse.json(
          {
            message: `${field.label} cannot have options for this field type.`,
          },
          { status: 400 },
        );
      }

      if (field.options) {
        const normalizedOptions = field.options.map((option) =>
          option.trim().toLowerCase(),
        );

        if (new Set(normalizedOptions).size !== normalizedOptions.length) {
          return NextResponse.json(
            { message: `Duplicate options found in ${field.label}.` },
            { status: 400 },
          );
        }
      }
    }

    await prisma.$transaction(async (tx) => {
      await tx.registrationField.deleteMany({
        where: { eventId },
      });

      await tx.registrationField.createMany({
        data: fields.map((field, index) => ({
          eventId,
          label: field.label,
          key: createFieldKey(field.label),
          type: field.type,
          required: field.required,
          options: field.options
            ? (field.options as Prisma.InputJsonValue)
            : undefined,
          sortOrder: index,
        })),
      });
    });

    const savedFields = await prisma.registrationField.findMany({
      where: { eventId },
      orderBy: { sortOrder: "asc" },
    });

    return NextResponse.json({
      message: "Registration form saved successfully.",
      fields: savedFields,
    });
  } catch (error) {
    console.error("PUT registration fields error:", error);
    return NextResponse.json(
      { message: "Unable to save registration fields." },
      { status: 500 },
    );
  }
}
