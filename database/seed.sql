USE shop_db;

-- 10 Categories
INSERT INTO categories (name) VALUES
  ('Electronics'),
  ('Audio & Headphones'),
  ('Gaming Gear'),
  ('Fashion & Streetwear'),
  ('Sneakers & Footwear'),
  ('Bags & Accessories'),
  ('Home & Office'),
  ('Smart Home'),
  ('Fitness & Outdoors'),
  ('Photography & Video')
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- 50 Products across 10 Categories
INSERT INTO products (name, description, image_url, price, stock, category_id)
SELECT 'Wireless Mechanical Keyboard', 'Compact 75% hot-swappable mechanical keyboard with RGB backlight.', 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=600&q=80', 89.99, 25, id FROM categories WHERE name = 'Electronics'
UNION ALL
SELECT 'USB-C 10-in-1 Docking Station', 'Aluminum USB-C hub with dual 4K HDMI, 100W PD, and Gigabit Ethernet.', 'https://images.unsplash.com/photo-1625842268584-8f3296236761?auto=format&fit=crop&w=600&q=80', 64.00, 30, id FROM categories WHERE name = 'Electronics'
UNION ALL
SELECT 'UltraWide 34" Curved Monitor', 'WQHD 144Hz curved IPS display for multitasking and creative work.', 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=600&q=80', 449.00, 8, id FROM categories WHERE name = 'Electronics'
UNION ALL
SELECT 'Portable SSD 2TB NVMe', 'Pocket-sized rugged USB 3.2 Gen 2 external SSD up to 1050MB/s.', 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=600&q=80', 159.99, 18, id FROM categories WHERE name = 'Electronics'
UNION ALL
SELECT 'MagSafe 3-in-1 Wireless Charger', 'Fast magnetic charging stand for phone, watch, and earbuds.', 'https://images.unsplash.com/photo-1586816879360-004f5b0c51e5?auto=format&fit=crop&w=600&q=80', 54.50, 42, id FROM categories WHERE name = 'Electronics'
UNION ALL
SELECT 'Noise-Canceling Studio Headphones', 'Over-ear wireless headphones with ANC and 35-hour battery life.', 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80', 199.50, 4, id FROM categories WHERE name = 'Audio & Headphones'
UNION ALL
SELECT 'True Wireless Sport Earbuds', 'Sweatproof IPX7 earbuds with deep bass and charging case.', 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=600&q=80', 79.00, 33, id FROM categories WHERE name = 'Audio & Headphones'
UNION ALL
SELECT 'Retro Bluetooth Boom Speaker', 'Portable 360-degree stereo speaker with 20W punchy sound.', 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=600&q=80', 119.00, 14, id FROM categories WHERE name = 'Audio & Headphones'
UNION ALL
SELECT 'USB Podcast Condenser Mic', 'Studio-grade cardioid microphone with shock mount and pop filter.', 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=600&q=80', 95.00, 19, id FROM categories WHERE name = 'Audio & Headphones'
UNION ALL
SELECT 'Vinyl Hi-Fi Turntable', 'Belt-drive stereo turntable with built-in preamp and walnut finish.', 'https://images.unsplash.com/photo-1539375665275-f9de415ef9ac?auto=format&fit=crop&w=600&q=80', 229.00, 6, id FROM categories WHERE name = 'Audio & Headphones'
UNION ALL
SELECT 'Ultralight Wireless Gaming Mouse', '58g honeycomb esports mouse with 26K DPI optical sensor.', 'https://images.unsplash.com/photo-1527814050087-3793815479db?auto=format&fit=crop&w=600&q=80', 69.99, 27, id FROM categories WHERE name = 'Gaming Gear'
UNION ALL
SELECT 'Pro Wireless Gamepad', 'Ergonomic controller with hall-effect triggers and back paddles.', 'https://images.unsplash.com/photo-1592840496694-26d035b52b48?auto=format&fit=crop&w=600&q=80', 59.00, 22, id FROM categories WHERE name = 'Gaming Gear'
UNION ALL
SELECT 'RGB Extended Desk Mat', 'Micro-weave waterproof gaming mouse pad with customizable edge lighting.', 'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=600&q=80', 29.99, 55, id FROM categories WHERE name = 'Gaming Gear'
UNION ALL
SELECT '7.1 Surround Gaming Headset', 'Memory foam earcups with detachable noise-canceling boom mic.', 'https://images.unsplash.com/photo-1599669454699-248893623440?auto=format&fit=crop&w=600&q=80', 84.50, 16, id FROM categories WHERE name = 'Gaming Gear'
UNION ALL
SELECT 'Racing Ergonomic Gaming Chair', 'Reclining high-back chair with 4D armrests and lumbar pillow.', 'https://images.unsplash.com/photo-1598550476439-6847785fcea6?auto=format&fit=crop&w=600&q=80', 279.00, 3, id FROM categories WHERE name = 'Gaming Gear'
UNION ALL
SELECT 'Minimalist Cotton Hoodie', 'Heavyweight 400gsm organic cotton hoodie with relaxed everyday fit.', 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=600&q=80', 49.99, 40, id FROM categories WHERE name = 'Fashion & Streetwear'
UNION ALL
SELECT 'Everyday Denim Jacket', 'Classic washed denim jacket with reinforced stitching and pockets.', 'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&w=600&q=80', 79.00, 18, id FROM categories WHERE name = 'Fashion & Streetwear'
UNION ALL
SELECT 'Oversized Graphic Tee', 'Soft combed cotton streetwear t-shirt in vibrant summer colors.', 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=600&q=80', 28.00, 60, id FROM categories WHERE name = 'Fashion & Streetwear'
UNION ALL
SELECT 'Colorblock Windbreaker', 'Water-resistant lightweight shell jacket for city & trail.', 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=600&q=80', 89.00, 15, id FROM categories WHERE name = 'Fashion & Streetwear'
UNION ALL
SELECT 'Relaxed Cargo Joggers', 'Stretch twill cargo pants with tapered cuffs and utility pockets.', 'https://images.unsplash.com/photo-1552902865-b72c031ac5ea?auto=format&fit=crop&w=600&q=80', 54.00, 24, id FROM categories WHERE name = 'Fashion & Streetwear'
UNION ALL
SELECT 'Air Cushion Running Sneakers', 'Breathable knit upper with responsive foam midsole.', 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=600&q=80', 119.99, 20, id FROM categories WHERE name = 'Sneakers & Footwear'
UNION ALL
SELECT 'Retro High-Top Leather Sneakers', 'Classic court silhouette in crisp white and cobalt accents.', 'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=600&q=80', 105.00, 12, id FROM categories WHERE name = 'Sneakers & Footwear'
UNION ALL
SELECT 'All-Terrain Trail Runners', 'Vibram-style lugged outsole for wet trails and rocky paths.', 'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?auto=format&fit=crop&w=600&q=80', 134.00, 9, id FROM categories WHERE name = 'Sneakers & Footwear'
UNION ALL
SELECT 'Minimalist Canvas Slip-Ons', 'Vulcanized rubber sole with padded collar for daily wear.', 'https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=600&q=80', 48.00, 35, id FROM categories WHERE name = 'Sneakers & Footwear'
UNION ALL
SELECT 'Cloud Comfort Recovery Slides', 'Ultra-soft EVA foam slides for post-workout and home.', 'https://images.unsplash.com/photo-1603487742131-4160ec999306?auto=format&fit=crop&w=600&q=80', 32.00, 44, id FROM categories WHERE name = 'Sneakers & Footwear'
UNION ALL
SELECT 'Leather Laptop Sleeve 14"', 'Full-grain leather sleeve with soft microfiber interior.', 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=600&q=80', 34.50, 50, id FROM categories WHERE name = 'Bags & Accessories'
UNION ALL
SELECT 'Rolltop Commuter Backpack', '24L waterproof urban backpack with padded 16" laptop compartment.', 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=600&q=80', 89.00, 21, id FROM categories WHERE name = 'Bags & Accessories'
UNION ALL
SELECT 'Polarized Aviator Sunglasses', 'UV400 metal-frame sunglasses with anti-reflective lenses.', 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=600&q=80', 45.00, 38, id FROM categories WHERE name = 'Bags & Accessories'
UNION ALL
SELECT 'Minimalist Chronograph Watch', 'Stainless steel case with sapphire glass and leather strap.', 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80', 149.00, 11, id FROM categories WHERE name = 'Bags & Accessories'
UNION ALL
SELECT 'RFID Slim Aluminum Wallet', 'Pop-up cardholder blocking RFID scans with money clip.', 'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=600&q=80', 29.00, 65, id FROM categories WHERE name = 'Bags & Accessories'
UNION ALL
SELECT 'Ergonomic LED Desk Lamp', 'Dimmable architect lamp with adjustable color temperature & USB port.', 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=600&q=80', 42.00, 22, id FROM categories WHERE name = 'Home & Office'
UNION ALL
SELECT 'Adjustable Aluminum Laptop Stand', 'Foldable ergonomic riser that improves posture and cooling.', 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=600&q=80', 36.00, 40, id FROM categories WHERE name = 'Home & Office'
UNION ALL
SELECT 'Ceramic Pour-Over Coffee Set', 'Artisan stoneware dripper and carafe for morning brews.', 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=600&q=80', 38.50, 28, id FROM categories WHERE name = 'Home & Office'
UNION ALL
SELECT 'Mesh Ergonomic Office Chair', 'Breathable lumbar-support chair built for 8-hour focus.', 'https://images.unsplash.com/photo-1580480055273-228ff5388ef8?auto=format&fit=crop&w=600&q=80', 249.00, 7, id FROM categories WHERE name = 'Home & Office'
UNION ALL
SELECT 'Bamboo Desk Organizer Tray', 'Modular eco-friendly organizer for pens, notes, and cables.', 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=600&q=80', 24.99, 48, id FROM categories WHERE name = 'Home & Office'
UNION ALL
SELECT 'RGB Smart Wi-Fi Light Strip', '16 million colors voice-controlled LED strip with music sync.', 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=600&q=80', 35.00, 36, id FROM categories WHERE name = 'Smart Home'
UNION ALL
SELECT 'Smart Video Doorbell 2K', 'Wireless HD doorbell with night vision and motion alerts.', 'https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=600&q=80', 129.00, 13, id FROM categories WHERE name = 'Smart Home'
UNION ALL
SELECT 'Voice Assistant Smart Hub', 'Compact smart speaker with touch clock and home automation.', 'https://images.unsplash.com/photo-1543512214-318c7553f230?auto=format&fit=crop&w=600&q=80', 69.00, 25, id FROM categories WHERE name = 'Smart Home'
UNION ALL
SELECT 'HEPA Smart Air Purifier', 'True HEPA H13 filter with real-time air quality sensor.', 'https://images.unsplash.com/photo-1585771724684-38269d6639fd?auto=format&fit=crop&w=600&q=80', 159.00, 10, id FROM categories WHERE name = 'Smart Home'
UNION ALL
SELECT 'Wi-Fi Smart Power Strip', '4 individually controlled AC outlets + 4 USB fast ports.', 'https://images.unsplash.com/photo-1544724569-5f546fd6f2b5?auto=format&fit=crop&w=600&q=80', 31.00, 45, id FROM categories WHERE name = 'Smart Home'
UNION ALL
SELECT 'Eco-Grip TPE Yoga Mat', '6mm non-slip dual-color mat with carrying strap.', 'https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?auto=format&fit=crop&w=600&q=80', 39.00, 34, id FROM categories WHERE name = 'Fitness & Outdoors'
UNION ALL
SELECT 'Insulated Stainless Bottle 1L', 'Double-wall vacuum flask keeps drinks cold 24h or hot 12h.', 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=600&q=80', 26.50, 52, id FROM categories WHERE name = 'Fitness & Outdoors'
UNION ALL
SELECT 'Adjustable Dumbbell Pair 24kg', 'Quick-dial space-saving dumbbells from 2.5kg to 24kg.', 'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?auto=format&fit=crop&w=600&q=80', 189.00, 4, id FROM categories WHERE name = 'Fitness & Outdoors'
UNION ALL
SELECT 'GPS Fitness Smartwatch', 'AMOLED sports watch with heart rate, SpO2, and 14-day battery.', 'https://images.unsplash.com/photo-1579586337278-3befd40fd17a?auto=format&fit=crop&w=600&q=80', 169.00, 17, id FROM categories WHERE name = 'Fitness & Outdoors'
UNION ALL
SELECT '2-Person Ultralight Camping Tent', 'Waterproof ripstop dome tent with quick-clip aluminum poles.', 'https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?auto=format&fit=crop&w=600&q=80', 145.00, 9, id FROM categories WHERE name = 'Fitness & Outdoors'
UNION ALL
SELECT 'Mirrorless 4K Vlogging Camera', '24MP APS-C sensor with flip screen and fast eye autofocus.', 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=600&q=80', 699.00, 5, id FROM categories WHERE name = 'Photography & Video'
UNION ALL
SELECT '3-Axis Smartphone Gimbal', 'Foldable stabilizer with AI face tracking and gesture control.', 'https://images.unsplash.com/photo-1589872307379-0ffdf9829123?auto=format&fit=crop&w=600&q=80', 109.00, 16, id FROM categories WHERE name = 'Photography & Video'
UNION ALL
SELECT 'Carbon Fiber Travel Tripod', 'Lightweight 1.1kg tripod extending to 165cm with ball head.', 'https://images.unsplash.com/photo-1516724562728-afc824a36e84?auto=format&fit=crop&w=600&q=80', 124.00, 12, id FROM categories WHERE name = 'Photography & Video'
UNION ALL
SELECT 'Bi-Color LED Ring Light 18"', 'Studio streaming ring light with tripod and phone holder.', 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=600&q=80', 65.00, 23, id FROM categories WHERE name = 'Photography & Video'
UNION ALL
SELECT '4K Mini Folding Drone', '249g GPS camera drone with 30-min flight time and return home.', 'https://images.unsplash.com/photo-1507582020474-9a35b7d455d9?auto=format&fit=crop&w=600&q=80', 349.00, 2, id FROM categories WHERE name = 'Photography & Video';

-- Sample colors / sizes used by the catalog filters (columns exist in schema.sql)
UPDATE products
SET color = ELT(1 + MOD(id, 7), 'Black', 'White', 'Blue', 'Red', 'Green', 'Gray', 'Orange')
WHERE id > 0;

UPDATE products p
JOIN categories c ON p.category_id = c.id
SET p.size = ELT(1 + MOD(p.id, 4), 'S', 'M', 'L', 'XL')
WHERE c.name = 'Fashion & Streetwear' AND p.id > 0;

UPDATE products p
JOIN categories c ON p.category_id = c.id
SET p.size = ELT(1 + MOD(p.id, 5), '40', '41', '42', '43', '44')
WHERE c.name = 'Sneakers & Footwear' AND p.id > 0;
