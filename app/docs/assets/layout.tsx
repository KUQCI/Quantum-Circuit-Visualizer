import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { SHOW_INTERNAL_DOCS } from "@/lib/routes";

export const metadata = { robots: { index: false, follow: false } };

export default function InternalDocsLayout({ children }: { children: ReactNode }) {
  if (!SHOW_INTERNAL_DOCS) notFound();
  return children;
}
