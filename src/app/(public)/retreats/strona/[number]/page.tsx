import { Suspense } from "react";

import { cataloguePage } from "@/app/(public)/catalogue-page";
import { getRetreats } from "@/lib/api/retreats";

import RetreatsList from "../../components/RetreatsList";
import { RetreatsPageFilters } from "../../components/RetreatsPageFilters";

type Props = { params: Promise<{ number: string }> };

export async function generateMetadata({ params }: Props) {
  return (await cataloguePage("wyjazdy", params, getRetreats)).metadata;
}

export default async function Page({ params }: Props) {
  const { heading, items, total, offset } = await cataloguePage("wyjazdy", params, getRetreats);
  return (
    <>
      <Suspense>
        <RetreatsPageFilters />
      </Suspense>
      <main className="container-wy mx-auto px-0 md:px-8 pt-0 md:pt-5 pb-[calc(72px+1px+20px)] md:pb-8">
        {heading}
        <Suspense>
          <RetreatsList initialEvents={items} initialTotal={total} offset={offset} />
        </Suspense>
      </main>
    </>
  );
}
