import { getStoredCookieConsent } from "@/lib/cookieConsent";
import { getImageUrl } from "@/lib/imageHelpers";

const MIXPANEL_TOKEN = process.env.NEXT_PUBLIC_MIXPANEL_TOKEN;
const MIXPANEL_MODE = process.env.NEXT_PUBLIC_MIXPANEL_MODE;

export const initMixpanel = () => {
  if (MIXPANEL_MODE === "off") {
    console.log("Mixpanel is disabled.");
    return;
  }
  if (!MIXPANEL_TOKEN || !MIXPANEL_MODE) {
    console.warn("Mixpanel token or mode is missing! Check your .env file.");
    return;
  }
  ready ??= initialize(MIXPANEL_TOKEN).catch(() => {
    console.warn("Mixpanel could not be loaded.");
    return null;
  });
};

type Client = typeof import("mixpanel-browser").default;
let ready: Promise<Client | null> | undefined;

// The SDK is optional. Off builds should never download it. In enabled builds
// callbacks share one initialization and run in registration order.
function withClient(action: (client: Client) => void) {
  void ready
    ?.then((client) => {
      if (client) action(client);
    })
    .catch(() => console.warn("Mixpanel operation failed."));
}

async function initialize(token: string) {
  // We use autocapture and profiles, but do not record sessions. The default
  // entry point also ships the entire replay recorder to every mobile visitor.
  const { default: mixpanel } = await import("mixpanel-browser/src/loaders/loader-module-core");
  mixpanel.init(token, {
    autocapture: true,
    ignore_dnt: true,
    api_host: "https://mix.joga.yoga",
    debug: MIXPANEL_MODE === "production" ? false : true,
    // No cookies/localStorage until the user grants analytics consent;
    // Mixpanel keeps an in-memory $device_id per page load instead.
    disable_persistence: true,
    // Stripped from events until analytics consent is granted, then lifted
    // in syncMixpanelAnalyticsConsent.
    property_blacklist: ["$initial_referrer", "$initial_referring_domain"],
  });

  try {
    // Legacy cleanup: the previous opt_out_tracking_by_default setup left a
    // stored SDK opt-out flag (__mp_opt_in_out_*) that silently drops every
    // event. Consent gating is ours now (consent_state + persistence), so
    // clear it for everyone. Must stay before any set_config: the SDK only
    // skips its enable-persistence side effect while disable_persistence
    // is still true in config.
    mixpanel.clear_opt_in_out_tracking();

    mixpanel.register({ consent_state: "pending" });
  } catch (e) {
    console.log(e);
  }
  return mixpanel;
}

// Persistence may be disabled, so consent_state must be re-registered on
// every page load: call this on init with the stored consent decision
// (trackDecision stays false there — only an actual banner/settings choice
// should emit a consent_decision event).
export const syncMixpanelAnalyticsConsent = (
  analyticsEnabled: boolean,
  options?: { trackDecision?: boolean },
) => {
  withClient((mixpanel) => {
    if (analyticsEnabled) {
      // Re-enabling persistence stores the current $device_id, so identity
      // is stable from this point on. With consent we can also keep
      // first-touch attribution, so the referrer blacklist is lifted;
      // $initial_referrer reflects the page load where consent was granted.
      mixpanel.set_config({ disable_persistence: false, property_blacklist: [] });
      mixpanel.register({ consent_state: "granted" });
    } else {
      mixpanel.register({ consent_state: "rejected" });
    }

    if (options?.trackDecision) {
      mixpanel.track("consent_decision", { accepted: analyticsEnabled });
    }
  });
};

type MixpanelUserProfile = {
  email?: string;
  name?: string;
  avatarUrl?: string;
};

export const buildMixpanelProfile = (user: {
  email?: string;
  name?: string;
  image_id?: string;
}): MixpanelUserProfile => ({
  email: user.email,
  name: user.name,
  // getImageUrl falls back to a stock photo when there is no id, so only
  // build the avatar URL when the user actually has an image.
  avatarUrl: user.image_id ? getImageUrl(user.image_id) : undefined,
});

export const identifyMixpanelUser = (userId: string, profile?: MixpanelUserProfile) => {
  withClient((mixpanel) => {
    if (!getStoredCookieConsent()?.analytics) {
      return;
    }

    mixpanel.identify(userId);

    // people.set merges, so omitted keys keep their existing profile values.
    const people: Record<string, string> = {};
    if (profile?.email) {
      people["$email"] = profile.email;
    }
    if (profile?.name) {
      people["$name"] = profile.name;
    }
    if (profile?.avatarUrl) {
      people["$avatar"] = profile.avatarUrl;
    }
    if (Object.keys(people).length > 0) {
      mixpanel.people.set(people);
    }
  });
};

export const resetMixpanelUser = () => {
  withClient((mixpanel) => {
    mixpanel.reset();
  });
};

enum MIXPANEL_EVENTS {
  "studio_profile_opened" = "studio_profile_opened",
  "studio_profile_saved" = "studio_profile_saved",
  "test" = "test",
  "subscribe" = "subscribe",
  "error" = "error",
  "consent_decision" = "consent_decision",
  "instructor_venue_opened" = "instructor_venue_opened",
  "instructor_first_action" = "instructor_first_action",
}

type MixpanelEventType = keyof typeof MIXPANEL_EVENTS;

export const trackEvent = (event_name: MixpanelEventType, props?: any) => {
  withClient((mixpanel) => {
    mixpanel.track(event_name, props);
  });
};

export const trackPageview = (props?: any) => {
  withClient((mixpanel) => {
    mixpanel.track_pageview(props);
  });
};
