import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { v2 as cloudinary } from "cloudinary";
import { NextRequest, NextResponse } from "next/server";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

type UploadType = "organization-logo" | "event-logo" | "event-banner";

export async function POST(request: NextRequest) {
  try {
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session?.user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    if (
      !process.env.CLOUDINARY_CLOUD_NAME ||
      !process.env.CLOUDINARY_API_KEY ||
      !process.env.CLOUDINARY_API_SECRET
    ) {
      return NextResponse.json(
        { message: "Image upload service is not configured" },
        { status: 500 },
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const type = formData.get("type");
    const eventId = formData.get("eventId");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { message: "Please select an image" },
        { status: 400 },
      );
    }

    if (
      type !== "organization-logo" &&
      type !== "event-logo" &&
      type !== "event-banner"
    ) {
      return NextResponse.json(
        { message: "Invalid upload type" },
        { status: 400 },
      );
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { message: "Only JPG, PNG and WebP images are allowed" },
        { status: 400 },
      );
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { message: "Image must be smaller than 5 MB" },
        { status: 400 },
      );
    }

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

    let folder = `evento/organizations/${organization.id}`;
    let target: "organization" | "event-logo" | "event-banner" = "organization";

    if (type !== "organization-logo") {
      if (typeof eventId !== "string" || !eventId.trim()) {
        return NextResponse.json(
          { message: "Event ID is required" },
          { status: 400 },
        );
      }

      const event = await prisma.event.findFirst({
        where: {
          id: eventId,
          organizationId: organization.id,
        },
        select: { id: true },
      });

      if (!event) {
        return NextResponse.json(
          { message: "Event not found" },
          { status: 404 },
        );
      }

      folder = `evento/events/${event.id}`;
      target = type === "event-logo" ? "event-logo" : "event-banner";
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    const uploadResult = await new Promise<{
      secure_url: string;
    }>((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          {
            folder,
            resource_type: "image",
            allowed_formats: ["jpg", "jpeg", "png", "webp"],
            transformation: [
              {
                width: type === "event-banner" ? 2000 : 1000,
                height: type === "event-banner" ? 1000 : 1000,
                crop: "limit",
                quality: "auto",
                fetch_format: "auto",
              },
            ],
          },
          (error, result) => {
            if (error || !result) {
              reject(error || new Error("Image upload failed"));
              return;
            }

            resolve({ secure_url: result.secure_url });
          },
        )
        .end(buffer);
    });

    if (target === "organization") {
      await prisma.organization.update({
        where: { id: organization.id },
        data: { logoUrl: uploadResult.secure_url },
      });
    } else if (target === "event-logo") {
      await prisma.event.update({
        where: { id: eventId as string },
        data: { logoUrl: uploadResult.secure_url },
      });
    } else {
      await prisma.event.update({
        where: { id: eventId as string },
        data: { bannerUrl: uploadResult.secure_url },
      });
    }

    return NextResponse.json({
      message: "Image uploaded successfully",
      url: uploadResult.secure_url,
    });
  } catch (error) {
    console.error("Image upload error:", error);

    if (error instanceof Error) {
      console.error("Error details:", {
        name: error.name,
        message: error.message,
        stack: error.stack,
      });
    }

    return NextResponse.json(
      { message: "Image upload failed. Please try again." },
      { status: 500 },
    );
  }
}
