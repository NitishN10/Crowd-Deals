const express = require('express');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
 
const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
 
// ── In-memory SQLite via sql.js ──────────────────────────────────────────────
const initSqlJs = require('sql.js');
 
let db;
const DB_PATH = path.join(__dirname, 'db', 'crowdcart.db');
 
async function initDB() {
  const SQL = await initSqlJs();
 
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }
 
  // Create tables
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
 
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT,
      image_url TEXT,
      original_price REAL NOT NULL,
      rating REAL DEFAULT 4.0,
      review_count INTEGER DEFAULT 0,
      badge TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
 
    CREATE TABLE IF NOT EXISTS deals (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      title TEXT NOT NULL,
      target_users INTEGER NOT NULL,
      current_users INTEGER DEFAULT 0,
      discount_percent REAL NOT NULL,
      deal_price REAL NOT NULL,
      status TEXT DEFAULT 'active',
      ends_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (product_id) REFERENCES products(id)
    );
 
    CREATE TABLE IF NOT EXISTS deal_participants (
      id TEXT PRIMARY KEY,
      deal_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (deal_id) REFERENCES deals(id),
      FOREIGN KEY (user_id) REFERENCES users(id),
      UNIQUE(deal_id, user_id)
    );
  `);
 
  seedData();
  saveDB();
  console.log('✅ Database initialized');
}
 
function saveDB() {
  const data = db.export();
  const buffer = Buffer.from(data);
  if (!fs.existsSync(path.join(__dirname, 'db'))) fs.mkdirSync(path.join(__dirname, 'db'));
  fs.writeFileSync(DB_PATH, buffer);
}
 
function run(sql, params = []) {
  db.run(sql, params);
  saveDB();
}
 
function query(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
}
 
function queryOne(sql, params = []) {
  const rows = query(sql, params);
  return rows[0] || null;
}
 
// ── Seed Products & Deals ────────────────────────────────────────────────────
function seedData() {
  const existing = queryOne('SELECT COUNT(*) as cnt FROM products');
  if (existing && existing.cnt > 0) return;
 
  const products = [
    { id: uuidv4(), name: 'Sony WH-1000XM5 Headphones', category: 'Headphones', description: 'Industry-leading noise cancellation with 30-hour battery life and premium audio quality.', image_url: 'headphone1', original_price: 29999, rating: 4.8, review_count: 2341, badge: 'Best Seller' },
    { id: uuidv4(), name: 'Boat Rockerz 550 Headphones', category: 'Headphones', description: 'Immersive surround sound with plush ear cushions, 20-hour playback.', image_url: 'headphone2', original_price: 3999, rating: 4.3, review_count: 5672, badge: 'Popular' },
    { id: uuidv4(), name: 'Apple AirPods Pro (2nd Gen)', category: 'Earpods', description: 'H2 chip, Adaptive Transparency, Personalized Spatial Audio.', image_url: 'earpod1', original_price: 24900, rating: 4.9, review_count: 8901, badge: 'Premium' },
    { id: uuidv4(), name: 'Boat Airdopes 141 TWS', category: 'Earpods', description: 'True wireless earbuds with 42-hour total playback and IPX4 resistance.', image_url: 'earpod2', original_price: 1299, rating: 4.1, review_count: 12450, badge: 'Budget Pick' },
    { id: uuidv4(), name: 'Samsung Galaxy Watch 6', category: 'Smartwatches', description: 'Advanced health monitoring, BioActive sensor, sleek aluminium body.', image_url: 'watch1', original_price: 26999, rating: 4.6, review_count: 3210, badge: 'New' },
    { id: uuidv4(), name: 'Noise ColorFit Pro 4', category: 'Smartwatches', description: 'AMOLED display, 100+ sport modes, SpO2 & stress monitoring.', image_url: 'watch2', original_price: 4999, rating: 4.4, review_count: 7823, badge: 'Trending' },
    { id: uuidv4(), name: 'SG Cricket Bat English Willow', category: 'Cricket', description: 'Premium English Willow Grade 3, perfect for professional play.', image_url: 'cricket1', original_price: 8499, rating: 4.5, review_count: 1203, badge: 'Pro Grade' },
    { id: uuidv4(), name: 'Kookaburra Cricket Kit', category: 'Cricket', description: 'Complete cricket kit with pads, gloves, helmet & bag.', image_url: 'cricket2', original_price: 12999, rating: 4.7, review_count: 876, badge: 'Complete Set' },
    { id: uuidv4(), name: 'Hydra Insulated Gym Bottle 1L', category: 'Gym Accessories', description: 'Double-wall vacuum insulation, keeps cold 24h, hot 12h. BPA-free.', image_url: 'bottle1', original_price: 1499, rating: 4.6, review_count: 4532, badge: 'Eco Pick' },
    { id: uuidv4(), name: 'Boldfit Gallon Water Bottle 2.2L', category: 'Gym Accessories', description: 'Motivational time markers, wide mouth, leak-proof lid.', image_url: 'bottle2', original_price: 699, rating: 4.2, review_count: 9871, badge: 'Value' },
    { id: uuidv4(), name: 'Decathlon 10kg Dumbbell Set', category: 'Gym Accessories', description: 'Chrome-plated hex dumbbells, anti-roll design, rubber coating.', image_url: 'dumbbell1', original_price: 3499, rating: 4.8, review_count: 2134, badge: 'Best Seller' },
    { id: uuidv4(), name: 'Nike Air Zoom Pegasus 40', category: 'Sports Shoes', description: 'Responsive Zoom Air unit, engineered mesh upper for breathability.', image_url: 'shoes1', original_price: 11995, rating: 4.7, review_count: 6543, badge: 'Premium' },
    { id: uuidv4(), name: 'Skullcandy Crusher Evo', category: 'Headphones', description: 'Personal Sound with adjustable Sensory Bass, 40-hr battery.', image_url: 'headphone3', original_price: 15999, rating: 4.5, review_count: 1890, badge: 'Bass King' },
    { id: uuidv4(), name: 'Realme Watch S Pro', category: 'Smartwatches', description: 'Stainless steel body, GPS, 14-day battery, blood oxygen monitor.', image_url: 'watch3', original_price: 8999, rating: 4.3, review_count: 4321, badge: 'Value Pick' },
    { id: uuidv4(), name: 'Yonex Badminton Racket', category: 'Sports', description: 'Isometric head shape, graphite shaft, suitable for intermediate players.', image_url: 'badminton1', original_price: 2499, rating: 4.6, review_count: 3421, badge: 'Pro' },
    { id: uuidv4(), name: 'Whey Protein Gold Standard 2kg', category: 'Gym Accessories', description: '24g protein per serving, 5.5g BCAAs, available in multiple flavours.', image_url: 'protein1', original_price: 5499, rating: 4.7, review_count: 15320, badge: 'Top Rated' },
  ];
 
  for (const p of products) {
    run(
      `INSERT OR IGNORE INTO products (id, name, category, description, image_url, original_price, rating, review_count, badge)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [p.id, p.name, p.category, p.description, p.image_url, p.original_price, p.rating, p.review_count, p.badge]
    );
  }
 
  // Create deals for each product
  const allProducts = query('SELECT * FROM products');
  const dealConfigs = [
    { target: 10, discount: 25, days: 5 },
    { target: 20, discount: 30, days: 7 },
    { target: 5,  discount: 15, days: 3 },
    { target: 15, discount: 20, days: 6 },
    { target: 25, discount: 35, days: 10 },
    { target: 8,  discount: 18, days: 4 },
  ];
 
  allProducts.forEach((p, i) => {
    const cfg = dealConfigs[i % dealConfigs.length];
    const dealPrice = Math.round(p.original_price * (1 - cfg.discount / 100));
    const endsAt = new Date(Date.now() + cfg.days * 24 * 60 * 60 * 1000).toISOString();
    run(
      `INSERT OR IGNORE INTO deals (id, product_id, title, target_users, discount_percent, deal_price, status, ends_at)
       VALUES (?, ?, ?, ?, ?, ?, 'active', ?)`,
      [uuidv4(), p.id, `Group Deal: ${p.name}`, cfg.target, cfg.discount, dealPrice, endsAt]
    );
  });
}
 
