import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowLeft, Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { formatAED } from "@/lib/pricing";
import { whatsappUrl } from "@/lib/whatsapp";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Panel, STATUSES, StatusBadge, downloadCsv } from "./shared";

type Order = Tables<"orders"> & { items: Tables<"order_items">[] };
const PAGE_SIZE = 20;

export function OrdersAdmin() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin", "orders", q, status, page],
    queryFn: async () => {
      let query = supabase
        .from("orders")
        .select("*, items:order_items(*)", { count: "exact" })
        .order("created_at", { ascending: false })
        .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
      if (status !== "all") query = query.eq("status", status);
      if (q.trim())
        query = query.or(
          `order_number.ilike.%${q.trim()}%,customer_email.ilike.%${q.trim()}%,customer_phone.ilike.%${q.trim()}%`,
        );
      const { data, error, count } = await query;
      if (error) throw error;
      return { rows: (data ?? []) as Order[], count: count ?? 0 };
    },
  });
  useEffect(() => {
    setPage(0);
  }, [q, status]);
  async function setOrderStatus(id: string, s: string) {
    const { error } = await supabase.from("orders").update({ status: s }).eq("id", id);
    if (error) return toast.error("Couldn't update the status.");
    toast.success(`Order marked ${s}`);
    qc.invalidateQueries({ queryKey: ["admin"] });
  }
  function exportOrders() {
    const rows = data?.rows ?? [];
    downloadCsv("cake-and-talk-orders.csv", [
      ["Order", "Email", "Phone", "Fulfilment", "Total AED", "Status", "Created"],
      ...rows.map((o) => [
        o.order_number,
        o.customer_email,
        o.customer_phone,
        o.fulfilment,
        Number(o.total),
        o.status,
        o.created_at,
      ]),
    ]);
  }
  if (isLoading)
    return (
      <div role="status" className="flex items-center gap-2">
        <Loader2 className="animate-spin" /> Loading orders…
      </div>
    );
  if (error) return <p className="text-destructive">Couldn't load orders. Please refresh.</p>;
  const open = data?.rows.find((o) => o.id === openId);
  if (open)
    return (
      <OrderDetail
        order={open}
        onBack={() => setOpenId(null)}
        onStatus={(s) => setOrderStatus(open.id, s)}
      />
    );
  const totalPages = Math.max(1, Math.ceil((data?.count ?? 0) / PAGE_SIZE));
  return (
    <Panel
      title="Orders"
      actions={
        <div className="flex flex-wrap gap-2">
          <Input
            placeholder="Search ID, email, phone"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="w-60"
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-10 border bg-background px-3 text-sm"
            aria-label="Filter by status"
          >
            <option value="all">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <Button variant="outline" onClick={exportOrders}>
            <Download /> Export CSV
          </Button>
        </div>
      }
    >
      {data?.rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No orders found.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="py-2">Order</th>
                <th>Customer</th>
                <th>Fulfilment</th>
                <th>Total</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {data?.rows.map((o) => (
                <tr
                  key={o.id}
                  className="cursor-pointer hover:bg-secondary/50"
                  onClick={() => setOpenId(o.id)}
                >
                  <td className="py-3 font-semibold">
                    <button className="underline-offset-2 hover:underline">{o.order_number}</button>
                  </td>
                  <td>
                    {o.customer_email}
                    <span className="block text-xs text-muted-foreground">{o.customer_phone}</span>
                  </td>
                  <td className="capitalize">{o.fulfilment}</td>
                  <td>{formatAED(Number(o.total))}</td>
                  <td>
                    <StatusBadge status={o.status} />
                  </td>
                  <td className="text-muted-foreground">
                    {new Date(o.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="mt-5 flex items-center justify-between border-t pt-4 text-sm">
        <span>
          Page {page + 1} of {totalPages} · {data?.count ?? 0} orders
        </span>
        <div className="flex gap-2">
          <Button variant="outline" disabled={page === 0} onClick={() => setPage((x) => x - 1)}>
            Previous
          </Button>
          <Button
            variant="outline"
            disabled={page + 1 >= totalPages}
            onClick={() => setPage((x) => x + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </Panel>
  );
}

function RefImage({ path }: { path: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    supabase.storage
      .from("references")
      .createSignedUrl(path, 3600)
      .then(({ data }) => setUrl(data?.signedUrl ?? null));
  }, [path]);
  if (!url)
    return <span className="text-xs text-muted-foreground">Reference image unavailable.</span>;
  return (
    <a href={url} target="_blank" rel="noreferrer">
      <img src={url} alt="Customer reference" className="h-32 w-32 object-cover" />
    </a>
  );
}
function OrderDetail({
  order: o,
  onBack,
  onStatus,
}: {
  order: Order;
  onBack: () => void;
  onStatus: (s: string) => void;
}) {
  const d = o.delivery_info as { area?: string; address?: string } | null;
  const updateMessage = `Hello, this is Cake & Talk regarding order ${o.order_number}. Your order status is now ${o.status}.`;
  return (
    <div className="space-y-6">
      <button onClick={onBack} className="flex items-center gap-1 text-sm">
        <ArrowLeft className="size-4" /> All orders
      </button>
      <Panel
        title={`Order ${o.order_number}`}
        actions={
          <label className="flex items-center gap-2 text-sm">
            Status
            <select
              value={o.status}
              onChange={(e) => onStatus(e.target.value)}
              className="h-10 border bg-background px-3 capitalize"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        }
      >
        <dl className="grid gap-4 text-sm md:grid-cols-4">
          <div>
            <dt className="eyebrow">Placed</dt>
            <dd>{new Date(o.created_at).toLocaleString()}</dd>
          </div>
          <div>
            <dt className="eyebrow">Customer</dt>
            <dd>
              {o.customer_email}
              <br />
              {o.customer_phone}
            </dd>
          </div>
          <div>
            <dt className="eyebrow">Fulfilment</dt>
            <dd>
              {o.fulfilment === "delivery"
                ? `Dubai Delivery — ${d?.address ?? ""}, ${d?.area ?? ""}`
                : "Pickup"}
            </dd>
          </div>
          <div>
            <dt className="eyebrow">Total</dt>
            <dd className="font-display text-2xl">{formatAED(Number(o.total))}</dd>
          </div>
        </dl>
        {o.notes && <p className="mt-4 border-l-2 pl-3 text-sm">{o.notes}</p>}
        <div className="mt-4 flex flex-wrap gap-4 text-sm">
          <a
            href={whatsappUrl(o.customer_phone, updateMessage)}
            target="_blank"
            rel="noreferrer"
            className="underline"
          >
            Message customer on WhatsApp
          </a>
          {o.whatsapp_message && (
            <details>
              <summary className="cursor-pointer underline">View sent WhatsApp message</summary>
              <pre className="mt-2 max-w-2xl whitespace-pre-wrap border bg-secondary p-3 text-xs">
                {o.whatsapp_message}
              </pre>
            </details>
          )}
        </div>
      </Panel>
      <Panel title="Items">
        <ul className="divide-y">
          {o.items.map((it) => (
            <li key={it.id} className="grid gap-4 py-4 text-sm md:grid-cols-[1fr_auto]">
              <div>
                <p className="font-semibold">
                  {it.quantity} × {it.product_name}
                </p>
                <p className="text-muted-foreground">
                  {[
                    it.size_label,
                    it.flavor_name,
                    it.egg_type === "eggless" ? "Eggless" : "Regular",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {(it.customizations as string[]).length > 0 && (
                  <p>Design: {(it.customizations as string[]).join(", ")}</p>
                )}
                {it.cake_message && <p>Message: “{it.cake_message}”</p>}
                {it.design_notes && <p>Notes: {it.design_notes}</p>}
                <p className="mt-1 text-xs text-muted-foreground">
                  Base {formatAED(Number(it.base_unit_price))} + extras{" "}
                  {formatAED(Number(it.additional_charges))} = {formatAED(Number(it.unit_price))}{" "}
                  each
                </p>
                {it.reference_image_path && (
                  <div className="mt-2">
                    <RefImage path={it.reference_image_path} />
                  </div>
                )}
              </div>
              <p className="font-semibold">{formatAED(Number(it.line_total))}</p>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
