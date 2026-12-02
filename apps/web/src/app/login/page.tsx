'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { login } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

export default function LoginPage() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [email, setEmail] = useState('customer@market.test');
  const [password, setPassword] = useState('Password123!');
  const [err, setErr] = useState('');
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try { await login(email, password); await refresh(); router.push('/'); }
    catch (e: any) { setErr(e.message); }
  }
  return (
    <form onSubmit={submit} className="card space-y-3 max-w-md mx-auto">
      <h1 className="text-xl font-semibold">Sign in</h1>
      <div><label className="label">Email</label><input className="input" value={email} onChange={e => setEmail(e.target.value)} /></div>
      <div><label className="label">Password</label><input type="password" className="input" value={password} onChange={e => setPassword(e.target.value)} /></div>
      {err && <div className="text-sm text-red-600">{err}</div>}
      <button className="btn-primary w-full">Sign in</button>
      <div className="text-xs text-slate-500">
        Demo accounts: <code>customer@market.test</code>, <code>seller1@market.test</code>, <code>admin@market.test</code> (password <code>Password123!</code>)
      </div>
    </form>
  );
}