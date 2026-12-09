import { Badge, type BadgeProps } from "@/components/ui/badge";

interface StatusBadgeProps {
  label: string;
  variant?: BadgeProps["variant"];
  dot?: boolean;
}

export default function StatusBadge({
  label,
  variant = "default",
  dot = true,
}: StatusBadgeProps) {
  return (
    <Badge variant={variant} dot={dot}>
      {label}
    </Badge>
  );
}
