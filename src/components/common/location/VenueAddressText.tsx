// Older venues may include the postal code in a single free-form address.
// Keep the original hyphen for copying and for map queries.
export function VenueAddressText({ address }: { address: string }) {
  return address.split(/(\b\d{2}-\d{3}\b)/).map((part, index) =>
    index % 2 === 1 ? (
      <span className="whitespace-nowrap" key={index}>
        {part}
      </span>
    ) : (
      part
    ),
  );
}
