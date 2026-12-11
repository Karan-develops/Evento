import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";
import { z } from "zod";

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
