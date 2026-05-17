"use client";

import { useState } from "react";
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
import { Plus, Trash2, Pencil } from "lucide-react";
import type { CalendarEvent, EventType } from "@prisma/client";
import { formatDateTime } from "@/lib/utils";

const EVENT_TYPES: EventType[] = ["PATROL", "MEETING", "TRAINING", "SPECIAL", "COMMUNITY", "OTHER"];

const defaultForm = { title: "", description: "", eventType: "OTHER" as EventType, startTime: "", endTime: "", allDay: false, location: "", color: "#3B82F6", isPublic: true };

export default function AdminCalendarPage() {
  const qc = useQueryClient();
  const [dialog, setDialog] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [form, setForm] = useState(defaultForm);

  const { data: events = [] } = useQuery<CalendarEvent[]>({
    queryKey: ["admin-events"],
    queryFn: () => fetch("/api/calendar?admin=1").then((r) => r.json()),
  });

  const openCreate = () => { setEditingEvent(null); setForm(defaultForm); setDialog(true); };
  const openEdit = (event: CalendarEvent) => {
    setEditingEvent(event);
    setForm({
      title: event.title,
      description: event.description ?? "",
      eventType: event.eventType,
      startTime: new Date(event.startTime).toISOString().slice(0, 16),
      endTime: event.endTime ? new Date(event.endTime).toISOString().slice(0, 16) : "",
      allDay: event.allDay,
      location: event.location ?? "",
      color: event.color,
      isPublic: event.isPublic,
    });
    setDialog(true);
  };

  const save = useMutation({
    mutationFn: (data: typeof form) => {
      const body = {
        ...data,
        startTime: new Date(data.startTime).toISOString(),
        endTime: data.endTime ? new Date(data.endTime).toISOString() : undefined,
      };
      if (editingEvent) {
        return fetch(`/api/calendar/${editingEvent.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      }
      return fetch("/api/calendar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    },
    onSuccess: () => { toast.success(editingEvent ? "Event updated" : "Event created"); qc.invalidateQueries({ queryKey: ["admin-events"] }); setDialog(false); },
    onError: () => toast.error("Failed to save event"),
  });

  const deleteEvent = useMutation({
    mutationFn: (id: string) => fetch(`/api/calendar/${id}`, { method: "DELETE" }),
    onSuccess: () => { toast.success("Event deleted"); qc.invalidateQueries({ queryKey: ["admin-events"] }); },
    onError: () => toast.error("Failed to delete"),
  });

  const upcoming = events.filter((e) => new Date(e.startTime) >= new Date()).sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  const past = events.filter((e) => new Date(e.startTime) < new Date()).sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Calendar Events</h1>
        <Button onClick={openCreate} size="sm">
          <Plus className="mr-2 h-4 w-4" /> Add Event
        </Button>
      </div>

      {upcoming.length > 0 && (
        <div className="mb-6">
          <h2 className="text-sm font-semibold text-muted-foreground mb-3">Upcoming</h2>
          <div className="space-y-2">
            {upcoming.map((event) => (
              <Card key={event.id}>
                <CardContent className="p-3 flex items-center gap-3">
                  <div className="h-3 w-3 rounded-full flex-shrink-0" style={{ backgroundColor: event.color }} />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">{event.title}</p>
                    <p className="text-xs text-muted-foreground">{formatDateTime(event.startTime)}{event.location ? ` · ${event.location}` : ""}</p>
                  </div>
                  <Badge variant="secondary" className="text-xs">{event.eventType}</Badge>
                  {!event.isPublic && <Badge variant="warning" className="text-xs">Private</Badge>}
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(event)}><Pencil className="h-3.5 w-3.5" /></Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => { if (confirm("Delete this event?")) deleteEvent.mutate(event.id); }}><Trash2 className="h-3.5 w-3.5" /></Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {past.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-muted-foreground mb-3">Past Events</h2>
          <div className="space-y-2 opacity-60">
            {past.slice(0, 10).map((event) => (
              <Card key={event.id}>
                <CardContent className="p-3 flex items-center gap-3">
                  <div className="h-3 w-3 rounded-full flex-shrink-0 bg-muted" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">{event.title}</p>
                    <p className="text-xs text-muted-foreground">{formatDateTime(event.startTime)}</p>
                  </div>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => { if (confirm("Delete this event?")) deleteEvent.mutate(event.id); }}><Trash2 className="h-3.5 w-3.5" /></Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {events.length === 0 && (
        <div className="text-center py-12 text-muted-foreground border border-dashed border-border rounded-lg">No events yet.</div>
      )}

      <Dialog open={dialog} onOpenChange={setDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editingEvent ? "Edit Event" : "Add Event"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Title</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="mt-1" /></div>
            <div><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1" rows={2} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Event Type</Label>
                <Select value={form.eventType} onValueChange={(v) => setForm({ ...form, eventType: v as EventType })}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>{EVENT_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Color</Label>
                <div className="flex items-center gap-2 mt-1">
                  <input type="color" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} className="h-10 w-10 rounded cursor-pointer border border-input" />
                  <Input value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} />
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Start Time</Label><Input type="datetime-local" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} className="mt-1" /></div>
              <div><Label>End Time (optional)</Label><Input type="datetime-local" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} className="mt-1" /></div>
            </div>
            <div><Label>Location (optional)</Label><Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="mt-1" /></div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2"><Switch checked={form.allDay} onCheckedChange={(v) => setForm({ ...form, allDay: v })} /><Label>All Day</Label></div>
              <div className="flex items-center gap-2"><Switch checked={form.isPublic} onCheckedChange={(v) => setForm({ ...form, isPublic: v })} /><Label>Public</Label></div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(false)}>Cancel</Button>
            <Button onClick={() => save.mutate(form)} disabled={!form.title || !form.startTime || save.isPending}>
              {save.isPending ? "Saving..." : editingEvent ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
