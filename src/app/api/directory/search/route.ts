import { NextRequest, NextResponse } from "next/server";

import { getDirectorySearch } from "@/lib/api/getDirectorySearch";
import { DIRECTORY_SUGGESTION_LIMIT, parseDirectoryQuery } from "@/lib/directorySearch";

const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };

export async function GET(request: NextRequest) {
  const values = request.nextUrl.searchParams.getAll("q");
  const q = parseDirectoryQuery(values.length > 1 ? values : values[0]);
  if (q === null || q.length < 2) {
    return NextResponse.json({ error: "Invalid search" }, { status: 400, headers });
  }
  try {
    return NextResponse.json(
      await getDirectorySearch(q, DIRECTORY_SUGGESTION_LIMIT, 0, request.signal),
      { headers },
    );
  } catch {
    return NextResponse.json({ error: "Search unavailable" }, { status: 503, headers });
  }
}
