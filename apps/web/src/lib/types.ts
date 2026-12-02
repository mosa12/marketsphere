export type User = { id: string; email: string; role: string; name: string };
export type ProductCardT = { id: string; slug: string; title: string; category: string; image_url: string | null; min_price_cents: number; variant_count: number };
export type Variant = { id: string; sku: string; name: string; price_cents: number; available: number };
export type ProductDetail = ProductCardT & { description: string; store_name: string; variants: Variant[] };
export type CartItem = { variant_id: string; quantity: number; variant_name: string; price_cents: number; title: string; image_url: string | null };
export type Order = { id: string; status: string; total_cents: number; created_at: string };