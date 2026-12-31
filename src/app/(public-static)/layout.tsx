import { PublicShell } from "@/components/layout/PublicShell";
import { PROJECT_SEO } from "@/lib/seo";

export const metadata = { metadataBase: new URL(PROJECT_SEO.baseUrl) };

// Keep static instructions in the initial document. A streamed page placeholder
// would require JavaScript even just to read the answers.
export default PublicShell;
