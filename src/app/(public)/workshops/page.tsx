import { Metadata } from "next";
import Link from "next/link";
import React, { Suspense } from "react";

import { CourseCardEvent } from "@/app/(public)/courses/CourseCard";
import { Event } from "@/app/(public)/retreats/types";
import { JsonLd } from "@/components/seo/JsonLd";
import { getCourses } from "@/lib/api/getCourses";
import { getWorkshops } from "@/lib/api/workshops";
import { buildCollectionJsonLd, buildPageMetadata } from "@/lib/seo";

import CombinedEventsList from "./components/CombinedEventsList";
import Filters from "./components/Filters";

const pageTitle = "joga.yoga – kalendarz wydarzeń jogowych";
const pageDescription =
  "Przeglądaj warsztaty i kursy jogi w Polsce oraz online. Sprawdź najbliższe terminy, ceny, prowadzących i program zajęć.";

export const metadata: Metadata = {
  ...buildPageMetadata({
    project: "workshops",
    title: pageTitle,
    description: pageDescription,
    path: "/wydarzenia",
  }),
};

interface PageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

const WorkshopsPage = async (props: PageProps) => {
  const searchParams = await props.searchParams;

  const params = new URLSearchParams();
  Object.entries(searchParams).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      value.forEach((v) => params.append(key, v));
    } else if (value) {
      params.append(key, value);
    }
  });

  const query = params.toString();
  // Pre-load all courses (no pagination needed — small dataset)
  const courseParams = new URLSearchParams(params.toString());
  courseParams.set("limit", "100");

  let events: Event[] = [];
  let totalEvents = 0;
  let courses: CourseCardEvent[] = [];
  let error = null;

  try {
    const [workshopsData, coursesData] = await Promise.all([
      getWorkshops(params),
      getCourses(courseParams).catch((err) => {
        console.error("Failed to fetch courses on server:", err);
        return { items: [], total: 0 };
      }),
    ]);
    events = workshopsData.items;
    totalEvents = workshopsData.total;
    courses = coursesData.items as CourseCardEvent[];
  } catch (err) {
    console.error("Failed to fetch workshops on server:", err);
    error = "Failed to load workshops. Please try again later.";
  }

  return (
    <div className="">
      <JsonLd
        data={buildCollectionJsonLd({
          project: "workshops",
          path: "/wydarzenia",
          name: pageTitle,
          description: pageDescription,
        })}
      />
      <Suspense>
        <Filters />
      </Suspense>
      <main className="container-wy mx-auto px-0 md:px-8 pt-0 md:pt-5 pb-[calc(72px+1px+20px)] md:pb-8">
        <header className="mb-5 px-5 pt-4 md:px-0 md:pt-0">
          <h1 className="text-2xl font-semibold text-gray-800 md:text-3xl">
            Warsztaty i kursy jogi
          </h1>
          <p className="mt-1 text-base text-gray-600">
            Sprawdź terminy, miejsca i ceny zajęć stacjonarnych i online.{" "}
            <Link href="/wyjazdy" prefetch={false} className="underline underline-offset-4">
              Zobacz wyjazdy z jogą
            </Link>
          </p>
        </header>
        {error ? (
          <p className="text-center text-red-600 py-10">Error: {error}</p>
        ) : (
          <Suspense fallback={<p className="text-center py-10">Ładowanie wydarzeń...</p>}>
            <CombinedEventsList
              query={query}
              initialWorkshops={events}
              initialCourses={courses}
              initialTotal={totalEvents}
            />
          </Suspense>
        )}
      </main>
    </div>
  );
};

export default WorkshopsPage;
