
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  try {
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 },
      );
    }

    const { eventId } = await params;

    const organization = await prisma.organization.findUnique({
      where: { ownerId: session.user.id },
      select: { id: true },
    });

    if (!organization) {
      return NextResponse.json(
        { error: "Organization not found" },
        { status: 404 },
      );
    }

    const event = await prisma.event.findFirst({
      where: {
        id: eventId,
        organizationId: organization.id,
      },
      include: {
        landingPage: true,
      },
    });

    if (!event) {
      return NextResponse.json(
        { error: "Event not found" },
        { status: 404 },
      );
    }

    if (event.status === "PUBLISHED") {
      return NextResponse.json({
        message: "Event is already published",
        slug: event.slug,
      });
    }

    if (event.endAt <= new Date()) {
      return NextResponse.json(
        { error: "Past events cannot be published" },
        { status: 400 },
      );
    }

    if (!event.landingPage) {
      return NextResponse.json(
        { error: "Save your landing page before publishing" },
        { status: 400 },
      );
    }

    const sections = Array.isArray(event.landingPage.sections)
      ? event.landingPage.sections
      : [];

    const hasEnabledHero = sections.some(
      (section) =>
        typeof section === "object" &&
        section !== null &&
        !Array.isArray(section) &&
        "type" in section &&
        section.type === "HERO" &&
        "enabled" in section &&
        section.enabled === true,
    );

    if (!hasEnabledHero) {
      return NextResponse.json(
        { error: "Your landing page needs an enabled Hero section" },
        { status: 400 },
      );
    }

    await prisma.event.update({
      where: { id: eventId },
      data: { status: "PUBLISHED" },
    });

    return NextResponse.json({
      message: "Event published successfully",
      slug: event.slug,
    });
  } catch (error) {
    console.error("Publish event error:", error);

    return NextResponse.json(
      { error: "Failed to publish event" },
      { status: 500 },
    );
  }
}
