import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

type RouteContext = {
  params: Promise<{ eventId: string }>;
};

const eventSchema = z.object({
  title: z.string().trim().min(3).max(100),
  description: z.string().trim().min(10),
  category: z.string().min(1),
  startAt: z.coerce.date(),
  endAt: z.coerce.date(),
  mode: z.enum(["ONLINE", "OFFLINE"]),
  venue: z.string().optional(),
  organizerName: z.string().min(2),
  contactEmail: z.email(),
  contactPhone: z.string().optional(),
  maxRegistrations: z.number().int().positive().optional(),
});

function createSlug(title: string) {
  return (
    title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") +
    "-" +
    crypto.randomUUID().slice(0, 8)
  );
}

export async function POST(request: Request) {
  try {
    // 1. Authenticate the user
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // 2. Find the user's organization
    const organization = await prisma.organization.findUnique({
      where: { ownerId: session.user.id },
    });

    if (!organization) {
      return NextResponse.json(
        { error: "Organization not found" },
        { status: 404 },
      );
    }

    // 3. Validate request body
    const body = await request.json();
    const result = eventSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: "Invalid event details", details: result.error.flatten() },
        { status: 400 },
      );
    }

    const data = result.data;

    if (data.endAt <= data.startAt) {
      return NextResponse.json(
        { error: "End time must be after start time" },
        { status: 400 },
      );
    }

    if (data.mode === "OFFLINE" && !data.venue?.trim()) {
      return NextResponse.json(
        { error: "Venue is required for offline events" },
        { status: 400 },
      );
    }

    // 4. Create event
    const event = await prisma.event.create({
      data: {
        ...data,
        slug: createSlug(data.title),
        organizationId: organization.id,
        status: "DRAFT",
      },
    });

    return NextResponse.json(
      {
        message: "Event created successfully",
        event,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Create event error:", error);

    return NextResponse.json(
      { error: "Something went wrong while creating the event" },
      { status: 500 },
    );
  }
}

const updateEventSchema = z
  .object({
    title: z.string().trim().min(3).max(150).optional(),
    description: z.string().trim().max(5000).nullable().optional(),
    category: z.string().trim().max(100).nullable().optional(),
    startAt: z.coerce.date().optional(),
    endAt: z.coerce.date().optional(),
    mode: z.enum(["ONLINE", "OFFLINE"]).optional(),
    venue: z.string().trim().max(500).nullable().optional(),
    organizerName: z.string().trim().max(150).nullable().optional(),
    contactEmail: z.string().email().nullable().optional(),
    contactPhone: z.string().trim().max(30).nullable().optional(),
    bannerUrl: z.string().url().nullable().optional(),
    logoUrl: z.string().url().nullable().optional(),
    maxRegistrations: z.number().int().positive().nullable().optional(),
    registrationStartAt: z.coerce.date().nullable().optional(),
    registrationEndAt: z.coerce.date().nullable().optional(),
    registrationClosed: z.boolean().optional(),
  })
  .strict();

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  try {
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session?.user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { eventId } = await params;

    const organization = await prisma.organization.findUnique({
      where: { ownerId: session.user.id },
      select: { id: true },
    });

    if (!organization) {
      return NextResponse.json(
        { message: "Organization not found" },
        { status: 404 },
      );
    }

    const event = await prisma.event.findFirst({
      where: {
        id: eventId,
        organizationId: organization.id,
      },
    });

    if (!event) {
      return NextResponse.json({ message: "Event not found" }, { status: 404 });
    }

    const body: unknown = await request.json();
    const parsed = updateEventSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          message: "Invalid event details",
          errors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const updates = parsed.data;

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { message: "No changes provided" },
        { status: 400 },
      );
    }

    const startAt = updates.startAt ?? event.startAt;
    const endAt = updates.endAt ?? event.endAt;

    if (startAt >= endAt) {
      return NextResponse.json(
        { message: "Event end time must be after its start time" },
        { status: 400 },
      );
    }

    const registrationStartAt =
      updates.registrationStartAt !== undefined
        ? updates.registrationStartAt
        : event.registrationStartAt;

    const registrationEndAt =
      updates.registrationEndAt !== undefined
        ? updates.registrationEndAt
        : event.registrationEndAt;

    if (
      registrationStartAt &&
      registrationEndAt &&
      registrationStartAt > registrationEndAt
    ) {
      return NextResponse.json(
        {
          message: "Registration end date must be after its start date",
        },
        { status: 400 },
      );
    }

    if (updates.maxRegistrations !== undefined) {
      const confirmedCount = await prisma.registration.count({
        where: {
          eventId,
          status: "CONFIRMED",
        },
      });

      if (
        updates.maxRegistrations !== null &&
        updates.maxRegistrations < confirmedCount
      ) {
        return NextResponse.json(
          {
            message: `Maximum registrations cannot be less than ${confirmedCount} confirmed registrations`,
          },
          { status: 400 },
        );
      }
    }

    const updatedEvent = await prisma.event.update({
      where: { id: eventId },
      data: {
        ...updates,
        description: updates.description ?? undefined,
        category: updates.category ?? undefined,
        venue: updates.venue ?? undefined,
        organizerName: updates.organizerName ?? undefined,
        contactEmail: updates.contactEmail ?? undefined,
        contactPhone: updates.contactPhone ?? undefined,
        bannerUrl: updates.bannerUrl ?? undefined,
        logoUrl: updates.logoUrl ?? undefined,
        maxRegistrations: updates.maxRegistrations ?? undefined,
        registrationStartAt: updates.registrationStartAt ?? undefined,
        registrationEndAt: updates.registrationEndAt ?? undefined,
      },
      select: {
        id: true,
        title: true,
        description: true,
        category: true,
        startAt: true,
        endAt: true,
        mode: true,
        venue: true,
        organizerName: true,
        contactEmail: true,
        contactPhone: true,
        bannerUrl: true,
        logoUrl: true,
        maxRegistrations: true,
        registrationStartAt: true,
        registrationEndAt: true,
        status: true,
        slug: true,
      },
    });

    return NextResponse.json({
      message: "Event updated successfully",
      event: updatedEvent,
    });
  } catch (error) {
    console.error("Update event error:", error);

    return NextResponse.json(
      { message: "Failed to update event" },
      { status: 500 },
    );
  }
}

