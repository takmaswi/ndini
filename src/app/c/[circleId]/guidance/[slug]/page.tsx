import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { LinkButton, Notice } from "@/components/ui";
import { ArticleBody } from "@/components/guidance/article-body";
import { ReadAloud } from "@/components/guidance/read-aloud";
import { getServerSupabase } from "@/lib/supabase/server";
import { t } from "@/i18n";

export default async function ArticlePage({ params }: { params: Promise<{ circleId: string; slug: string }> }) {
  const { circleId, slug } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(circleId) || !/^[a-z0-9-]{1,80}$/.test(slug)) notFound();
  const supabase = await getServerSupabase();
  const { data: rows } = await supabase
    .from("guidance_articles")
    .select("title, summary, body, circle_id")
    .eq("slug", slug)
    .or(`circle_id.is.null,circle_id.eq.${circleId}`);
  // A circle's own article with the same slug wins over the shared one.
  const article = (rows ?? []).sort((a, b) => (a.circle_id ? -1 : 0) - (b.circle_id ? -1 : 0))[0];
  if (!article) notFound();

  return (
    <article className="flex flex-col gap-5">
      <div>
        <LinkButton href={`/c/${circleId}/guidance`} variant="ghost" icon={ChevronLeft} size="sm">
          {t("guidance.title")}
        </LinkButton>
      </div>
      <h1 className="text-3xl font-bold">{article.title}</h1>
      <p className="text-xl text-muted">{article.summary}</p>
      <ReadAloud text={`${article.title}. ${article.summary}. ${article.body.replace(/^\* /gm, "")}`} />
      <ArticleBody body={article.body} />
      <Notice tone="info">{t("app.infoOnly")}</Notice>
    </article>
  );
}
