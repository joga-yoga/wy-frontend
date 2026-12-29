import { useMemo } from "react";

import { useAuth } from "@/context/AuthContext";
import { axiosInstance } from "@/lib/axiosInstance";
import { getStoredCookieConsent } from "@/lib/cookieConsent";
import { trackEvent } from "@/lib/mixpanelClient";

type Action = "solo" | "studio" | "contact";

export function instructorActions(
  instructorId: string,
  getSelfId: () => Promise<string | null>,
  track: typeof trackEvent,
) {
  let first = true;
  let self: Promise<string | null> | undefined;
  return async (action: Action, studioId?: string) => {
    // The public instructor response deliberately omits the owner's account ID.
    self ??= getSelfId();
    if ((await self) === instructorId) return;
    const properties = { instructor_id: instructorId, action, studio_id: studioId };
    if (action !== "contact") track("instructor_venue_opened", properties);
    if (first) {
      first = false;
      track("instructor_first_action", properties);
    }
  };
}

export function useInstructorActions(instructorId: string) {
  const { user, loading } = useAuth();
  const partnerId = user?.partner?.id;
  const record = useMemo(
    () =>
      instructorActions(
        instructorId,
        async () => {
          if (!partnerId) return null;
          const { data } = await axiosInstance.get<{ self_instructor_id: string | null }>(
            "/partner/capabilities",
          );
          return data.self_instructor_id;
        },
        trackEvent,
      ),
    [instructorId, partnerId],
  );
  return (action: Action, studioId?: string) => {
    if (
      loading ||
      !process.env.NEXT_PUBLIC_MIXPANEL_TOKEN ||
      !process.env.NEXT_PUBLIC_MIXPANEL_MODE ||
      process.env.NEXT_PUBLIC_MIXPANEL_MODE === "off" ||
      !getStoredCookieConsent()?.analytics
    )
      return;
    // A failed owner lookup must never interrupt navigation or count a self-view.
    void record(action, studioId).catch(() => undefined);
  };
}
