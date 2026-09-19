"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Pencil, Plus, Save, Trash2 } from "lucide-react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Button, Card, EmptyState, Field, Input, Modal, Notice, Select, Spinner, Textarea } from "@/components/ui";
import { MediaPicker } from "@/components/media-picker";
import { getSupabase } from "@/lib/supabase/client";
import { useLoad } from "@/lib/use-load";
import { fromDateTimeLocal, parseTimes, toDateTimeLocal, formatTimes } from "@/lib/time";
import { t } from "@/i18n";

export type FieldType = "text" | "textarea" | "select" | "date" | "datetime" | "times" | "number" | "checkbox" | "lines" | "image" | "audio" | "tel" | "url" | "email" | "days" | "multi";

export type FieldDef = {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  hint?: string;
  options?: Array<{ value: string; label: string }>;
  sensitive?: boolean;
  wide?: boolean;
  defaultValue?: unknown;
};

type Row = Record<string, unknown> & { id: string };

/** Monday first. Values match JavaScript getDay (0 is Sunday). */
const WEEK = [1, 2, 3, 4, 5, 6, 0];

function weekdayName(day: number): string {
  // 2024-01-07 was a Sunday.
  return new Intl.DateTimeFormat("en-GB", { weekday: "short" }).format(new Date(2024, 0, 7 + day));
}

function fieldSchema(f: FieldDef): z.ZodTypeAny {
  switch (f.type) {
    case "checkbox":
      return z.boolean();
    case "days":
      return z.array(z.number()).min(1, t("app.required"));
    case "multi":
      return z.array(z.string());
    case "number":
      return f.required ? z.coerce.number() : z.union([z.coerce.number(), z.literal("")]).optional();
    case "image":
    case "audio":
      return f.required ? z.string().min(1, t("app.required")) : z.string().nullable().optional();
    case "times":
      return z
        .string()
        .optional()
        .refine((v) => !v || parseTimes(v) !== null, t("controls.reminderTimesHint"))
        .refine((v) => !f.required || Boolean(v && v.trim()), t("app.required"));
    default:
      return f.required ? z.string().trim().min(1, t("app.required")) : z.string().optional();
  }
}

export function toFormValue(f: FieldDef, value: unknown): unknown {
  if (value === null || value === undefined) {
    if (f.type === "checkbox") return Boolean(f.defaultValue ?? false);
    if (f.type === "days") return [0, 1, 2, 3, 4, 5, 6];
    if (f.type === "multi") return [];
    if (f.type === "image" || f.type === "audio") return null;
    return f.defaultValue ?? "";
  }
  switch (f.type) {
    case "times":
      return formatTimes(value as string[]);
    case "lines":
      return (value as string[]).join("\n");
    case "datetime":
      return toDateTimeLocal(value as string);
    case "number":
      return String(value);
    default:
      return value;
  }
}

export function fromFormValue(f: FieldDef, value: unknown): unknown {
  switch (f.type) {
    case "checkbox":
      return Boolean(value);
    case "days":
    case "multi":
      return value;
    case "times":
      return parseTimes(String(value ?? "")) ?? [];
    case "lines":
      return String(value ?? "")
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
    case "datetime":
      return value ? fromDateTimeLocal(String(value)) : null;
    case "number":
      return value === "" || value === undefined || value === null ? null : Number(value);
    case "image":
    case "audio":
      return value || null;
    default: {
      const s = typeof value === "string" ? value.trim() : value;
      return s === "" ? null : s;
    }
  }
}

