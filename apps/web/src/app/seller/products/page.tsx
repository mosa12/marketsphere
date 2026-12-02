'use client';
import { useState } from 'react';
import { api } from '@/lib/api';

export default function SellerProducts() {
  const [form, setForm] = useState({ title: '', slug: '', description: '', category: 'misc', sku: '', variantName: 'Default', price: 999 });
  const [msg, setMsg] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.post('/seller/products', {
        title: form.title, slug: form.slug, description: form.description, category: form.category,
        variants: [{ sku: form.sku, name: form.variantName, priceCents: Number(form.price) }]
      });
      setMsg('Product created ✓');
      setForm({ title: '', slug: '', description: '', category: 'misc', sku: '', variantName: 'Default', price: 999 });
    } catch (e: any) { setMsg(e.message); }
  }
  return (
    <form onSubmit={submit} className="card space-y-3 max-w-xl">
      <h1 className="text-xl font-semibold">New product</h1>
      <div><label className="label">Title</label><input className="input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required /></div>
      <div><label className="label">Slug</label><input className="input" value={form.slug} onChange={e => setForm({ ...form, slug: e.target.value })} required /></div>
      <div><label className="label">Description</label><textarea className="input" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label">Category</label><input className="input" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} /></div>
        <div><label className="label">SKU</label><input className="input" value={form.sku} onChange={e => setForm({ ...form, sku: e.target.value })} required /></div>
        <div><label className="label">Variant name</label><input className="input" value={form.variantName} onChange={e => setForm({ ...form, variantName: e.target.value })} /></div>
        <div><label className="label">Price (cents)</label><input type="number" className="input" value={form.price} onChange={e => setForm({ ...form, price: Number(e.target.value) })} /></div>
      </div>
      <button className="btn-primary">Create</button>
      {msg && <div className="text-sm text-emerald-700">{msg}</div>}
    </form>
  );
}