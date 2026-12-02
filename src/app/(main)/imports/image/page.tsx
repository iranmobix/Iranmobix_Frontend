import { notFound } from "next/navigation";
import ImageSearchResumePage from "@/features/importer/components/image-search-resume-page";

export const metadata = { robots: { index: false, follow: false } };

export default async function Page({ searchParams }: {
  searchParams: Promise<{ request?: string | string[] }>;
}) {
  const search = await searchParams;
  const id = Array.isArray(search.request) ? search.request[0] : search.request;
  if (!id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) notFound();
  return <ImageSearchResumePage requestId={id} />;
}