export function EntityForm({
  circleId,
  fields,
  initial,
  onSubmit,
  submitLabel,
}: {
  circleId: string;
  fields: FieldDef[];
  initial?: Record<string, unknown> | null;
  onSubmit: (values: Record<string, unknown>) => Promise<string | null>;
  submitLabel?: string;
}) {
  const schema = useMemo(() => z.object(Object.fromEntries(fields.map((f) => [f.name, fieldSchema(f)]))), [fields]);
  const defaults = useMemo(() => Object.fromEntries(fields.map((f) => [f.name, toFormValue(f, initial?.[f.name])])), [fields, initial]);
  const form = useForm<Record<string, unknown>>({ resolver: zodResolver(schema as z.ZodType<Record<string, unknown>, Record<string, unknown>>), defaultValues: defaults });
  const [error, setError] = useState<string | null>(null);

  async function submit(values: Record<string, unknown>) {
    setError(null);
    const out = Object.fromEntries(fields.map((f) => [f.name, fromFormValue(f, values[f.name])]));
    const problem = await onSubmit(out);
    if (problem) setError(problem);
  }

  return (
    <form onSubmit={form.handleSubmit(submit)} className="grid gap-4 sm:grid-cols-2" noValidate>
      {fields.map((f) => {
        const id = `f-${f.name}`;
        const err = form.formState.errors[f.name]?.message as string | undefined;
        const wide = f.wide || f.type === "textarea" || f.type === "lines" || f.type === "image" || f.type === "audio";
        const cls = wide ? "sm:col-span-2" : "";
        if (f.type === "checkbox") {
          return (
            <label key={f.name} className={`flex min-h-11 items-center gap-3 ${cls}`}>
              <input type="checkbox" className="size-5 accent-[var(--primary)]" {...form.register(f.name)} />
              <span className="font-semibold">{f.label}</span>
            </label>
          );
        }
        if (f.type === "days") {
          return (
            <fieldset key={f.name} className={`flex flex-col gap-2 ${cls}`}>
              <legend className="font-semibold">{f.label}</legend>
              <Controller
                control={form.control}
                name={f.name}
                render={({ field }) => {
                  const days = (field.value as number[]) ?? [];
                  return (
                    <div className="flex flex-wrap gap-2">
                      {WEEK.map((d) => (
                        <label key={d} className="flex min-h-11 items-center gap-2 rounded-xl border border-line px-3">
                          <input
                            type="checkbox"
                            className="size-5 accent-[var(--primary)]"
                            checked={days.includes(d)}
                            onChange={(e) => field.onChange(e.target.checked ? [...days, d].sort() : days.filter((x) => x !== d))}
                          />
                          {weekdayName(d)}
                        </label>
                      ))}
                    </div>
                  );
                }}
              />
              {err ? <p className="text-sm font-semibold text-danger">{err}</p> : null}
            </fieldset>
          );
        }
        if (f.type === "multi") {
          return (
            <fieldset key={f.name} className={`flex flex-col gap-2 sm:col-span-2`}>
              <legend className="font-semibold">{f.label}</legend>
              {f.hint ? <p className="text-sm text-muted">{f.hint}</p> : null}
              <Controller
                control={form.control}
                name={f.name}
                render={({ field }) => {
                  const chosen = (field.value as string[]) ?? [];
                  return (
                    <div className="flex flex-wrap gap-2">
                      {f.options?.map((o) => (
                        <label key={o.value} className="flex min-h-11 items-center gap-2 rounded-xl border border-line px-3">
                          <input
                            type="checkbox"
                            className="size-5 accent-[var(--primary)]"
                            checked={chosen.includes(o.value)}
                            onChange={(e) => field.onChange(e.target.checked ? [...chosen, o.value] : chosen.filter((x) => x !== o.value))}
                          />
                          {o.label}
                        </label>
                      ))}
                    </div>
                  );
                }}
              />
            </fieldset>
          );
        }
        if (f.type === "image" || f.type === "audio") {
          return (
            <div key={f.name} className={cls}>
              <Controller
                control={form.control}
                name={f.name}
                render={({ field }) => (
                  <MediaPicker
                    circleId={circleId}
                    value={(field.value as string | null) ?? null}
                    onChange={field.onChange}
                    accept={f.type as "image" | "audio"}
                    label={f.label}
                    sensitive={f.sensitive}
                  />
                )}
              />
              {err ? <p className="text-sm font-semibold text-danger">{err}</p> : null}
            </div>
          );
        }
        return (
          <div key={f.name} className={cls}>
            <Field label={f.label} htmlFor={id} hint={f.hint} error={err} optional={!f.required}>
              {f.type === "textarea" || f.type === "lines" ? (
                <Textarea id={id} rows={f.type === "lines" ? 4 : 3} {...form.register(f.name)} />
              ) : f.type === "select" ? (
                <Select id={id} {...form.register(f.name)}>
                  {!f.required ? <option value="">{t("app.notSet")}</option> : null}
                  {f.options?.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </Select>
              ) : (
                <Input
                  id={id}
                  type={
                    f.type === "date"
                      ? "date"
                      : f.type === "datetime"
                        ? "datetime-local"
                        : f.type === "number"
                          ? "number"
                          : f.type === "tel"
                            ? "tel"
                            : f.type === "url"
                              ? "url"
                              : f.type === "email"
                                ? "email"
                                : "text"
                  }
                  {...form.register(f.name)}
                />
              )}
            </Field>
          </div>
        );
      })}
      {error ? (
        <div className="sm:col-span-2">
          <Notice tone="danger">{error}</Notice>
        </div>
      ) : null}
      <div className="sm:col-span-2">
        <Button type="submit" icon={Save} busy={form.formState.isSubmitting}>
          {submitLabel ?? t("app.save")}
        </Button>
      </div>
    </form>
  );
}

export function db(): SupabaseClient {
  return getSupabase() as unknown as SupabaseClient;
}

export function EntityManager({
  table,
  circleId,
  fields,
  title,
  addLabel,
  renderItem,
  canEdit,
  canUpdate = canEdit,
  canDelete = canEdit,
  order = { column: "sort_order", ascending: true },
  extraInsert,
  filter,
  emptyText,
  onChanged,
  columns = 1,
  validate,
}: {
  table: string;
  circleId: string;
  fields: FieldDef[];
  title?: string;
  addLabel: string;
  renderItem: (row: Row) => ReactNode;
  canEdit: boolean;
  canUpdate?: boolean;
  canDelete?: boolean;
  order?: { column: string; ascending: boolean };
  extraInsert?: Record<string, unknown>;
  filter?: Record<string, string | boolean | number>;
  emptyText?: string;
  onChanged?: () => void;
  columns?: 1 | 2 | 3;
  validate?: (values: Record<string, unknown>) => string | null;
}) {
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  const filterKey = JSON.stringify(filter ?? {});
  const { data, loading, reload } = useLoad(async () => {
    let q = db().from(table).select("*").eq("circle_id", circleId);
    for (const [k, v] of Object.entries(filter ?? {})) q = q.eq(k, v);
    const { data: rows, error } = await q.order(order.column, { ascending: order.ascending });
    if (error) throw error;
    return (rows ?? []) as Row[];
  }, [table, circleId, filterKey]);

  async function save(values: Record<string, unknown>): Promise<string | null> {
    const problem = validate?.(values);
    if (problem) return problem;
    const isNew = editing === "new";
    const query = isNew
      ? db()
          .from(table)
          .insert({ ...values, ...(filter ?? {}), ...(extraInsert ?? {}), circle_id: circleId })
      : db()
          .from(table)
          .update(values)
          .eq("id", (editing as Row).id);
    const { error } = await query;
    if (error) return t("app.somethingWrong");
    setEditing(null);
    await reload();
    onChanged?.();
    return null;
  }

  async function remove(row: Row) {
    if (!window.confirm(t("app.confirmDelete"))) return;
    await db().from(table).delete().eq("id", row.id);
    await reload();
    onChanged?.();
  }

  const grid = columns === 3 ? "sm:grid-cols-2 lg:grid-cols-3" : columns === 2 ? "sm:grid-cols-2" : "";

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {title ? <h2 className="text-xl font-bold">{title}</h2> : <span />}
        {canEdit ? (
          <Button icon={Plus} onClick={() => setEditing("new")}>
            {addLabel}
          </Button>
        ) : null}
      </div>
      {loading ? (
        <Spinner />
      ) : !data || data.length === 0 ? (
        <EmptyState>{emptyText ?? t("app.empty")}</EmptyState>
      ) : (
        <ul className={`grid gap-3 ${grid}`}>
          {data.map((row) => (
            <Card as="li" key={row.id} className="flex flex-col gap-3">
              <div className="min-w-0 flex-1">{renderItem(row)}</div>
              {canUpdate || canDelete ? (
                <div className="flex flex-wrap gap-2">
                  {canUpdate ? (
                    <Button variant="secondary" size="sm" icon={Pencil} onClick={() => setEditing(row)}>
                      {t("app.edit")}
                    </Button>
                  ) : null}
                  {canDelete ? (
                    <Button variant="ghost" size="sm" icon={Trash2} onClick={() => void remove(row)}>
                      {t("app.delete")}
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </Card>
          ))}
        </ul>
      )}
      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === "new" ? addLabel : t("app.edit")}>
        <EntityForm circleId={circleId} fields={fields} initial={editing === "new" ? null : editing} onSubmit={save} />
      </Modal>
    </section>
  );
}
