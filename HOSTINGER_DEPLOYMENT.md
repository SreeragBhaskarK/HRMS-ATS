# Hostinger Deployment - Step-by-Step Guide

## Prerequisites

- ✅ Hostinger account with active domain
- ✅ FTP/SFTP access credentials
- ✅ SSL certificate (usually auto-installed by Hostinger)
- ✅ CRM application built and ready (in `/dist/public/`)

## Step 1: Prepare Frontend Files (5 minutes)

### 1.1 Verify Build Output

```bash
# Check that build files exist
ls -la /home/ubuntu/crm-application/dist/public/

# Expected output:
# index.html (367 KB)
# assets/index-*.js (3 MB)
# assets/index-*.css (146 KB)
# __manus__/debug-collector.js
```

### 1.2 Create Deployment Package

```bash
# Create a zip file for easy upload
cd /home/ubuntu/crm-application/dist/public
zip -r crm-frontend.zip .

# Verify zip file
ls -lh crm-frontend.zip
```

## Step 2: Access Hostinger File Manager (5 minutes)

### 2.1 Log In to Hostinger

1. Visit https://hpanel.hostinger.com
2. Enter your email and password
3. Click "Sign In"

### 2.2 Navigate to File Manager

1. Click on your domain in the left sidebar
2. Go to **Files** → **File Manager**
3. You should see the `public_html` directory

### 2.3 Backup Existing Files (Optional)

If you have existing files:

1. Select all files in `public_html`
2. Right-click → **Download**
3. Save as backup locally

## Step 3: Upload Frontend Files (10 minutes)

### Option A: Upload via File Manager (Recommended for Small Files)

1. **Navigate to public_html:**
   - Double-click `public_html` folder
   - You should see an empty directory (or existing files)

2. **Upload Files:**
   - Click **Upload** button
   - Select all files from `/dist/public/`:
     - `index.html`
     - `assets/` folder
     - `__manus__/` folder
   - Wait for upload to complete

3. **Verify Upload:**
   - Refresh the file manager
   - You should see all files uploaded

### Option B: Upload via FTP (Recommended for Large Files)

1. **Get FTP Credentials:**
   - In Hostinger, go to **Settings** → **FTP Accounts**
   - Note down: FTP Host, Username, Password

2. **Use FTP Client (e.g., FileZilla):**
   - Download FileZilla: https://filezilla-project.org/
   - Open FileZilla
   - Go to **File** → **Site Manager**
   - Click **New Site**
   - Enter:
     - Host: `ftp.yourdomain.com` (from Hostinger)
     - Username: Your FTP username
     - Password: Your FTP password
     - Protocol: FTP
   - Click **Connect**

3. **Upload Files:**
   - Left panel: Navigate to `/dist/public/` on your computer
   - Right panel: Navigate to `/public_html/` on Hostinger
   - Drag and drop files from left to right
   - Wait for transfer to complete

## Step 4: Configure .htaccess for SPA Routing (5 minutes)

### 4.1 Create .htaccess File

1. In Hostinger File Manager, go to `public_html`
2. Click **Create File**
3. Name: `.htaccess`
4. Click **Create**

### 4.2 Add SPA Routing Rules

1. Right-click `.htaccess`
2. Click **Edit**
3. Paste the following:

```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /

  # Don't rewrite if it's a real file
  RewriteCond %{REQUEST_FILENAME} !-f
  # Don't rewrite if it's a real directory
  RewriteCond %{REQUEST_FILENAME} !-d
  # Rewrite everything else to index.html
  RewriteRule ^(.*)$ index.html [L]
</IfModule>

# Enable gzip compression
<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/plain text/xml text/css text/javascript application/javascript
</IfModule>

# Set cache headers for static assets
<FilesMatch "\.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$">
  Header set Cache-Control "max-age=31536000, public"
</FilesMatch>

# Set cache headers for HTML
<FilesMatch "\.html$">
  Header set Cache-Control "max-age=3600, must-revalidate"
</FilesMatch>
```

4. Click **Save**

## Step 5: Verify Frontend Deployment (5 minutes)

### 5.1 Test in Browser

1. Open your domain in a browser: `https://yourdomain.com`
2. You should see the CRM Portal login screen
3. If you see a blank page or 404:
   - Clear browser cache (Ctrl+Shift+Del)
   - Check browser console (F12) for errors
   - Verify all files were uploaded

### 5.2 Check Console for Errors

1. Press `F12` to open Developer Tools
2. Click **Console** tab
3. Look for any red error messages
4. Common errors:
   - **404 Not Found:** File not uploaded
   - **CORS Error:** Backend URL misconfigured
   - **Connection Refused:** Backend server down

### 5.3 Test API Connection

1. Click **Sign In**
2. You should be redirected to Manus OAuth
3. After login, you should return to the dashboard
4. If login fails:
   - Check backend is running on Manus
   - Verify OAuth redirect URI is configured

## Step 6: Configure SSL Certificate (2 minutes)

### 6.1 Verify SSL is Active

1. In Hostinger, go to **Settings** → **SSL/TLS**
2. You should see "SSL Certificate is Active"
3. If not active:
   - Click **Manage**
   - Select **Free Shared SSL** or **Let's Encrypt**
   - Click **Install**
   - Wait 5-10 minutes for activation

### 6.2 Force HTTPS

