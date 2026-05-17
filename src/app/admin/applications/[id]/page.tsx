"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Plus, Trash2, ArrowLeft } from "lucide-react";
import type { ApplicationGroupWithApplications } from "@/types";

export default function AdminApplicationGroupPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();

  const [appDialog, setAppDialog] = useState(false);
  const [appForm, setAppForm] = useState({ title: "", description: "", requirements: "", formLink: "", isOpen: true });

  const { data: group } = useQuery<ApplicationGroupWithApplications>({
    queryKey: ["admin-group", id],
    queryFn: async () => {
      const groups = await fetch("/api/application-groups").then((r) => r.json()) as ApplicationGroupWithApplications[];
      return groups.find((g) => g.id === id)!;
    },
  });

  const createApp = useMutation({
    mutationFn: (data: typeof appForm) =>
      fetch("/api/applications", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...data, groupId: id }) }),
    onSuccess: () => { toast.success("Application created"); qc.invalidateQueries({ queryKey: ["admin-group", id] }); qc.invalidateQueries({ queryKey: ["admin-groups"] }); setAppDialog(false); setAppForm({ title: "", description: "", requirements: "", formLink: "", isOpen: true }); },
    onError: () => toast.error("Failed to create application"),
  });

  const deleteApp = useMutation({
    mutationFn: (appId: string) => fetch(`/api/applications/${appId}`, { method: "DELETE" }),
    onSuccess: () => { toast.success("Application deleted"); qc.invalidateQueries({ queryKey: ["admin-group", id] }); qc.invalidateQueries({ queryKey: ["admin-groups"] }); },
    onError: () => toast.error("Failed to delete"),
  });

  const toggleOpen = useMutation({
    mutationFn: ({ appId, isOpen }: { appId: string; isOpen: boolean }) =>
      fetch(`/api/applications/${appId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isOpen }) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-group", id] }); qc.invalidateQueries({ queryKey: ["admin-groups"] }); },
  });

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-2xl font-bold">{group?.name ?? "Group"}</h1>
        <Button onClick={() => setAppDialog(true)} size="sm" className="ml-auto">
          <Plus className="mr-2 h-4 w-4" /> Add Application
        </Button>
      </div>

      <div className="space-y-3">
        {group?.applications.map((app) => (
          <Card key={app.id}>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm">{app.title}</p>
                <p className="text-xs text-muted-foreground truncate">{app.formLink}</p>
              </div>
              <Badge variant={app.isOpen ? "success" : "secondary"} className="flex-shrink-0">
                {app.isOpen ? "Open" : "Closed"}
              </Badge>
              <Switch
                checked={app.isOpen}
                onCheckedChange={(v) => toggleOpen.mutate({ appId: app.id, isOpen: v })}
              />
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-destructive hover:text-destructive flex-shrink-0"
                onClick={() => { if (confirm("Delete this application?")) deleteApp.mutate(app.id); }}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        ))}
        {(!group?.applications || group.applications.length === 0) && (
          <div className="text-center py-12 text-muted-foreground border border-dashed border-border rounded-lg">
            No applications in this group.
          </div>
        )}
      </div>

      <Dialog open={appDialog} onOpenChange={setAppDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Add Application</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Title</Label>
              <Input value={appForm.title} onChange={(e) => setAppForm({ ...appForm, title: e.target.value })} className="mt-1" />
            </div>
            <div>
              <Label>Description</Label>
              <Textarea value={appForm.description} onChange={(e) => setAppForm({ ...appForm, description: e.target.value })} className="mt-1" rows={3} />
            </div>
            <div>
              <Label>Requirements (optional)</Label>
              <Textarea value={appForm.requirements} onChange={(e) => setAppForm({ ...appForm, requirements: e.target.value })} className="mt-1" rows={2} />
            </div>
            <div>
              <Label>Application Form Link</Label>
              <Input value={appForm.formLink} onChange={(e) => setAppForm({ ...appForm, formLink: e.target.value })} className="mt-1" placeholder="https://..." />
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={appForm.isOpen} onCheckedChange={(v) => setAppForm({ ...appForm, isOpen: v })} />
              <Label>Open for applications</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAppDialog(false)}>Cancel</Button>
            <Button onClick={() => createApp.mutate(appForm)} disabled={!appForm.title || !appForm.formLink || createApp.isPending}>
              {createApp.isPending ? "Creating..." : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
