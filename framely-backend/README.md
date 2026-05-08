# 🖼 Framely — Backend API

A production-ready Node.js + PostgreSQL backend for the Framely frames e-commerce app.

---

## 🗂 Project Structure

```
framely-backend/
├── src/
│   ├── index.js              ← Entry point (Express app)
│   ├── config/
│   │   ├── db.js             ← PostgreSQL connection
│   │   ├── migrate.js        ← Creates all DB tables
│   │   └── seed.js           ← Adds sample data
│   ├── middleware/
│   │   └── auth.js           ← JWT middleware
│   ├── routes/
│   │   ├── auth.js           ← /api/auth/*
│   │   ├── products.js       ← /api/products/*
│   │   ├── orders.js         ← /api/orders/*
│   │   ├── upload.js         ← /api/upload/*
│   │   └── admin.js          ← /api/admin/*
│   └── utils/
│       └── email.js          ← Order confirmation emails
├── .env.example              ← Copy to .env and fill in
└── package.json
```

---

## ⚡ Quick Setup (Local)

### 1. Install dependencies
```bash
npm install
```

### 2. Set up environment
```bash
cp .env.example .env
# Open .env and fill in your values
```

### 3. Set up PostgreSQL
**Option A — Local PostgreSQL:**
```bash
# Install PostgreSQL, then:
psql -U postgres -c "CREATE DATABASE framely;"
```

**Option B — Free cloud DB (Supabase):**
1. Go to [supabase.com](https://supabase.com) → New project
2. Copy the connection string from Settings → Database
3. Paste into `.env` as `DATABASE_URL`

### 4. Create tables
```bash
npm run db:migrate
```

### 5. Add sample data
```bash
npm run db:seed
```

### 6. Start the server
```bash
npm run dev        # Development (auto-restart)
npm start          # Production
```

Server runs on **http://localhost:5000**

---

## 📡 API Reference

### Auth
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | ❌ | Register new user |
| POST | `/api/auth/login`    | ❌ | Login → get JWT token |
| GET  | `/api/auth/me`       | ✅ | Get current user profile |
| PUT  | `/api/auth/me`       | ✅ | Update profile |

### Products
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/products/artworks` | List artworks (`?category=nature`) |
| GET | `/api/products/artworks/:id` | Single artwork |
| GET | `/api/products/frames` | All frame styles |
| GET | `/api/products/sizes`  | All sizes & prices |

### Orders
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/orders`    | ✅ | Place new order |
| GET  | `/api/orders`    | ✅ | My order history |
| GET  | `/api/orders/:id`| ✅ | Single order details |

### Upload
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/upload/image`     | ✅ | Upload photo → Cloudinary |
| GET  | `/api/upload/my-images` | ✅ | My uploaded images |

### Admin
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/admin/stats` | Admin | Dashboard numbers |
| GET | `/api/admin/orders` | Admin | All orders |
| PUT | `/api/admin/orders/:id/status` | Admin | Update order status |
| POST | `/api/admin/artworks` | Admin | Add artwork |
| PUT  | `/api/admin/artworks/:id` | Admin | Edit artwork |

---

## 🌍 Deploy to Railway (Free)

1. Push code to GitHub
2. Go to [railway.app](https://railway.app) → New Project → Deploy from GitHub
3. Add a PostgreSQL plugin inside Railway
4. Set your `.env` variables in Railway's Variables tab
5. Railway auto-detects Node.js and deploys — done!

Your API will be live at: `https://your-app.up.railway.app`

---

## 🔐 Admin Login (after seed)
- Email: `admin@framely.com`
- Password: `admin123`

> Change this immediately in production!