// ── API Routes ───────────────────────────────────────────────────────────────
 
// GET all products with their deals
app.get('/api/products', (req, res) => {
  const { category } = req.query;
  let sql = `
    SELECT p.*, d.id as deal_id, d.title as deal_title, d.target_users, d.current_users,
           d.discount_percent, d.deal_price, d.status, d.ends_at
    FROM products p
    LEFT JOIN deals d ON d.product_id = p.id AND d.status = 'active'
  `;
  const params = [];
  if (category && category !== 'All') {
    sql += ' WHERE p.category = ?';
    params.push(category);
  }
  sql += ' ORDER BY p.created_at DESC';
  const products = query(sql, params);
  res.json(products);
});
 
// GET categories
app.get('/api/categories', (req, res) => {
  const cats = query('SELECT DISTINCT category FROM products ORDER BY category');
  res.json(cats.map(c => c.category));
});
 
// GET single product
app.get('/api/products/:id', (req, res) => {
  const product = queryOne(`
    SELECT p.*, d.id as deal_id, d.title as deal_title, d.target_users, d.current_users,
           d.discount_percent, d.deal_price, d.status, d.ends_at
    FROM products p
    LEFT JOIN deals d ON d.product_id = p.id AND d.status = 'active'
    WHERE p.id = ?`, [req.params.id]);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json(product);
});
 
