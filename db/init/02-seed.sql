-- Passwords are all "Password123!" bcrypt-hashed
-- hash generated with bcrypt(10)
INSERT INTO users (id, email, password_hash, role, name) VALUES
('11111111-1111-1111-1111-111111111111','admin@market.test',    '$2b$10$VOXrrAywq6BpWYjELdGcgOm5CDEWESVKTXCTtkxrtsu4zaH/ysPh2','admin','Admin'),
('11111111-1111-1111-1111-111111111112','seller1@market.test',  '$2b$10$VOXrrAywq6BpWYjELdGcgOm5CDEWESVKTXCTtkxrtsu4zaH/ysPh2','seller','Seller One'),
('11111111-1111-1111-1111-111111111113','seller2@market.test',  '$2b$10$VOXrrAywq6BpWYjELdGcgOm5CDEWESVKTXCTtkxrtsu4zaH/ysPh2','seller','Seller Two'),
('11111111-1111-1111-1111-111111111114','customer@market.test', '$2b$10$VOXrrAywq6BpWYjELdGcgOm5CDEWESVKTXCTtkxrtsu4zaH/ysPh2','customer','Cust Omer'),
('11111111-1111-1111-1111-111111111115','warehouse@market.test','$2b$10$VOXrrAywq6BpWYjELdGcgOm5CDEWESVKTXCTtkxrtsu4zaH/ysPh2','warehouse','Wh Op'),
('11111111-1111-1111-1111-111111111116','support@market.test',  '$2b$10$VOXrrAywq6BpWYjELdGcgOm5CDEWESVKTXCTtkxrtsu4zaH/ysPh2','support','Sup Agent');

INSERT INTO sellers (id, user_id, store_name, commission_rate) VALUES
('22222222-2222-2222-2222-222222222221','11111111-1111-1111-1111-111111111112','Nova Electronics', 0.12),
('22222222-2222-2222-2222-222222222222','11111111-1111-1111-1111-111111111113','Leafy Goods',      0.08);

INSERT INTO warehouses (id, seller_id, name) VALUES
('33333333-3333-3333-3333-333333333331','22222222-2222-2222-2222-222222222221','Nova WH-1'),
('33333333-3333-3333-3333-333333333332','22222222-2222-2222-2222-222222222222','Leafy WH-1');

INSERT INTO products (id, seller_id, slug, title, description, category, image_url) VALUES
('44444444-4444-4444-4444-444444444441','22222222-2222-2222-2222-222222222221','aurora-wireless-headphones','Aurora Wireless Headphones','Noise-cancelling over-ear headphones','audio','https://picsum.photos/seed/headphones/600/400'),
('44444444-4444-4444-4444-444444444442','22222222-2222-2222-2222-222222222221','pulse-smartwatch','Pulse Smartwatch','Fitness tracking smartwatch','wearables','https://picsum.photos/seed/watch/600/400'),
('44444444-4444-4444-4444-444444444443','22222222-2222-2222-2222-222222222222','organic-green-tea','Organic Green Tea (50 bags)','Single-origin loose leaf','grocery','https://picsum.photos/seed/tea/600/400'),
('44444444-4444-4444-4444-444444444444','22222222-2222-2222-2222-222222222222','ceramic-mug','Handmade Ceramic Mug','Microwave-safe','home','https://picsum.photos/seed/mug/600/400');

INSERT INTO product_variants (id, product_id, sku, name, price_cents) VALUES
('55555555-5555-5555-5555-555555555551','44444444-4444-4444-4444-444444444441','AUR-HP-BLK','Black',12999),
('55555555-5555-5555-5555-555555555552','44444444-4444-4444-4444-444444444441','AUR-HP-WHT','White',12999),
('55555555-5555-5555-5555-555555555553','44444444-4444-4444-4444-444444444442','PLS-SW-42','42mm',19900),
('55555555-5555-5555-5555-555555555554','44444444-4444-4444-4444-444444444443','TEA-GRN-50','50 bags',1499),
('55555555-5555-5555-5555-555555555555','44444444-4444-4444-4444-444444444444','MUG-CER-01','White',1899);

INSERT INTO inventory (variant_id, warehouse_id, on_hand, reserved) VALUES
('55555555-5555-5555-5555-555555555551','33333333-3333-3333-3333-333333333331', 5, 0),
('55555555-5555-5555-5555-555555555552','33333333-3333-3333-3333-333333333331', 5, 0),
('55555555-5555-5555-5555-555555555553','33333333-3333-3333-3333-333333333331', 1, 0),  -- LAST-ITEM test
('55555555-5555-5555-5555-555555555554','33333333-3333-3333-3333-333333333332',100, 0),
('55555555-5555-5555-5555-555555555555','33333333-3333-3333-3333-333333333332', 50, 0);

INSERT INTO discounts (code, percent_off, active, usage_limit, expires_at) VALUES
('WELCOME10', 10, TRUE, 1000, now() + interval '30 days'),
('SAVE500', NULL, TRUE, 500, now() + interval '30 days');
UPDATE discounts SET amount_off_cents=500 WHERE code='SAVE500';

INSERT INTO reviews (product_id, user_id, rating, body) VALUES
('44444444-4444-4444-4444-444444444441','11111111-1111-1111-1111-111111111114',5,'Excellent sound'),
('44444444-4444-4444-4444-444444444443','11111111-1111-1111-1111-111111111114',4,'Fresh and clean');