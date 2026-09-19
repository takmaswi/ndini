"use client";

import { useEffect, useState } from "react";
import { BellOff, BellRing, Smartphone } from "lucide-react";
import { Button, Card, Notice, SectionTitle, Spinner, Toggle } from "@/components/ui";
import { useCircle } from "@/lib/circle/context";
import { getSupabase } from "@/lib/supabase/client";
import { useLoad } from "@/lib/use-load";
import { disablePush, enablePush, needsIosInstall, pushState, type PushState } from "@/lib/push";
import { messages, t, tDynamic } from "@/i18n";

const PREFS = Object.keys(messages.settings.prefs);

export function NotificationSettings() {
  const { circle, userId } = useCircle();
  const [prefs, setPrefs] = useState<Record<string, boolean>>({});
  const [push, setPush] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [ios, setIos] = useState(false);

  const { data, loading } = useLoad(async () => {
    const { data: row } = await getSupabase().from("notification_preferences").select("prefs").eq("circle_id", circle.id).eq("user_id", userId).maybeSingle();
    return (row?.prefs ?? {}) as Record<string, boolean>;
  }, [circle.id, userId]);

  useEffect(() => {
    if (!data) return;
    // Fill the switches once saved preferences arrive.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPrefs(data);
  }, [data]);

  useEffect(() => {
    // Reading browser capabilities after mount keeps the server render stable.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIos(needsIosInstall());
    void pushState().then(setPush);
  }, []);

  async function setPref(key: string, value: boolean) {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    const { error: saveError } = await getSupabase().from("notification_preferences").upsert({ circle_id: circle.id, user_id: userId, prefs: next }, { onConflict: "user_id,circle_id" });
    setError(Boolean(saveError));
  }

  async function togglePush() {
    setBusy(true);
    setError(false);
    try {
      setPush(push === "on" ? await disablePush() : await enablePush(userId));
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="flex flex-col gap-4">
      <SectionTitle>{t("settings.notifications")}</SectionTitle>
      <p className="text-muted">{t("settings.notificationsHelp")}</p>
      {loading ? (
        <Spinner />
      ) : (
        <div className="flex flex-col gap-2">
          {PREFS.map((key) => (
            <Toggle key={key} checked={prefs[key] !== false} onChange={(v) => void setPref(key, v)} label={tDynamic(`settings.prefs.${key}`)} />
          ))}
        </div>
      )}
      <SectionTitle>
        <span className="flex items-center gap-2">
          <Smartphone aria-hidden className="size-5" /> {t("settings.push")}
        </span>
      </SectionTitle>
      {ios ? <Notice tone="info">{t("settings.iosHint")}</Notice> : null}
      {push === "unsupported" ? <Notice tone="neutral">{t("settings.pushUnsupported")}</Notice> : null}
      {push === "not_configured" ? <Notice tone="neutral">{t("settings.pushNotConfigured")}</Notice> : null}
      {push === "denied" ? <Notice tone="warning">{t("settings.pushDenied")}</Notice> : null}
      {push === "on" ? <Notice tone="success">{t("settings.pushEnabled")}</Notice> : null}
      {push === "on" || push === "off" ? (
        <div>
          <Button variant={push === "on" ? "secondary" : "primary"} icon={push === "on" ? BellOff : BellRing} onClick={togglePush} busy={busy}>
            {push === "on" ? t("settings.pushOff") : t("settings.pushOn")}
          </Button>
        </div>
      ) : null}
      {error ? <Notice tone="danger">{t("app.somethingWrong")}</Notice> : null}
    </Card>
  );
}
