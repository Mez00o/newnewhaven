"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Plus, Trash2, ArrowLeft, Users, UserPlus } from "lucide-react";
import type { TeamCategoryWithTeams, TeamWithMembers } from "@/types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function AdminTeamCategoryPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();

  const [teamDialog, setTeamDialog] = useState(false);
  const [memberDialog, setMemberDialog] = useState<string | null>(null);
  const [teamForm, setTeamForm] = useState({ name: "", description: "", badgeColor: "#3B82F6" });
  const [memberForm, setMemberForm] = useState({ discordId: "", displayName: "", rank: "", callsign: "", avatarUrl: "" });

  const { data: categories = [] } = useQuery<TeamCategoryWithTeams[]>({
    queryKey: ["admin-team-categories"],
    queryFn: () => fetch("/api/team-categories").then((r) => r.json()),
  });
  const category = categories.find((c) => c.id === id);

  const createTeam = useMutation({
    mutationFn: (data: typeof teamForm) =>
      fetch("/api/teams", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...data, categoryId: id }) }),
    onSuccess: () => { toast.success("Team created"); qc.invalidateQueries({ queryKey: ["admin-team-categories"] }); setTeamDialog(false); setTeamForm({ name: "", description: "", badgeColor: "#3B82F6" }); },
    onError: () => toast.error("Failed to create team"),
  });

  const deleteTeam = useMutation({
    mutationFn: (teamId: string) => fetch(`/api/teams/${teamId}`, { method: "DELETE" }),
    onSuccess: () => { toast.success("Team deleted"); qc.invalidateQueries({ queryKey: ["admin-team-categories"] }); },
    onError: () => toast.error("Failed to delete team"),
  });

  const addMember = useMutation({
    mutationFn: ({ teamId, data }: { teamId: string; data: typeof memberForm }) =>
      fetch("/api/team-members", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...data, teamId }) }),
    onSuccess: () => { toast.success("Member added"); qc.invalidateQueries({ queryKey: ["admin-team-categories"] }); setMemberDialog(null); setMemberForm({ discordId: "", displayName: "", rank: "", callsign: "", avatarUrl: "" }); },
    onError: () => toast.error("Failed to add member"),
  });

  const removeMember = useMutation({
    mutationFn: (memberId: string) => fetch(`/api/team-members/${memberId}`, { method: "DELETE" }),
    onSuccess: () => { toast.success("Member removed"); qc.invalidateQueries({ queryKey: ["admin-team-categories"] }); },
    onError: () => toast.error("Failed to remove member"),
  });

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-2xl font-bold">{category?.name ?? "Category"}</h1>
        <Button onClick={() => setTeamDialog(true)} size="sm" className="ml-auto">
          <Plus className="mr-2 h-4 w-4" /> Add Team
        </Button>
      </div>

      <div className="space-y-4">
        {category?.teams.map((team) => (
          <Card key={team.id}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-md flex-shrink-0 flex items-center justify-center text-white text-xs font-bold" style={{ backgroundColor: team.badgeColor }}>
                    {team.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-medium text-sm">{team.name}</p>
                    <p className="text-xs text-muted-foreground">{team.members.length} members</p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="sm" onClick={() => setMemberDialog(team.id)}>
                    <UserPlus className="h-3.5 w-3.5 mr-1" /> Add Member
                  </Button>
                  <Button
                    variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive"
                    onClick={() => { if (confirm("Delete this team?")) deleteTeam.mutate(team.id); }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              {team.members.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-2">
                  {team.members.map((member) => (
                    <div key={member.id} className="flex items-center gap-2 p-2 rounded-md bg-muted/50 group">
                      <Avatar className="h-6 w-6">
                        <AvatarImage src={member.avatarUrl ?? undefined} />
                        <AvatarFallback className="text-[10px]">{member.displayName.slice(0, 2).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium truncate">{member.displayName}</p>
                        {member.rank && <p className="text-[10px] text-muted-foreground">{member.rank}</p>}
                      </div>
                      <Button
                        variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100 text-destructive"
                        onClick={() => { if (confirm("Remove member?")) removeMember.mutate(member.id); }}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
        {(!category?.teams || category.teams.length === 0) && (
          <div className="text-center py-12 text-muted-foreground border border-dashed border-border rounded-lg">
            No teams in this category.
          </div>
        )}
      </div>

      {/* Add Team Dialog */}
      <Dialog open={teamDialog} onOpenChange={setTeamDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Team</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Name</Label><Input value={teamForm.name} onChange={(e) => setTeamForm({ ...teamForm, name: e.target.value })} className="mt-1" /></div>
            <div><Label>Description</Label><Textarea value={teamForm.description} onChange={(e) => setTeamForm({ ...teamForm, description: e.target.value })} className="mt-1" rows={2} /></div>
            <div>
              <Label>Badge Color</Label>
              <div className="flex items-center gap-2 mt-1">
                <input type="color" value={teamForm.badgeColor} onChange={(e) => setTeamForm({ ...teamForm, badgeColor: e.target.value })} className="h-10 w-12 rounded cursor-pointer border border-input" />
                <Input value={teamForm.badgeColor} onChange={(e) => setTeamForm({ ...teamForm, badgeColor: e.target.value })} className="flex-1" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTeamDialog(false)}>Cancel</Button>
            <Button onClick={() => createTeam.mutate(teamForm)} disabled={!teamForm.name || createTeam.isPending}>Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Member Dialog */}
      <Dialog open={!!memberDialog} onOpenChange={() => setMemberDialog(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Team Member</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Discord ID</Label><Input value={memberForm.discordId} onChange={(e) => setMemberForm({ ...memberForm, discordId: e.target.value })} className="mt-1" placeholder="Discord user ID" /></div>
            <div><Label>Display Name</Label><Input value={memberForm.displayName} onChange={(e) => setMemberForm({ ...memberForm, displayName: e.target.value })} className="mt-1" /></div>
            <div><Label>Avatar URL (optional)</Label><Input value={memberForm.avatarUrl} onChange={(e) => setMemberForm({ ...memberForm, avatarUrl: e.target.value })} className="mt-1" placeholder="https://cdn.discordapp.com/..." /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Rank (optional)</Label><Input value={memberForm.rank} onChange={(e) => setMemberForm({ ...memberForm, rank: e.target.value })} className="mt-1" /></div>
              <div><Label>Callsign (optional)</Label><Input value={memberForm.callsign} onChange={(e) => setMemberForm({ ...memberForm, callsign: e.target.value })} className="mt-1" /></div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMemberDialog(null)}>Cancel</Button>
            <Button onClick={() => addMember.mutate({ teamId: memberDialog!, data: memberForm })} disabled={!memberForm.discordId || !memberForm.displayName || addMember.isPending}>Add</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
