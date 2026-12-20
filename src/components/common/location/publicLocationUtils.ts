export interface PublicLocationData {
  title?: string | null;
  address?: string | null;
  address_line1?: string | null;
  address_line2?: string | null;
  city?: string | null;
  state_province?: string | null;
  postal_code?: string | null;
  country?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  google_place_id?: string | null;
}

export function formatDisplayAddress(location: PublicLocationData): string {
  return location.address || location.address_line1 || location.city || location.title || "";
}

function formatLocationQuery(location: PublicLocationData): string {
  if (location.address) return location.address;

  const street = [location.address_line1, location.address_line2].filter(Boolean).join(", ");
  const city = [location.postal_code, location.city].filter(Boolean).join(" ");
  return [street, city, location.state_province, location.country].filter(Boolean).join(", ");
}

export function formatVenueAddress(location: PublicLocationData): string {
  // Older venues can already have the entire postal address in one field.
  if (location.address || location.address_line1?.includes(","))
    return formatDisplayAddress(location);
  return formatLocationQuery(location) || formatDisplayAddress(location);
}

export function hasMapPin(location: PublicLocationData): location is PublicLocationData & {
  latitude: number;
  longitude: number;
} {
  const { latitude, longitude } = location;
  return (
    latitude != null && longitude != null && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180
  );
}

export function buildGoogleMapsHref(location: PublicLocationData, preferPin = false): string {
  const address = preferPin ? formatVenueAddress(location) : formatLocationQuery(location);
  const coordinates = hasMapPin(location) ? `${location.latitude},${location.longitude}` : "";
  // A verified, manually corrected venue pin can differ from the street centroid.
  const query =
    (preferPin && !location.google_place_id && coordinates) ||
    address ||
    coordinates ||
    location.title ||
    location.google_place_id;

  if (!query) return "https://www.google.com/maps";

  const params = new URLSearchParams({ api: "1", query });
  if (location.google_place_id) {
    params.set("query_place_id", location.google_place_id);
  }

  return `https://www.google.com/maps/search/?${params.toString()}`;
}
