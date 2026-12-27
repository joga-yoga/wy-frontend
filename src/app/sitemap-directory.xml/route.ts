import { dynamicXml, studioDirectorySitemap } from "@/lib/sitemaps";

export function GET() {
  return dynamicXml("directory", studioDirectorySitemap);
}
