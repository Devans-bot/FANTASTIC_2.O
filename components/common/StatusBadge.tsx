import { Badge, type BadgeProps } from "@/components/ui/badge";

interface StatusBadgeProps {
  label: string;
  variant?: BadgeProps["variant"];
}

export default function StatusBadge({
  label,
  variant = "default",
}: StatusBadgeProps) {
  return <Badge variant={variant}>{label}</Badge>;
}