1. Go to **Settings** → **SSL/TLS**
2. Enable **Force HTTPS**
3. This redirects all HTTP requests to HTTPS

## Step 7: Configure Domain DNS (Optional)

If using a custom domain:

1. In Hostinger, go to **Domain** → **DNS**
2. Verify these records exist:
   - **A Record:** Points to Hostinger IP
   - **CNAME:** www → yourdomain.com (optional)
3. DNS changes can take 24-48 hours to propagate

## Step 8: Set Up Email (Optional)

If you want to send emails from your domain:

1. Go to **Email** → **Email Accounts**
2. Click **Create Email Account**
3. Enter:
   - Email address (e.g., support@yourdomain.com)
   - Password
4. Click **Create**
5. Configure in CRM if needed

## Step 9: Monitor Performance (Ongoing)

### 9.1 Check Page Load Time

1. Visit your domain
2. Open DevTools (F12)
3. Click **Network** tab
4. Reload page
5. Check:
   - **index.html:** Should load in <1 second
   - **JavaScript:** Should load in <2 seconds
   - **Total:** Should be <3 seconds

### 9.2 Monitor Error Logs

1. In Hostinger, go to **Tools** → **Error Logs**
2. Check for any 404 or 500 errors
3. Fix any issues found

### 9.3 Check Disk Usage

1. In Hostinger, go to **Settings** → **Plan**
2. Verify disk usage is within limits
3. Current usage: ~4 MB (well within limits)

## Step 10: Troubleshooting

### Issue: Blank Page on Load

**Cause:** index.html not found or not configured

**Solution:**

1. Verify `index.html` is in `public_html/`
2. Check `.htaccess` is properly configured
3. Clear browser cache (Ctrl+Shift+Del)
4. Try incognito/private browsing

### Issue: 404 Error on Page Refresh

**Cause:** SPA routing not configured

**Solution:**

1. Verify `.htaccess` file exists in `public_html/`
2. Check rewrite rules are correct
3. Ensure `RewriteEngine On` is present
4. Test with different routes (e.g., `/admin/leads`)

### Issue: Assets Not Loading (CSS/JS Broken)

**Cause:** Incorrect asset paths

**Solution:**

1. Check browser console for 404 errors
2. Verify `assets/` folder exists in `public_html/`
3. Check file permissions (should be 644)
4. Verify file names match exactly (case-sensitive)

### Issue: Login Redirects to Wrong URL

**Cause:** OAuth redirect URI misconfigured

**Solution:**

1. In Manus, update OAuth redirect URI to match domain
2. Verify frontend is using correct backend URL
3. Check `VITE_OAUTH_PORTAL_URL` environment variable

### Issue: "Connection Refused" Error

**Cause:** Backend server not running

**Solution:**

1. Verify backend is running on Manus platform
2. Check backend URL is correct
3. Verify firewall allows HTTPS connections
4. Check backend logs for errors

### Issue: Slow Page Load

**Cause:** Large bundle size or slow network

**Solution:**

1. Enable gzip compression (in `.htaccess`)
2. Enable browser caching (in `.htaccess`)
3. Use CDN (Cloudflare) for faster delivery
4. Optimize images and assets

## Step 11: Post-Deployment Checklist

- [ ] Frontend files uploaded to `public_html/`
- [ ] `.htaccess` file created with SPA routing rules
- [ ] SSL certificate is active and HTTPS is forced
- [ ] Domain DNS is configured correctly
- [ ] Login page loads without errors
- [ ] OAuth login flow works end-to-end
- [ ] Dashboard loads with data
- [ ] Can create/edit/delete leads
- [ ] Reports export to CSV
- [ ] No console errors in browser
- [ ] Page load time is acceptable (<3 seconds)

## Step 12: Performance Optimization (Optional)

### Enable Caching

Add to `.htaccess`:

```apache
<IfModule mod_expires.c>
  ExpiresActive On
  ExpiresByType text/html "access plus 1 hour"
  ExpiresByType text/css "access plus 1 year"
  ExpiresByType application/javascript "access plus 1 year"
  ExpiresByType image/jpeg "access plus 1 year"
  ExpiresByType image/png "access plus 1 year"
</IfModule>
```

### Use Cloudflare CDN

1. Sign up at https://www.cloudflare.com
2. Add your domain
3. Update nameservers at Hostinger
4. Enable caching and optimization

### Monitor with Google Analytics

1. Create Google Analytics account
2. Add tracking code to `index.html`
3. Monitor traffic and user behavior

## Support & Resources

- **Hostinger Help:** https://support.hostinger.com
- **htaccess Guide:** https://httpd.apache.org/docs/current/howto/htaccess.html
- **FileZilla Guide:** https://wiki.filezilla-project.org/
- **SSL/TLS Info:** https://www.ssl.com/article/ssl-tls-https-process/

## Rollback Plan

If something goes wrong:

1. **Restore from Backup:**

   ```bash
   # In Hostinger File Manager
   # Right-click public_html → Restore from backup
   ```

2. **Revert Files:**
   - Delete all files in `public_html/`
   - Upload previous version

3. **Contact Support:**
   - Hostinger support: https://support.hostinger.com
   - CRM support: contact your development team

---

**Deployment Date:** March 23, 2026  
**Status:** Ready for Production  
**Estimated Time:** 30-45 minutes  
**Difficulty:** Beginner-Friendly
