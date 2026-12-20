"use client";

import { ArrowUpDown, Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { formatDate, formatINR } from "@/lib/utils";
import { Badge, EmptyState, PageHeader, Panel } from "./ui";

type Customer = { email: string; name: string; phone: string; city: string; orders: number; spent: number; lastOrder: string; firstOrder: string };
type SortKey = "lastOrder" | "spent" | "orders";

export function CustomersTable({ customers }: { customers: Customer[] }) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<SortKey>("lastOrder");
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return customers
      .filter((c) => !t || c.email.includes(t) || c.name.toLowerCase().includes(t) || c.phone.replace(/\D/g, "").includes(t.replace(/\D/g, "") || "~") || c.city.toLowerCase().includes(t))
      .sort((a, b) => (sort === "lastOrder" ? +new Date(b.lastOrder) - +new Date(a.lastOrder) : b[sort] - a[sort]));
  }, [customers, q, sort]);
  const ltv = customers.reduce((s, c) => s + c.spent, 0);
  const repeat = customers.filter((c) => c.orders > 1).length;

  return (
    <>
      <PageHeader title="Customers" description={`${customers.length} customers · ${repeat} repeat buyers · ${formatINR(ltv)} lifetime revenue`} />
      <Panel>
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, phone or city" className="input !pl-10" aria-label="Search customers" />
          </div>
          <label className="flex items-center gap-2 text-sm text-ink-muted">
            <ArrowUpDown className="h-4 w-4" />
            <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="input !w-auto" aria-label="Sort customers">
              <option value="lastOrder">Most recent</option>
              <option value="spent">Top spenders</option>
              <option value="orders">Most orders</option>
            </select>
          </label>
        </div>
        {list.length === 0 ? (
          <EmptyState title="No customers yet" text="Customers appear here after their first order." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-sand/50 text-left text-[11px] uppercase tracking-wider text-ink-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">Customer</th>
                  <th className="px-4 py-3 font-semibold">Phone</th>
                  <th className="px-4 py-3 font-semibold">City</th>
                  <th className="px-4 py-3 font-semibold">Orders</th>
                  <th className="px-4 py-3 font-semibold">Total spent</th>
                  <th className="px-4 py-3 font-semibold">Last order</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {list.map((c) => (
                  <tr key={c.email} className="hover:bg-sand/40">
                    <td className="px-4 py-3">
                      <p className="font-semibold">{c.name}</p>
                      <Link href={`/admin/orders?q=${encodeURIComponent(c.email)}`} className="text-xs text-ink-muted hover:text-maroon">
                        {c.email}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-ink-soft">{c.phone}</td>
                    <td className="px-4 py-3 text-ink-soft">{c.city}</td>
                    <td className="px-4 py-3">
                      {c.orders} {c.orders > 1 && <Badge tone="good">Repeat</Badge>}
                    </td>
                    <td className="px-4 py-3 font-semibold">{formatINR(c.spent)}</td>
                    <td className="px-4 py-3 text-ink-soft">{formatDate(c.lastOrder)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}
