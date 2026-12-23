import { notFound } from "next/navigation";
import { SHOW_INTERNAL_DOCS } from "@/lib/routes";
import { TranslatorDebugContent } from "./debug-content";

export const metadata = { robots: { index: false, follow: false } };

export default function TranslatorDebugPage() {
  if (!SHOW_INTERNAL_DOCS) notFound();
  return <TranslatorDebugContent />;
}
