import type { OrderStatus } from "@/lib/api";
import { STATUS_META, STOREFRONT_STATUS_META } from "@/lib/orderUi";

export default function OrderStatusBadge({
  status,
  label,
  variant = "admin",
}: {
  status: OrderStatus;
  label?: string;
  variant?: "admin" | "storefront";
}) {
  if (variant === "storefront") {
    const meta = STOREFRONT_STATUS_META[status];
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${meta.badgeClass}`}
      >
        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dotClass}`} aria-hidden="true" />
        {label || meta.label}
      </span>
    );
  }

  const meta = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${meta.badgeClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} aria-hidden="true" />
      {label || meta.label}
    </span>
  );
}
