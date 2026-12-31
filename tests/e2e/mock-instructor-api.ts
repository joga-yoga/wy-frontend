import { createServer, type ServerResponse } from "node:http";

// The instructor persona now lives in src/fixtures/ so this server and the prototype workbench
// serve identical data (.plans/proto-workbench/ T04). Relative import, not the "@/" alias, so
// this file resolves the same way under tsx as it does under the Next bundler.
import { instructorFixture } from "../../src/fixtures/instructor";
import { handleCertificateFixture } from "./certificate-fixture-api";

const navigationFixture = {
  ...instructorFixture,
  instructor: {
    ...instructorFixture.instructor,
    id: "navigation-fixture",
    slug: "navigation-fixture",
  },
  upcoming_workshops: [
    {
      id: "destination-event",
      slug: "destination-event",
      title: "Navigation destination",
      description: "Fixture used to verify detail-link origin tracking.",
      start_date: "2026-09-12T10:00:00.000Z",
      end_date: "2026-09-12T12:00:00.000Z",
      price: 120,
      currency: "PLN",
      image_ids: [],
    },
  ],
};

const readingInstructor = {
  ...instructorFixture.instructor,
  id: "reading-example",
  slug: "reading-example",
  name: "Małgorzata Świątkowska-Kowalczyk",
  short_bio:
    "Prowadzę zajęcia jogi dla początkujących. Pomagam odnaleźć swobodę w ruchu i dopasować praktykę do swoich możliwości, także po długiej przerwie.",
};

const readingOffer = {
  ...navigationFixture.upcoming_workshops[0],
  id: "01b9b8b2-45a1-418f-99b7-bbd5da21278a",
  slug: "reading-example",
  title: "Joga i świadomy oddech dla początkujących",
  is_public: true,
  start_date: "2099-05-01T10:00:00Z",
  end_date: "2099-05-02T12:00:00Z",
  description: "Poznaj podstawy spokojnej praktyki jogi w małej grupie.",
  instructors: [readingInstructor],
  program: [{ description: "Poranna praktyka na świeżym powietrzu", start_date: "2099-05-01" }],
  modules: [
    {
      title: "Oddech i ruch",
      hours: 6,
      description:
        "Nauczysz się łączyć oddech z ruchem i dostosowywać tempo ćwiczeń do potrzeb grupy. Poznasz też łagodne przejścia między pozycjami.",
      topics: ["Praca z oddechem", "Rozluźnienie"],
    },
  ],
  goals: ["Samodzielna praktyka w domu"],
  main_attractions: ["Poranna joga nad jeziorem", "Wspólny spacer z przewodnikiem"],
  price_includes: ["Udział we wszystkich zajęciach", "Materiały do samodzielnej praktyki w domu"],
  price_excludes: ["Dojazd, nocleg i wyżywienie"],
  paid_attractions: ["Indywidualna konsultacja z instruktorką"],
  important_info: "Zabierz wygodny strój i matę.",
  cancellation_policy: "Możesz odwołać rezerwację do siedmiu dni przed wyjazdem.",
};

const generatedDraftFixture = {
  draft_id: "preview-fixture",
  public_token: "preview-fixture",
  public_url: "/instruktor/dodaj/preview/preview-fixture",
  status: "completed",
  profile: {
    instructor: {
      ...instructorFixture.instructor,
      id: "preview-fixture",
      name: "Anna Kowalska",
      description: null,
      short_bio: null,
      image_id: null,
      studio_name: null,
      languages: null,
      cities: null,
      photo_ids: null,
      certificates: null,
      yoga_styles: [],
    },
    upcoming_retreats: [],
    past_retreats: [],
    upcoming_workshops: [],
    past_workshops: [],
    upcoming_courses: [],
    past_courses: [],
  },
  sources: [],
  confidence: {},
  image_provenance: {},
  error_message: null,
  expires_at: "2026-08-01T00:00:00.000Z",
};

const studioExamples = [
  {
    id: "studio-1",
    name: "Studio Światło",
    slug: "studio-swiatlo",
    image_id: null,
    image_ids: [],
    address: "Długa 1",
    city: "Warszawa",
    yoga_styles: ["Hatha"],
  },
  {
    id: "studio-2",
    name: "Cicha Przystań",
    slug: "cicha-przystan",
    image_id: null,
    image_ids: [],
    address: "Krótka 2",
    city: "Kraków",
    yoga_styles: ["Yin"],
  },
  {
    id: "studio-3",
    name: "Dom Jogi",
    slug: "dom-jogi",
    image_id: null,
    image_ids: [],
    address: "Leśna 3",
    city: "Gdańsk",
    yoga_styles: ["Vinyasa"],
  },
];

