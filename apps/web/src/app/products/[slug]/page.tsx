'use client';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import type { ProductDetail } from '@/lib/types';
import { useParams } from 'next/navigation';

export default function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const qc = useQueryClient();
  const { user } = useAuth();
  const [variant, setVariant] = useState<string>('');
  const [qty, setQty] = useState(1);
  const [msg, setMsg] = useState('');

  const { data: p, isLoading } = useQuery({
    queryKey: ['product', slug],
    queryFn: () => api.get<ProductDetail>(`/products/${slug}`)
  });

  const addToCart = useMutation({
    mutationFn: () => api.post('/cart/items', { variantId: variant, quantity: qty }),
    onSuccess: () => { setMsg('Added to cart ✓'); qc.invalidateQueries({ queryKey: ['cart'] }); },
    onError: (e: any) => setMsg(e.message)
  });

  if (isLoading || !p) return <div>Loading…</div>;
  const selected = variant || p.variants[0]?.id;

  return (
    <div className="grid md:grid-cols-2 gap-8">
      <div className="card p-0 overflow-hidden">
        {p.image_url && <img src={p.image_url} alt={p.title} className="w-full aspect-[3/2] object-cover" />}
      </div>
      <div className="space-y-4">
        <div>
          <div className="text-xs text-slate-500">{p.category} · {p.store_name}</div>
          <h1 className="text-2xl font-bold">{p.title}</h1>
          <p className="text-slate-600 mt-2">{p.description}</p>
        </div>
        <div className="space-y-2">
          <label className="label">Variant</label>
          <div className="flex flex-wrap gap-2">
            {p.variants.map(v => (
              <button key={v.id} onClick={() => setVariant(v.id)}
                className={`px-3 py-2 rounded-xl border ${selected === v.id ? 'border-brand bg-indigo-50' : 'border-slate-200'}`}>
                <div className="text-sm font-medium">{v.name}</div>
                <div className="text-xs text-slate-500">${(v.price_cents / 100).toFixed(2)} · {v.available} left</div>
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <label className="label mb-0">Qty</label>
          <input type="number" min={1} value={qty} onChange={e => setQty(Number(e.target.value))} className="input w-24" />
          {!user && <a href="/login" className="btn-primary">Sign in to buy</a>}
          {user && (
            <button className="btn-primary" disabled={addToCart.isPending || !selected}
              onClick={() => addToCart.mutate()}>
              {addToCart.isPending ? 'Adding…' : 'Add to cart'}
            </button>
          )}
        </div>
        {msg && <div className="text-sm text-emerald-700">{msg}</div>}

        <div className="pt-4 border-t">
          <h3 className="font-semibold mb-2">Reviews</h3>
          {(p as any).reviews?.length ? (p as any).reviews.map((r: any) => (
            <div key={r.id} className="text-sm mb-2">
              <span className="badge mr-2">{'★'.repeat(r.rating)}</span>
              <span className="text-slate-700">{r.body}</span>
              <span className="text-slate-400"> — {r.author}</span>
            </div>
          )) : <div className="text-sm text-slate-500">No reviews yet.</div>}
        </div>
      </div>
    </div>
  );
}