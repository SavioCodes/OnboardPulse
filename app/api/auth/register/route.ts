import { prisma } from "@/lib/db";
import { SubscriptionStatus, UserRole } from "@prisma/client";
import { hash } from "bcryptjs";
import { NextResponse } from "next/server";
import { v4 as uuid } from "uuid";
import { handleApiError, ValidationError } from "@/lib/errors";

export const runtime = "nodejs";

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

export async function POST(req: Request) {
  try {
    const { organizationName, name, email, password } = await req.json();
    if (!organizationName || !email || !password || !name) {
      throw new ValidationError("Dados incompletos");
    }

    const slug = `${slugify(organizationName)}-${Math.floor(Math.random() * 9999)}`;
    const trialEndsAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const passwordHash = await hash(password, 10);

    const plan = await prisma.subscriptionPlan.findUnique({ where: { slug: "starter" } });

    const organization = await prisma.organization.create({
      data: {
        id: uuid(),
        name: organizationName,
        slug,
        subscriptionStatus: SubscriptionStatus.trialing,
        trialEndsAt,
        currentPlanId: plan?.id,
      },
    });

    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        organizationId: organization.id,
        role: UserRole.admin,
      },
    });

    return NextResponse.json({ organization, user });
  } catch (err) {
    return handleApiError(err);
  }
}
