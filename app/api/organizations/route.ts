import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

const organizationSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(7).max(20),
  description: z.string().trim().max(1000).optional(),
  logoUrl: z.string().url().optional().or(z.literal("")),
});

export async function POST(request: NextRequest) {
  try {
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = organizationSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid organization details",
          details: parsed.error.flatten(),
        },
        { status: 400 },
      );
    }

    const existingOrganization = await prisma.organization.findUnique({
      where: { ownerId: session.user.id },
    });

    if (existingOrganization) {
      return NextResponse.json(
        { error: "Organization already exists" },
        { status: 409 },
      );
    }

    const organization = await prisma.organization.create({
      data: {
        ...parsed.data,
        logoUrl: parsed.data.logoUrl || null,
        ownerId: session.user.id,
        email: session.user.email,
      },
    });

    return NextResponse.json(
      { message: "Organization created", organization },
      { status: 201 },
    );
  } catch (error) {
    console.error("Organization creation error:", error);

    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 },
    );
  }
}
