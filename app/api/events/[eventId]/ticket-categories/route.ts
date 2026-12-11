import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

type Context = {
  params: Promise<{ eventId: string }>;
};

const categorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().max(300).optional().default(""),
  quantity: z.number().int().min(1).max(100000),
});

async function getOwnedEvent(request: NextRequest, eventId: string) {
  const session = await auth.api.getSession({ headers: request.headers });

  if (!session) {
    return { error: "Unauthorized", status: 401 as const };
  }

  const organization = await prisma.organization.findUnique({
    where: { ownerId: session.user.id },
    select: { id: true },
  });

  if (!organization) {
    return { error: "Organization not found", status: 404 as const };
  }

  const event = await prisma.event.findFirst({
    where: { id: eventId, organizationId: organization.id },
    select: { id: true },
  });

  if (!event) {
    return { error: "Event not found", status: 404 as const };
  }

  return { event };
}

export async function GET(request: NextRequest, context: Context) {
  try {
    const { eventId } = await context.params;
    const result = await getOwnedEvent(request, eventId);

    if ("error" in result) {
      return NextResponse.json(
        { message: result.error },
        { status: result.status },
      );
    }

    const categories = await prisma.ticketCategory.findMany({
      where: { eventId },
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: {
            registrations: {
              where: { status: "CONFIRMED" },
            },
          },
        },
      },
    });

    return NextResponse.json({
      categories: categories.map((category) => ({
        ...category,
        registered: category._count.registrations,
        remaining: Math.max(
          0,
          category.quantity - category._count.registrations,
        ),
      })),
    });
  } catch (error) {
    console.error("GET ticket categories:", error);
    return NextResponse.json(
      { message: "Unable to load ticket categories." },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest, context: Context) {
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
    const parsed = categorySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          message: "Invalid category details.",
          errors: parsed.error.flatten(),
        },
        { status: 400 },
      );
    }

    const category = await prisma.ticketCategory.create({
      data: {
        eventId,
        name: parsed.data.name,
        description: parsed.data.description,
        quantity: parsed.data.quantity,
      },
    });

    return NextResponse.json(
      { message: "Ticket category created.", category },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "P2002") {
      return NextResponse.json(
        { message: "A category with this name already exists." },
        { status: 409 },
      );
    }

    console.error("POST ticket category:", error);
    return NextResponse.json(
      { message: "Unable to create ticket category." },
      { status: 500 },
    );
  }
}
