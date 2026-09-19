"use client";

import { useEffect, useState } from "react";
import { KeyRound, Save, Volume2 } from "lucide-react";
import { Badge, Button, Card, Field, Input, Notice, Select, Spinner, Textarea, Toggle } from "@/components/ui";
import { MediaPicker } from "@/components/media-picker";
import { getSupabase } from "@/lib/supabase/client";
import { useCircle } from "@/lib/circle/context";
import { must, useLoad } from "@/lib/use-load";
import { hashPin, isValidPin } from "@/lib/companion/pin";
import { TILE_KEYS, type TileKey } from "@/lib/companion/tiles";
import { englishVoices, speak } from "@/lib/speech";
import { t, tDynamic } from "@/i18n";

type Settings = {
  text_size: "large" | "larger" | "largest";
  voice_name: string | null;
  speech_rate: number;
  tiles: Record<TileKey, boolean>;
  reminders_enabled: boolean;
  reminder_sound: boolean;
  theme: "contrast_light" | "contrast_dark";
  calm_message: string | null;
  calm_media_id: string | null;
  pin_hash: string | null;
};

export function CompanionSettingsEditor({ onSaved, submitLabel }: { onSaved?: () => void; submitLabel?: string }) {
  const { circle, can, flags } = useCircle();
  const [s, setS] = useState<Settings | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [pin, setPin] = useState("");
  const [pin2, setPin2] = useState("");
  const [pinMsg, setPinMsg] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [busy, setBusy] = useState(false);

  const { data, loading } = useLoad(
    async () => must(await getSupabase().from("companion_settings").select("*").eq("circle_id", circle.id).single()),
    [circle.id],
  );

  useEffect(() => {
    if (!data) return;
    // Filling the form once settings have loaded.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setS({
      text_size: data.text_size as Settings["text_size"],
      voice_name: data.voice_name,
      speech_rate: Number(data.speech_rate),
      tiles: { ...Object.fromEntries(TILE_KEYS.map((k) => [k, true])), ...(data.tiles as Record<string, boolean>) } as Record<TileKey, boolean>,
      reminders_enabled: data.reminders_enabled,
      reminder_sound: data.reminder_sound,
      theme: data.theme as Settings["theme"],
      calm_message: data.calm_message,
      calm_media_id: data.calm_media_id,
      pin_hash: data.pin_hash,
    });
  }, [data]);

  useEffect(() => {
    const load = () => setVoices(englishVoices());
    load();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.addEventListener("voiceschanged", load);
      return () => window.speechSynthesis.removeEventListener("voiceschanged", load);
    }
  }, []);

  if (loading || !s) return <Spinner />;
  if (!can.manage) return <Notice tone="warning">{t("app.notAllowed")}</Notice>;

  const settings = s;
  const update = (patch: Partial<Settings>) => setS({ ...settings, ...patch });

  async function save() {
    setBusy(true);
    const { error } = await getSupabase()
      .from("companion_settings")
      .update({
        text_size: settings.text_size,
        voice_name: settings.voice_name,
        speech_rate: settings.speech_rate,
        tiles: settings.tiles,
        reminders_enabled: settings.reminders_enabled,
        reminder_sound: settings.reminder_sound,
        theme: settings.theme,
        calm_message: settings.calm_message?.trim() || null,
        calm_media_id: settings.calm_media_id,
      })
      .eq("circle_id", circle.id);
    setBusy(false);
    setStatus(error ? "error" : "saved");
    if (!error) onSaved?.();
  }

  async function savePin() {
    setPinMsg(null);
    if (!isValidPin(pin)) {
      setPinMsg({ tone: "danger", text: t("controls.pinInvalid") });
      return;
    }
    if (pin !== pin2) {
      setPinMsg({ tone: "danger", text: t("controls.pinMismatch") });
      return;
    }
    const hash = await hashPin(circle.id, pin);
    const { error } = await getSupabase().from("companion_settings").update({ pin_hash: hash }).eq("circle_id", circle.id);
    if (error) {
      setPinMsg({ tone: "danger", text: t("app.somethingWrong") });
      return;
    }
    update({ pin_hash: hash });
    setPin("");
    setPin2("");
    setPinMsg({ tone: "success", text: t("controls.pinSet") });
  }

  return (
    <div className="flex flex-col gap-5">
      <Card className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">{t("controls.pin")}</h2>
        <p className="text-muted">{t("controls.pinHelp")}</p>
        <div>
          {settings.pin_hash ? <Badge tone="success">{t("controls.pinIsSet")}</Badge> : <Badge tone="warning">{t("controls.pinMissing")}</Badge>}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t("controls.pinNew")} htmlFor="pin1">
            <Input id="pin1" inputMode="numeric" type="password" autoComplete="new-password" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value)} />
          </Field>
          <Field label={t("controls.pinConfirm")} htmlFor="pin2">
            <Input id="pin2" inputMode="numeric" type="password" autoComplete="new-password" maxLength={6} value={pin2} onChange={(e) => setPin2(e.target.value)} />
          </Field>
        </div>
        <div>
          <Button variant="secondary" icon={KeyRound} onClick={savePin}>
            {t("controls.pin")}: {t("app.save")}
          </Button>
        </div>
        {pinMsg ? <Notice tone={pinMsg.tone}>{pinMsg.text}</Notice> : null}
      </Card>

      <Card className="flex flex-col gap-2">
        <h2 className="text-xl font-bold">{t("controls.tiles")}</h2>
        <p className="text-muted">{t("controls.tilesHelp")}</p>
        <div className="grid gap-x-8 sm:grid-cols-2">
          {TILE_KEYS.map((key) => (
            <Toggle
              key={key}
              checked={settings.tiles[key]}
              onChange={(v) => update({ tiles: { ...settings.tiles, [key]: v } })}
              label={tDynamic(`companion.tiles.${key}`)}
              description={key === "talk" ? t("controls.talkWarning") : undefined}
              disabled={key === "talk" && flags.ai === false}
            />
          ))}
        </div>
      </Card>

      <Card className="grid gap-4 sm:grid-cols-2">
        <Field label={t("controls.textSize")} htmlFor="c-size">
          <Select id="c-size" value={settings.text_size} onChange={(e) => update({ text_size: e.target.value as Settings["text_size"] })}>
            {(["large", "larger", "largest"] as const).map((v) => (
              <option key={v} value={v}>
                {tDynamic(`controls.sizes.${v}`)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t("controls.theme")} htmlFor="c-theme">
          <Select id="c-theme" value={settings.theme} onChange={(e) => update({ theme: e.target.value as Settings["theme"] })}>
            <option value="contrast_light">{t("controls.themeLight")}</option>
            <option value="contrast_dark">{t("controls.themeDark")}</option>
          </Select>
        </Field>
        <Field label={t("controls.voice")} htmlFor="c-voice">
          <Select id="c-voice" value={settings.voice_name ?? ""} onChange={(e) => update({ voice_name: e.target.value || null })}>
            <option value="">{t("controls.voiceDefault")}</option>
            {voices.map((v) => (
              <option key={v.name} value={v.name}>
                {v.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t("controls.speechRate")} htmlFor="c-rate">
          <Select id="c-rate" value={String(settings.speech_rate)} onChange={(e) => update({ speech_rate: Number(e.target.value) })}>
            <option value="0.6">{t("controls.slower")}</option>
            <option value="0.8">{t("controls.slow")}</option>
            <option value="1">{t("controls.normal")}</option>
          </Select>
        </Field>
        <div className="sm:col-span-2">
          <Button
            variant="secondary"
            icon={Volume2}
            onClick={() => speak(t("controls.testSentence"), { rate: settings.speech_rate, voiceName: settings.voice_name })}
          >
            {t("controls.testVoice")}
          </Button>
        </div>
      </Card>

      <Card className="flex flex-col gap-2">
        <h2 className="text-xl font-bold">{t("controls.reminders")}</h2>
        <Toggle checked={settings.reminders_enabled} onChange={(v) => update({ reminders_enabled: v })} label={t("controls.remindersOn")} />
        <Toggle checked={settings.reminder_sound} onChange={(v) => update({ reminder_sound: v })} label={t("controls.reminderSound")} />
      </Card>

      <Card className="flex flex-col gap-4">
        <h2 className="text-xl font-bold">{t("controls.calm")}</h2>
        <Field label={t("controls.calmMessage")} htmlFor="c-calm" optional hint={t("companion.calm.message")}>
          <Textarea id="c-calm" value={settings.calm_message ?? ""} onChange={(e) => update({ calm_message: e.target.value })} />
        </Field>
        <p className="text-muted">{t("controls.calmVoiceHelp")}</p>
        <MediaPicker
          circleId={circle.id}
          value={settings.calm_media_id}
          onChange={(id) => update({ calm_media_id: id })}
          accept="audio"
          label={t("controls.calmVoice")}
        />
      </Card>

      {status === "saved" ? <Notice tone="success">{t("app.saved")}</Notice> : null}
      {status === "error" ? <Notice tone="danger">{t("app.somethingWrong")}</Notice> : null}
      <div>
        <Button icon={Save} onClick={save} busy={busy} size="lg">
          {submitLabel ?? t("app.save")}
        </Button>
      </div>
    </div>
  );
}
