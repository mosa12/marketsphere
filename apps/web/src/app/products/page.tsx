'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import ProductCard from '@/components/ProductCard';
import type { ProductCardT } from '@/lib/types';

export default function ProductsPage() {
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const { data, isLoading } = useQuery({
    queryKey: ['products', q, category],
    queryFn: () => api.get<{ data: ProductCardT[] }>(`/products?q=${encodeURIComponent(q)}&category=${category}&limit=24`)
  });
  return (
    <div className="space-y-6">
      <div className="card flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="label">Search</label>
          <input className="input" value={q} onChange={e => setQ(e.target.value)} placeholder="Search products…" />
        </div>
        <div>
          <label className="label">Category</label>
          <select className="input" value={category} onChange={e => setCategory(e.target.value)}>
            <option value="">All</option>
            <option value="audio">Audio</option>
            <option value="wearables">Wearables</option>
            <option value="grocery">Grocery</option>
            <option value="home">Home</option>
          </select>
        </div>
      </div>
      {isLoading ? <div>Loading…</div> :
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {data?.data.map(p => <ProductCard key={p.id} p={p} />)}
          {data?.data.length === 0 && <div className="col-span-full text-slate-500">No products found.</div>}
        </div>}
    </div>
  );
}