import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { ArrowLeft, Download, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatAED } from "@/lib/pricing";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Panel, StatusBadge, downloadCsv } from "./shared";

export function CustomersAdmin() {
  const [q, setQ] = useState("");
  const [repeat, setRepeat] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin", "customers"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("customers")
        .select("*")
        .order("last_order_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const orders = useQuery({
    queryKey: ["admin", "customer-orders", openId],
    enabled: !!openId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("id, order_number, total, status, created_at")
        .eq("customer_id", openId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (data ?? []).filter(
      (c) =>
        (!repeat || c.order_count > 1) && (!t || `${c.email} ${c.phone}`.toLowerCase().includes(t)),
    );
  }, [data, q, repeat]);

  if (isLoading) return <Loader2 className="animate-spin" />;
  if (error) return <p className="text-destructive">Couldn't load customers.</p>;

  const open = data?.find((c) => c.id === openId);
  if (open)
    return (
      <div className="space-y-6">
        <button onClick={() => setOpenId(null)} className="flex items-center gap-1 text-sm">
          <ArrowLeft className="size-4" /> All customers
        </button>
        <Panel title={open.email}>
          <dl className="grid gap-4 text-sm md:grid-cols-4">
            <div>
              <dt className="eyebrow">Phone</dt>
              <dd>{open.phone}</dd>
            </div>
            <div>
              <dt className="eyebrow">Orders</dt>
              <dd>{open.order_count}</dd>
            </div>
            <div>
              <dt className="eyebrow">Total value</dt>
              <dd>{formatAED(Number(open.total_value))}</dd>
            </div>
            <div>
              <dt className="eyebrow">First / last order</dt>
              <dd>
                {open.first_order_at && new Date(open.first_order_at).toLocaleDateString()} –{" "}
                {open.last_order_at && new Date(open.last_order_at).toLocaleDateString()}
              </dd>
            </div>
          </dl>
        </Panel>
        <Panel title="Order history">
          {orders.isLoading ? (
            <Loader2 className="animate-spin" />
          ) : (
            <ul className="divide-y text-sm">
              {orders.data?.map((o) => (
                <li key={o.id} className="flex flex-wrap justify-between gap-2 py-3">
                  <span className="font-semibold">{o.order_number}</span>
                  <StatusBadge status={o.status} />
                  <span>{formatAED(Number(o.total))}</span>
                  <span className="text-muted-foreground">
                    {new Date(o.created_at).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    );

  return (
    <Panel
      title="Customers"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Input
            placeholder="Search email or phone"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="w-60"
          />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={repeat} onChange={(e) => setRepeat(e.target.checked)} />{" "}
            Repeat only
          </label>
          <Button
            variant="outline"
            onClick={() =>
              downloadCsv("cake-and-talk-customers.csv", [
                ["Email", "Phone", "Orders", "Total value (AED)", "First order", "Last order"],
                ...list.map((c) => [
                  c.email,
                  c.phone,
                  c.order_count,
                  Number(c.total_value),
                  c.first_order_at,
                  c.last_order_at,
                ]),
              ])
            }
          >
            <Download /> Export CSV
          </Button>
        </div>
      }
    >
      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground">No customers yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="py-2">Email</th>
                <th>Phone</th>
                <th>Orders</th>
                <th>Total</th>
                <th>First</th>
                <th>Last</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {list.map((c) => (
                <tr
                  key={c.id}
                  className="cursor-pointer hover:bg-secondary/50"
                  onClick={() => setOpenId(c.id)}
                >
                  <td className="py-3 font-medium">{c.email}</td>
                  <td>{c.phone}</td>
                  <td>{c.order_count}</td>
                  <td>{formatAED(Number(c.total_value))}</td>
                  <td className="text-muted-foreground">
                    {c.first_order_at && new Date(c.first_order_at).toLocaleDateString()}
                  </td>
                  <td className="text-muted-foreground">
                    {c.last_order_at && new Date(c.last_order_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}
