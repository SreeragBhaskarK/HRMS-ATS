# CRM Application - Complete Source Code & Deployment Guide

## 📦 What's Included

This package contains the complete source code for the CRM Application with the following features:

### ✅ Authentication System

- **Email/Password Login** - No OAuth, pure email/password authentication
- **User Registration** - Admin can create users
- **Password Reset** - Forgot password functionality
- **Session Management** - JWT-based sessions with secure cookies
- **Role-Based Access** - Admin, Staff, Trainer, Customer, Manager roles

### 📊 Core Features

- **Lead Management** - Create, edit, delete leads with full details
- **Customer Management** - Track customer information and history
- **Task Management** - Create and manage tasks with due dates
- **Meeting Scheduling** - Schedule and track meetings
- **Invoice Management** - Create and manage invoices
- **Activity Logging** - Track all user actions
- **Notifications** - Real-time notifications
- **Reports & Analytics** - Business metrics and dashboards

### 🎨 User Interface

- **Responsive Design** - Works on desktop, tablet, mobile
- **Dark/Light Theme** - Theme switching support
- **Modern UI Components** - Built with shadcn/ui and Tailwind CSS
- **Dashboard Layouts** - Role-specific dashboards

---

## 🛠️ Tech Stack

### Frontend

- **React 19** - UI framework
- **Vite** - Build tool
- **TypeScript** - Type safety
- **Tailwind CSS 4** - Styling
- **shadcn/ui** - Component library
- **tRPC** - Type-safe API calls
- **Wouter** - Routing

### Backend

- **Express.js** - Web server
- **tRPC** - RPC framework
- **Drizzle ORM** - Database ORM
- **MySQL/TiDB** - Database
- **bcrypt** - Password hashing
- **JWT** - Session tokens

### Database

- **MySQL 8.0+** or **TiDB**
- **Drizzle Kit** - Schema management

---

## 📋 Environment Variables Reference

### Required Variables

```env
# Database connection (MySQL or TiDB)
DATABASE_URL=mysql://username:password@host:port/database_name

# JWT secret for session tokens (minimum 32 characters)
JWT_SECRET=your_secret_key_here_minimum_32_characters
```

### Optional Variables

```env
# Application Configuration
VITE_APP_ID=crm-app-local
VITE_APP_TITLE=CRM Application
VITE_APP_LOGO=https://example.com/logo.png

# Stripe Payment Integration
STRIPE_SECRET_KEY=sk_test_xxxxx
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_xxxxx
STRIPE_WEBHOOK_SECRET=whsec_xxxxx

# Analytics
VITE_ANALYTICS_ENDPOINT=https://analytics.example.com
VITE_ANALYTICS_WEBSITE_ID=your_website_id

# Owner Information
OWNER_NAME=Your Name
OWNER_OPEN_ID=owner_id_123
```

### Deprecated Variables (NOT USED)

The following OAuth variables are **NOT USED** in this configuration:

- `VITE_OAUTH_PORTAL_URL`
- `OAUTH_SERVER_URL`
- `VITE_OAUTH_PORTAL_URL`

---

## 🚀 Installation & Setup

### Step 1: Prerequisites

Ensure you have installed:

