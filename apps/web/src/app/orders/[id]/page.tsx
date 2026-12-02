'use client';
import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '@/lib/api';

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['order', id], queryFn: () => api.get<any>(`/orders/${id}`) });
  const [msg, setMsg] = useState('');

  const pay = useMutation({
    mutationFn: () => api.post(`/checkout/${id}/pay`),
    onSuccess: () => { setMsg('Paid ✓'); qc.invalidateQueries({ queryKey: ['order', id] }); },
    onError: (e: any) => setMsg(e.message)
  });
  const ret = useMutation({
    mutationFn: () => api.post(`/returns`, { orderId: id, reason: 'Changed mind' }),
    onSuccess: () => { setMsg('Return requested ✓'); qc.invalidateQueries({ queryKey: ['order', id] }); }
  });

  if (isLoading || !data) return <div>Loading…</div>;
  return (
    <div className="space-y-4">
      <div className="card">
        <div className="flex items-center justify-between">
          <div>
            <div className="font-medium">Order {data.id.slice(0, 8)}…</div>
            <div className="text-sm text-slate-500">{new Date(data.created_at).toLocaleString()}</div>
          </div>
          <span className="badge">{data.status}</span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4 text-sm">
          <div><div className="text-slate-500">Subtotal</div>${(data.subtotal_cents / 100).toFixed(2)}</div>
          <div><div className="text-slate-500">Discount</div>${(data.discount_cents / 100).toFixed(2)}</div>
          <div><div className="text-slate-500">Shipping</div>${(data.shipping_cents / 100).toFixed(2)}</div>
          <div><div className="text-slate-500">Total</div><b>${(data.total_cents / 100).toFixed(2)}</b></div>
        </div>
      </div>
      <div className="card">
        <h3 className="font-semibold mb-2">Items</h3>
        {data.items.map((i: any) => (
          <div key={i.id} className="text-sm flex justify-between border-b last:border-none py-2">
            <span>{i.title} — {i.variant_name} × {i.quantity}</span>
            <span>${((i.unit_price_cents * i.quantity) / 100).toFixed(2)}</span>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {data.status === 'pending_payment' && <button className="btn-primary" onClick={() => pay.mutate()}>Pay now (sandbox)</button>}
        {['paid', 'processing', 'shipped', 'delivered'].includes(data.status) && <button className="btn-ghost" onClick={() => ret.mutate()}>Request return</button>}
      </div>
      {msg && <div className="text-sm text-emerald-700">{msg}</div>}
    </div>
  );
}