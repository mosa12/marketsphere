-- =========================================================
-- MarketSphere schema
-- Concurrency-critical tables use SERIALIZABLE-friendly patterns
-- =========================================================
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TYPE user_role AS ENUM ('customer','seller','warehouse','support','admin');
CREATE TYPE order_status AS ENUM ('pending_payment','paid','processing','shipped','delivered','cancelled','refunded','returned');
CREATE TYPE reservation_status AS ENUM ('active','consumed','expired','released');
CREATE TYPE payment_status AS ENUM ('pending','succeeded','failed','refunded');

CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email         TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role          user_role NOT NULL DEFAULT 'customer',
  name          TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE sellers (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  store_name  TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'active', -- active|suspended
  commission_rate NUMERIC(5,4) NOT NULL DEFAULT 0.10,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE warehouses (
  id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id UUID REFERENCES sellers(id) ON DELETE CASCADE,
  name    TEXT NOT NULL
);

CREATE TABLE products (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id   UUID NOT NULL REFERENCES sellers(id) ON DELETE CASCADE,
  slug        TEXT UNIQUE NOT NULL,
  title       TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category    TEXT NOT NULL DEFAULT 'misc',
  image_url   TEXT,
  active      BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_products_seller ON products(seller_id);
CREATE INDEX idx_products_category ON products(category);

CREATE TABLE product_variants (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id    UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  sku           TEXT UNIQUE NOT NULL,
  name          TEXT NOT NULL,
  price_cents   INTEGER NOT NULL CHECK (price_cents >= 0),
  currency      TEXT NOT NULL DEFAULT 'USD'
);
CREATE INDEX idx_variants_product ON product_variants(product_id);

-- Inventory is per variant per warehouse
CREATE TABLE inventory (
  variant_id    UUID NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
  warehouse_id  UUID NOT NULL REFERENCES warehouses(id) ON DELETE CASCADE,
  on_hand       INTEGER NOT NULL DEFAULT 0 CHECK (on_hand >= 0),
  reserved      INTEGER NOT NULL DEFAULT 0 CHECK (reserved >= 0),
  PRIMARY KEY (variant_id, warehouse_id),
  CHECK (reserved <= on_hand)
);

-- Append-only ledger for auditability
CREATE TABLE stock_ledger (
  id          BIGSERIAL PRIMARY KEY,
  variant_id  UUID NOT NULL REFERENCES product_variants(id),
  warehouse_id UUID NOT NULL REFERENCES warehouses(id),
  delta       INTEGER NOT NULL,             -- +in, -out
  reason      TEXT NOT NULL,                -- 'receive','reserve','release','consume','adjust'
  ref_id      UUID,                          -- links to reservation/order
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE reservations (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  variant_id  UUID NOT NULL REFERENCES product_variants(id),
  warehouse_id UUID NOT NULL REFERENCES warehouses(id),
  order_id    UUID,
  quantity    INTEGER NOT NULL CHECK (quantity > 0),
  status      reservation_status NOT NULL DEFAULT 'active',
  expires_at  TIMESTAMPTZ NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_reservations_active ON reservations(status, expires_at) WHERE status='active';

CREATE TABLE carts (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id)  -- one active cart per user
);
CREATE TABLE cart_items (
  cart_id    UUID NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  variant_id UUID NOT NULL REFERENCES product_variants(id),
  quantity   INTEGER NOT NULL CHECK (quantity > 0),
  PRIMARY KEY (cart_id, variant_id)
);

CREATE TABLE discounts (
  code        TEXT PRIMARY KEY,
  percent_off INTEGER CHECK (percent_off BETWEEN 0 AND 100),
  amount_off_cents INTEGER,
  active      BOOLEAN NOT NULL DEFAULT TRUE,
  usage_limit INTEGER,
  used_count  INTEGER NOT NULL DEFAULT 0,
  expires_at  TIMESTAMPTZ
);

CREATE TABLE orders (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES users(id),
  status       order_status NOT NULL DEFAULT 'pending_payment',
  subtotal_cents  INTEGER NOT NULL,
  discount_cents  INTEGER NOT NULL DEFAULT 0,
  shipping_cents  INTEGER NOT NULL DEFAULT 0,
  tax_cents       INTEGER NOT NULL DEFAULT 0,
  total_cents     INTEGER NOT NULL,
  currency     TEXT NOT NULL DEFAULT 'USD',
  discount_code TEXT REFERENCES discounts(code),
  idempotency_key TEXT UNIQUE,           -- duplicate-checkout protection
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_orders_user ON orders(user_id);

CREATE TABLE order_items (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id       UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  variant_id     UUID NOT NULL REFERENCES product_variants(id),
  seller_id      UUID NOT NULL REFERENCES sellers(id),
  quantity       INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_cents INTEGER NOT NULL,
  commission_cents INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE payments (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id     UUID NOT NULL REFERENCES orders(id),
  provider     TEXT NOT NULL DEFAULT 'mock_stripe',
  provider_id  TEXT UNIQUE NOT NULL,       -- provider charge id
  amount_cents INTEGER NOT NULL,
  status       payment_status NOT NULL DEFAULT 'pending',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE shipments (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id   UUID NOT NULL REFERENCES orders(id),
  carrier    TEXT NOT NULL DEFAULT 'mockups',
  tracking   TEXT,
  status     TEXT NOT NULL DEFAULT 'label_created',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE returns (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id    UUID NOT NULL REFERENCES orders(id),
  status      TEXT NOT NULL DEFAULT 'requested',
  reason      TEXT NOT NULL,
  refund_cents INTEGER NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE reviews (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id  UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL REFERENCES users(id),
  rating      INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body        TEXT NOT NULL DEFAULT '',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE webhook_events (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider      TEXT NOT NULL,
  event_id      TEXT NOT NULL,
  payload       JSONB NOT NULL,
  processed_at  TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(provider, event_id)          -- dedupe
);

CREATE TABLE seller_settlements (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id     UUID NOT NULL REFERENCES sellers(id),
  period_start  DATE NOT NULL,
  period_end    DATE NOT NULL,
  gross_cents   INTEGER NOT NULL,
  commission_cents INTEGER NOT NULL,
  net_cents     INTEGER NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);