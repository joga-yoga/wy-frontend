import { connection } from "next/server";

import { BlogListing, blogListingMetadata, type BlogSearchParams } from "./listing";

type Props = { searchParams: BlogSearchParams };

export async function generateMetadata({ searchParams }: Props) {
  await connection();
  return blogListingMetadata(searchParams);
}

export default async function BlogPage({ searchParams }: Props) {
  await connection();
  return <BlogListing searchParams={searchParams} />;
}
