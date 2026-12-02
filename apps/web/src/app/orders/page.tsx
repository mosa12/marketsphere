'use client';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { api } from '@/lib/api';
import type { Order } from '@/lib/types';

export default function OrdersPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['orders'],
    queryFn: () => api.get<{ data: Order[] }>('/orders')
  });
  if (isLoading) return <div>Loading…</div>;
  return (
    <div className="space-y-3">
      <h1 className="text-xl font-semibold">Your orders</h1>
      {data?.data.length === 0 && <div className="card text-slate-500">No orders yet.</div>}
      {data?.data.map(o => (
        <Link key={o.id} href={`/orders/${o.id}`} className="card flex items-center justify-between hover:shadow-md">
          <div>
            <div className="font-medium">{o.id.slice(0, 8)}…</div>
            <div className="text-sm text-slate-500">{new Date(o.created_at).toLocaleString()}</div>
          </div>
          <div className="flex items-center gap-3">
            <span className="badge">{o.status}</span>
            <span className="font-semibold">${(o.total_cents / 100).toFixed(2)}</span>
          </div>
        </Link>
      ))}
    </div>
  );
}