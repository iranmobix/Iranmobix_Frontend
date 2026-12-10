import type { PanelPersonalInfo } from "../types/user-panel.types";
export const FIRST_BIRTH_YEAR = 1300;

export type PersianDate = { year: number; month: number; day: number };

const persianCalendar = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", {
  timeZone: "Asia/Tehran",
  year: "numeric",
  month: "numeric",
  day: "numeric",
});

export function getPersianDate(date = new Date()): PersianDate {
  const parts = Object.fromEntries(
    persianCalendar.formatToParts(date).map(({ type, value }) => [type, Number(value)]),
  );
  return { year: parts.year, month: parts.month, day: parts.day };
}

export function getLastBirthDay(year: number, month: number, today: PersianDate) {
  if (year === today.year && month === today.month) return today.day;
  if (month <= 6) return 31;
  if (month < 12) return 30;

  // March 1 falls in Esfand. Advance to its potential 30th day to check for Nowruz.
  const marchStart = new Date(Date.UTC(year + 622, 2, 1, 12));
  marchStart.setUTCDate(31 - getPersianDate(marchStart).day);
  return getPersianDate(marchStart).month === 12 ? 30 : 29;
}

export function validatePanelPersonalInfo(
  value: PanelPersonalInfo,
  options: { allowMissingCompanyNationalId?: boolean } = {},
): string | null {
  if (value.accountType === "legal") {
    const company = value.company;
    if (!company?.name.trim()) return "نام سازمان را وارد کنید.";
    if (
      (!options.allowMissingCompanyNationalId || company.nationalId) &&
      !/^\d{11}$/.test(company.nationalId)
    )
      return "شناسه ملی سازمان باید ۱۱ رقم باشد.";
    if (company.registrationNumber && !/^\d+$/.test(company.registrationNumber))
      return "شماره ثبت باید عدد باشد.";
    if (company.phone && !/^0\d{10}$/.test(company.phone))
      return "شماره تلفن سازمان را با کد شهر وارد کنید.";
    if (company.mobile && !/^09\d{9}$/.test(company.mobile))
      return "شماره موبایل معتبر وارد کنید.";
    if (company.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(company.email))
      return "ایمیل معتبر وارد کنید.";
    return null;
  }
  if (!value.firstName.trim() || !value.lastName.trim())
    return "نام و نام خانوادگی را وارد کنید.";
  if (!value.isForeignNational && !/^\d{10}$/.test(value.nationalCode))
    return "کد ملی باید ۱۰ رقم باشد.";
  if (
    !/^(13|14)\d{2}\/(0[1-9]|1[0-2])\/(0[1-9]|[12]\d|3[01])$/.test(
      value.birthDate,
    )
  )
    return "روز، ماه و سال تولد را به‌درستی وارد کنید.";
  const [year, month, day] = value.birthDate.split("/").map(Number);
  const today = getPersianDate();
  if (year < FIRST_BIRTH_YEAR || year > today.year ||
    (year === today.year && (month > today.month || (month === today.month && day > today.day))))
    return "تاریخ تولد نمی‌تواند در آینده باشد.";
  if (day > getLastBirthDay(year, month, today)) return "روز تولد برای این ماه معتبر نیست.";
  return null;
}
