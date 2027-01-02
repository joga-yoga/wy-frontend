// Define structure for nested objects based on API response
export interface InstructorDetail {
  id: string;
  name: string;
  image_id: string | null;
  description: string | null;
  short_bio: string | null;
  slug: string | null;
}

export interface LocationDetail {
  id: string;
  title: string;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  state_province: string | null;
  postal_code: string | null;
  country: string | null;
  country_code?: string | null;
  latitude: number | null;
  longitude: number | null;
  google_place_id: string | null;
}

export interface ProgramDay {
  description: string;
  imageId?: string | null;
  // Course program blocks carry their own dates ("YYYY-MM-DD");
  // workshops/retreats leave these undefined (their dates come from occurrences).
  start_date?: string | null;
  end_date?: string | null;
}

export interface EventOccurrence {
  status?: string;
  id: string;
  start_time: string;
  end_time: string;
  label?: string | null;
}

// Define the event structure based on API response (schema.Event)
export interface EventDetail {
  slug?: string | null;
  organizers?: { name: string; slug: string | null }[];
  phase?: "upcoming" | "ongoing" | "completed" | "cancelled";
  is_sold_out?: boolean;
  can_inquire?: boolean;
  can_contact_organizer?: boolean;
  inquiry_unavailable_reason?: "unclaimed_studio" | null;
  no_index?: boolean;
  is_online?: boolean | null;
  is_onsite?: boolean | null;
  id: string;
  instructors: InstructorDetail[] | null;
  title: string;
  description: string | null;
  location: LocationDetail | null;
  updated_at?: string;
  start_date: string;
  end_date: string | null;
  occurrences?: EventOccurrence[] | null;
  image_ids?: string[] | null;
  is_public: boolean;
  price: number | null;
  deposit_amount?: number | null;
  balance_payment_methods?: string[] | null;
  payment_terms?: string | null;
  currency: string | null;
  goals?: string[] | null;
  main_attractions: string[] | null;
  language: string | null;
  skill_level: string[] | null;
  food_description: string | null;
  price_includes: string[] | null;
  price_excludes: string[] | null;
  accommodation_description: string | null;
  guest_welcome_description: string | null;
  paid_attractions: string[] | null;
  cancellation_policy: string | null;
  important_info: string | null;
  program: ProgramDay[] | null;
}
