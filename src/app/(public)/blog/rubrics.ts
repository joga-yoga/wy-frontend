// These public route slugs are the category values accepted by GET /public/articles.
export const blogRubrics = [
  {
    slug: "joga",
    name: "Joga",
    description:
      "Poznaj pozycje jogi, sposoby na regularną praktykę i wskazówki na pierwsze zajęcia.",
  },
  {
    slug: "medytacja",
    name: "Medytacja",
    description:
      "Przeczytaj o uważności, medytacji oddechowej i praktykach pomagających znaleźć czas na wyciszenie.",
  },
  {
    slug: "zdrowie",
    name: "Zdrowie",
    description: "Artykuły o ruchu, regeneracji i codziennych nawykach wspierających zdrowie.",
  },
  {
    slug: "rozwoj-osobisty",
    name: "Rozwój osobisty",
    description: "Teksty o emocjach, relacjach i uważnym wprowadzaniu zmian w codziennym życiu.",
  },
  {
    slug: "filozofia",
    name: "Filozofia jogi",
    description: "Poznaj idee, tradycje i teksty, które kształtują praktykę jogi poza matą.",
  },
  {
    slug: "biznes-joga",
    name: "Biznes joga",
    description:
      "Jak otworzyć studio jogi, ustalać ceny zajęć i organizować wyjazdy? Porady dla nauczycieli jogi i osób prowadzących szkoły.",
  },
] as const;

export type BlogRubric = (typeof blogRubrics)[number];
export type BlogCategory = BlogRubric["slug"];

export function getBlogRubric(slug: string | undefined) {
  return blogRubrics.find((rubric) => rubric.slug === slug);
}

export function blogRubricForPath(pathname: string) {
  const match = /^\/blog\/([^/]+)$/.exec(pathname);
  if (!match) return undefined;
  try {
    return getBlogRubric(decodeURIComponent(match[1]));
  } catch {
    return undefined;
  }
}

export function foldBlogText(text: string) {
  return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replaceAll("ł", "l");
}

export function hasBlogRubric(labels: readonly string[], rubric: BlogRubric) {
  return labels.some((label) => foldBlogText(label.trim()) === foldBlogText(rubric.name));
}
