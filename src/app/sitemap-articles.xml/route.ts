import { articleSitemap, dynamicXml } from "@/lib/sitemaps";

export function GET() {
  return dynamicXml("articles", articleSitemap);
}
