import Link from "next/link";

import { Button } from "@/components/ui/button";

export function AddStudioLink() {
  return (
    <Button variant="outline" size="sm" className="self-start" asChild>
      <Link href="/studio/dodaj">Dodaj studio</Link>
    </Button>
  );
}
