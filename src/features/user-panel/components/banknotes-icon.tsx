import type { CSSProperties, SVGProps } from "react";
import { cn } from "@/lib/utils";
import banknotes from "../assets/banknotes.svg";

type Props = Pick<SVGProps<SVGSVGElement>, "className" | "aria-hidden" | "strokeWidth"> & {
  size?: number | string;
};

export default function BanknotesIcon({ size = 24, className, "aria-hidden": hidden = true }: Props) {
  return <span aria-hidden={hidden}
    className={cn("inline-block size-[var(--banknotes-size)] shrink-0 bg-current align-middle", className)}
    style={{
      "--banknotes-size": typeof size === "number" ? size + "px" : size,
      maskImage: `url("${banknotes.src}")`,
      WebkitMaskImage: `url("${banknotes.src}")`,
      maskRepeat: "no-repeat",
      WebkitMaskRepeat: "no-repeat",
      maskPosition: "center",
      WebkitMaskPosition: "center",
      maskSize: "contain",
      WebkitMaskSize: "contain",
    } as CSSProperties} />;
}
