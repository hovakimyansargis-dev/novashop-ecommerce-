-- Run this on an existing shop_db to add the promotions table
USE shop_db;

CREATE TABLE IF NOT EXISTS promotions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(150) NOT NULL,
    description TEXT NULL,
    banner_url VARCHAR(500) NULL,
    discount_percent INT NOT NULL DEFAULT 0 CHECK (discount_percent >= 0 AND discount_percent <= 95),
    product_id INT NULL,
    starts_at DATE NULL,
    ends_at DATE NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
);

INSERT INTO promotions (title, description, banner_url, discount_percent, product_id, starts_at, ends_at, is_active)
SELECT
  'Online Only: Studio ANC Headphones',
  'Limited-time 25% discount on our flagship Noise-Canceling Studio Headphones.',
  'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80',
  25,
  id,
  CURDATE(),
  DATE_ADD(CURDATE(), INTERVAL 14 DAY),
  TRUE
FROM products WHERE name = 'Noise-Canceling Studio Headphones' LIMIT 1;

INSERT INTO promotions (title, description, banner_url, discount_percent, product_id, starts_at, ends_at, is_active)
SELECT
  'Gamer Week: Mechanical Keyboard Deal',
  'Save 20% on hot-swappable RGB mechanical keyboards while supplies last.',
  'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=80',
  20,
  id,
  CURDATE(),
  DATE_ADD(CURDATE(), INTERVAL 10 DAY),
  TRUE
FROM products WHERE name = 'Wireless Mechanical Keyboard' LIMIT 1;

INSERT INTO promotions (title, description, banner_url, discount_percent, product_id, starts_at, ends_at, is_active)
SELECT
  'Creator Bundle: 4K Vlogging Camera',
  'Special 15% seasonal discount on mirrorless 4K vlogging cameras.',
  'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=900&q=80',
  15,
  id,
  CURDATE(),
  DATE_ADD(CURDATE(), INTERVAL 21 DAY),
  TRUE
FROM products WHERE name = 'Mirrorless 4K Vlogging Camera' LIMIT 1;
