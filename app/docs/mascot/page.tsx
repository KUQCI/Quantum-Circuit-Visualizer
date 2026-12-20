import { notFound } from "next/navigation";
import { SHOW_INTERNAL_DOCS } from "@/lib/routes";
import { QuantaMascotDocsContent } from "./mascot-docs-content";

export const metadata = { robots: { index: false, follow: false } };

export default function QuantaMascotDocsPage() {
  if (!SHOW_INTERNAL_DOCS) notFound();
  return <QuantaMascotDocsContent />;
}
