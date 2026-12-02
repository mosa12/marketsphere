'use client';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

export default function SellerHome() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ['seller-summary'],
    queryFn: () => api.get<any>('/sellers/me/summary'),
    enabled: user?.role === 'seller'
  });
  if (!user) return <div className="card">Please sign in.</div>;
  if (user.role !== 'seller') return <div className="card">Seller account required.</div>;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Seller Dashboard</h1>
      {isLoading ? <div>Loading…</div> :
        <div className="grid md:grid-cols-3 gap-4">
          <div className="card"><div className="text-slate-500 text-sm">Products</div><div className="text-2xl font-bold">{data.products}</div></div>
          <div className="card"><div className="text-slate-500 text-sm">Orders</div><div className="text-2xl font-bold">{data.orders}</div></div>
          <div className="card"><div className="text-slate-500 text-sm">Gross revenue</div><div className="text-2xl font-bold">${(data.grossRevenueCents / 100).toFixed(2)}</div></div>
        </div>}
      <div className="flex gap-3">
        <Link href="/seller/products" className="btn-primary">Manage products</Link>
        <Link href="/seller/inventory" className="btn-ghost">Manage inventory</Link>
      </div>
    </div>
  );
}