import { z } from "zod";
const text = z.string().nullish();
const money = z.union([z.string().trim().regex(/^\d+(?:\.\d+)?$/), z.number().finite().nonnegative().transform(String)]).nullish();
export const customerOrderSchema = z.object({
  product_name: text, order_code: text, number: z.number().int().nonnegative().nullish(),
  final_price: money, currency: text, order_date: text, invoice: text, tab: text,
  last_status: text,
  current_status: z.object({code:text,title:text,message:text}).nullish(),
  expert_pricing_status:text, payment_status:text,
  payment_window: z.object({
    status:text,can_continue_payment:z.boolean().nullish(),expires_at:text,
    remaining_seconds:z.number().finite().nonnegative().nullish(),message:text,
  }).nullish(),
  next_action:z.object({code:z.string(),label:z.string(),enabled:z.boolean(),url:text}).nullish(),
  order_status:z.array(z.object({code:text,title:text,active:z.boolean().nullish()})).nullish(),
}).passthrough();
export const customerOrderDetailSchema = customerOrderSchema.extend({
  products:z.array(z.object({
    item_id:z.union([z.string(),z.number()]).nullish(),slug:text,title:text,image:text,
    quantity:z.number().int().nonnegative().nullish(),unit_price_toman:money,total_price_toman:money,shipping_method:text,
  })).nullish(),
  assigned_sales_expert:z.object({id:z.number().nullish(),name:text,mobile:text}).nullish(),
  timeline:z.array(z.unknown()).nullish(),
});
export const shipmentTimelineSchema=z.object({
  shipment_id:z.union([z.string(),z.number()]),
  item_ids:z.array(z.union([z.string(),z.number()])).default([]),
  current_location:text,updated_at:text,
  steps:z.array(z.object({
    code:z.string(),title:z.string(),
    state:z.enum(["completed","current","upcoming"]),occurred_at:text,
  })),
}).refine(value=>value.steps.filter(step=>step.state==="current").length<=1);
