"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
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
import { Plus, Trash2, Pencil, ChevronRight } from "lucide-react";
import type { ApplicationGroupWithApplications } from "@/types";
import type { Application } from "@prisma/client";
import Link from "next/link";

const CATEGORIES = [
  { value: "EMERGENCY_SERVICES", label: "Emergency Services" },
  { value: "FEDERAL", label: "Federal" },
  { value: "COMMUNITY", label: "Community" },
  { value: "STAFF", label: "Staff" },
];

export default function AdminApplicationsPage() {
  const qc = useQueryClient();
  const [groupDialog, setGroupDialog] = useState(false);
  const [editingGroup, setEditingGroup] = useState<ApplicationGroupWithApplications | null>(null);
  const [groupForm, setGroupForm] = useState({ name: "", category: "EMERGENCY_SERVICES", description: "" });

  const { data: groups = [] } = useQuery<ApplicationGroupWithApplications[]>({
    queryKey: ["admin-groups"],
    queryFn: () => fetch("/api/application-groups").then((r) => r.json()),
  });

  const createGroup = useMutation({
    mutationFn: (data: typeof groupForm) =>
      fetch("/api/application-groups", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }),
    onSuccess: () => { toast.success("Group created"); qc.invalidateQueries({ queryKey: ["admin-groups"] }); setGroupDialog(false); setGroupForm({ name: "", category: "EMERGENCY_SERVICES", description: "" }); },
    onError: () => toast.error("Failed to create group"),
  });

  const deleteGroup = useMutation({
    mutationFn: (id: string) => fetch(`/api/application-groups/${id}`, { method: "DELETE" }),
    onSuccess: () => { toast.success("Group deleted"); qc.invalidateQueries({ queryKey: ["admin-groups"] }); },
    onError: () => toast.error("Failed to delete"),
  });

  const toggleVisible = useMutation({
    mutationFn: ({ id, isVisible }: { id: string; isVisible: boolean }) =>
      fetch(`/api/application-groups/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isVisible }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-groups"] }),
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Applications</h1>
        <Button onClick={() => setGroupDialog(true)} size="sm">
          <Plus className="mr-2 h-4 w-4" /> Add Group
        </Button>
      </div>

      <div className="space-y-4">
        {groups.map((group) => (
          <Card key={group.id}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <CardTitle className="text-base">{group.name}</CardTitle>
                  <Badge variant="secondary" className="text-xs">
                    {CATEGORIES.find((c) => c.value === group.category)?.label}
                  </Badge>
                  <Badge variant={group.isVisible ? "success" : "secondary"} className="text-xs">
                    {group.isVisible ? "Visible" : "Hidden"}
                  </Badge>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={group.isVisible}
                    onCheckedChange={(v) => toggleVisible.mutate({ id: group.id, isVisible: v })}
                  />
                  <Link href={`/admin/applications/${group.id}`}>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive hover:text-destructive"
                    onClick={() => { if (confirm("Delete this group and all its applications?")) deleteGroup.mutate(group.id); }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <p className="text-xs text-muted-foreground">
                {group.applications.length} application{group.applications.length !== 1 ? "s" : ""} ·{" "}
                {group.applications.filter((a) => a.isOpen).length} open
              </p>
            </CardContent>
          </Card>
        ))}
        {groups.length === 0 && (
          <div className="text-center py-12 text-muted-foreground border border-dashed border-border rounded-lg">
            No application groups yet. Create one to get started.
          </div>
        )}
      </div>

      <Dialog open={groupDialog} onOpenChange={setGroupDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Application Group</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Group Name</Label>
              <Input value={groupForm.name} onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })} className="mt-1" />
            </div>
            <div>
              <Label>Category</Label>
              <Select value={groupForm.category} onValueChange={(v) => setGroupForm({ ...groupForm, category: v })}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Description (optional)</Label>
              <Textarea value={groupForm.description} onChange={(e) => setGroupForm({ ...groupForm, description: e.target.value })} className="mt-1" rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setGroupDialog(false)}>Cancel</Button>
            <Button onClick={() => createGroup.mutate(groupForm)} disabled={!groupForm.name || createGroup.isPending}>
              {createGroup.isPending ? "Creating..." : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
