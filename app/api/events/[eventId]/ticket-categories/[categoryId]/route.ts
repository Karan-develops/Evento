import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

type Context = {
  params: Promise<{ eventId: string; categoryId: string }>;
};

const schema = z.object({
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().max(300).optional().default(""),
  quantity: z.number().int().min(1).max(100000),
});

async function authorize(
  request: NextRequest,
  eventId: string,
  categoryId: string,
) {
  const session = await auth.api.getSession({ headers: request.headers });

  if (!session) return { error: "Unauthorized", status: 401 as const };

  const organization = await prisma.organization.findUnique({
    where: { ownerId: session.user.id },
    select: { id: true },
  });

  if (!organization) {
    return { error: "Organization not found", status: 404 as const };
  }

  const category = await prisma.ticketCategory.findFirst({
    where: {
      id: categoryId,
      eventId,
      event: { organizationId: organization.id },
    },
    include: { _count: { select: { registrations: true } } },
  });

  if (!category) {
    return { error: "Ticket category not found.", status: 404 as const };
  }

  return { category };
}

export async function PUT(request: NextRequest, context: Context) {
  try {
    const { eventId, categoryId } = await context.params;
    const result = await authorize(request, eventId, categoryId);

    if ("error" in result) {
      return NextResponse.json(
        { message: result.error },
        { status: result.status },
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = schema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          message: "Invalid category details.",
          errors: parsed.error.flatten(),
        },
        { status: 400 },
      );
    }

    if (parsed.data.quantity < result.category._count.registrations) {
      return NextResponse.json(
        {
          message: `Quantity cannot be lower than the ${result.category._count.registrations} existing registrations.`,
        },
        { status: 400 },
      );
    }

    const category = await prisma.ticketCategory.update({
      where: { id: categoryId },
      data: parsed.data,
    });

    return NextResponse.json({ message: "Category updated.", category });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "P2002") {
      return NextResponse.json(
        { message: "A category with this name already exists." },
        { status: 409 },
      );
    }

    console.error("PUT ticket category:", error);
    return NextResponse.json(
      { message: "Unable to update category." },
      { status: 500 },
    );
  }
}

export async function DELETE(request: NextRequest, context: Context) {
  try {
    const { eventId, categoryId } = await context.params;
    const result = await authorize(request, eventId, categoryId);

    if ("error" in result) {
      return NextResponse.json(
        { message: result.error },
        { status: result.status },
      );
    }

    if (result.category._count.registrations > 0) {
      return NextResponse.json(
        {
          message:
            "This category already has registrations and cannot be deleted.",
        },
        { status: 409 },
      );
    }

    await prisma.ticketCategory.delete({
      where: { id: categoryId },
    });

    return NextResponse.json({ message: "Category deleted." });
  } catch (error) {
    console.error("DELETE ticket category:", error);
    return NextResponse.json(
      { message: "Unable to delete category." },
      { status: 500 },
    );
  }
}
