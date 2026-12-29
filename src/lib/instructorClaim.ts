import { PROJECT_SEO } from "./seo";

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

export function instructorClaimContact(slug: string, phone = process.env.SUPPORT_WHATSAPP): string {
  const number = phone?.replace(/[\s()-]/g, "").replace(/^\+/, "");
  const profile = `${PROJECT_SEO.baseUrl}/instruktor/${slug}`;
  const message = encodeURIComponent(
    `Dzień dobry! Proszę o pomoc w potwierdzeniu mojego profilu na joga.yoga.\n${profile}`,
  );
  return number && /^[1-9]\d{6,14}$/.test(number)
    ? `https://wa.me/${number}?text=${message}`
    : `mailto:hello@joga.yoga?subject=Potwierdzenie%20profilu&body=${message}`;
}
