"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Save } from "lucide-react";

const schema = z.object({
  heroTitle: z.string().min(1),
  heroSubtitle: z.string(),
  heroDescription: z.string(),
  ctaPrimaryLabel: z.string(),
  ctaPrimaryUrl: z.string().url("Must be a valid URL"),
  ctaSecondaryLabel: z.string(),
  ctaSecondaryUrl: z.string().url("Must be a valid URL"),
  discordInvite: z.string().url("Must be a valid URL"),
  storeUrl: z.string().url("Must be a valid URL"),
  serverIp: z.string(),
  serverPort: z.coerce.number().int().min(1).max(65535),
  discordGuildId: z.string(),
});

type FormValues = z.infer<typeof schema>;

export default function SiteConfigPage() {
  const qc = useQueryClient();

  const { data: config, isLoading } = useQuery<FormValues>({
    queryKey: ["site-config"],
    queryFn: () => fetch("/api/site-config").then((r) => r.json()),
  });

  const form = useForm<FormValues>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (config) form.reset(config);
  }, [config, form]);

  const mutation = useMutation({
    mutationFn: (data: FormValues) =>
      fetch("/api/site-config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }).then((r) => r.json()),
    onSuccess: () => {
      toast.success("Site config saved!");
      qc.invalidateQueries({ queryKey: ["site-config"] });
    },
    onError: () => toast.error("Failed to save."),
  });

  if (isLoading) return <div className="animate-pulse">Loading...</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Site Configuration</h1>

      <form onSubmit={form.handleSubmit((data) => mutation.mutate(data))} className="space-y-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Hero Section</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Title</Label>
              <Input {...form.register("heroTitle")} className="mt-1" />
            </div>
            <div>
              <Label>Subtitle</Label>
              <Input {...form.register("heroSubtitle")} className="mt-1" />
            </div>
            <div>
              <Label>Description</Label>
              <Textarea {...form.register("heroDescription")} className="mt-1" rows={3} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">CTA Buttons</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Primary Label</Label>
                <Input {...form.register("ctaPrimaryLabel")} className="mt-1" />
              </div>
              <div>
                <Label>Primary URL</Label>
                <Input {...form.register("ctaPrimaryUrl")} className="mt-1" />
                {form.formState.errors.ctaPrimaryUrl && (
                  <p className="text-xs text-destructive mt-1">{form.formState.errors.ctaPrimaryUrl.message}</p>
                )}
              </div>
              <div>
                <Label>Secondary Label</Label>
                <Input {...form.register("ctaSecondaryLabel")} className="mt-1" />
              </div>
              <div>
                <Label>Secondary URL</Label>
                <Input {...form.register("ctaSecondaryUrl")} className="mt-1" />
                {form.formState.errors.ctaSecondaryUrl && (
                  <p className="text-xs text-destructive mt-1">{form.formState.errors.ctaSecondaryUrl.message}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Links & Server</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Discord Invite URL</Label>
                <Input {...form.register("discordInvite")} className="mt-1" />
              </div>
              <div>
                <Label>Store URL</Label>
                <Input {...form.register("storeUrl")} className="mt-1" />
              </div>
              <div>
                <Label>FiveM Server IP</Label>
                <Input {...form.register("serverIp")} className="mt-1" placeholder="0.0.0.0" />
              </div>
              <div>
                <Label>FiveM Server Port</Label>
                <Input {...form.register("serverPort")} type="number" className="mt-1" />
              </div>
              <div className="col-span-2">
                <Label>Discord Guild ID</Label>
                <Input {...form.register("discordGuildId")} className="mt-1" placeholder="Your Discord server ID" />
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" disabled={mutation.isPending}>
            <Save className="mr-2 h-4 w-4" />
            {mutation.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </form>
    </div>
  );
}
