# CRM Application - Deployment Guide

## Overview

This CRM Application uses a **hybrid deployment architecture**:

- **Frontend:** Static HTML/CSS/JS deployed on Hostinger
- **Backend API:** Node.js Express server running on Manus platform
- **Database:** MySQL/TiDB hosted on Manus platform

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                     Hostinger Hosting                        │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Static Frontend (HTML/CSS/JavaScript)              │   │
│  │  - index.html                                       │   │
│  │  - assets/index-*.js (679 KB gzipped)              │   │
│  │  - assets/index-*.css (23 KB gzipped)              │   │
│  │  - Connects to Manus backend via HTTPS API calls   │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                              ↓ HTTPS API calls
┌─────────────────────────────────────────────────────────────┐
│                    Manus Platform                            │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Backend API Server (Node.js + Express)             │   │
│  │  - tRPC procedures at /api/trpc                     │   │
│  │  - OAuth callback at /api/oauth/callback            │   │
│  │  - Stripe webhook at /api/stripe/webhook            │   │
│  │  - Port: 3000 (internal)                            │   │
│  └──────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Database (MySQL/TiDB)                              │   │
│  │  - Leads, Customers, Invoices, Users, etc.         │   │
│  │  - Connection via DATABASE_URL environment var      │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

## Part 1: Frontend Deployment to Hostinger

### Step 1: Build the Frontend

The frontend build is already complete in `/home/ubuntu/crm-application/dist/public/`.

```bash
# If rebuilding locally:
cd /home/ubuntu/crm-application
pnpm build
```

### Step 2: Upload to Hostinger

