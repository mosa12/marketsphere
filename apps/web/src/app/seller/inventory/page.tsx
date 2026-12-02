'use client';
import { useState } from 'react';
import { api } from '@/lib/api';

export default function Inventory() {
  const [variantId, setVariantId] = useState('');
  const [delta, setDelta] = useState(10);
  const [msg, setMsg] = useState('');
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try { await api.post('/seller/inventory/adjust', { variantId, delta }); setMsg('Adjusted ✓'); }
    catch (e: any) { setMsg(e.message); }
  }
  return (
    <form onSubmit={submit} className="card space-y-3 max-w-md">
      <h1 className="text-xl font-semibold">Adjust inventory</h1>
      <div><label className="label">Variant ID</label><input className="input" value={variantId} onChange={e => setVariantId(e.target.value)} required /></div>
      <div><label className="label">Delta (+ / -)</label><input type="number" className="input" value={delta} onChange={e => setDelta(Number(e.target.value))} /></div>
      <button className="btn-primary">Apply</button>
      {msg && <div className="text-sm text-emerald-700">{msg}</div>}
    </form>
  );
}