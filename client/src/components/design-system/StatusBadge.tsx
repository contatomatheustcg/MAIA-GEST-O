import { Icon } from "@iconify/react";
import { cn } from "@/lib/utils";

export type BadgeTone = "neutral" | "info" | "success" | "warning" | "danger";

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
  icon?: string;
}

export function StatusBadge({ label, tone = "neutral", icon }: StatusBadgeProps) {
  return (
    <span className={cn("hub-badge", `hub-badge-${tone}`)}>
      {icon && <Icon icon={icon} className="h-3 w-3" />}
      {label}
    </span>
  );
}
