import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requirePermission, apiErrorResponse } from "@/lib/permissions";
import { writeAudit } from "@/lib/audit";
import { z } from "zod";

export async function GET(request: NextRequest) {
  try {
    const isAdmin = request.nextUrl.searchParams.get("admin") === "1";
    const apps = await prisma.application.findMany({
      where: isAdmin ? {} : { group: { isVisible: true } },
      include: { group: true },
      orderBy: { sortOrder: "asc" },
    });
    return Response.json(apps);
  } catch (error) {
    return apiErrorResponse(error);
  }
}

const schema = z.object({
  groupId: z.string(),
  title: z.string().min(1).max(100),
  description: z.string().min(1),
  requirements: z.string().optional(),
  formLink: z.string().url(),
  isOpen: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    requirePermission(session, "ADMIN");
    const data = schema.parse(await request.json());
    const app = await prisma.application.create({ data });
    await writeAudit({ userId: (session!.user as { id: string }).id, action: "CREATE", entity: "Application", entityId: app.id, newValues: app, request });
    return Response.json(app, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
