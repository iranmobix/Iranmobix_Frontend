export type RemittanceCurrency = "CNY" | "AED";

export interface RemittanceDraft {
  recipientName: string;
  recipientPhone: string;
  amount: string;
  attachment: File | null;
}

export interface RemittanceRequest extends RemittanceDraft {
  currency: RemittanceCurrency;
}

export interface RemittanceReceipt {
  reference: string;
  status: { code: string; title: string };
  expert: { name: string; mobile: string };
}
