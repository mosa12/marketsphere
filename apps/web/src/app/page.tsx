'use client';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { api } from '@/lib/api';
import ProductCard from '@/components/ProductCard';
import type { ProductCardT } from '@/lib/types';

export default function Home() {
  const { data, isLoading } = useQuery({
    queryKey: ['products-home'],
    queryFn: () => api.get<{ data: ProductCardT[] }>('/products?limit=8')
  });
  return (
    <div className="space-y-8">
      <section className="card bg-gradient-to-br from-brand to-indigo-800 text-white border-none">
        <h1 className="text-3xl md:text-4xl font-bold">Discover great products from independent sellers</h1>
        <p className="mt-2 text-white/80">Shop electronics, home goods, groceries and more.</p>
        <Link href="/products" className="btn bg-white text-brand-dark mt-4">Browse catalog →</Link>
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-3">Featured</h2>
        {isLoading ? <div className="text-slate-500">Loading…</div> :
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {data?.data.map(p => <ProductCard key={p.id} p={p} />)}
          </div>}
      </section>
    </div>
  );
}