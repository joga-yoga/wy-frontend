import { Suspense } from "react";

import { cataloguePage } from "@/app/(public)/catalogue-page";

import CombinedEventsList from "../../components/CombinedEventsList";
import Filters from "../../components/Filters";

type Props = { params: Promise<{ number: string }> };

export async function generateMetadata({ params }: Props) {
  return (await cataloguePage("wydarzenia", params)).metadata;
}

export default async function Page({ params }: Props) {
  const { heading, items, total, offset } = await cataloguePage("wydarzenia", params);
  return (
    <>
      <Suspense>
        <Filters />
      </Suspense>
      <main className="container-wy mx-auto px-0 md:px-8 pt-0 md:pt-5 pb-[calc(72px+1px+20px)] md:pb-8">
        {heading}
        <Suspense>
          {/* Courses are already listed on the first page. Only workshops append in this list. */}
          <CombinedEventsList
            initialWorkshops={items}
            initialCourses={[]}
            initialTotal={total}
            offset={offset}
          />
        </Suspense>
      </main>
    </>
  );
}
