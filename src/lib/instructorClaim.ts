// Rewritten page params can still be URL-encoded. Contact query values already are decoded.
export function instructorClaimSlug(value: unknown): string | undefined {
  if (typeof value !== "string") return;
  try {
    const slug = decodeURIComponent(value);
    return /^[\p{L}\p{N}\p{M}_-]{1,200}$/u.test(slug) ? slug : undefined;
  } catch {
    return;
  }
}
