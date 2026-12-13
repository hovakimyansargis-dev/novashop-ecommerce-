-- Run once on a database created from the very first schema.sql
USE shop_db;

ALTER TABLE products
  ADD COLUMN description TEXT NULL AFTER name,
  ADD COLUMN image_url VARCHAR(500) NULL AFTER description;

ALTER TABLE customers
  ADD COLUMN password_hash VARCHAR(255) NULL AFTER phone,
  ADD COLUMN role ENUM('customer', 'admin') NOT NULL DEFAULT 'customer' AFTER password_hash;
