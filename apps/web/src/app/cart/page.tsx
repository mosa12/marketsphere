'use client';
import { useState } from 'react';           // ← add this line
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import type { CartItem } from '@/lib/types';

export default function CartPage() {
  const qc = useQueryClient();
  const router = useRouter();
  const { data, isLoading } = useQuery({
    queryKey: ['cart'],
    queryFn: () => api.get<{ cartId: string; items: CartItem[] }>('/cart')
  });
  const remove = useMutation({
    mutationFn: (vid: string) => api.del(`/cart/items/${vid}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['cart'] })
  });
  const [discount, setDiscount] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const subtotal = (data?.items || []).reduce((s, i) => s + i.price_cents * i.quantity, 0);

  async function doCheckout() {
    setBusy(true); setErr('');
    try {
      const idempotencyKey = crypto.randomUUID();
      const r = await api.post<{ orderId: string }>('/checkout', { discountCode: discount || undefined, idempotencyKey });
      router.push(`/orders/${r.orderId}`);
    } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }

  if (isLoading) return <div>Loading cart…</div>;
  return (
    <div className="grid md:grid-cols-3 gap-6">
      <div className="md:col-span-2 space-y-3">
        <h1 className="text-xl font-semibold">Your cart</h1>
        {data?.items.length === 0 && <div className="card text-slate-500">Cart is empty. <Link href="/products" className="text-brand">Shop now →</Link></div>}
        {data?.items.map(i => (
          <div key={i.variant_id} className="card flex items-center gap-3">
            {i.image_url && <img src={i.image_url} className="w-20 h-16 rounded-lg object-cover" />}
            <div className="flex-1">
              <div className="font-medium">{i.title}</div>
              <div className="text-sm text-slate-500">{i.variant_name} × {i.quantity}</div>
            </div>
            <div className="font-semibold">${((i.price_cents * i.quantity) / 100).toFixed(2)}</div>
            <button className="btn-ghost text-sm" onClick={() => remove.mutate(i.variant_id)}>Remove</button>
          </div>
        ))}
      </div>
      <aside className="card h-fit space-y-3">
        <div className="flex justify-between text-sm"><span>Subtotal</span><span>${(subtotal / 100).toFixed(2)}</span></div>
        <div>
          <label className="label">Discount code</label>
          <input className="input" value={discount} onChange={e => setDiscount(e.target.value)} placeholder="WELCOME10" />
        </div>
        {err && <div className="text-sm text-red-600">{err}</div>}
        <button className="btn-primary w-full" disabled={busy || !data?.items.length} onClick={doCheckout}>
          {busy ? 'Placing order…' : 'Checkout'}
        </button>
      </aside>
    </div>
  );
}