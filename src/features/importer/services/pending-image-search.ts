import type { ImportImagePayload } from "../types/importer.type";
import { readImageSearchRequest, saveImageSearchRequest } from "./image-search-request.storage";
import { importerService } from "./importer.service";
import { getImportAuthorization } from "../utils/import-auth";

export function imageSearchResumePath(id: string) {
  return "/imports/image?" + new URLSearchParams({ request: id }).toString();
}
export async function savePendingImageSearch(payload: ImportImagePayload, id = crypto.randomUUID()) {
  await saveImageSearchRequest(id, { payload, activeJobId: "", retries: 0 });
  if (!await readImageSearchRequest(id))
    throw new Error("نگهداری موقت عکس ممکن نشد. لطفاً ابتدا وارد حساب شوید و دوباره عکس را انتخاب کنید.");
  return id;
}

export async function resumePendingImageSearch(id: string) {
  getImportAuthorization();
  const saved = await readImageSearchRequest(id);
  if (!saved) throw new Error("مهلت نگهداری عکس پایان یافته است. لطفاً عکس را دوباره انتخاب کنید.");
  if (/^[1-9]\d*$/.test(saved.activeJobId)) return { job_id: Number(saved.activeJobId) };
  const accepted = await importerService.importImage(saved.payload);
  // A refresh after acceptance must reuse the admitted job instead of uploading again.
  await saveImageSearchRequest(id, { payload: saved.payload, activeJobId: String(accepted.job_id), retries: 0 }).catch(() => undefined);
  return accepted;
}

/** Open during the click, then keep the selected image locally through inline login. */
export async function openImageSearchTab(
  payload: ImportImagePayload,
  openTab: () => Window | null,
  navigate: (href: string) => void,
  signal?: AbortSignal,
) {
  if (signal?.aborted) return;
  const tab = openTab();
  if (!tab) throw new Error("برای نمایش نتیجه، اجازه بازشدن تب جدید را بدهید.");
  tab.opener = null;
  const closeTab = () => { if (!tab.closed) tab.close(); };
  signal?.addEventListener("abort", closeTab, { once: true });
  try {
    const id = await savePendingImageSearch(payload);
    if (signal?.aborted) return;
    const href = imageSearchResumePath(id);
    if (tab.closed) navigate(href);
    else tab.location.replace(href);
  } catch (error) {
    closeTab();
    throw error;
  } finally {
    signal?.removeEventListener("abort", closeTab);
  }
}
