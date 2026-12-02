'use client';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';

export default function Navbar() {
  const { user, logout } = useAuth();
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-4">
        <Link href="/" className="font-bold text-lg text-brand">MarketSphere</Link>
        <Link href="/products" className="text-sm text-slate-600 hover:text-slate-900">Browse</Link>
        <Link href="/cart" className="text-sm text-slate-600 hover:text-slate-900">Cart</Link>
        <Link href="/orders" className="text-sm text-slate-600 hover:text-slate-900">Orders</Link>
        {user?.role === 'seller' && <Link href="/seller" className="text-sm text-slate-600 hover:text-slate-900">Seller</Link>}
        {user?.role === 'admin' && <Link href="/admin" className="text-sm text-slate-600 hover:text-slate-900">Admin</Link>}
        <div className="ml-auto flex items-center gap-3">
          {!user && <Link href="/login" className="btn-ghost text-sm">Sign in</Link>}
          {!user && <Link href="/register" className="btn-primary text-sm">Register</Link>}
          {user && <>
            <span className="text-sm text-slate-700">{user.email} <span className="badge">{user.role}</span></span>
            <button onClick={logout} className="btn-ghost text-sm">Logout</button>
          </>}
        </div>
      </div>
    </header>
  );
}