- Node.js v18+ ([download](https://nodejs.org/))
- MySQL 8.0+ or TiDB ([download](https://www.mysql.com/downloads/))
- Git (optional, [download](https://git-scm.com/))

### Step 2: Clone/Extract Project

```bash
# Extract from ZIP
unzip crm-app.zip
cd crm-app

# Or clone from git
git clone <repository-url> crm-app
cd crm-app
```

### Step 3: Install Dependencies

```bash
# Using pnpm (recommended)
pnpm install

# Or using npm
npm install
```

### Step 4: Create Database

```bash
# Connect to MySQL
mysql -u root -p

# Create database
CREATE DATABASE crm_app CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
EXIT;
```

### Step 5: Configure Environment

Create `.env.local` file:

```bash
# Copy example file
cp .env.example .env.local

# Edit with your values
nano .env.local
```

Example `.env.local`:

```env
DATABASE_URL=mysql://root:password@localhost:3306/crm_app
JWT_SECRET=your_random_secret_key_here_minimum_32_characters
VITE_APP_ID=crm-app-local
VITE_APP_TITLE=CRM Application
```

### Step 6: Run Database Migrations

```bash
# Push schema to database
pnpm drizzle-kit push

# Or generate migrations first
pnpm drizzle-kit generate
pnpm drizzle-kit migrate
```

### Step 7: Create Admin User

Connect to database and run:

```sql
-- Create admin user with password
-- Password: Admin@123 (bcrypt hash)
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
  '$2b$10$YOixf7Q.R7tso.mNtQaJ2OPST9/PgBkqquzi.Ss7KIUgO2t0jVHzm',
  'admin',
  true,
  'email',
  NOW(),
  NOW(),
  NOW()
);
```

**Default Admin Credentials:**

- Email: `admin@example.com`
- Password: `Admin@123`

### Step 8: Start Development Server

```bash
# Start dev server
pnpm dev

# Server will run on http://localhost:3000
```

---

## 🔐 First Login

1. Open **http://localhost:3000** in your browser
2. You'll see the login page
3. Enter credentials:
   - Email: `admin@example.com`
   - Password: `Admin@123`
4. Click "Sign In"
5. You'll be redirected to the admin dashboard

---

## 📁 Project Structure

```
crm-application/
│
├── client/                          # Frontend (React)
│   ├── src/
│   │   ├── pages/                  # Page components
│   │   │   ├── admin/              # Admin pages
│   │   │   ├── staff/              # Staff pages
│   │   │   ├── trainer/            # Trainer pages
│   │   │   ├── customer/           # Customer pages
│   │   │   ├── leads/              # Lead pages
│   │   │   └── Login.tsx           # Login page
│   │   ├── components/             # Reusable components
│   │   │   ├── ui/                 # shadcn/ui components
│   │   │   ├── DashboardLayout.tsx # Dashboard wrapper
│   │   │   └── ...
│   │   ├── lib/                    # Utilities
│   │   │   ├── trpc.ts             # tRPC client
│   │   │   └── ...
│   │   ├── _core/                  # Core hooks/context
│   │   │   ├── hooks/useAuth.ts    # Auth hook
│   │   │   └── ...
│   │   ├── App.tsx                 # Main app component
│   │   ├── main.tsx                # Entry point
│   │   └── index.css               # Global styles
│   ├── public/                     # Static files
│   ├── index.html                  # HTML template
│   └── vite.config.ts              # Vite config
│
├── server/                          # Backend (Express + tRPC)
│   ├── routers.ts                  # All API endpoints
│   ├── db.ts                       # Database queries
│   ├── auth-helpers.ts             # Auth functions
│   ├── _core/                      # Core infrastructure
│   │   ├── trpc.ts                 # tRPC setup
│   │   ├── context.ts              # Request context
│   │   ├── cookies.ts              # Cookie management
│   │   └── ...
│   ├── routers/                    # Feature routers
│   │   ├── leads.ts
│   │   ├── customers.ts
│   │   └── ...
│   └── websocket.ts                # WebSocket setup
│
├── drizzle/                         # Database schema
│   ├── schema.ts                   # Table definitions
│   └── migrations/                 # SQL migrations
│
├── .env.example                    # Environment template
├── .env.local                      # Environment (create this)
├── package.json                    # Dependencies
├── tsconfig.json                   # TypeScript config
├── vite.config.ts                  # Vite config
├── SETUP_GUIDE.md                  # Setup instructions
├── README_LOCAL_DEPLOYMENT.md      # This file
└── README.md                       # Project overview
```

---

## 🔧 Common Commands

### Development

```bash
# Start development server
pnpm dev

# Run tests
pnpm test

# Type check
pnpm type-check

# Lint code
pnpm lint

# Format code
pnpm format
```

### Database

```bash
# Generate migrations
pnpm drizzle-kit generate

# Push schema to database
pnpm drizzle-kit push

# Open Drizzle Studio (visual DB editor)
pnpm drizzle-kit studio

# Drop all tables (caution!)
pnpm drizzle-kit drop
```

### Build & Production

```bash
# Build for production
pnpm build

# Preview production build
pnpm preview

# Start production server
NODE_ENV=production node dist/server.js
```

---

## 🔑 Authentication Flow

### Login Process

```
1. User enters email & password on login page
2. Frontend sends credentials to /api/trpc/auth.loginWithEmailPassword
3. Backend verifies email exists and password matches hash
4. Backend creates JWT session token
5. Session cookie is set in response
6. Frontend redirects to role-based dashboard
```

### Session Management

- Sessions are stored in **secure HTTP-only cookies**
- Session duration: **30 days** (configurable)
- JWT tokens are signed with `JWT_SECRET`
- Session validation happens on every request

### Password Security

- Passwords are hashed using **bcrypt** (10 salt rounds)
- Never stored in plain text
- Password reset tokens expire after **24 hours**

---

## 🔒 Security Considerations

### For Local Development

1. **Use strong JWT_SECRET** - Minimum 32 random characters
2. **Keep .env.local secret** - Never commit to git
3. **Use localhost only** - Don't expose to network
4. **Disable debug logs** - In production

### For Production Deployment

1. **Use HTTPS** - Never HTTP in production
2. **Enable CORS** - Restrict to your domain only
3. **Set secure cookies** - SameSite=Strict, Secure flag
4. **Regular backups** - Backup database daily
5. **Update dependencies** - Keep packages up to date
6. **Monitor logs** - Check for suspicious activity
7. **Use environment secrets** - Never hardcode credentials

---

## 🐛 Troubleshooting

### Issue: Database Connection Failed

```
Error: connect ECONNREFUSED 127.0.0.1:3306
```

**Solution:**

```bash
# Check MySQL is running
sudo systemctl status mysql

# Start MySQL if not running
sudo systemctl start mysql

# Verify DATABASE_URL in .env.local
cat .env.local | grep DATABASE_URL
```

### Issue: Port 3000 Already in Use

```
Error: listen EADDRINUSE :::3000
```

**Solution:**

```bash
# Find process using port 3000
lsof -i :3000

# Kill the process
kill -9 <PID>

# Or use different port
PORT=3001 pnpm dev
```

### Issue: JWT_SECRET Not Found

```
Error: JWT_SECRET is not defined
```

**Solution:**

```bash
# Ensure .env.local exists and has JWT_SECRET
cat .env.local

# Restart dev server after adding variable
pnpm dev
```

### Issue: Login Fails with "User not found"

**Solution:**

```bash
# Verify admin user exists in database
mysql -u root -p crm_app -e "SELECT id, email, role FROM users;"

# If empty, create admin user (see Step 7 above)
```

---

## 📊 Database Schema Overview

### Users Table

```sql
CREATE TABLE users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  email VARCHAR(320) UNIQUE,
  passwordHash TEXT,
  name TEXT,
  role ENUM('admin', 'staff', 'trainer', 'customer', 'manager'),
  isActive BOOLEAN DEFAULT true,
  createdAt TIMESTAMP DEFAULT NOW(),
  updatedAt TIMESTAMP DEFAULT NOW() ON UPDATE NOW()
);
```

### Leads Table

```sql
CREATE TABLE leads (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(256),
  email VARCHAR(320),
  phone VARCHAR(32),
  company VARCHAR(256),
  status VARCHAR(64),
  priority VARCHAR(64),
  value DECIMAL(12, 2),
  createdAt TIMESTAMP DEFAULT NOW(),
  updatedAt TIMESTAMP DEFAULT NOW() ON UPDATE NOW()
);
```

---

## 📞 Support & Documentation

### Getting Help

1. **Check logs** - Look in `.manus-logs/` directory
2. **Review SETUP_GUIDE.md** - Detailed setup instructions
3. **Check database** - Verify data exists
4. **Restart server** - Often fixes temporary issues

### Key Files

- `SETUP_GUIDE.md` - Detailed setup instructions
- `README_LOCAL_DEPLOYMENT.md` - This file
- `server/auth-helpers.ts` - Authentication logic
- `client/src/pages/Login.tsx` - Login UI
- `drizzle/schema.ts` - Database schema

---

## 📝 Version Information

- **Node.js**: v18+
- **React**: 19
- **Express**: 4
- **tRPC**: 11
- **Drizzle ORM**: Latest
- **TypeScript**: Latest

---

## 📄 License

This project is proprietary software. All rights reserved.

---

**Last Updated:** March 2026  
**Status:** Production Ready  
**Authentication:** Email/Password (No OAuth)
