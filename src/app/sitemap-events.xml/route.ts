import { dynamicXml, eventSitemap } from "@/lib/sitemaps";

export function GET() {
  return dynamicXml("events", eventSitemap);
}