const studioDraftFixture = {
  draft_id: "studio-preview-fixture",
  public_token: "studio-preview-fixture",
  public_url: "/studio/dodaj/preview/studio-preview-fixture",
  draft_kind: "existing",
  status: "generated",
  profile: {
    id: "studio-1",
    name: "Studio Światło",
    slug: "studio-swiatlo",
    description: "Spokojne studio jogi w centrum Warszawy.",
    address: "Długa 1",
    image_id: null,
    image_ids: [],
    drop_in_price: null,
    currency: "PLN",
    accepts_sport_cards: null,
    is_listed: false,
    status: "draft",
    rooms: [],
    passes: [],
    sport_card_acceptances: [],
    amenities: [],
    yoga_styles: [],
    instructors: [],
    location: { title: "Warszawa", address_line1: "Długa 1", city: "Warszawa" },
    created_at: "2026-08-01T00:00:00.000Z",
    updated_at: "2026-08-01T00:00:00.000Z",
  },
  sources: [],
  confidence: {},
  image_provenance: {},
  error_message: null,
  expires_at: "2026-08-18T00:00:00.000Z",
};

function json(res: ServerResponse, status: number, payload: unknown) {
  res.writeHead(status, {
    "content-type": "application/json",
    "access-control-allow-origin": "*",
    "access-control-allow-headers": "content-type,authorization",
    "access-control-allow-methods": "GET,POST,OPTIONS",
  });
  res.end(JSON.stringify(payload));
}

