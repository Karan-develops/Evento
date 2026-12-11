import { getSession } from "@/lib/get-session";
import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  if (session) {
    const organization = await prisma.organization.findUnique({
      where: {
        ownerId: session.user.id,
      },
      select: {
        id: true,
      },
    });

    redirect(organization ? "/dashboard" : "/sign-up");
  }

  return children;
}
