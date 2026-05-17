import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requirePermission, apiErrorResponse } from "@/lib/permissions";
import { writeAudit } from "@/lib/audit";
import { z } from "zod";
import { ApplicationCategory } from "@prisma/client";

export async function GET() {
  try {
    const groups = await prisma.applicationGroup.findMany({
      include: { applications: { orderBy: { sortOrder: "asc" } } },
      orderBy: { sortOrder: "asc" },
    });
    return Response.json(groups);
  } catch (error) {
    return apiErrorResponse(error);
  }
}

const schema = z.object({
  name: z.string().min(1).max(100),
  category: z.nativeEnum(ApplicationCategory),
  description: z.string().max(500).optional(),
  sortOrder: z.number().int().optional(),
  isVisible: z.boolean().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    requirePermission(session, "ADMIN");

    const data = schema.parse(await request.json());
    const group = await prisma.applicationGroup.create({ data });

    await writeAudit({
      userId: (session!.user as { id: string }).id,
      action: "CREATE",
      entity: "ApplicationGroup",
      entityId: group.id,
      newValues: group,
      request,
    });

    return Response.json(group, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
