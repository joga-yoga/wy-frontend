import Link from "next/link";

export default function MissingListing() {
  return (
    <section className="mx-auto max-w-xl space-y-4 px-5 py-10">
      <h1 className="text-h-middle">Nie udało się znaleźć tego studia</h1>
      <Link className="block underline" href="/studio/dodaj">
        Znajdź właściwe studio
      </Link>
      <Link className="block underline" href="/contact">
        Kontakt
      </Link>
    </section>
  );
}
