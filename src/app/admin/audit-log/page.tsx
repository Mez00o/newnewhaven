"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { formatRelative } from "@/lib/utils";
import { ChevronDown, ChevronUp, ChevronLeft, ChevronRight } from "lucide-react";
import type { AuditAction } from "@prisma/client";

const ACTION_COLORS = {
  CREATE: "success",
  UPDATE: "info",
  DELETE: "destructive",
  LOGIN: "secondary",
  PERMISSION_CHANGE: "warning",
} as const;

type LogEntry = {
  id: string;
  action: AuditAction;
  entity: string;
  entityId?: string;
  oldValues?: object;
  newValues?: object;
  ipAddress?: string;
  createdAt: string;
  user: { name: string | null; image: string | null };
};

export default function AuditLogPage() {
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState<string | null>(null);

  const { data } = useQuery<{ logs: LogEntry[]; total: number; page: number; limit: number }>({
    queryKey: ["audit-log", page],
    queryFn: () => fetch(`/api/audit-log?page=${page}&limit=25`).then((r) => r.json()),
    placeholderData: (prev) => prev,
  });

  const totalPages = Math.ceil((data?.total ?? 0) / 25);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Audit Log</h1>

      <div className="space-y-2">
        {data?.logs.map((log) => (
          <Card key={log.id} className="overflow-hidden">
            <CardContent className="p-3">
              <div className="flex items-center gap-3">
                <Avatar className="h-7 w-7 flex-shrink-0">
                  <AvatarImage src={log.user.image ?? undefined} />
                  <AvatarFallback className="text-[10px]">{log.user.name?.slice(0, 2).toUpperCase() ?? "?"}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant={ACTION_COLORS[log.action]} className="text-[10px] px-1.5">{log.action}</Badge>
                    <span className="text-sm font-medium">{log.user.name}</span>
                    <span className="text-xs text-muted-foreground">·</span>
                    <span className="text-xs text-muted-foreground">{log.entity}</span>
                    {log.entityId && <span className="text-xs text-muted-foreground font-mono">#{log.entityId.slice(0, 8)}</span>}
                  </div>
                </div>
                <span className="text-xs text-muted-foreground flex-shrink-0">{formatRelative(log.createdAt)}</span>
                {(log.oldValues || log.newValues) && (
                  <Button variant="ghost" size="icon" className="h-7 w-7 flex-shrink-0" onClick={() => setExpanded(expanded === log.id ? null : log.id)}>
                    {expanded === log.id ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </Button>
                )}
              </div>
              {expanded === log.id && (
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {log.oldValues && (
                    <div>
                      <p className="text-[10px] font-semibold text-muted-foreground mb-1">BEFORE</p>
                      <pre className="text-[10px] bg-muted/50 rounded p-2 overflow-auto max-h-32 text-muted-foreground">{JSON.stringify(log.oldValues, null, 2)}</pre>
                    </div>
                  )}
                  {log.newValues && (
                    <div>
                      <p className="text-[10px] font-semibold text-muted-foreground mb-1">AFTER</p>
                      <pre className="text-[10px] bg-muted/50 rounded p-2 overflow-auto max-h-32 text-muted-foreground">{JSON.stringify(log.newValues, null, 2)}</pre>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
        {(!data?.logs || data.logs.length === 0) && (
          <div className="text-center py-12 text-muted-foreground">No audit log entries yet.</div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 mt-6">
          <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm text-muted-foreground">Page {page} of {totalPages}</span>
          <Button variant="outline" size="sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
