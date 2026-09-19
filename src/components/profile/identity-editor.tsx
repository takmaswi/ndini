"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Save } from "lucide-react";
import { Button, Card, Field, Input, Notice, Spinner, Textarea } from "@/components/ui";
import { MediaPicker } from "@/components/media-picker";
import { getSupabase } from "@/lib/supabase/client";
import { useCircle } from "@/lib/circle/context";
import { must, useLoad } from "@/lib/use-load";
import { t } from "@/i18n";

const schema = z.object({
  full_name: z.string().trim().min(1, t("app.required")).max(120),
  preferred_name: z.string().trim().max(60).optional(),
  date_of_birth: z.string().optional(),
  home_place: z.string().trim().max(200).optional(),
  home_description: z.string().trim().max(2000).optional(),
  family_summary: z.string().trim().max(2000).optional(),
  work_summary: z.string().trim().max(2000).optional(),
  faith: z.string().trim().max(1000).optional(),
  proud_moments: z.string().trim().max(2000).optional(),
  story_intro: z.string().trim().max(4000).optional(),
});
type Values = z.infer<typeof schema>;

const empty = (v?: string) => (v && v.trim() ? v.trim() : null);

export function IdentityEditor({ onSaved, submitLabel }: { onSaved?: () => void; submitLabel?: string }) {
  const { circle, can } = useCircle();
  const [saved, setSaved] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const [homePhoto, setHomePhoto] = useState<string | null>(null);
  const form = useForm<Values>({ resolver: zodResolver(schema) });

  const { data, loading } = useLoad(
    async () => must(await getSupabase().from("persons").select("*").eq("circle_id", circle.id).single()),
    [circle.id],
  );

  useEffect(() => {
    if (!data) return;
    form.reset({
      full_name: data.full_name,
      preferred_name: data.preferred_name ?? "",
      date_of_birth: data.date_of_birth ?? "",
      home_place: data.home_place ?? "",
      home_description: data.home_description ?? "",
      family_summary: data.family_summary ?? "",
      work_summary: data.work_summary ?? "",
      faith: data.faith ?? "",
      proud_moments: data.proud_moments ?? "",
      story_intro: data.story_intro ?? "",
    });
    // Syncing loaded values into local picker state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPhoto(data.photo_media_id);
    setHomePhoto(data.home_photo_media_id);
  }, [data, form]);

  async function save(values: Values) {
    setSaved(false);
    const { error } = await getSupabase()
      .from("persons")
      .update({
        full_name: values.full_name,
        preferred_name: empty(values.preferred_name),
        date_of_birth: empty(values.date_of_birth),
        home_place: empty(values.home_place),
        home_description: empty(values.home_description),
        family_summary: empty(values.family_summary),
        work_summary: empty(values.work_summary),
        faith: empty(values.faith),
        proud_moments: empty(values.proud_moments),
        story_intro: empty(values.story_intro),
        photo_media_id: photo,
        home_photo_media_id: homePhoto,
      })
      .eq("circle_id", circle.id);
    if (error) {
      form.setError("root", { message: t("app.somethingWrong") });
      return;
    }
    setSaved(true);
    onSaved?.();
  }

  if (loading) return <Spinner />;
  const errors = form.formState.errors;
  const readOnly = !can.manage && !can.logCare;

  return (
    <form onSubmit={form.handleSubmit(save)} className="flex flex-col gap-5" noValidate>
      <Card className="grid gap-4 sm:grid-cols-2">
        <Field label={t("profile.fullName")} htmlFor="p-full" error={errors.full_name?.message}>
          <Input id="p-full" disabled={readOnly} {...form.register("full_name")} />
        </Field>
        <Field label={t("profile.preferredName")} htmlFor="p-pref" optional>
          <Input id="p-pref" disabled={readOnly} {...form.register("preferred_name")} />
        </Field>
        <Field label={t("profile.dateOfBirth")} htmlFor="p-dob" optional>
          <Input id="p-dob" type="date" disabled={readOnly} {...form.register("date_of_birth")} />
        </Field>
        <Field label={t("profile.homePlace")} htmlFor="p-home" optional>
          <Input id="p-home" disabled={readOnly} {...form.register("home_place")} />
        </Field>
      </Card>
      <Card className="grid gap-4">
        <Field label={t("profile.storyIntro")} htmlFor="p-story" hint={t("profile.storyIntroHint")} optional>
          <Textarea id="p-story" rows={4} disabled={readOnly} {...form.register("story_intro")} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("profile.homeDescription")} htmlFor="p-homed" optional>
            <Textarea id="p-homed" rows={3} disabled={readOnly} {...form.register("home_description")} />
          </Field>
          <Field label={t("profile.familySummary")} htmlFor="p-fam" optional>
            <Textarea id="p-fam" rows={3} disabled={readOnly} {...form.register("family_summary")} />
          </Field>
          <Field label={t("profile.workSummary")} htmlFor="p-work" optional>
            <Textarea id="p-work" rows={3} disabled={readOnly} {...form.register("work_summary")} />
          </Field>
          <Field label={t("profile.faith")} htmlFor="p-faith" optional>
            <Textarea id="p-faith" rows={3} disabled={readOnly} {...form.register("faith")} />
          </Field>
        </div>
        <Field label={t("profile.proudMoments")} htmlFor="p-proud" optional>
          <Textarea id="p-proud" rows={3} disabled={readOnly} {...form.register("proud_moments")} />
        </Field>
      </Card>
      {!readOnly ? (
        <Card className="grid gap-6 sm:grid-cols-2">
          <MediaPicker circleId={circle.id} value={photo} onChange={setPhoto} accept="image" label={t("profile.photo")} />
          <MediaPicker circleId={circle.id} value={homePhoto} onChange={setHomePhoto} accept="image" label={t("profile.homePhoto")} />
        </Card>
      ) : null}
      {errors.root ? <Notice tone="danger">{errors.root.message}</Notice> : null}
      {saved ? <Notice tone="success">{t("app.saved")}</Notice> : null}
      {!readOnly ? (
        <div>
          <Button type="submit" icon={Save} busy={form.formState.isSubmitting}>
            {submitLabel ?? t("app.save")}
          </Button>
        </div>
      ) : null}
    </form>
  );
}
