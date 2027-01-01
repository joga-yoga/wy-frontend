import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

import { ArticleText } from "./article-text";
import indraDevi from "./research/indra-devi-kobieta-ktora-przyniosla-joge-na-zachod.json";
import tattoos from "./research/symbolika-tatuazy-w-jodze.json";
import type { ArticleDetail } from "./types";

type Supplement = {
  slug: string;
  figures: {
    section: string;
    after: number;
    url: string;
    width: number;
    height: number;
    title: string;
    author: string;
    source: string | null;
    license: string;
  }[];
  licenses: Record<string, string>;
  method: string[][];
  sources: { url: string; name: string; note: string }[];
};

const editions: Supplement[] = [tattoos, indraDevi];

// Deploy the credited static files first. The article switches to this layout
// only after its published API record has the corresponding media.
export function researchFor(article: ArticleDetail) {
  return editions.find(
    (e) =>
      e.slug === article.slug &&
      article.media?.length === e.figures.length &&
      e.figures.every(
        (f, i) => article.media?.[i].url === f.url && article.media[i].kind === "image",
      ),
  );
}

export function IllustratedBody({
  article,
  edition,
  index,
}: {
  article: ArticleDetail;
  edition: Supplement;
  index: number;
}) {
  const section = article.content.sections[index];
  const pictures = edition.figures.filter((f) => f.section === section.title);
  if (!pictures.length) return <ArticleText text={section.body} />;
  const paragraphs = section.body.split(/\n\s*\n/);
  const items: ReactNode[] = [];
  let start = 0;
  for (const end of new Set(pictures.map((p) => p.after))) {
    if (end > start)
      items.push(
        <ArticleText key={"text-" + start} text={paragraphs.slice(start, end).join("\n\n")} />,
      );
    const group = pictures.filter((f) => f.after === end);
    items.push(
      <div
        key={end}
        className={group.length > 1 ? "grid items-start gap-4 md:grid-cols-2" : undefined}
      >
        {group.map((f) => {
          const m = article.media?.find((image) => image.url === f.url);
          if (!m) return null;
          return (
            <figure className="min-w-0" key={f.url}>
              <img
                decoding="async"
                loading="lazy"
                src={new URL(f.url).pathname}
                width={f.width}
                height={f.height}
                alt={m.alt ?? ""}
                className="mx-auto h-auto max-w-full"
              />
              <figcaption className="mt-2 text-sm text-gray-600">
                {m.caption} {f.source && f.author.split(" · reprodukcja")[0]}
              </figcaption>
            </figure>
          );
        })}
      </div>,
    );
    start = end;
  }
  if (start < paragraphs.length)
    items.push(<ArticleText key="end" text={paragraphs.slice(start).join("\n\n")} />);
  return <div className="space-y-4 break-words">{items}</div>;
}

function Fold({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <details id={id} className="group border-t border-gray-200 last:border-b">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[22px] leading-snug font-semibold md:text-2xl [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown aria-hidden="true" size={18} className="shrink-0 group-open:rotate-180" />
      </summary>
      <div className="space-y-4 pb-6 break-words">{children}</div>
    </details>
  );
}
function Reference({ url, children }: { url: string; children: ReactNode }) {
  return (
    <a
      className="underline underline-offset-4 hover:text-gray-600"
      href={url}
      target="_blank"
      rel="nofollow noopener noreferrer"
    >
      {children}
    </a>
  );
}
function PhotoList({ edition }: { edition: Supplement }) {
  const seen = new Map<string, number>();
  return (
    <ol className="list-decimal space-y-3 pl-6">
      {edition.figures.map((f, i) => {
        if (!f.source)
          return (
            <li key={f.url}>
              {f.title} · {f.author}. Ilustracja wygenerowana przy użyciu AI.
            </li>
          );
        const id = edition.sources.findIndex((s) => s.url === f.source);
        const base = f.source.split("#")[0];
        const previous = seen.get(base);
        if (!previous) seen.set(base, i + 1);
        return (
          <li key={f.url}>
            {id >= 0 ? (
              f.title + " (Źródła i lektury, poz. " + (id + 1) + ")"
            ) : previous ? (
              f.title + " (ten sam PDF co w poz. " + previous + ")"
            ) : (
              <Reference url={f.source}>{f.title}</Reference>
            )}
            <div className="mt-1 text-sm text-gray-600">
              {f.author} · {f.license}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
export function ResearchNotes({ edition }: { edition: Supplement }) {
  const hint = (
    <p className="text-sm text-gray-600">Linki zewnętrzne otwierają się w nowej karcie.</p>
  );
  return (
    <div className="text-base">
      <Fold id="article-sources" title={"Źródła i lektury (" + edition.sources.length + ")"}>
        {hint}
        <ol className="list-decimal space-y-3 pl-6">
          {edition.sources.map(({ name, note, url }) => (
            <li key={url}>
              <Reference url={url}>{name}</Reference>
              <div className="mt-1 text-sm text-gray-600">{note}</div>
            </li>
          ))}
        </ol>
      </Fold>
      <Fold id="article-photos" title={"Fotografie i ilustracje (" + edition.figures.length + ")"}>
        <p>
          W kolejności, w jakiej pojawiają się w tekście. Pliki zapisano w formacie WebP. Ilustracje
          wygenerowane przy użyciu AI oznaczamy w podpisach.
        </p>
        <p>Licencje i oznaczenia prawne</p>
        <ul className="flex flex-wrap gap-x-3 gap-y-2 text-sm">
          {Object.entries(edition.licenses).map(([label, url]) => (
            <li key={url}>
              <Reference url={url}>{label}</Reference>
            </li>
          ))}
        </ul>
        {hint}
        <PhotoList edition={edition} />
      </Fold>
      <Fold id="article-method" title="Jak sprawdzaliśmy źródła">
        {edition.method.map(([q, answer]) => (
          <p key={q}>
            <strong>{q}</strong> {answer}
          </p>
        ))}
      </Fold>
    </div>
  );
}
