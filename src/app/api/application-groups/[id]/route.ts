import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requirePermission, apiErrorResponse } from "@/lib/permissions";
import { writeAudit } from "@/lib/audit";
import { z } from "zod";
import { ApplicationCategory } from "@prisma/client";

const schema = z.object({
  name: z.string().min(1).max(100).optional(),
  category: z.nativeEnum(ApplicationCategory).optional(),
  description: z.string().max(500).optional(),
  sortOrder: z.number().int().optional(),
  isVisible: z.boolean().optional(),
});

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    requirePermission(session, "ADMIN");
    const old = await prisma.applicationGroup.findUniqueOrThrow({ where: { id: params.id } });
    const data = schema.parse(await request.json());
    const group = await prisma.applicationGroup.update({ where: { id: params.id }, data });
    await writeAudit({ userId: (session!.user as { id: string }).id, action: "UPDATE", entity: "ApplicationGroup", entityId: group.id, oldValues: old, newValues: group, request });
    return Response.json(group);
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    requirePermission(session, "ADMIN");
    const old = await prisma.applicationGroup.findUniqueOrThrow({ where: { id: params.id } });
    await prisma.applicationGroup.delete({ where: { id: params.id } });
    await writeAudit({ userId: (session!.user as { id: string }).id, action: "DELETE", entity: "ApplicationGroup", entityId: params.id, oldValues: old, request });
    return Response.json({ success: true });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
