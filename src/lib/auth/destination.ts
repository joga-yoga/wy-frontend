import type { User } from "@/context/AuthContext";
import type { AppMode } from "@/lib/partnerMode";

/** Accept local destinations only; preserve their query and fragment verbatim. */
export function safeAuthNext(value: string | null | undefined): string | undefined {
  if (!value?.startsWith("/") || value.startsWith("//") || /[\\\s]/.test(value)) return;
  return value;
}

export const invitationInbox = "/account/partner/menu?invitations=1";

/** Both invitation link versions carry the invited address through verification. */
export function authContinuation(params: Pick<URLSearchParams, "has" | "get">): string | undefined {
  const email = params.get("email");
  const next = safeAuthNext(params.get("next"));
  if (email && (!params.has("next") || next === "/account/partner")) {
    return `/account/login?email=${encodeURIComponent(email)}`;
  }
  return next;
}

export function loginContext(next: string | undefined) {
  if (!next) return;
  const { pathname, searchParams } = new URL(next, "https://auth.invalid");
  if (next === invitationInbox || (pathname === "/account/login" && searchParams.has("email"))) {
    return {
      title: "Dołącz do zespołu studia",
      hint: "Użyj adresu, na który przyszło zaproszenie",
    };
  }
  if (/^\/instruktor\/[^/]+\/przejmij$/.test(pathname)) {
    return {
      title: "Potwierdź swój profil",
      hint: "Użyj adresu e-mail, na który przyszedł link.",
    };
  }
  if (pathname.startsWith("/account/partner/instructors/claim/")) {
    return {
      title: "Dostęp do profilu nauczyciela",
      hint: "Załóż konto lub zaloguj się, aby potwierdzić numer telefonu.",
    };
  }
  if (pathname.startsWith("/account/partner/studio/import/fitssey")) {
    return {
      title: "Wróć do przenoszenia grafiku",
      hint: "Samo logowanie nie uruchamia importu",
    };
  }
  if (
    pathname === "/account/partner/studio/create" ||
    pathname === "/studio/dodaj" ||
    pathname.startsWith("/studio/dodaj/claim/") ||
    pathname.startsWith("/studia/przejmij/")
  ) {
    return {
      title: "Zaloguj się, żeby wrócić do danych studia",
      hint: "Po zalogowaniu sprawdzisz adres i opis przed publikacją",
    };
  }
  if (
    pathname === "/account/partner/solo-booking" ||
    (pathname === "/account/partner/instructors/create" &&
      searchParams.get("returnTo") === "solo") ||
    pathname.startsWith("/instruktor/dodaj/claim/")
  ) {
    return {
      title: "Zachowaj swój profil nauczyciela",
      hint: "Użyj adresu, pod którym chcesz prowadzić swoje zajęcia",
    };
  }
}

export async function resolveAuthDestination(
  {
    next,
    user,
    mode,
    recovery = false,
  }: { next?: string | null; user: User | null; mode: AppMode | null; recovery?: boolean },
  hasInvitation: () => Promise<boolean>,
): Promise<string> {
  const target = safeAuthNext(next);
  if (target) {
    const url = new URL(target, "https://auth.invalid");
    // A public invitation shortcut alone must not provision a partner account.
    if (target === invitationInbox && !user?.partner) {
      try {
        return user && (await hasInvitation()) ? invitationInbox : "/account?invitation=missing";
      } catch {
        return "/account?invitation=unavailable";
      }
    }
    if (url.pathname !== "/account/login") return target;
    // Explicit customer destinations never query invitations.
    const email = url.searchParams.get("email");
    if (email && !url.searchParams.has("next")) {
      if (user && email.trim().toLowerCase() === user.email.trim().toLowerCase()) {
        try {
          if (await hasInvitation()) return invitationInbox;
        } catch {
          // Unconfirmed invitations cannot create a role.
        }
      }
    }
  }
  return user?.partner && (recovery || mode === "b2b") ? "/account/partner" : "/account";
}
