export type OfferSection = "wyjazdy" | "wydarzenia" | "kursy";

// Both the proxy's Link header and the rendered page use the API identity.
// Never reflect the request's query string or a user-supplied alias into Link.
export function offerPath(section: OfferSection, event: { slug?: unknown; id?: unknown }) {
  const part = event.slug || event.id;
  if (
    typeof part !== "string" ||
    !part ||
    part === "." ||
    part === ".." ||
    /[\s/\\?#<>\u0000-\u001f\u007f]/.test(part)
  )
    return null;
  try {
    return "/" + section + "/" + encodeURIComponent(part);
  } catch {
    return null;
  }
}
