import { formatPanelMoney } from "@/features/user-panel/utils/panel-display.utils";

export function remittanceTomanValue(value: string): string | null {
  if (!/^\d+(\.\d+)?$/.test(value)) return null;
  const [whole, fraction = ""] = value.split(".");
  const integer = BigInt(whole);
  const decimal = ((integer % BigInt(10)).toString() + fraction).replace(/0+$/, "");
  return (integer / BigInt(10)).toString() + (decimal ? "." + decimal : "");
}

export function formatRemittanceToman(value: string) {
  const toman = remittanceTomanValue(value);
  return toman === null ? "—" : formatPanelMoney(toman, "TOMAN");
}
