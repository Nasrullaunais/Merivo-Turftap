import { Tooltip } from "@heroui/react";
import { LoadingButton } from "@turftap/ui";
import type { LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";

type Props = Omit<
  ComponentProps<typeof LoadingButton>,
  "children" | "icon" | "isIconOnly" | "className"
> & {
  className?: string;
  icon: LucideIcon;
  /** The full name screen readers hear, such as "Reopen Fri, 25 Dec 2026". */
  label: string;
  /** The short name in the tooltip, such as "Reopen". */
  hint: string;
  danger?: boolean;
};

/** An icon-only button with its name as a tooltip; a spinner takes the icon's place while busy. */
export function IconAction({ icon, label, hint, danger, className = "", ...props }: Props) {
  return (
    <Tooltip>
      <LoadingButton
        {...props}
        icon={icon}
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={label}
        className={`text-muted hover:text-foreground pointer-coarse:size-11 ${danger ? "hover:bg-danger-soft hover:text-danger" : ""} ${className}`}
      />
      <Tooltip.Content placement="top">{hint}</Tooltip.Content>
    </Tooltip>
  );
}
