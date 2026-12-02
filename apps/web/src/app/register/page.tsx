'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { register } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

export default function RegisterPage() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [form, setForm] = useState({ email: '', password: '', name: '', role: 'customer', storeName: '' });
  const [err, setErr] = useState('');
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try { await register(form); await refresh(); router.push('/'); }
    catch (e: any) { setErr(e.message); }
  }
  return (
    <form onSubmit={submit} className="card space-y-3 max-w-md mx-auto">
      <h1 className="text-xl font-semibold">Create account</h1>
      <div><label className="label">Name</label><input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required /></div>
      <div><label className="label">Email</label><input className="input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required /></div>
      <div><label className="label">Password</label><input className="input" type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required minLength={8} /></div>
      <div>
        <label className="label">I am a</label>
        <select className="input" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
          <option value="customer">Customer</option>
          <option value="seller">Seller</option>
        </select>
      </div>
      {form.role === 'seller' && <div><label className="label">Store name</label><input className="input" value={form.storeName} onChange={e => setForm({ ...form, storeName: e.target.value })} /></div>}
      {err && <div className="text-sm text-red-600">{err}</div>}
      <button className="btn-primary w-full">Register</button>
    </form>
  );
}