-- Adds color/size columns used by the catalog filters, and fills sample values.
-- Run once on an existing shop_db.
USE shop_db;

ALTER TABLE products
  ADD COLUMN color VARCHAR(30) NULL AFTER image_url,
  ADD COLUMN size VARCHAR(30) NULL AFTER color;

-- Colors for every product
UPDATE products
SET color = ELT(1 + MOD(id, 7), 'Black', 'White', 'Blue', 'Red', 'Green', 'Gray', 'Orange')
WHERE id > 0;

-- Sizes: clothing (S-XL), footwear (EU 40-44); other categories stay NULL
UPDATE products p
JOIN categories c ON p.category_id = c.id
SET p.size = ELT(1 + MOD(p.id, 4), 'S', 'M', 'L', 'XL')
WHERE c.name = 'Fashion & Streetwear' AND p.id > 0;

UPDATE products p
JOIN categories c ON p.category_id = c.id
SET p.size = ELT(1 + MOD(p.id, 5), '40', '41', '42', '43', '44')
WHERE c.name = 'Sneakers & Footwear' AND p.id > 0;
