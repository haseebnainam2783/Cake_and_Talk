import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatAED } from "@/lib/pricing";
import { Panel, StatusBadge } from "./shared";

export function Overview({ onOpenOrders }: { onOpenOrders: () => void }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin", "overview"],
    queryFn: async () => {
      const [orders, customers] = await Promise.all([
        supabase
          .from("orders")
          .select("id, order_number, customer_email, total, status, created_at")
          .order("created_at", { ascending: false }),
        supabase.from("customers").select("id", { count: "exact", head: true }),
      ]);
      if (orders.error) throw orders.error;
      return { orders: orders.data, customers: customers.count ?? 0 };
    },
  });
  if (isLoading) return <Loader2 className="animate-spin" />;
  if (error || !data)
    return <p className="text-destructive">Couldn't load the dashboard. Please refresh.</p>;

  const o = data.orders;
  const valid = o.filter((x) => x.status !== "cancelled");
  const stats = [
    ["Total orders", o.length],
    ["Pending", o.filter((x) => x.status === "pending").length],
    ["Completed", o.filter((x) => x.status === "completed").length],
    ["Order value", formatAED(valid.reduce((n, x) => n + Number(x.total), 0))],
    ["Customers", data.customers],
  ] as const;

  return (
    <div className="space-y-6">
      <div
        role="alert"
        className="border border-amber-500/40 bg-amber-50 p-4 text-sm text-amber-950"
      >
        <p className="font-semibold">Launch checklist: review catalogue placeholders</p>
        <p className="mt-1">
          Seed prices and stock images are starting placeholders. Replace them with the bakery’s
          confirmed AED prices, real product photos and logo before accepting live orders.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {stats.map(([k, v]) => (
          <div key={k} className="border bg-card p-5">
            <p className="eyebrow">{k}</p>
            <p className="mt-2 font-display text-3xl">{v}</p>
          </div>
        ))}
      </div>
      <Panel
        title="Recent orders"
        actions={
          <button onClick={onOpenOrders} className="text-sm underline">
            All orders
          </button>
        }
      >
        {o.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No orders yet. They'll appear here as soon as a customer checks out.
          </p>
        ) : (
          <ul className="divide-y text-sm">
            {o.slice(0, 8).map((x) => (
              <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <span className="font-semibold">{x.order_number}</span>
                <span className="text-muted-foreground">{x.customer_email}</span>
                <StatusBadge status={x.status} />
                <span>{formatAED(Number(x.total))}</span>
                <span className="text-muted-foreground">
                  {new Date(x.created_at).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
