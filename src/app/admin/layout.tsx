import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { hasPermission } from "@/lib/permissions";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import type { Metadata } from "next";
import { PermissionLevel } from "@prisma/client";

export const metadata: Metadata = {
  title: { template: "Admin | %s", default: "Admin" },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);
  const userLevel = (session?.user as { permissionLevel?: PermissionLevel })?.permissionLevel;

  if (!session || !hasPermission(userLevel, "VIEWER")) {
    redirect("/");
  }

  return (
    <div className="flex min-h-screen">
      <AdminSidebar />
      <div className="flex-1 overflow-auto">
        <div className="pt-16 p-6 max-w-6xl mx-auto">{children}</div>
      </div>
    </div>
  );
}
