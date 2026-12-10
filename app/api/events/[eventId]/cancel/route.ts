import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

type RouteContext = {
  params: Promise<{ eventId: string }>;
};

export async function POST(request: NextRequest, { params }: RouteContext) {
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
        { message: "This event is already cancelled." },
        { status: 409 },
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.event.updateMany({
        where: {
          id: event.id,
          organizationId: organization.id,
          status: { not: "CANCELLED" },
        },
        data: {
          status: "CANCELLED",
          registrationClosed: true,
        },
      });

      if (updated.count === 0) {
        return null;
      }

      const cancelledRegistrations = await tx.registration.updateMany({
        where: {
          eventId: event.id,
          status: "CONFIRMED",
        },
        data: {
          status: "CANCELLED",
        },
      });

      return cancelledRegistrations.count;
    });

    if (result === null) {
      return NextResponse.json(
        { message: "The event has already been cancelled." },
        { status: 409 },
      );
    }

    return NextResponse.json({
      message: "Event cancelled successfully.",
      cancelledRegistrations: result,
    });
  } catch (error) {
    console.error("Cancel event error:", error);

    return NextResponse.json(
      { message: "Failed to cancel event." },
      { status: 500 },
    );
  }
}
