import { parseArticle } from "@/lib/guidance";

export function ArticleBody({ body }: { body: string }) {
  return (
    <div className="flex max-w-prose flex-col gap-4 text-lg leading-relaxed">
      {parseArticle(body).map((b, i) =>
        b.type === "p" ? (
          <p key={i}>{b.text}</p>
        ) : (
          <ul key={i} className="flex list-disc flex-col gap-2 pl-6">
            {b.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        ),
      )}
    </div>
  );
}
