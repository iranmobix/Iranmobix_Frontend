import { z } from "zod";

export const remittanceProfileSchema = z.array(z.object({
  tracking_code: z.string().trim().min(1),
  status: z.object({ code: z.string(), title: z.string() }),
  assigned_expert: z.object({ name: z.string(), mobile: z.string() }).nullable(),
  created_at: z.string(),
  total_amount: z.string(),
  currency: z.enum(["cny", "aed"]),
  approved_final_price_irr: z.string().nullable(),
  broker_receipts: z.array(z.object({ url: z.string() })).nullable(),
}));

export type RemittanceProfile = z.infer<typeof remittanceProfileSchema>[number];
