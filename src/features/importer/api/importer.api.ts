import { getImportAuthorization } from "../utils/import-auth";
import { httpGet, httpPost } from "@/shared/api";
import type {
  ImportImagePayload,
  DiscoverProductPayload,
  ImportCandidatePayload,
} from "../types/importer.type";
export const importerApi = {
  discover: async (payload: DiscoverProductPayload, signal?: AbortSignal) =>
    httpPost<unknown>("/api/products/discover/", payload, {
      signal, headers: getImportAuthorization(),
    }),
  importCandidate: (jobId: string, payload: ImportCandidatePayload) =>
    httpPost<unknown>(
      `/api/products/jobs/${encodeURIComponent(jobId)}/candidates/import/`,
      payload,
    ),
  getCandidateImportStatus: (jobId: string, signal?: AbortSignal) =>
    httpGet<unknown>(`/api/products/jobs/${encodeURIComponent(jobId)}/`, {
      params: { compact: true },
      headers: { Authorization: false }, withCredentials: false,
      signal,
    }),
  importImage: async (payload: ImportImagePayload, signal?: AbortSignal) => {
    const headers = getImportAuthorization();
    if ("image_url" in payload)
      return httpPost<unknown>("/api/products/import/image/", payload, { headers, timeout: 60_000, signal });
    const form = new FormData();
    form.append("image", payload.image);
    return httpPost<unknown>("/api/products/import/image/", form, {
      // Override the client's JSON default; the browser supplies the multipart boundary.
      headers: { ...headers, "Content-Type": undefined },
      timeout: 60_000,
      signal,
    });
  },
  getJobStatus: (id: string, signal?: AbortSignal) =>
    httpGet<unknown>("/api/products/jobs/" + encodeURIComponent(id) + "/", {
      headers: { Authorization: false }, withCredentials: false,
      signal,
    }),
};
