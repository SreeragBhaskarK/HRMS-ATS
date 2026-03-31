# CRM Application - Local Setup Guide

This guide explains how to set up and run the CRM application locally on your server.

## ✅ Authentication Method

This application uses **Email/Password authentication only** (no OAuth).

Users login with:

- Email address
- Password

---

## 📋 Prerequisites

Before setting up the CRM application, ensure you have:

- **Node.js** v18 or higher
- **npm** or **pnpm** package manager
- **MySQL** or **TiDB** database server
- **Git** (optional, for version control)

---

## 🚀 Quick Start (5 minutes)

### Step 1: Clone or Download the Project

```bash
# If using git
git clone <repository-url> crm-app
cd crm-app

# Or extract the ZIP file
unzip crm-app.zip
cd crm-app
```

### Step 2: Install Dependencies

```bash
# Using pnpm (recommended)
pnpm install

# Or using npm
npm install
```

### Step 3: Set Up Environment Variables

Create a `.env.local` file in the project root:

```bash
cp .env.example .env.local
```

Edit `.env.local` and fill in the required values (see Environment Variables section below).

### Step 4: Set Up Database

Create a MySQL database:

```sql
CREATE DATABASE crm_app CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Run migrations:

```bash
pnpm drizzle-kit push
```

### Step 5: Start the Development Server

```bash
pnpm dev
```

The application will be available at: **http://localhost:3000**

---

## 🔐 Environment Variables

Create a `.env.local` file with the following variables:

### Required Variables

| Variable       | Description                   | Example                                        |
| -------------- | ----------------------------- | ---------------------------------------------- |
| `DATABASE_URL` | MySQL connection string       | `mysql://root:password@localhost:3306/crm_app` |
| `JWT_SECRET`   | Secret key for session tokens | `your-secret-key-min-32-chars`                 |

### Optional Variables

| Variable                      | Description                   | Default           |
| ----------------------------- | ----------------------------- | ----------------- |
| `VITE_APP_ID`                 | Application identifier        | `crm-app-local`   |
| `VITE_APP_TITLE`              | App title in UI               | `CRM Application` |
| `VITE_APP_LOGO`               | Logo URL                      | (empty)           |
| `STRIPE_SECRET_KEY`           | Stripe API key (for payments) | (empty)           |
| `VITE_STRIPE_PUBLISHABLE_KEY` | Stripe public key             | (empty)           |
| `STRIPE_WEBHOOK_SECRET`       | Stripe webhook secret         | (empty)           |

### Complete .env.local Example

```env
# Database
DATABASE_URL=mysql://root:password@localhost:3306/crm_app

# Authentication
JWT_SECRET=your_jwt_secret_key_here_min_32_chars_recommended

# Application
VITE_APP_ID=crm-app-local
VITE_APP_TITLE=CRM Application
VITE_APP_LOGO=https://example.com/logo.png

# Stripe (optional)
STRIPE_SECRET_KEY=sk_test_xxxxx
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_xxxxx
STRIPE_WEBHOOK_SECRET=whsec_xxxxx

# Analytics (optional)
VITE_ANALYTICS_ENDPOINT=https://analytics.example.com
VITE_ANALYTICS_WEBSITE_ID=your_website_id
```

---

## 🔑 Generating JWT_SECRET

Generate a secure JWT secret:

```bash
# On Linux/Mac
openssl rand -base64 32

# On Windows (PowerShell)
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))
```

Copy the output and use it as `JWT_SECRET` in `.env.local`.

---

## 👤 Creating Admin User

After setting up the database, create an admin user:

### Option 1: Using Database Client

Connect to your MySQL database and run:

```sql
-- Create admin user
INSERT INTO users (
  openId,
  name,
  email,
  passwordHash,
  role,
  isActive,
  loginMethod,
  createdAt,
  updatedAt,
  lastSignedIn
) VALUES (
  'admin-001',
  'Admin User',
  'admin@example.com',
  '$2b$10$...',  -- bcrypt hash of password
  'admin',
  true,
  'email',
  NOW(),
  NOW(),
  NOW()
);
```

