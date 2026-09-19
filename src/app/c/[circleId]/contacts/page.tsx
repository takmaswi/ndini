"use client";

import { Globe, Mail, MapPin, Phone } from "lucide-react";
import { Card, Notice, PageHeader, Spinner } from "@/components/ui";
import { EntityManager, type FieldDef } from "@/components/entity-manager";
import { useCircle } from "@/lib/circle/context";
import { getSupabase } from "@/lib/supabase/client";
import { useLoad } from "@/lib/use-load";
import { t } from "@/i18n";

type Contact = { id: string; name: string; description: string | null; address: string | null; phones: string[]; email: string | null; website: string | null };

function fields(): FieldDef[] {
  return [
    { name: "name", label: t("contacts.name"), type: "text", required: true },
    { name: "description", label: t("contacts.description"), type: "text" },
    { name: "address", label: t("contacts.address"), type: "text" },
    { name: "phones", label: t("contacts.phones"), type: "lines", hint: t("contacts.phonesHint") },
    { name: "email", label: t("contacts.email"), type: "email" },
    { name: "website", label: t("contacts.website"), type: "text" },
  ];
}

function ContactDetails({ c }: { c: Contact }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-lg font-bold">{c.name}</p>
      {c.description ? <p className="text-muted">{c.description}</p> : null}
      {c.address ? (
        <p className="flex items-start gap-2">
          <MapPin aria-hidden className="mt-1 size-4 shrink-0" /> {c.address}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {(c.phones ?? []).map((p) => (
          <a key={p} href={`tel:${p.replace(/[^0-9+]/g, "")}`} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-3 font-semibold hover:bg-surface-2">
            <Phone aria-hidden className="size-4" /> {t("contacts.call")} {p}
          </a>
        ))}
        {c.email ? (
          <a href={`mailto:${c.email}`} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-3 font-semibold hover:bg-surface-2">
            <Mail aria-hidden className="size-4" /> {c.email}
          </a>
        ) : null}
        {c.website ? (
          <a
            href={c.website.startsWith("http") ? c.website : `https://${c.website}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-3 font-semibold hover:bg-surface-2"
          >
            <Globe aria-hidden className="size-4" /> {c.website}
          </a>
        ) : null}
      </div>
    </div>
  );
}

export default function ContactsPage() {
  const { circle, can } = useCircle();
  const { data, loading } = useLoad(async () => {
    const { data: rows, error } = await getSupabase().from("directory_contacts").select("*").is("circle_id", null).order("sort_order");
    if (error) throw error;
    return (rows ?? []) as Contact[];
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t("contacts.title")} />
      <Notice tone="warning">{t("contacts.confirm")}</Notice>
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">{t("contacts.directory")}</h2>
        {loading || !data ? (
          <Spinner />
        ) : (
          <ul className="grid gap-3 md:grid-cols-2" data-testid="directory">
            {data.map((c) => (
              <Card as="li" key={c.id}>
                <ContactDetails c={c} />
              </Card>
            ))}
          </ul>
        )}
      </section>
      <EntityManager
        table="directory_contacts"
        circleId={circle.id}
        fields={fields()}
        title={t("contacts.yours")}
        addLabel={t("contacts.add")}
        canEdit={can.editMedicines}
        columns={2}
        renderItem={(row) => <ContactDetails c={row as unknown as Contact} />}
      />
    </div>
  );
}
