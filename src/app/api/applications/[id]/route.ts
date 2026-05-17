import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requirePermission, apiErrorResponse } from "@/lib/permissions";
import { writeAudit } from "@/lib/audit";
import { z } from "zod";

const schema = z.object({
  groupId: z.string().optional(),
  title: z.string().min(1).max(100).optional(),
  description: z.string().optional(),
  requirements: z.string().optional(),
  formLink: z.string().url().optional(),
  isOpen: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    requirePermission(session, "ADMIN");
    const old = await prisma.application.findUniqueOrThrow({ where: { id: params.id } });
    const data = schema.parse(await request.json());
    const app = await prisma.application.update({ where: { id: params.id }, data });
    await writeAudit({ userId: (session!.user as { id: string }).id, action: "UPDATE", entity: "Application", entityId: app.id, oldValues: old, newValues: app, request });
    return Response.json(app);
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    requirePermission(session, "ADMIN");
    const old = await prisma.application.findUniqueOrThrow({ where: { id: params.id } });
    await prisma.application.delete({ where: { id: params.id } });
    await writeAudit({ userId: (session!.user as { id: string }).id, action: "DELETE", entity: "Application", entityId: params.id, oldValues: old, request });
    return Response.json({ success: true });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
