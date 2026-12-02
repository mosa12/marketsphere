'use client';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useState } from 'react';

export default function AdminHome() {
  const { user } = useAuth();
  const { data } = useQuery({ queryKey: ['admin-stats'], queryFn: () => api.get<any>('/admin/stats'), enabled: user?.role === 'admin' });
  const [race, setRace] = useState<any>(null);
  async function runRace() { try { setRace(await api.post<any>('/_demo/race')); } catch (e: any) { setRace({ error: e.message }); } }
  if (!user || user.role !== 'admin') return <div className="card">Admin only.</div>;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Marketplace Admin</h1>
      <div className="grid md:grid-cols-4 gap-4">
        <div className="card"><div className="text-slate-500 text-sm">Users</div><div className="text-2xl font-bold">{data?.users ?? '—'}</div></div>
        <div className="card"><div className="text-slate-500 text-sm">Sellers</div><div className="text-2xl font-bold">{data?.sellers ?? '—'}</div></div>
        <div className="card"><div className="text-slate-500 text-sm">Orders</div><div className="text-2xl font-bold">{data?.orders ?? '—'}</div></div>
        <div className="card"><div className="text-slate-500 text-sm">GMV</div><div className="text-2xl font-bold">${((data?.gmvCents || 0) / 100).toFixed(2)}</div></div>
      </div>
      <div className="card space-y-2">
        <h2 className="font-semibold">Capstone: last-item race test</h2>
        <p className="text-sm text-slate-600">Fires two concurrent checkouts for the last available item.</p>
        <button className="btn-primary" onClick={runRace}>Run race</button>
        {race && <pre className="bg-slate-900 text-slate-100 text-xs p-3 rounded-xl overflow-auto">{JSON.stringify(race, null, 2)}</pre>}
      </div>
    </div>
  );
}