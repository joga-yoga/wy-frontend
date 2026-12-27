// Only public, editorially selected navigation labels. Used on a cold outage,
// never to override a successful response (including an empty one).
export const offlineReadingLinks = [
  {
    slug: "naga-joga-acceptance-freedom",
    title: "Naga joga - Akceptacja i wolność w każdej pozycji",
  },
  {
    slug: "znaczenie-i-praktykowanie-indyjskiego-namaste",
    title: "Namaste - więcej niż tylko powitanie",
  },
  { slug: "tapas-w-praktyce-jogi", title: "Tapas - żar wewnętrzny w praktyce jogi" },
  { slug: "symbolika-tatuazy-w-jodze", title: "Symbolika tatuaży w jodze" },
];
export const readingList = offlineReadingLinks.map(({ slug }) => slug);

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

// One bounded entry per warm server instance. Only public link labels can
// enter this fallback. Never extend its lifetime on an error or serve an old
// selection after the API explicitly returned an empty list.
export function createReadingFallback() {
  let previous: { items: ReadingLink[]; checkedAt: number } | undefined;
  return (snapshot: typeof previous | null, now = Date.now()) => {
    if (snapshot && (!previous || snapshot.checkedAt >= previous.checkedAt)) previous = snapshot;
    if (previous && now - previous.checkedAt < 10 * 60_000) return previous.items;
    return snapshot?.items ?? offlineReadingLinks;
  };
}
