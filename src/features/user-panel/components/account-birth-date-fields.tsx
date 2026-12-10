import { CalendarDays, ChevronDown } from "lucide-react";

import {
  FIRST_BIRTH_YEAR,
  getLastBirthDay,
  type PersianDate,
} from "../utils/panel-personal.utils";

type DateFields = { year: string; month: string; day: string };

const months = [
  "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
  "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند",
];
const numberLabel = new Intl.NumberFormat("fa-IR", { useGrouping: false });

export default function AccountBirthDateFields({
  value,
  today,
  onChange,
}: {
  value: DateFields;
  today: PersianDate;
  onChange: (value: DateFields) => void;
}) {
  const year = Number(value.year);
  const month = Number(value.month);
  const lastMonth = year === today.year ? today.month : 12;
  const lastDay = year && month ? getLastBirthDay(year, month, today) : 0;
  const fields = [
    {
      name: "year",
      label: "سال",
      disabled: false,
      options: Array.from({ length: today.year - FIRST_BIRTH_YEAR + 1 }, (_, index) => {
        const year = today.year - index;
        return { value: year, label: numberLabel.format(year) };
      }),
    },
    {
      name: "month",
      label: "ماه",
      disabled: !year,
      options: months.slice(0, lastMonth).map((label, index) => ({
        value: index + 1,
        label,
      })),
    },
    {
      name: "day",
      label: "روز",
      disabled: !year || !month,
      options: Array.from({ length: lastDay }, (_, index) => ({
        value: index + 1,
        label: numberLabel.format(index + 1),
      })),
    },
  ] as const;

  function select(name: keyof DateFields, selected: string) {
    const next = { ...value, [name]: selected };
    const nextYear = Number(next.year);
    let nextMonth = Number(next.month);
    if (!nextYear || (nextYear === today.year && nextMonth > today.month)) {
      next.month = "";
      nextMonth = 0;
    }
    if (!nextMonth || Number(next.day) > getLastBirthDay(nextYear, nextMonth, today))
      next.day = "";
    onChange(next);
  }

  return (
    <fieldset className="mt-5 min-w-0">
      <legend className="mb-2 text-xs font-medium text-neutral-900">
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays size={16} className="text-primary-600" aria-hidden="true" />
          تاریخ تولد شمسی
          <span className="text-error" aria-hidden="true">*</span>
        </span>
      </legend>
      <div className="grid grid-cols-3 gap-2 rounded-lg border border-neutral-200 bg-neutral-50 p-2.5">
        {fields.map((field) => (
          <label key={field.name} className="min-w-0 space-y-1.5 text-xs text-neutral-800">
            <span className="block">{field.label}</span>
            <span className="relative block">
              <select
                name={field.name}
                value={value[field.name]}
                onChange={(event) => select(field.name, event.target.value)}
                disabled={field.disabled}
                required
                className="h-11 w-full cursor-pointer appearance-none rounded-md border border-neutral-300 bg-white ps-2 pe-6 text-xs text-neutral-900 transition-colors enabled:hover:border-primary-300 focus-visible:outline-2 focus-visible:outline-primary-500 disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-600"
              >
                <option value="">انتخاب</option>
                {field.options.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
              <ChevronDown size={14} className="pointer-events-none absolute end-2 top-1/2 -translate-y-1/2 text-neutral-700" aria-hidden="true" />
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