### Option 2: Using Application API

Use the registration endpoint to create a user:

```bash
curl -X POST http://localhost:3000/api/trpc/auth.createUserWithPassword \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "SecurePassword123",
    "name": "Admin User",
    "role": "admin"
  }'
```

---

## 🎯 First Login

1. Navigate to **http://localhost:3000**
2. You'll be redirected to the login page
3. Enter your email and password
4. Click "Sign In"
5. You'll be redirected to your dashboard based on your role

### Default Role Redirects

- **Admin** → `/admin` (Dashboard)
- **Staff** → `/staff` (Staff Dashboard)
- **Trainer** → `/trainer` (Trainer Dashboard)
- **Customer** → `/customer` (Customer Dashboard)

---

## 📁 Project Structure

```
crm-application/
├── client/                 # Frontend (React + Vite)
│   ├── src/
│   │   ├── pages/         # Page components
│   │   ├── components/    # Reusable components
│   │   ├── lib/           # Utilities
│   │   └── App.tsx        # Main app component
│   └── public/            # Static files
├── server/                # Backend (Express + tRPC)
│   ├── routers.ts         # API endpoints
│   ├── db.ts              # Database queries
│   ├── auth-helpers.ts    # Authentication logic
│   └── _core/             # Core infrastructure
├── drizzle/               # Database schema
│   └── schema.ts          # Table definitions
├── .env.local             # Environment variables (create this)
├── package.json           # Dependencies
└── SETUP_GUIDE.md        # This file
```

---

## 🔧 Common Commands

### Development

```bash
# Start dev server
pnpm dev

# Run tests
pnpm test

# Type check
pnpm type-check

# Lint code
pnpm lint
```

### Database

```bash
# Generate migrations
pnpm drizzle-kit generate

# Push schema to database
pnpm drizzle-kit push

# Open Drizzle Studio
pnpm drizzle-kit studio
```

### Build & Deploy

```bash
# Build for production
pnpm build

# Preview production build
pnpm preview
```

---

## 🐛 Troubleshooting

### Database Connection Error

**Problem:** `Error: connect ECONNREFUSED 127.0.0.1:3306`

**Solution:**

- Ensure MySQL is running: `sudo systemctl start mysql` (Linux)
- Check DATABASE_URL in `.env.local`
- Verify database exists: `mysql -u root -p -e "SHOW DATABASES;"`

### Port Already in Use

**Problem:** `Error: listen EADDRINUSE :::3000`

**Solution:**

```bash
# Find process using port 3000
lsof -i :3000

# Kill the process
kill -9 <PID>

# Or use a different port
PORT=3001 pnpm dev
```

### JWT Secret Error

**Problem:** `Error: JWT_SECRET is not defined`

**Solution:**

- Ensure `.env.local` has `JWT_SECRET` set
- Restart dev server after adding the variable

### Password Hash Error

**Problem:** `Error: User has not set up email/password login`

**Solution:**

- Ensure user has `passwordHash` field set in database
- Use the registration endpoint to create users properly

---

## 📊 Database Schema

Key tables in the database:

- **users** - User accounts with email/password
- **leads** - Sales leads
- **customers** - Customer records
- **tasks** - Task management
- **meetings** - Meeting records
- **invoices** - Invoice records
- **payments** - Payment records

---

## 🔒 Security Best Practices

1. **Keep `.env.local` secret** - Never commit to version control
2. **Use strong JWT_SECRET** - Minimum 32 characters
3. **Use HTTPS in production** - Not just HTTP
4. **Enable CORS properly** - Restrict to your domain
5. **Regular backups** - Backup database regularly
6. **Update dependencies** - Run `pnpm update` periodically

---

## 📞 Support

For issues or questions:

1. Check the troubleshooting section above
2. Review application logs in `.manus-logs/`
3. Check database logs
4. Contact your system administrator

---

## 📝 License

This project is proprietary software. All rights reserved.

---

**Last Updated:** March 2026
