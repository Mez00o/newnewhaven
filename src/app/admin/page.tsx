import { prisma } from "@/lib/prisma";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatRelative } from "@/lib/utils";
import {
  FileText,
  Users,
  CalendarDays,
  Activity,
} from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Dashboard" };
export const revalidate = 30;

export default async function AdminDashboard() {
  const [
    totalApplications,
    openApplications,
    totalTeams,
    upcomingEvents,
    recentLogs,
  ] = await Promise.all([
    prisma.application.count(),
    prisma.application.count({ where: { isOpen: true } }),
    prisma.team.count(),
    prisma.calendarEvent.count({ where: { startTime: { gte: new Date() } } }),
    prisma.auditLog.findMany({
      include: { user: { select: { name: true, image: true } } },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  const stats = [
    {
      label: "Total Applications",
      value: totalApplications,
      sub: `${openApplications} open`,
      icon: FileText,
      href: "/admin/applications",
    },
    {
      label: "Total Teams",
      value: totalTeams,
      icon: Users,
      href: "/admin/teams",
    },
    {
      label: "Upcoming Events",
      value: upcomingEvents,
      icon: CalendarDays,
      href: "/admin/calendar",
    },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Dashboard</h1>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {stats.map((stat) => (
          <Link key={stat.href} href={stat.href}>
            <Card className="hover:border-primary/30 transition-colors cursor-pointer">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    {stat.label}
                  </CardTitle>
                  <stat.icon className="h-4 w-4 text-muted-foreground" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{stat.value}</div>
                {stat.sub && (
                  <p className="text-xs text-muted-foreground mt-1">{stat.sub}</p>
                )}
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-muted-foreground" />
            <CardTitle className="text-base">Recent Activity</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          {recentLogs.length === 0 ? (
            <p className="text-sm text-muted-foreground">No activity yet.</p>
          ) : (
            <div className="space-y-3">
              {recentLogs.map((log) => (
                <div key={log.id} className="flex items-center gap-3 text-sm">
                  <Badge
                    variant={
                      log.action === "DELETE"
                        ? "destructive"
                        : log.action === "CREATE"
                        ? "success"
                        : "secondary"
                    }
                    className="text-[10px] px-1.5"
                  >
                    {log.action}
                  </Badge>
                  <span className="text-muted-foreground flex-1 truncate">
                    {log.user.name} · {log.entity}
                    {log.entityId ? ` #${log.entityId.slice(0, 8)}` : ""}
                  </span>
                  <span className="text-xs text-muted-foreground flex-shrink-0">
                    {formatRelative(log.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
