import { config } from '../config';

export async function priceCart(items: { variantId: string; priceCents: number; quantity: number }[], discountPercent = 0) {
  const res = await fetch(`${config.pyServiceUrl}/pricing/quote`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ items, discountPercent }),
    // never hang forever
    signal: AbortSignal.timeout(3000)
  });
  if (!res.ok) throw new Error(`pricing service ${res.status}`);
  return res.json();
}

export async function recommend(userId: string, limit = 6) {
  try {
    const res = await fetch(`${config.pyServiceUrl}/recommendations?user_id=${userId}&limit=${limit}`, {
      signal: AbortSignal.timeout(1500)
    });
    if (!res.ok) return { items: [], reason: 'fallback: service error' };
    return res.json();
  } catch {
    return { items: [], reason: 'fallback: unreachable' };
  }
}