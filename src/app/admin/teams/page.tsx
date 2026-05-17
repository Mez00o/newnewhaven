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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Plus, Trash2, ChevronRight } from "lucide-react";
import type { TeamCategoryWithTeams } from "@/types";
import Link from "next/link";

export default function AdminTeamsPage() {
  const qc = useQueryClient();
  const [catDialog, setCatDialog] = useState(false);
  const [catForm, setCatForm] = useState({ name: "", description: "" });

  const { data: categories = [] } = useQuery<TeamCategoryWithTeams[]>({
    queryKey: ["admin-team-categories"],
    queryFn: () => fetch("/api/team-categories").then((r) => r.json()),
  });

  const createCat = useMutation({
    mutationFn: (data: typeof catForm) =>
      fetch("/api/team-categories", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }),
    onSuccess: () => { toast.success("Category created"); qc.invalidateQueries({ queryKey: ["admin-team-categories"] }); setCatDialog(false); setCatForm({ name: "", description: "" }); },
    onError: () => toast.error("Failed to create"),
  });

  const deleteCat = useMutation({
    mutationFn: (id: string) => fetch(`/api/team-categories/${id}`, { method: "DELETE" }),
    onSuccess: () => { toast.success("Category deleted"); qc.invalidateQueries({ queryKey: ["admin-team-categories"] }); },
    onError: () => toast.error("Failed to delete"),
  });

  const toggleVisible = useMutation({
    mutationFn: ({ id, isVisible }: { id: string; isVisible: boolean }) =>
      fetch(`/api/team-categories/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isVisible }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-team-categories"] }),
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Teams</h1>
        <Button onClick={() => setCatDialog(true)} size="sm">
          <Plus className="mr-2 h-4 w-4" /> Add Category
        </Button>
      </div>

      <div className="space-y-4">
        {categories.map((cat) => (
          <Card key={cat.id}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <CardTitle className="text-base">{cat.name}</CardTitle>
                  <Badge variant={cat.isVisible ? "success" : "secondary"} className="text-xs">
                    {cat.isVisible ? "Visible" : "Hidden"}
                  </Badge>
                </div>
                <div className="flex items-center gap-2">
                  <Switch checked={cat.isVisible} onCheckedChange={(v) => toggleVisible.mutate({ id: cat.id, isVisible: v })} />
                  <Link href={`/admin/teams/${cat.id}`}>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Button
                    variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive"
                    onClick={() => { if (confirm("Delete this category and all its teams?")) deleteCat.mutate(cat.id); }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <p className="text-xs text-muted-foreground">{cat.teams.length} team{cat.teams.length !== 1 ? "s" : ""}</p>
            </CardContent>
          </Card>
        ))}
        {categories.length === 0 && (
          <div className="text-center py-12 text-muted-foreground border border-dashed border-border rounded-lg">
            No team categories yet.
          </div>
        )}
      </div>

      <Dialog open={catDialog} onOpenChange={setCatDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Team Category</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Name</Label>
              <Input value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} className="mt-1" />
            </div>
            <div>
              <Label>Description (optional)</Label>
              <Textarea value={catForm.description} onChange={(e) => setCatForm({ ...catForm, description: e.target.value })} className="mt-1" rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCatDialog(false)}>Cancel</Button>
            <Button onClick={() => createCat.mutate(catForm)} disabled={!catForm.name || createCat.isPending}>
              {createCat.isPending ? "Creating..." : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
