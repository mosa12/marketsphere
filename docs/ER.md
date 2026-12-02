# ER summary

users 1─* sellers 1─* products 1─* product_variants 1─* inventory
orders 1─* order_items *─1 product_variants
orders 1─* payments, shipments, returns
reservations *─1 product_variants, *─1 warehouse
discounts 1─* orders
webhook_events unique(provider, event_id) → idempotency