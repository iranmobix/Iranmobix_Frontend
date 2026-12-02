import { shipmentTimelineSchema } from "../schemas/customer-orders.schema";
import { mapCustomerOrder } from "./user-panel.mapper";
import type { CustomerOrderDetailApi, PanelOrderDetail, PanelOrderStepKind } from "../types/panel-order.types";
const stepKind=(code:string):PanelOrderStepKind=>
  /sea|vessel/.test(code)?"sea":/customs/.test(code)?"customs":
  /clearance/.test(code)?"clearance":/preparing|warehouse/.test(code)?"warehouse":
  /shipped|transit|isfahan/.test(code)?"truck":/delivered/.test(code)?"delivery":
  /payment/.test(code)?"payment":"package";

export function mapCustomerOrderDetail(response:CustomerOrderDetailApi):PanelOrderDetail {
  const raw=response.timeline ?? [];
  const parsed=raw.map(value=>shipmentTimelineSchema.safeParse(value));
  return {
    order:mapCustomerOrder(response),
    products:response.products ?? [],
    expert:response.assigned_sales_expert,
    shipments:parsed.flatMap((result,index)=>result.success?[{
      id:String(result.data.shipment_id)+"-"+index,
      itemIds:result.data.item_ids,
      location:result.data.current_location ?? null,
      updatedAt:result.data.updated_at ?? null,
      steps:result.data.steps.map((step,index)=>({
        id:step.code+"-"+index,label:step.title,kind:stepKind(step.code),
        state:step.state,occurredAt:step.occurred_at ?? null,
      })),
    }]:[]),
    hasUnrecognizedTimeline:parsed.some(result=>!result.success),
  };
}
