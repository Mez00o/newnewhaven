"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Plus, Trash2, Shield } from "lucide-react";
import type { RoleMappingData } from "@/types";
import { PermissionLevel } from "@prisma/client";

const LEVELS: PermissionLevel[] = ["VIEWER", "MODERATOR", "ADMIN", "SUPER_ADMIN"];
const LEVEL_COLORS = {
  VIEWER: "secondary",
  MODERATOR: "info",
  ADMIN: "warning",
  SUPER_ADMIN: "destructive",
} as const;

export default function AdminPermissionsPage() {
  const qc = useQueryClient();
  const [dialog, setDialog] = useState(false);
  const [form, setForm] = useState({ discordRoleId: "", discordRoleName: "", permissionLevel: "VIEWER" as PermissionLevel });

  const { data: mappings = [] } = useQuery<RoleMappingData[]>({
    queryKey: ["permissions"],
    queryFn: () => fetch("/api/permissions").then((r) => r.json()),
  });

  const { data: guildRoles = [] } = useQuery<{ id: string; name: string; color: number }[]>({
    queryKey: ["guild-roles"],
    queryFn: () => fetch("/api/discord/roles").then((r) => r.json()),
    retry: false,
  });

  const create = useMutation({
    mutationFn: (data: typeof form) =>
      fetch("/api/permissions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }),
    onSuccess: () => { toast.success("Permission mapping added"); qc.invalidateQueries({ queryKey: ["permissions"] }); setDialog(false); setForm({ discordRoleId: "", discordRoleName: "", permissionLevel: "VIEWER" }); },
    onError: () => toast.error("Failed to add mapping (role ID may already be mapped)"),
  });

  const remove = useMutation({
    mutationFn: (id: string) => fetch(`/api/permissions/${id}`, { method: "DELETE" }),
    onSuccess: () => { toast.success("Mapping removed"); qc.invalidateQueries({ queryKey: ["permissions"] }); },
    onError: () => toast.error("Failed to remove"),
  });

  const handleRoleSelect = (roleId: string) => {
    const role = guildRoles.find((r) => r.id === roleId);
    setForm({ ...form, discordRoleId: roleId, discordRoleName: role?.name ?? "" });
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Discord Permissions</h1>
          <p className="text-sm text-muted-foreground mt-1">Map Discord roles to site permission levels.</p>
        </div>
        <Button onClick={() => setDialog(true)} size="sm">
          <Plus className="mr-2 h-4 w-4" /> Add Mapping
        </Button>
      </div>

      <Card className="mb-6">
        <CardContent className="pt-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
            {LEVELS.map((level) => (
              <div key={level} className="p-3 rounded-md bg-muted/50 border border-border">
                <Badge variant={LEVEL_COLORS[level]} className="mb-1">{level}</Badge>
                <p className="text-xs text-muted-foreground">
                  {level === "VIEWER" && "Read-only admin access"}
                  {level === "MODERATOR" && "Edit content, no permissions"}
                  {level === "ADMIN" && "Full CRUD + audit log"}
                  {level === "SUPER_ADMIN" && "Full access + manage admins"}
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="space-y-2">
        {mappings.map((mapping) => (
          <Card key={mapping.id}>
            <CardContent className="p-3 flex items-center gap-3">
              <Shield className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm">{mapping.discordRoleName}</p>
                <p className="text-xs text-muted-foreground font-mono">{mapping.discordRoleId}</p>
              </div>
              <Badge variant={LEVEL_COLORS[mapping.permissionLevel]}>{mapping.permissionLevel}</Badge>
              <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => { if (confirm("Remove this mapping?")) remove.mutate(mapping.id); }}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        ))}
        {mappings.length === 0 && (
          <div className="text-center py-12 text-muted-foreground border border-dashed border-border rounded-lg">No role mappings configured.</div>
        )}
      </div>

      <Dialog open={dialog} onOpenChange={setDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Permission Mapping</DialogTitle></DialogHeader>
          <div className="space-y-4">
            {guildRoles.length > 0 ? (
              <div>
                <Label>Select Discord Role</Label>
                <Select value={form.discordRoleId} onValueChange={handleRoleSelect}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="Choose a role..." /></SelectTrigger>
                  <SelectContent>
                    {guildRoles.filter((r) => !mappings.some((m) => m.discordRoleId === r.id)).map((role) => (
                      <SelectItem key={role.id} value={role.id}>
                        <span className="flex items-center gap-2">
                          <span className="h-2 w-2 rounded-full inline-block" style={{ backgroundColor: role.color ? `#${role.color.toString(16).padStart(6, "0")}` : "#888" }} />
                          {role.name}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <>
                <div><Label>Discord Role ID</Label><Input value={form.discordRoleId} onChange={(e) => setForm({ ...form, discordRoleId: e.target.value })} className="mt-1" placeholder="Role ID from Discord" /></div>
                <div><Label>Role Name</Label><Input value={form.discordRoleName} onChange={(e) => setForm({ ...form, discordRoleName: e.target.value })} className="mt-1" /></div>
              </>
            )}
            <div>
              <Label>Permission Level</Label>
              <Select value={form.permissionLevel} onValueChange={(v) => setForm({ ...form, permissionLevel: v as PermissionLevel })}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>{LEVELS.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(false)}>Cancel</Button>
            <Button onClick={() => create.mutate(form)} disabled={!form.discordRoleId || !form.discordRoleName || create.isPending}>Add</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
