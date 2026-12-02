import { getUserFacingError } from "../../../shared/utils/user-facing-error";
export function getCalculatingError(error: unknown): string {
  return getUserFacingError(error, "محاسبه هزینه انجام نشد. لطفاً کمی بعد دوباره تلاش کنید.");
}
