import { notFound } from "next/navigation";
import DiscoveryStartPage from "@/features/importer/components/discovery-start-page";
import { createDiscoverPayload } from "@/features/importer/services/importer.service";

export const metadata = { robots: { index: false, follow: false } };

export default async function Page({ searchParams }: {
  searchParams: Promise<{ input?: string | string[] }>;
}) {
  const search = await searchParams;
  const raw = Array.isArray(search.input) ? search.input[0] : search.input;
  let input: string;
  try {
    input = createDiscoverPayload(raw ?? "").input;
  } catch {
    notFound();
  }
  return <DiscoveryStartPage input={input} />;
}
