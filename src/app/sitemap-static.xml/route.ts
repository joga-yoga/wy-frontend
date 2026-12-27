import { staticXml } from "@/lib/sitemaps";

export function GET() {
  return staticXml();
}
