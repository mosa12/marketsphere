import Link from 'next/link';
import type { ProductCardT } from '@/lib/types';

export default function ProductCard({ p }: { p: ProductCardT }) {
  return (
    <Link href={`/products/${p.slug}`} className="card hover:shadow-md transition block">
      <div className="aspect-[3/2] bg-slate-100 rounded-xl mb-3 overflow-hidden">
        {p.image_url && <img src={p.image_url} alt={p.title} className="w-full h-full object-cover" />}
      </div>
      <div className="text-xs text-slate-500 mb-1">{p.category}</div>
      <div className="font-medium text-slate-900 truncate">{p.title}</div>
      <div className="mt-2 flex items-center justify-between">
        <div className="font-semibold">${(p.min_price_cents / 100).toFixed(2)}</div>
        <div className="badge">{p.variant_count} variants</div>
      </div>
    </Link>
  );
}