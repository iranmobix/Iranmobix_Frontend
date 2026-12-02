import { tokenStorage } from "@/features/auth/utils/token-storage";

export class ImportLoginRequiredError extends Error {
  constructor() {
    super("برای شروع جست‌وجو یا دریافت محصول، وارد حساب کاربری شوید.");
    this.name = "ImportLoginRequiredError";
  }
}

export function isImportLoginRequired(error: unknown) {
  return error instanceof ImportLoginRequiredError ||
    (error as { response?: { status?: number } } | null)?.response?.status === 401;
}

export function getImportAuthorization() {
  const access = tokenStorage.getAccessToken();
  if (!access) throw new ImportLoginRequiredError();
  return { Authorization: "Bearer " + access };
}
