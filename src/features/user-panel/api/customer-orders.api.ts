import { z } from "zod";
import { httpGet } from "@/shared/api/http";
import { tokenStorage } from "@/features/auth/utils/token-storage";
import { customerOrderSchema, customerOrderDetailSchema } from "../schemas/customer-orders.schema";
import type { CustomerOrderApi, CustomerOrderDetailApi } from "../types/panel-order.types";

function headers() {
  const access=tokenStorage.getAccessToken();
  if (!access) throw new Error("برای مشاهده سفارش‌ها، لطفاً وارد حساب کاربری شوید.");
  return {Authorization:"Bearer "+access};
}
export const customerOrdersApi = {
  async list(signal?:AbortSignal):Promise<CustomerOrderApi[]> {
    return z.array(customerOrderSchema).parse(await httpGet<unknown>("/api/customer/orders/profile/", {
      signal,headers:headers(),withCredentials:false,
    }));
  },
  async get(orderCode:string,signal?:AbortSignal):Promise<CustomerOrderDetailApi> {
    const response=customerOrderDetailSchema.parse(await httpGet<unknown>(
      `/api/customer/orders/profile/${encodeURIComponent(orderCode)}/`,
      {signal,headers:headers(),withCredentials:false},
    ));
    if (response.order_code !== orderCode) throw new Error("اطلاعات سفارش انتخاب‌شده قابل دریافت نیست.");
    return response;
  },
};
