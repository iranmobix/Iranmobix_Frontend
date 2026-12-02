export type PanelOrderTab = "current" | "delivered" | "canceled";
export type PanelOrderStepKind =
  | "purchase"
  | "payment"
  | "package"
  | "warehouse"
  | "sea"
  | "customs"
  | "clearance"
  | "truck"
  | "delivery";
export interface PanelOrderStep {
  id: string;
  label: string;
  kind: PanelOrderStepKind;
  state: "completed" | "current" | "upcoming";
  occurredAt: string | null;
}
export interface PanelOrder {
  id: string;
  productTitle: string;
  code: string;
  quantity: number | null;
  amount: string;
  currency: string | null;
  invoice: string | null;
  tab: PanelOrderTab;
  statusLabel: string;
  orderedAt: string | null;
  steps: PanelOrderStep[];
  statusCode?: string | null;
  message?: string | null;
  reviewStatus?: string | null;
  paymentStatus?: string | null;
  paymentWindow?: {
    status: string | null;
    canContinue: boolean;
    expiresAt: string | null;
    remainingSeconds: number | null;
    message: string | null;
  } | null;
  nextAction?: { code: string; label: string; enabled: boolean; url: string | null } | null;
}

export interface CustomerOrderApi {
  product_name?: string | null;
  order_code?: string | null;
  number?: number | null;
  final_price?: string | null;
  last_status?: string | null;
  currency?: string | null;
  tab?: string | null;
  current_status?: { code?: string | null; title?: string | null; message?: string | null } | null;
  expert_pricing_status?: string | null;
  payment_status?: string | null;
  payment_window?: {
    status?: string | null;
    can_continue_payment?: boolean | null;
    expires_at?: string | null;
    remaining_seconds?: number | null;
    message?: string | null;
  } | null;
  next_action?: { code: string; label: string; enabled: boolean; url?: string | null } | null;
  order_date?: string | null;
  invoice?: string | null;
  order_status?: Array<{
    code?: string | null;
    title?: string | null;
    active?: boolean | null;
  }> | null;
}

export interface CustomerOrderDetailApi extends CustomerOrderApi {
  products?: Array<{
    item_id?: string | number | null;
    slug?: string | null;
    title?: string | null;
    image?: string | null;
    quantity?: number | null;
    unit_price_toman?: string | null;
    total_price_toman?: string | null;
    shipping_method?: string | null;
  }> | null;
  assigned_sales_expert?: { id?: number | null; name?: string | null; mobile?: string | null } | null;
  timeline?: unknown[] | null;
}

export interface PanelOrderDetail {
  order: PanelOrder;
  products: NonNullable<CustomerOrderDetailApi["products"]>;
  expert: CustomerOrderDetailApi["assigned_sales_expert"];
  shipments: Array<{
    id: string;
    itemIds: Array<string | number>;
    location: string | null;
    updatedAt: string | null;
    steps: PanelOrderStep[];
  }>;
  hasUnrecognizedTimeline: boolean;
}

// Provisional mock transport only; this is not an agreed backend contract.
export interface PanelOrderApi {
  id: string;
  product_title: string;
  code: string;
  quantity: number;
  amount: string;
  currency: string;
  tab: PanelOrderTab;
  status_label: string;
  ordered_at: string;
  steps: Array<{
    id: string;
    label: string;
    kind: PanelOrderStepKind;
    state: PanelOrderStep["state"];
    occurred_at: string | null;
  }>;
}
