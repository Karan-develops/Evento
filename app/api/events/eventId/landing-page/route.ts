import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@/lib/generated/prisma";

const sectionSchema = z.object({
  id: z.string().min(1).max(100),
  type: z.enum([
    "HERO",
    "ABOUT",
    "SCHEDULE",
    "SPEAKERS",
    "SPONSORS",
    "FAQ",
    "VENUE",
    "CONTACT",
  ]),
  title: z.string().trim().min(1).max(150),
  content: z.string().max(10000),
  enabled: z.boolean(),
});

const themeSchema = z.object({
  primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  backgroundColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  textColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  font: z.enum(["sans", "serif", "mono"]),
});

const landingPageSchema = z.object({
  template: z.enum(["default"]),
  sections: z.array(sectionSchema).min(1).max(20),
  theme: themeSchema,
}).strict().superRefine((data, ctx) => {
  const ids = data.sections.map((section) => section.id);

  if (new Set(ids).size !== ids.length) {
    ctx.addIssue({
      code: "custom",
      message: "Section IDs must be unique",
      path: ["sections"],
    });
  }
});

const defaultSections = [
  {
    id: "hero",
    type: "HERO",
    title: "Welcome to our event",
    content: "An unforgettable experience awaits you.",
    enabled: true,
  },
  {
    id: "about",
    type: "ABOUT",
    title: "About the Event",
    content: "Tell attendees what your event is about.",
    enabled: true,
  },
  {
    id: "schedule",
    type: "SCHEDULE",
    title: "Event Schedule",
    content: "Add your event schedule here.",
    enabled: true,
  },
  {
    id: "speakers",
    type: "SPEAKERS",
    title: "Speakers & Guests",
    content: "Introduce your speakers and special guests.",
    enabled: true,
  },
  {
    id: "sponsors",
    type: "SPONSORS",
    title: "Our Sponsors",
    content: "Showcase your event sponsors.",
    enabled: true,
  },
  {
    id: "faq",
    type: "FAQ",
    title: "Frequently Asked Questions",
    content: "Add answers to common questions.",
    enabled: true,
  },
  {
    id: "venue",
    type: "VENUE",
    title: "Venue Details",
    content: "Tell attendees where the event takes place.",
    enabled: true,
  },
  {
    id: "contact",
    type: "CONTACT",
    title: "Contact Us",
    content: "Provide your contact information.",
    enabled: true,
  },
];

const defaultTheme = {
  primaryColor: "#7c3aed",
  backgroundColor: "#09090b",
  textColor: "#ffffff",
  font: "sans",
};

async function getOwnedEvent(request: Request, eventId: string) {
  const session = await auth.api.getSession({
    headers: request.headers,
  });

  if (!session) {
    return { error: "Unauthorized", status: 401 } as const;
  }

  const organization = await prisma.organization.findUnique({
    where: { ownerId: session.user.id },
    select: { id: true },
  });

  if (!organization) {
    return { error: "Organization not found", status: 404 } as const;
  }

  const event = await prisma.event.findFirst({
    where: {
      id: eventId,
      organizationId: organization.id,
    },
    select: { id: true },
  });

  if (!event) {
    return { error: "Event not found", status: 404 } as const;
  }

  return { event } as const;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  try {
    const { eventId } = await params;

    const ownership = await getOwnedEvent(request, eventId);

    if ("error" in ownership) {
      return NextResponse.json(
        { error: ownership.error },
        { status: ownership.status },
      );
    }

    const landingPage = await prisma.landingPage.upsert({
      where: { eventId },
      update: {},
      create: {
        eventId,
        template: "default",
        sections: defaultSections,
        theme: defaultTheme,
      },
    });

    return NextResponse.json({ landingPage });
  } catch (error) {
    console.error("Fetch landing page error:", error);

    return NextResponse.json(
      { error: "Failed to load landing page" },
      { status: 500 },
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ eventId: string }> },
) {
  try {
    const { eventId } = await params;

    const ownership = await getOwnedEvent(request, eventId);

    if ("error" in ownership) {
      return NextResponse.json(
        { error: ownership.error },
        { status: ownership.status },
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body" },
        { status: 400 },
      );
    }

    const result = landingPageSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        {
          error: "Invalid landing page configuration",
          details: result.error.flatten(),
        },
        { status: 400 },
      );
    }

    const { sections, theme, template } = result.data;

    const landingPage = await prisma.landingPage.upsert({
      where: { eventId },
      create: {
        eventId,
        template,
        sections: sections as Prisma.InputJsonValue,
        theme: theme as Prisma.InputJsonValue,
      },
      update: {
        template,
        sections: sections as Prisma.InputJsonValue,
        theme: theme as Prisma.InputJsonValue,
      },
    });

    return NextResponse.json({
      message: "Landing page saved successfully",
      landingPage,
    });
  } catch (error) {
    console.error("Save landing page error:", error);

    return NextResponse.json(
      { error: "Failed to save landing page" },
      { status: 500 },
    );
  }
}
