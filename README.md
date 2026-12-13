# NovaShop — Full-Stack E-Commerce Platform

A modern full-stack e-commerce web application featuring a multi-theme customer storefront, real-time cart demand analytics, unit-economics profit tracking, and a comprehensive Admin Console.

## Tech Stack

- **Frontend:** React 19, TypeScript, Redux Toolkit & RTK Query, React Router v7, Material UI (MUI v6), Vite
- **Backend:** Node.js, Express, TypeScript, MySQL (`mysql2/promise`), JWT Authentication, Bcrypt, Zod, Helmet
- **Quality & Docs:** Vitest, Supertest, OpenAPI / Swagger UI (`/api/docs`)

---

## Key Features

### Customer Storefront
- **Live Instant Search & Mega-Catalog Modal:** Search bar surfaces matching categories alongside live product previews; visual photo-backed department browser.
- **Advanced Faceted Catalog:** Filter by department, price range, color swatches, sizes, customer rating (`4★+`), flash deals, and stock availability; sort by popularity, rating, newest, or price.
- **Flash Deals & Promo Codes:** Active promotional banners with detail modals, discount badges, and checkout coupon validation.
- **Product Details & Verified Reviews:** Low-stock urgency indicators, customer star ratings & reviews, side-by-side **Product Comparison**, and persistent **Wishlist**.
- **Checkout & Live Shipment Tracking:** Free-shipping progress indicator, Card / Cash-on-Delivery checkout, isolated customer order history, order cancellation (with transactional stock restoration), and step-by-step courier tracking timelines.
- **Multi-Theme Appearance Engine:** 6 curated dark/light theme presets and 8 accent color options persisted per user.

### Admin Console
- **Financial & Unit-Economics Dashboard:** Real SQL KPIs tracking Gross Revenue, Supplier Cost (COGS), Shipping/Road & Customs expenses, Net Profit, Margin %, payment method split, and 14-day revenue trend charts.
- **Live Cart & Demand % Engine:** Tracks active shopper carts and calculates real-time product demand pressure (`cart + sold` vs. available stock).
- **Customer 360° Intelligence:** Search customers by `#ID`, name, email, or specific product purchased/in-cart; inspect full purchase history, active cart items, and shipment timelines.
- **Inventory, Promotions & Order Pipeline:** Full CRUD for products (with live net-profit & margin calculator), categories, flash promotions, and promo coupons, plus live courier checkpoint publishing.

---

## Project Structure

```text
Shop/
├── client/                 # React 19 + Redux Toolkit + MUI v6 frontend (Vite)
│   └── src/
│       ├── components/     # Layout, Auth modal, Mega-Catalog, Cart drawer, Charts
│       ├── pages/          # Storefront, Catalog, Product, Orders, & Admin pages
│       └── store/          # RTK Query API slice, auth, cart, wishlist, compare, theme
├── server/                 # Node.js + Express + TypeScript REST API
│   ├── src/
│   │   ├── config/         # Zod-validated env loader, MySQL pool, Swagger spec
│   │   ├── controllers/    # HTTP route handlers
│   │   ├── middlewares/    # JWT auth, role guards, Zod validation, error handler
│   │   ├── routes/         # Modular REST endpoints (/api/*)
│   │   └── services/       # Transactional SQL business logic & analytics
│   ├── tests/              # Vitest + Supertest API test suite
│   └── .env.example        # Safe environment variable template
└── database/               # MySQL schema, seed data, and incremental migrations
    ├── schema.sql
    ├── seed.sql
    └── promotions_migration.sql
```

---

## Getting Started

### Prerequisites
- **Node.js** 20+
- **MySQL** 8.0+

### 1. Database Setup
Run the SQL scripts in MySQL Workbench or the `mysql` CLI:

```sql
SOURCE database/schema.sql;
SOURCE database/seed.sql;
SOURCE database/promotions_migration.sql;
```

### 2. Backend Setup
Create your local `server/.env` from the template and set your MySQL password and a strong `JWT_SECRET`:

```bash
cd server
cp .env.example .env
npm install
npm run dev
```
- API Server: `http://localhost:5000`
- Swagger API Docs: `http://localhost:5000/api/docs`

### 3. Frontend Setup
In a second terminal:

```bash
cd client
npm install
npm run dev
```
- Web App: `http://localhost:5173` (proxies `/api` requests to `http://localhost:5000`)

### 4. Granting Admin Access
Register an account through the UI Sign In modal, then promote your user in MySQL:

```sql
USE shop_db;
UPDATE customers SET role = 'admin' WHERE email = 'your-email@example.com';
```
Sign out and sign back in to access the **Admin Console** switcher in the top navigation bar.

---

## Scripts & Verification

**Backend (`server/`):**
```bash
npm run dev         # Start development server with hot reload
npm run typecheck   # Run TypeScript type checker
npm test            # Run Vitest API tests
npm run build       # Compile TypeScript to dist/
```

**Frontend (`client/`):**
```bash
npm run dev         # Start Vite dev server
npm run typecheck   # Run TypeScript type checker
npm run build       # Production bundle build to dist/
```

---

## Security Notes
- Real credentials belong **only** in `server/.env`, which is excluded from Git by `.gitignore`.
- Never commit `.env` files, private keys, or database dumps containing real user data.

## License
Released under the [MIT License](./LICENSE).
