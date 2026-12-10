import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

type RouteContext = {
  params: Promise<{ eventId: string }>;
};

function parseDate(value: string | null, endOfDay = false) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;

  const date = new Date(
    `${value}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}Z`,
  );

  return Number.isNaN(date.getTime()) ? null : date;
}

// Protect CSV files from formula injection.
function escapeCSV(value: unknown): string {
  let text = value == null ? "" : String(value);

  if (/^[\s]*[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }

  return `"${text.replace(/"/g, '""')}"`;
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
      },
    });

    if (!event) {
      return NextResponse.json({ message: "Event not found" }, { status: 404 });
    }

    const searchParams = request.nextUrl.searchParams;

    const search = searchParams.get("search")?.trim() ?? "";
    const status = searchParams.get("status");
    const ticketCategoryId = searchParams.get("ticketCategoryId");
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");

    if (status && !["CONFIRMED", "CANCELLED"].includes(status)) {
      return NextResponse.json(
        { message: "Invalid registration status" },
        { status: 400 },
      );
    }

    const from = parseDate(dateFrom);
    const to = parseDate(dateTo, true);

    if ((dateFrom && !from) || (dateTo && !to)) {
      return NextResponse.json(
        { message: "Invalid registration date filter" },
        { status: 400 },
      );
    }

    if (from && to && from > to) {
      return NextResponse.json(
        { message: "Start date cannot be after end date" },
        { status: 400 },
      );
    }

    const where = {
      eventId: event.id,
      ...(status ? { status: status as "CONFIRMED" | "CANCELLED" } : {}),
      ...(ticketCategoryId ? { ticketCategoryId } : {}),
      ...(search
        ? {
            OR: [
              { fullName: { contains: search, mode: "insensitive" as const } },
              { email: { contains: search, mode: "insensitive" as const } },
              { phone: { contains: search, mode: "insensitive" as const } },
              {
                registrationCode: {
                  contains: search,
                  mode: "insensitive" as const,
                },
              },
            ],
          }
        : {}),
      ...(from || to
        ? {
            createdAt: {
              ...(from ? { gte: from } : {}),
              ...(to ? { lte: to } : {}),
            },
          }
        : {}),
    };

    const registrations = await prisma.registration.findMany({
      where,
      orderBy: { createdAt: "desc" },
      select: {
        registrationCode: true,
        fullName: true,
        email: true,
        phone: true,
        status: true,
        createdAt: true,
        answers: true,
        ticketCategory: {
          select: { name: true },
        },
      },
    });

    const headers = [
      "Registration ID",
      "Full Name",
      "Email",
      "Phone",
      "Ticket Category",
      "Status",
      "Registered At",
      "Form Responses",
    ];

    const rows = registrations.map((registration) => [
      registration.registrationCode,
      registration.fullName,
      registration.email,
      registration.phone,
      registration.ticketCategory.name,
      registration.status,
      registration.createdAt.toISOString(),
      JSON.stringify(registration.answers ?? {}),
    ]);

    const csv = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) => row.map(escapeCSV).join(",")),
    ].join("\r\n");

    const filename =
      event.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "event";

    return new NextResponse(`\uFEFF${csv}`, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}-participants.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Export registrations error:", error);

    return NextResponse.json(
      { message: "Failed to export participants" },
      { status: 500 },
    );
  }
}