// POST register or get user
app.post('/api/users/register', (req, res) => {
  const { email, name } = req.body;
  if (!email || !name) return res.status(400).json({ error: 'Email and name are required' });
 
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) return res.status(400).json({ error: 'Invalid email format' });
 
  let user = queryOne('SELECT * FROM users WHERE email = ?', [email.toLowerCase()]);
  if (!user) {
    const id = uuidv4();
    run('INSERT INTO users (id, email, name) VALUES (?, ?, ?)', [id, email.toLowerCase(), name]);
    user = queryOne('SELECT * FROM users WHERE id = ?', [id]);
  }
  res.json({ user, isNew: !user });
});
 
// POST join a deal
app.post('/api/deals/:dealId/join', (req, res) => {
  const { email, name } = req.body;
  const { dealId } = req.params;
 
  if (!email) return res.status(400).json({ error: 'Email is required' });
 
  // Get or create user
  let user = queryOne('SELECT * FROM users WHERE email = ?', [email.toLowerCase()]);
  if (!user) {
    if (!name) return res.status(400).json({ error: 'Name is required for first-time registration' });
    const id = uuidv4();
    run('INSERT INTO users (id, email, name) VALUES (?, ?, ?)', [id, email.toLowerCase(), name]);
    user = queryOne('SELECT * FROM users WHERE id = ?', [id]);
  }
 
  // Check deal exists
  const deal = queryOne('SELECT * FROM deals WHERE id = ? AND status = ?', [dealId, 'active']);
  if (!deal) return res.status(404).json({ error: 'Deal not found or no longer active' });
 
  // Check already joined
  const existing = queryOne('SELECT * FROM deal_participants WHERE deal_id = ? AND user_id = ?', [dealId, user.id]);
  if (existing) return res.status(409).json({ error: 'You have already joined this deal', alreadyJoined: true });
 
  // Join deal
  run('INSERT INTO deal_participants (id, deal_id, user_id) VALUES (?, ?, ?)', [uuidv4(), dealId, user.id]);
  run('UPDATE deals SET current_users = current_users + 1 WHERE id = ?', [dealId]);
 
  // Check if target reached
  const updatedDeal = queryOne('SELECT * FROM deals WHERE id = ?', [dealId]);
  if (updatedDeal.current_users >= updatedDeal.target_users) {
    run(`UPDATE deals SET status = 'completed' WHERE id = ?`, [dealId]);
  }
 
  res.json({
    success: true,
    user,
    deal: queryOne('SELECT * FROM deals WHERE id = ?', [dealId]),
    message: `Successfully joined! ${updatedDeal.current_users} of ${updatedDeal.target_users} users joined.`
  });
});
 
// GET user dashboard - deals joined
app.get('/api/users/:email/deals', (req, res) => {
  const user = queryOne('SELECT * FROM users WHERE email = ?', [req.params.email.toLowerCase()]);
  if (!user) return res.status(404).json({ error: 'User not found' });
 
  const deals = query(`
    SELECT d.*, p.name as product_name, p.category, p.image_url, p.original_price,
           p.rating, p.review_count, dp.joined_at,
           CASE WHEN d.current_users >= d.target_users THEN 'Deal Unlocked!' 
                ELSE 'Waiting for more joiners' END as deal_status_text
    FROM deal_participants dp
    JOIN deals d ON d.id = dp.deal_id
    JOIN products p ON p.id = d.product_id
    WHERE dp.user_id = ?
    ORDER BY dp.joined_at DESC
  `, [user.id]);
 
  res.json({ user, deals });
});
 
// GET deal participants count
app.get('/api/deals/:dealId', (req, res) => {
  const deal = queryOne(`
    SELECT d.*, p.name as product_name, p.original_price, p.image_url
    FROM deals d JOIN products p ON p.id = d.product_id
    WHERE d.id = ?`, [req.params.dealId]);
  if (!deal) return res.status(404).json({ error: 'Deal not found' });
  res.json(deal);
});
 
// Serve index.html for all other routes
app.get('/{*path}', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});
 
// ── Start ────────────────────────────────────────────────────────────────────
initDB().then(() => {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`🛒 CrowdCart running on http://localhost:${PORT}`));
});