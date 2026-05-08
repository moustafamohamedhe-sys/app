require('dotenv').config();
const db = require('./db');

async function seed() {
  console.log('🌱 Seeding database...\n');

  // Frames
  await db.query(`DELETE FROM frames; DELETE FROM sizes; DELETE FROM artworks;`);

  await db.query(`
    INSERT INTO frames (name, color_hex, inner_color, extra_price) VALUES
      ('Classic Gold',       '#C9A84C', '#FAF8F0', 0),
      ('Modern Black',       '#222222', '#FFFFFF', 0),
      ('Rustic Walnut',      '#8B5E3C', '#F9F5EF', 150),
      ('Minimalist White',   '#E8E6E0', '#FAFAF8', 50),
      ('Gallery Silver',     '#9E9E9E', '#FFFFFF', 100),
      ('Ebony Luxe',         '#2C1810', '#F8F4EF', 200);
  `);

  await db.query(`
    INSERT INTO sizes (label, description, price, sort_order) VALUES
      ('20×20 cm', 'Square',   250, 1),
      ('30×40 cm', 'Portrait', 400, 2),
      ('40×50 cm', 'Large',    550, 3),
      ('50×70 cm', 'XL',       750, 4),
      ('60×80 cm', 'XXL',      950, 5);
  `);

  await db.query(`
    INSERT INTO artworks (name, description, category, base_price, badge) VALUES
      ('Starry Abstract',    'A swirling galaxy of warm tones.',             'abstract', 599, 'BESTSELLER'),
      ('Desert Bloom',       'Soft sand dunes meet vibrant desert flowers.', 'nature',   749, 'NEW'),
      ('Modern Lines',       'Bold geometric composition.',                  'minimal',  499, NULL),
      ('Nile Portrait',      'Impressionist portrait, ancient Egyptian.',    'portrait', 899, 'EXCLUSIVE'),
      ('Coastal Serenity',   'Mediterranean blues in soft oil tones.',       'nature',   649, NULL),
      ('Red Veil',           'Cascade of crimson with golden threads.',      'abstract', 579, 'LIMITED'),
      ('Garden Paths',       'Dappled light through wisteria.',              'nature',   699, NULL),
      ('City at Dusk',       'Minimalist cityscape, abstract shapes.',       'minimal',  529, NULL);
  `);

  // Admin user (password: admin123)
  const bcrypt = require('bcryptjs');
  const hash = await bcrypt.hash('admin123', 12);
  await db.query(`
    INSERT INTO users (name, email, password, role)
    VALUES ('Admin', 'admin@framely.com', $1, 'admin')
    ON CONFLICT (email) DO NOTHING;
  `, [hash]);

  console.log('✅ Seed complete!\n');
  console.log('Admin login:  admin@framely.com  /  admin123\n');
  process.exit(0);
}

seed().catch(err => {
  console.error('❌ Seed failed:', err.message);
  process.exit(1);
});
