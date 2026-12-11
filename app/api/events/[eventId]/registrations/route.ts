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
        maxRegistrations: true,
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

    const page = Math.max(1, Math.floor(Number(searchParams.get("page")) || 1));
    const pageSize = Math.min(
      100,
      Math.max(1, Math.floor(Number(searchParams.get("pageSize")) || 10)),
    );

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

    const [
      registrations,
      filteredTotal,
      totalRegistrations,
      confirmedRegistrations,
      cancelledRegistrations,
      categories,
      categoryCounts,
    ] = await prisma.$transaction([
      prisma.registration.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          registrationCode: true,
          fullName: true,
          email: true,
          phone: true,
          answers: true,
          status: true,
          createdAt: true,
          ticketCategory: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      }),
      prisma.registration.count({ where }),
      prisma.registration.count({ where: { eventId: event.id } }),
      prisma.registration.count({
        where: { eventId: event.id, status: "CONFIRMED" },
      }),
      prisma.registration.count({
        where: { eventId: event.id, status: "CANCELLED" },
      }),
      prisma.ticketCategory.findMany({
        where: { eventId: event.id },
        select: {
          id: true,
          name: true,
          quantity: true,
        },
        orderBy: { name: "asc" },
      }),
      prisma.registration.groupBy({
        by: ["ticketCategoryId"],
        where: {
          eventId: event.id,
          status: "CONFIRMED",
        },
        orderBy: {
          ticketCategoryId: "asc",
        },
        _count: {
          _all: true,
        },
      }),
    ]);

    const categoryStats = categories.map((category) => {
      const countEntry = categoryCounts.find(
        (item) => item.ticketCategoryId === category.id,
      );

      const registered =
        countEntry && typeof countEntry._count === "object"
          ? (countEntry._count._all ?? 0)
          : 0;

      return {
        ...category,
        registered,
        remaining: Math.max(0, category.quantity - registered),
      };
    });

    return NextResponse.json({
      registrations,
      categories: categoryStats,
      stats: {
        totalRegistrations,
        confirmedRegistrations,
        cancelledRegistrations,
        maxRegistrations: event.maxRegistrations,
        remainingEventSeats:
          event.maxRegistrations == null
            ? null
            : Math.max(0, event.maxRegistrations - confirmedRegistrations),
      },
      pagination: {
        page,
        pageSize,
        total: filteredTotal,
        totalPages: Math.ceil(filteredTotal / pageSize),
      },
    });
  } catch (error) {
    console.error("Get event registrations error:", error);

    return NextResponse.json(
      { message: "Failed to fetch event registrations" },
      { status: 500 },
    );
  }
}