// Same name, two addresses. The second branch has no public profile.
const branches = ["north", "south"].map((id, i) => ({
  external_id: `branch-${id}`,
  name: "Studio Brzoza",
  slug: i ? null : "brzoza-north",
  city: "Gdańsk",
  city_slug: "gdansk",
  address: i ? "Leśna 2" : "Leśna 1",
  is_managed: false,
  image_id: null,
  district: null,
  description: null,
  phone: null,
  website: null,
  latitude: null,
  longitude: null,
  styles: [],
  amenities: [],
  currency: null,
  drop_in_price: null,
  passes: [],
  other_offers: [],
}));

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://127.0.0.1:4010");

  if (req.method === "OPTIONS") {
    json(res, 204, {});
    return;
  }

  if (await handleCertificateFixture(req, res)) return;

  if (url.pathname === "/directory/city-status/gdansk") {
    return json(res, 200, { exists: true, version: "fixture-1" });
  }
  if (url.pathname === "/directory/cities/gdansk") {
    return json(res, 200, {
      summary: {
        slug: "gdansk",
        name: "Gdańsk",
        city_locative: "w Gdańsku",
        active_count: 2,
        published_count: 1,
        styles_known_count: 0,
        pilates_count: 0,
        meditation_count: 0,
      },
      studios: branches,
      styles: [],
    });
  }
  if (url.pathname === "/directory/profile-status/popup-fixture") {
    return json(res, 200, { slug: "popup-fixture", indexable: true });
  }
  if (url.pathname === "/directory/profile-status/brzoza-north") {
    return json(res, 200, { slug: "brzoza-north", indexable: true });
  }
  if (url.pathname === "/directory/studios/brzoza-north") return json(res, 200, branches[0]);
  const listing = branches.find((row) => url.pathname === `/directory/listings/${row.external_id}`);
  if (listing) return json(res, 200, listing);

  if (url.pathname === "/instructor/reading-example") {
    return json(res, 200, { ...instructorFixture, instructor: readingInstructor });
  }
  if (
    ["retreats", "workshops", "classes", "courses"].some(
      (section) => url.pathname === `/${section}/reading-example`,
    )
  ) {
    return json(res, 200, readingOffer);
  }

  const example = url.pathname.match(
    /^\/(courses|retreats|workshops)\/(organizer|directory|contact|multiple|payment)-example$/,
  );
  if (example) {
    const [, kind, variant] = example;
    const directory = variant === "directory";
    const workshop = kind === "workshops";
    const studio = { name: "Studio Światło", slug: "popup-fixture" };
    return json(res, 200, {
      ...readingOffer,
      slug: variant + "-example",
      is_onsite: true,
      location: {
        title: "Sala w parku",
        address_line1: "Parkowa 8",
        postal_code: "01-044",
        city: "Warszawa",
      },
      start_date: "2027-02-20T10:00:00Z",
      end_date: workshop ? "2027-02-20T12:00:00Z" : "2027-03-06T12:00:00Z",
      program: [{ description: "Poranna praktyka na świeżym powietrzu", start_date: "2027-02-20" }],
      organizers: directory
        ? [{ name: "Studio Brzoza", slug: "brzoza-north" }]
        : variant === "multiple"
          ? [studio, { name: "Pracownia Oddechu", slug: null }]
          : [studio],
      can_inquire: !directory,
      can_contact_organizer: !directory && variant !== "contact",
      inquiry_unavailable_reason: directory ? "unclaimed_studio" : null,
      ...(kind === "retreats" && { deposit_amount: 30 }),
      ...(kind === "courses" && {
        total_hours: 12,
        includes: ["Materiały do samodzielnej praktyki w domu"],
        enrollment_closes: "2027-02-18",
        prerequisites: "Wcześniejsza praktyka nie jest wymagana.",
        payment_terms: "Możesz zapłacić w dwóch ratach.",
        deposit_amount: 40,
        balance_payment_methods: ["bank_transfer"],
        main_attractions: [],
        paid_attractions: [],
      }),
      ...(variant === "payment" && {
        deposit_amount: 30,
        payment_terms: "Pozostałą kwotę wpłać do 15 lutego.",
        balance_payment_methods: ["cash_on_site", "bank_transfer"],
      }),
      ...(workshop && {
        main_attractions: [],
        goals: ["Rozluźnisz barki", " ", "Poznasz ćwiczenia oddechowe"],
        occurrences: [
          { id: "first", start_time: "2027-02-20T10:00:00Z", end_time: "2027-02-20T12:00:00Z" },
          ...(variant === "multiple"
            ? [
                {
                  id: "second",
                  start_time: "2027-02-20T14:00:00Z",
                  end_time: "2027-02-20T15:00:00Z",
                  status: "cancelled",
                },
              ]
            : []),
        ],
      }),
    });
  }

  if (
    url.pathname === "/workshops/destination-event" ||
    url.pathname === "/retreats/destination-event"
  ) {
    return json(res, 200, {
      ...navigationFixture.upcoming_workshops[0],
      is_public: true,
      instructors: [],
    });
  }

  if (url.pathname === "/courses/spiral-question") {
    return json(res, 200, {
      ...navigationFixture.upcoming_workshops[0],
      id: "7385ebf5-9932-4e8d-ae2b-6e9a1ca0144a",
      slug: "spiral-question",
      title: "Hatha joga dla początkujących",
      organizers: [
        { name: "Studio Światło", slug: "popup-fixture" },
        { name: "Drugi organizator", slug: null },
      ],
      is_public: true,
      can_inquire: true,
      can_contact_organizer: true,
      start_date: "2099-05-01T10:00:00Z",
      end_date: "2099-05-01T12:00:00Z",
      instructors: [],
    });
  }

  if (url.pathname === "/public/events/catalogue") {
    const workshop = {
      ...navigationFixture.upcoming_workshops[0],
      details_type: "workshop",
      image_ids: ["photo-one", "photo-two"],
    };
    const course = { ...readingOffer, details_type: "course", total_hours: 6 };
    return json(res, 200, { items: [workshop, course], total: 2 });
  }
  if (url.pathname === "/courses/public") {
    return json(res, 200, {
      items: [{ ...readingOffer, details_type: "course", total_hours: 6 }],
      total: 1,
    });
  }
  if (url.pathname === "/workshops/public" || url.pathname === "/retreats/public") {
    const event = {
      ...navigationFixture.upcoming_workshops[0],
      details_type: "workshop",
      image_ids: ["photo-one", "photo-two"],
    };
    json(res, 200, { items: [event], total: 1 });
    return;
  }

  if (url.pathname === "/health") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ ok: true }));
    return;
  }

  if (url.pathname === "/instructor/venues-fixture") {
    return json(res, 200, {
      ...instructorFixture,
      instructor: {
        ...instructorFixture.instructor,
        id: "venues-fixture",
        slug: "venues-fixture",
        is_claimed: false,
        name: "Anna Kowalska",
        image_id: null,
        short_bio: null,
      },
      can_inquire: true,
    });
  }
  if (url.pathname === "/public/instructors/venues-fixture/studios") {
    return json(res, 200, [
      { id: "studio-1", slug: "popup-fixture", name: "Studio Światło", link_confirmed: true },
      { id: "other", slug: "other", name: "Inna sala", link_confirmed: false },
    ]);
  }
  if (url.pathname === "/public/instructors/venues-fixture/schedule/preview") {
    return json(res, 200, {
      instructor_id: "venues-fixture",
      occurrences: [
        ["own", "solo", "independent", "Moja grupa"],
        ["school", "studio", "studio-1", "Praktyka w studiu"],
        ["pending", "studio", "other", "Inna sala"],
      ].map(([id, organizer_kind, studio_id, template_title], i) => ({
        id,
        organizer_kind,
        studio_id,
        template_title,
        studio_name: i === 1 ? "Studio Światło" : null,
        address: ["Żoliborz · ul. Jasna 2", "Praga · ul. Długa 1", "ul. Klonowa 12"][i],
        status: "scheduled",
        viewer_has_booking: false,
        calendar_date: "2099-01-19",
        start_time: `2099-01-19T${16 + i}:00:00Z`,
        end_time: `2099-01-19T${17 + i}:00:00Z`,
      })),
    });
  }
  if (url.pathname === "/instructor/hero-fixture") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify(instructorFixture));
    return;
  }

  if (url.pathname === "/instructor/navigation-fixture") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify(navigationFixture));
    return;
  }

  if (url.pathname === "/instructor-profile-drafts/preview-fixture") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify(generatedDraftFixture));
    return;
  }

  if (url.pathname === "/instructors/public") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify([]));
    return;
  }

  if (url.pathname === "/instructors/index") {
    json(res, 200, [readingInstructor]);
    return;
  }

  if (url.pathname === "/public/studios") {
    json(res, 200, studioExamples);
    return;
  }

  if (url.pathname === "/public/studios/search") {
    json(res, 200, [
      { ...studioExamples[0], is_claimed: false },
      { ...studioExamples[2], is_claimed: true },
    ]);
    return;
  }

  if (url.pathname === "/public/studios/popup-fixture") {
    json(res, 200, {
      ...studioDraftFixture.profile,
      slug: "popup-fixture",
      status: "claimed",
      passes: [
        {
          id: "morning",
          name: "Karnet poranny",
          description: "Poranna praktyka",
          price: 100,
          duration_days: 30,
          session_count: 4,
        },
        {
          id: "evening",
          name: "Karnet wieczorny",
          description: "Wieczorna praktyka",
          price: 150,
          duration_days: 30,
          session_count: 6,
        },
      ],
      accepts_sport_cards: true,
      sport_card_acceptances: [
        { id: "sport", name: "MultiSport", description: "Dopłata na recepcji", fee: 10 },
      ],
    });
    return;
  }

  if (url.pathname === "/directory/cities") {
    json(res, 200, [
      { slug: "warszawa", name: "Warszawa", active_count: 0, published_count: 0 },
      { slug: "gdansk", name: "Gdańsk", active_count: 2, published_count: 1 },
    ]);
    return;
  }

  if (url.pathname === "/directory/cities/warszawa") {
    json(res, 200, {
      summary: {
        slug: "warszawa",
        name: "Warszawa",
        city_locative: "w Warszawie",
        active_count: 0,
        published_count: 0,
        styles_known_count: 0,
        pilates_count: 0,
        meditation_count: 0,
      },
      studios: [],
      styles: [],
    });
    return;
  }

  if (url.pathname === "/directory/studios") {
    json(res, 200, { cities: [], towns: [] });
    return;
  }

  if (url.pathname === "/studio-profile-drafts/generate" && req.method === "POST") {
    json(res, 200, studioDraftFixture);
    return;
  }

  if (url.pathname === "/studio-profile-drafts/studio-preview-fixture") {
    json(res, 200, studioDraftFixture);
    return;
  }

  res.writeHead(404, { "content-type": "application/json" });
  res.end(JSON.stringify({ detail: "Not found" }));
});

server.listen(4010, "127.0.0.1");
