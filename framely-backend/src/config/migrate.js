require('dotenv').config();
const db = require('./db');

async function migrate() {
  console.log('⏳ Running database migrations...\n');

  await db.query(`
    -- ─── USERS ────────────────────────────────────
    CREATE TABLE IF NOT EXISTS users (
      id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name        VARCHAR(100) NOT NULL,
      email       VARCHAR(255) UNIQUE NOT NULL,
      password    VARCHAR(255) NOT NULL,
      phone       VARCHAR(30),
      role        VARCHAR(20) DEFAULT 'customer',  -- 'customer' | 'admin'
      created_at  TIMESTAMP DEFAULT NOW()
    );

    -- ─── FRAMES ───────────────────────────────────
    CREATE TABLE IF NOT EXISTS frames (
      id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name        VARCHAR(100) NOT NULL,
      color_hex   VARCHAR(10) NOT NULL,
      inner_color VARCHAR(10) NOT NULL,
      extra_price INTEGER DEFAULT 0,  -- in EGP
      in_stock    BOOLEAN DEFAULT true,
      created_at  TIMESTAMP DEFAULT NOW()
    );

    -- ─── SIZES ────────────────────────────────────
    CREATE TABLE IF NOT EXISTS sizes (
      id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      label       VARCHAR(50) NOT NULL,   -- e.g. "30×40 cm"
      description VARCHAR(50),            -- e.g. "Portrait"
      price       INTEGER NOT NULL,       -- in EGP
      sort_order  INTEGER DEFAULT 0
    );

    -- ─── ARTWORKS (ready-made) ────────────────────
    CREATE TABLE IF NOT EXISTS artworks (
      id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name          VARCHAR(150) NOT NULL,
      description   TEXT,
      category      VARCHAR(50),           -- abstract | nature | portrait | minimal
      base_price    INTEGER NOT NULL,       -- in EGP
      image_url     VARCHAR(500),
      badge         VARCHAR(50),           -- BESTSELLER | NEW | LIMITED etc.
      in_stock      BOOLEAN DEFAULT true,
      created_at    TIMESTAMP DEFAULT NOW()
    );

    -- ─── ADDRESSES ────────────────────────────────
    CREATE TABLE IF NOT EXISTS addresses (
      id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id     UUID REFERENCES users(id) ON DELETE CASCADE,
      name        VARCHAR(100),
      phone       VARCHAR(30),
      city        VARCHAR(100),
      district    VARCHAR(100),
      street      TEXT,
      is_default  BOOLEAN DEFAULT false,
      created_at  TIMESTAMP DEFAULT NOW()
    );

    -- ─── ORDERS ───────────────────────────────────
    CREATE TABLE IF NOT EXISTS orders (
      id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id         UUID REFERENCES users(id),
      status          VARCHAR(50) DEFAULT 'pending',
      -- pending | confirmed | crafting | shipped | delivered | cancelled
      total_amount    INTEGER NOT NULL,   -- in EGP
      payment_method  VARCHAR(50),
      delivery_name   VARCHAR(100),
      delivery_phone  VARCHAR(30),
      delivery_city   VARCHAR(100),
      delivery_district VARCHAR(100),
      delivery_address  TEXT,
      notes           TEXT,
      created_at      TIMESTAMP DEFAULT NOW(),
      updated_at      TIMESTAMP DEFAULT NOW()
    );

    -- ─── ORDER ITEMS ──────────────────────────────
    CREATE TABLE IF NOT EXISTS order_items (
      id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      order_id    UUID REFERENCES orders(id) ON DELETE CASCADE,
      item_type   VARCHAR(20) NOT NULL,   -- 'ready' | 'custom'
      artwork_id  UUID REFERENCES artworks(id),
      frame_id    UUID REFERENCES frames(id),
      size_id     UUID REFERENCES sizes(id),
      image_url   VARCHAR(500),           -- for custom uploads
      quantity    INTEGER DEFAULT 1,
      unit_price  INTEGER NOT NULL,       -- in EGP at time of order
      created_at  TIMESTAMP DEFAULT NOW()
    );

    -- ─── UPLOADED IMAGES ──────────────────────────
    CREATE TABLE IF NOT EXISTS uploaded_images (
      id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id       UUID REFERENCES users(id),
      cloudinary_id VARCHAR(255),
      url           VARCHAR(500),
      created_at    TIMESTAMP DEFAULT NOW()
    );
  `);

  console.log('✅ All tables created successfully!\n');
  console.log('Next: run  npm run db:seed  to add sample data.\n');
  process.exit(0);
}

migrate().catch(err => {
  console.error('❌ Migration failed:', err.message);
  process.exit(1);
});