1. **Access Hostinger File Manager:**
   - Log in to your Hostinger account
   - Navigate to File Manager
   - Go to the `public_html` directory (or your domain's root)

2. **Upload Frontend Files:**
   - Upload all files from `/dist/public/` to `public_html/`
   - Ensure the following structure:
     ```
     public_html/
     ├── index.html
     ├── assets/
     │   ├── index-*.js
     │   └── index-*.css
     └── __manus__/
         └── debug-collector.js
     ```

3. **Configure .htaccess for SPA Routing:**
   - Create `.htaccess` file in `public_html/`:
     ```apache
     <IfModule mod_rewrite.c>
       RewriteEngine On
       RewriteBase /
       RewriteRule ^index\.html$ - [L]
       RewriteCond %{REQUEST_FILENAME} !-f
       RewriteCond %{REQUEST_FILENAME} !-d
       RewriteRule . /index.html [L]
     </IfModule>
     ```
   - This ensures all routes redirect to `index.html` for client-side routing

### Step 3: Verify Frontend Deployment

- Visit your Hostinger domain (e.g., `https://yourdomain.com`)
- You should see the CRM Portal login screen
- Check browser console (F12) for any errors

## Part 2: Backend Configuration on Manus

### Step 1: Environment Variables

The backend requires these environment variables (already pre-configured on Manus):

| Variable                 | Purpose                            | Status                 |
| ------------------------ | ---------------------------------- | ---------------------- |
| `DATABASE_URL`           | MySQL connection string            | ✅ Pre-configured      |
| `JWT_SECRET`             | Session cookie signing key         | ✅ Pre-configured      |
| `VITE_APP_ID`            | Manus OAuth app ID                 | ✅ Pre-configured      |
| `OAUTH_SERVER_URL`       | Manus OAuth server                 | ✅ Pre-configured      |
| `VITE_OAUTH_PORTAL_URL`  | Manus login portal                 | ✅ Pre-configured      |
| `STRIPE_SECRET_KEY`      | Stripe API key (if using payments) | ⚠️ Manual setup needed |
| `STRIPE_WEBHOOK_SECRET`  | Stripe webhook secret              | ⚠️ Manual setup needed |
| `BUILT_IN_FORGE_API_KEY` | Manus built-in APIs key            | ✅ Pre-configured      |
| `BUILT_IN_FORGE_API_URL` | Manus built-in APIs endpoint       | ✅ Pre-configured      |

### Step 2: Stripe Integration (Optional)

If you want to enable payment processing:

1. **Claim your Stripe Sandbox:**
   - Visit: https://dashboard.stripe.com/claim_sandbox/YWNjdF8xUnZXNWNTdHZ6WmZBSkpTLDE3NzQ2MDc0Mjcv100L0HnzJtY
   - Complete verification before 2026-05-19

2. **Add Stripe Keys to Manus Settings:**
   - Go to Settings → Secrets in the Manus Management UI
   - Add `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`

3. **Test Stripe Integration:**
   - Use test card: `4242 4242 4242 4242`
   - Any future date for expiration
   - Any 3-digit CVC

### Step 3: Configure CORS for Hostinger Domain

The backend needs to allow requests from your Hostinger domain. This is typically handled by the OAuth configuration, but verify:

1. **Update OAuth Redirect URI:**
   - In Manus OAuth settings, add your Hostinger domain as an allowed redirect
   - Example: `https://yourdomain.com/auth/callback`

2. **Verify CORS Headers:**
   - The backend should return appropriate CORS headers
   - Frontend requests should include credentials for authentication

## Part 3: Database Setup

### Step 1: Verify Database Connection

```bash
# Test connection from Manus backend
npm run db:check
```

### Step 2: Run Migrations

All database migrations are already applied. If you need to reset:

```bash
# Reset database (CAUTION: deletes all data)
npm run db:reset

# Or manually run migrations
npm run db:migrate
```

### Step 3: Seed Initial Data

```bash
# Seed default roles, permissions, and test data
npm run db:seed
```

## Part 4: Testing the Integration

### Step 1: Test Frontend-to-Backend Connection

1. Visit your Hostinger domain
2. Click "Sign In"
3. You should be redirected to Manus OAuth login
4. After login, you should return to the CRM dashboard

### Step 2: Test Core Features

- **Create a Lead:** Admin → Leads → Add Lead
- **View Dashboard:** Check that statistics load correctly
- **Export Reports:** Admin → Reports → Export CSV
- **Multi-Assign:** Create a lead and assign to multiple team members

### Step 3: Monitor Backend Logs

```bash
# View recent server logs
tail -f /home/ubuntu/crm-application/.manus-logs/devserver.log

# View browser console logs
tail -f /home/ubuntu/crm-application/.manus-logs/browserConsole.log

# View network requests
tail -f /home/ubuntu/crm-application/.manus-logs/networkRequests.log
```

## Part 5: Production Checklist

- [ ] Frontend uploaded to Hostinger `public_html/`
- [ ] `.htaccess` configured for SPA routing
- [ ] Domain SSL certificate installed (Hostinger usually handles this)
- [ ] Backend environment variables verified
- [ ] Database migrations applied
- [ ] OAuth redirect URIs configured
- [ ] Stripe keys added (if using payments)
- [ ] Frontend-to-backend connection tested
- [ ] Login flow tested end-to-end
- [ ] Core features tested (leads, customers, reports)
- [ ] Monitoring logs reviewed for errors

## Part 6: Troubleshooting

### Issue: "404 Not Found" on Frontend Routes

**Solution:** Ensure `.htaccess` is properly configured to redirect all routes to `index.html`.

### Issue: "CORS Error" in Browser Console

**Solution:**

1. Verify OAuth redirect URI includes your Hostinger domain
2. Check that backend CORS headers are correct
3. Ensure API calls use correct backend URL

### Issue: "Failed to Load" for Assets

**Solution:**

1. Check that all files were uploaded to `public_html/`
2. Verify file permissions (should be 644 for files, 755 for directories)
3. Check browser console for exact file paths

### Issue: "Authentication Failed"

**Solution:**

1. Verify `VITE_APP_ID` and `OAUTH_SERVER_URL` are correct
2. Check that OAuth redirect URI matches your domain
3. Clear browser cookies and try again

### Issue: "Database Connection Error"

**Solution:**

1. Verify `DATABASE_URL` environment variable is set
2. Check database credentials in Manus Settings
3. Ensure database server is running on Manus platform

## Part 7: Monitoring & Maintenance

### Daily Checks

- Monitor error logs for any issues
- Check database connection health
- Verify API response times

### Weekly Checks

- Review user activity logs
- Check for any failed transactions
- Monitor disk space usage

### Monthly Checks

- Review performance metrics
- Update dependencies if needed
- Backup database

## Part 8: Scaling & Performance

### Current Performance Metrics

- **Frontend Bundle:** 679 KB gzipped (acceptable)
- **CSS Bundle:** 23 KB gzipped (optimal)
- **Build Time:** 36 seconds (acceptable)
- **Database:** Supports up to 32 concurrent connections

### Optimization Recommendations

1. **Code Splitting:** Consider dynamic imports for large features
2. **Image Optimization:** Compress all images to reduce bundle size
3. **Caching:** Enable browser caching headers on Hostinger
4. **CDN:** Consider using Cloudflare for global CDN acceleration

## Support & Resources

- **Manus Documentation:** https://docs.manus.im
- **Hostinger Support:** https://support.hostinger.com
- **Stripe Documentation:** https://stripe.com/docs
- **tRPC Documentation:** https://trpc.io/docs

## Version Information

- **Application Version:** 1.0.0
- **Node.js:** 22.13.0
- **React:** 19.0.0
- **Tailwind CSS:** 4.0.0
- **Express:** 4.18.0
- **tRPC:** 11.0.0
- **Database:** MySQL/TiDB

---

**Last Updated:** March 23, 2026
**Deployment Status:** Ready for Production
