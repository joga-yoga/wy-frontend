import type { SocialLinkValue } from "@/components/common/SocialLinksField";
import type { SocialLinkOut } from "@/types/socialLink";

export interface StudioRoom {
  id?: string;
  name: string;
}

export interface StudioPass {
  id?: string;
  name: string;
  price: number | string;
  currency?: string;
  description?: string;
  photo?: string | null;
  duration_days?: number | string | null;
  session_count?: number | string | null;
  duration_unknown?: boolean | null;
  session_count_unknown?: boolean | null;
}

export interface SportCard {
  id: string;
  name: string;
  slug: string;
  photo?: string | null;
  description?: string | null;
}

export interface StudioSportCard {
  id?: string;
  sport_card_id?: string | null;
  name?: string | null;
  photo?: string | null;
  description?: string | null;
  fee?: number | string | null;
  sport_card?: SportCard | null;
}

export interface Amenity {
  id: string;
  name: string;
  slug: string;
  icon_id?: string | null;
}

export interface StudioInstructor {
  id: string;
  name: string;
  image_id?: string | null;
  is_owned?: boolean;
  is_foreign?: boolean;
}

export interface StudioLocation {
  id: string;
  title?: string | null;
  address_line1?: string | null;
  city?: string | null;
  country?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  google_place_id?: string | null;
}

export interface StudioFormValues {
  public_phone?: string;
  name: string;
  slug: string;
  description: string;
  image_id: string | null;
  address: string;
  location_id: string | null;
  location: StudioLocation | null;
  rooms: StudioRoom[];
  amenity_ids: string[];
  instructor_ids: string[];
  instructors: StudioInstructor[];
  drop_in_price: number | string;
  pricing_notes?: string;
  currency: string;
  passes: StudioPass[];
  accepts_sport_cards: boolean | null;
  sport_card_acceptances: StudioSportCard[];
  image_ids: string[];
  is_public: boolean;
  is_listed: boolean;
  accepts_cash: boolean;
  accepts_stripe: boolean;
  accepts_bank_transfer: boolean;
  cancellation_policy_mode: string;
  cancellation_morning_deadline_time: string | null;
  cancellation_afternoon_hours_before: number | string | null;
  social_links: SocialLinkValue[];
}

export interface StudioApiResponse {
  public_phone?: string | null;
  published_slug?: string | null;
  is_published?: boolean;
  solo_instructor_id?: string | null;
  migration_pending?: boolean;
  id: string;
  name: string;
  slug?: string | null;
  description?: string | null;
  address?: string | null;
  location_id?: string | null;
  image_id?: string | null;
  image_ids?: string[] | null;
  drop_in_price?: number | null;
  pricing_notes?: string | null;
  currency?: string | null;
  accepts_sport_cards?: boolean | null;
  is_listed?: boolean;
  accepts_cash?: boolean;
  accepts_stripe?: boolean;
  accepts_bank_transfer?: boolean;
  cancellation_policy_mode?: string;
  cancellation_morning_deadline_time?: string | null;
  cancellation_afternoon_hours_before?: number | null;
  status: string;
  rooms: Array<{ id: string; studio_id: string; name: string }>;
  passes: Array<{
    id: string;
    studio_id: string;
    name: string;
    price: number;
    currency?: string | null;
    description?: string | null;
    photo?: string | null;
    duration_days?: number | null;
    session_count?: number | null;
    duration_unknown?: boolean | null;
    session_count_unknown?: boolean | null;
  }>;
  sport_card_acceptances: Array<{
    id: string;
    studio_id: string;
    sport_card_id?: string | null;
    name?: string | null;
    photo?: string | null;
    description?: string | null;
    fee?: number | null;
    sport_card?: SportCard | null;
  }>;
  amenity_ids: string[];
  instructor_links: Array<{ instructor_id: string; created_at: string }>;
  social_links?: SocialLinkOut[];
  created_at: string;
  updated_at: string;
}

export interface StudioPayload {
  public_phone?: string | null;
  name: string;
  slug?: string | null;
  description?: string | null;
  image_id?: string | null;
  image_ids?: string[];
  address?: string | null;
  location_id?: string | null;
  drop_in_price?: number | null;
  pricing_notes?: string;
  currency?: string | null;
  accepts_sport_cards?: boolean | null;
  is_listed?: boolean;
  accepts_cash?: boolean;
  accepts_stripe?: boolean;
  accepts_bank_transfer?: boolean;
  cancellation_policy_mode?: string;
  cancellation_morning_deadline_time?: string | null;
  cancellation_afternoon_hours_before?: number | null;
  rooms?: Array<{ id?: string | null; name: string }>;
  passes?: Array<{
    id?: string | null;
    name: string;
    price: number;
    currency?: string | null;
    description?: string | null;
    photo?: string | null;
    duration_days?: number | null;
    session_count?: number | null;
    duration_unknown?: boolean | null;
    session_count_unknown?: boolean | null;
  }>;
  sport_card_acceptances?: Array<{
    id?: string | null;
    sport_card_id?: string | null;
    name?: string | null;
    photo?: string | null;
    description?: string | null;
    fee?: number | null;
  }>;
  amenity_ids?: string[];
  instructor_ids?: string[];
  social_links?: Array<{ url: string; label?: string | null; position: number }>;
}