export async function GET(request: NextRequest, { params }: RouteContext) {
  try {
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session?.user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { eventId } = await params;

    const organization = await prisma.organization.findUnique({
      where: { ownerId: session.user.id },
      select: { id: true },
    });

    if (!organization) {
      return NextResponse.json(
        { message: "Organization not found" },
        { status: 404 },
      );
    }

    const event = await prisma.event.findFirst({
      where: {
        id: eventId,
        organizationId: organization.id,
      },
      select: {
        id: true,
        title: true,
        description: true,
        category: true,
        startAt: true,
        endAt: true,
        mode: true,
        venue: true,
        organizerName: true,
        contactEmail: true,
        contactPhone: true,
        bannerUrl: true,
        logoUrl: true,
        maxRegistrations: true,
        registrationStartAt: true,
        registrationEndAt: true,
        status: true,
        slug: true,
        registrationClosed: true,
      },
    });

    if (!event) {
      return NextResponse.json({ message: "Event not found" }, { status: 404 });
    }

    return NextResponse.json({ event });
  } catch (error) {
    console.error("Get event error:", error);

    return NextResponse.json(
      { message: "Failed to fetch event" },
      { status: 500 },
    );
  }
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  try {
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session?.user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { eventId } = await params;

    const organization = await prisma.organization.findUnique({
      where: { ownerId: session.user.id },
      select: { id: true },
    });

    if (!organization) {
      return NextResponse.json(
        { message: "Organization not found" },
        { status: 404 },
      );
    }

    const event = await prisma.event.findFirst({
      where: { id: eventId, organizationId: organization.id },
      select: { id: true },
    });

    if (!event) {
      return NextResponse.json({ message: "Event not found" }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      await tx.registration.deleteMany({
        where: { eventId: event.id },
      });

      await tx.event.delete({
        where: { id: event.id },
      });
    });

    return NextResponse.json({ message: "Event deleted successfully." });
  } catch (error) {
    console.error("Delete event error:", error);

    return NextResponse.json(
      { message: "Failed to delete event." },
      { status: 500 },
    );
  }
}
