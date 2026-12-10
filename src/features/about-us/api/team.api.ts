import { httpGet } from "@/shared/api";
import { teamListSchema } from "../schemas/team.schema";

export const teamApi = {
  async list(signal?: AbortSignal) {
    return teamListSchema.parse(await httpGet<unknown>("/api/team/", {
      signal,
      headers: { Authorization: false },
    }));
  },
};
