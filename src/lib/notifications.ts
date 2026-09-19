import { interpolate, messages, tDynamic } from "@/i18n";
import { formatTime } from "@/lib/time";

type Data = Record<string, unknown>;

/** Turns a notification type and its data into words from the i18n file. */
export function notificationText(type: string, data: Data): { title: string; body: string } {
  const entry = (messages.notifications.types as Record<string, { title: string; body: string }>)[type];
  if (!entry) return { title: messages.app.name, body: "" };
  const status = typeof data.status === "string" ? tDynamic(`notifications.statusWords.${data.status}`, undefined, data.status) : "";
  const vars: Record<string, string> = {
    medicine: String(data.medicine ?? ""),
    status,
    note: String(data.note ?? ""),
    carer: String(data.carer ?? ""),
    time: typeof data.scheduled_for === "string" ? formatTime(new Date(data.scheduled_for)) : "",
  };
  return { title: interpolate(entry.title, vars).trim(), body: interpolate(entry.body, vars).trim() };
}
