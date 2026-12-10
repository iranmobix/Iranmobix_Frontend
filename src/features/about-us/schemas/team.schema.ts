import { z } from "zod";

export const teamMemberSchema = z.object({
  image: z.string().nullable(),
  job_title: z.string(),
  full_name: z.string(),
});

export const teamListSchema = z.array(teamMemberSchema);
export type TeamMember = z.infer<typeof teamMemberSchema>;
