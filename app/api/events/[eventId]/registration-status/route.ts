import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

type RouteContext = {
  params: Promise<{ eventId: string }>;
};

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  try {
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session?.user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);

    if (
      !body ||
      typeof body !== "object" ||
      typeof body.registrationClosed !== "boolean"
    ) {
      return NextResponse.json(
        { message: "registrationClosed must be a boolean." },
        { status: 400 },
      );
    }

    const { eventId } = await params;

    const organization = await prisma.organization.findUnique({
      where: { ownerId: session.user.id },
      select: { id: true },
    });

    if (!organization) {
      return NextResponse.json(
        { message: "Organization not found." },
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
        status: true,
        registrationClosed: true,
      },
    });

    if (!event) {
      return NextResponse.json(
        { message: "Event not found." },
        { status: 404 },
      );
    }

    if (event.status === "CANCELLED") {
      return NextResponse.json(
        { message: "A cancelled event cannot change registration status." },
        { status: 409 },
      );
    }

    const result = await prisma.event.updateMany({
      where: {
        id: event.id,
        organizationId: organization.id,
        status: { not: "CANCELLED" },
      },
      data: {
        registrationClosed: body.registrationClosed,
      },
    });

    if (result.count === 0) {
      return NextResponse.json(
        { message: "The event could not be updated. Please try again." },
        { status: 409 },
      );
    }

    return NextResponse.json({
      message: body.registrationClosed
        ? "Registrations closed successfully."
        : "Registrations reopened successfully.",
      registrationClosed: body.registrationClosed,
    });
  } catch (error) {
    console.error("Update registration status error:", error);

    return NextResponse.json(
      { message: "Failed to update registration status." },
      { status: 500 },
    );
  }
}
