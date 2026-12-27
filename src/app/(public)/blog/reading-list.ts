export const readingList = [
  "naga-joga-acceptance-freedom",
  "znaczenie-i-praktykowanie-indyjskiego-namaste",
  "tapas-w-praktyce-jogi",
  "symbolika-tatuazy-w-jodze",
];

type ReadingLink = { slug: string; title: string };
type Publication = { slug: string; publishedAt: number };

// The public, indexable list decides eligibility and the current title. Publication
// dates only affect the two rotating slots. Editing a legacy article must not promote it.
export function selectReadingLinks(index: ReadingLink[], dates: Publication[], now: number) {
  const links = new Map(index.map(({ slug, title }) => [slug, { slug, title }]));
  const pinned = readingList.flatMap((slug) => links.get(slug) ?? []);
  const latest = dates
    .filter(
      ({ slug, publishedAt }) =>
        publishedAt <= now && links.has(slug) && !readingList.includes(slug),
    )
    .sort((a, b) => b.publishedAt - a.publishedAt || a.slug.localeCompare(b.slug))
    .slice(0, 2)
    .flatMap(({ slug }) => links.get(slug) ?? []);
  return [...latest, ...pinned];
}
