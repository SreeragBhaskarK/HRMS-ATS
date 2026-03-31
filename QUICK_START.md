# CRM Application - Quick Start Guide

## Default Login Credentials

| Role     | Email                | Password      | Access Level                   |
| -------- | -------------------- | ------------- | ------------------------------ |
| Admin    | prabhat@manus.im     | (Manus OAuth) | Full system access             |
| Staff    | staff@example.com    | (Manus OAuth) | Limited to assigned leads      |
| Trainer  | trainer@example.com  | (Manus OAuth) | Training & customer management |
| Customer | customer@example.com | (Manus OAuth) | Portal access only             |

**Note:** All users authenticate via Manus OAuth. No password is required.

## First-Time Setup (5 minutes)

### 1. Access the Application

- **Production URL:** `https://yourdomain.com` (after Hostinger deployment)
- **Development URL:** `https://3000-ir1vv0kc0zjon5lm8i29n-e1bafbf9.sg1.manus.computer`

### 2. Log In

1. Click "Sign In"
2. You'll be redirected to Manus OAuth login
3. Enter your email and authenticate
4. You'll be redirected back to the CRM dashboard

### 3. Explore the Dashboard

The admin dashboard shows:

- **Total Leads:** Number of active leads in the pipeline
- **Pipeline Value:** Total value of open leads
- **Customers:** Number of active customers
- **Revenue:** Total collected and pending revenue
- **Recent Activity:** Latest actions taken in the system

## Core Features Overview

### Lead Management

**Create a Lead:**

1. Go to **Leads** → **Add Lead**
2. Fill in lead details:
   - Name (required)
   - Email (required)
   - Phone (optional)
   - Company (optional)
   - Deal Value (optional)
   - Source (optional)
   - Priority (Medium/High/Low)
   - Status (Open/Won/Lost)
3. Click **Create Lead**

**Edit a Lead:**

1. Go to **Leads**
2. Click the **Edit** button (pencil icon)
3. Modify fields as needed
4. Click **Save Changes**

**Delete a Lead:**

1. Go to **Leads**
2. Click the **Delete** button (trash icon)
3. Confirm deletion

**Multi-Assign a Lead:**

1. Open lead edit form
2. Click **Add Assignee**
3. Select team members and their roles (Recruiter/Trainer/Marketing/Other)
4. Click **Save Changes**

**Quick Actions on Lead Row:**

- 🔵 **Zoom:** Start a video meeting
- 📞 **Call:** Log a call
- 📧 **Email:** Send email from template
- 💬 **Message:** Internal team message
- 📱 **WhatsApp:** WhatsApp integration

### Email Templates

When sending emails to leads, choose from pre-defined templates:

1. **Follow-up** - General follow-up email
2. **Offer** - Special offer communication
3. **Rejection** - Professional rejection
4. **Meeting Confirmation** - Confirm scheduled meeting
5. **Proposal** - Send proposal to lead
6. **Thank You** - Post-meeting thank you

Templates support variables like `{{leadName}}`, `{{email}}`, `{{company}}` that auto-populate.

### Customer Management

**View Customers:**

1. Go to **Customers**
2. See all active customers with:
   - Name and company
   - Contact email
   - Total revenue
   - Status (Active/Inactive)

**Add Customer:**

1. Go to **Customers** → **Add Customer**
2. Fill in customer details
3. Click **Create Customer**

### Reports & Analytics

**Generate Reports:**

1. Go to **Reports**
2. Choose from:
   - **Leads Report** - Export all leads with stage, status, value
   - **Customers Report** - Export customer list with revenue data
   - **Invoices Report** - Export invoice data with payment status
3. Click **Export CSV** to download

### User Management

**Manage Team Members:**

1. Go to **User Management** → **Staff**
2. View all team members
3. Click **Edit** to change role/status
4. Click **Delete** to remove user

**Create New User:**

1. Go to **User Management** → **Staff** → **Add User**
2. Enter:
   - Name
   - Email
   - Phone
   - Role (Admin/Staff/Trainer/Customer)
   - Status (Active/Inactive)
3. Click **Create User**

### Role-Based Access

The system supports multiple roles with different permissions:

| Feature        | Admin | Staff         | Trainer       | Customer |
| -------------- | ----- | ------------- | ------------- | -------- |
| View All Leads | ✅    | ❌ (own only) | ❌ (own only) | ❌       |
| Create Leads   | ✅    | ✅            | ❌            | ❌       |
| Edit Leads     | ✅    | ✅ (own)      | ❌            | ❌       |
| Delete Leads   | ✅    | ❌            | ❌            | ❌       |
| Manage Users   | ✅    | ❌            | ❌            | ❌       |
| View Reports   | ✅    | ✅            | ❌            | ❌       |
| View Invoices  | ✅    | ✅            | ❌            | ✅       |
| Pay Invoices   | ✅    | ❌            | ❌            | ✅       |

### Testing Different Roles

**Switch Role View (Admin Only):**

1. Click **View As** in top-right
2. Select a different role
3. See the system as that role would see it
4. Click **Exit View Mode** to return to admin

## Common Tasks

### Task 1: Import Multiple Leads

1. Go to **Leads** → **Bulk Import**
2. Upload CSV file with columns: Name, Email, Phone, Company, Value, Source
3. System processes and creates leads
4. View results with success/error status

### Task 2: Parse Resumes

1. Go to **Leads** → **Parse Resumes**
2. Drag and drop resume files (PDF/DOC)
3. System extracts: Name, Email, Phone, Skills, Experience
4. Review extracted data
5. Create leads from parsed data

### Task 3: Export Lead Data

1. Go to **Reports** → **Leads Report**
2. Click **Export CSV**
3. File downloads with all lead information
4. Open in Excel/Google Sheets

### Task 4: Create Invoice

1. Go to **Invoices** → **Create Invoice**
2. Select customer
3. Add line items with amount
4. Set due date
5. Click **Create Invoice**
6. Send to customer via email

### Task 5: Track Payments

1. Go to **Invoices**
2. View payment status for each invoice
3. Mark as paid when payment received
4. Track revenue in dashboard

## Keyboard Shortcuts

| Shortcut | Action                       |
| -------- | ---------------------------- |
| `Ctrl+K` | Search leads (global search) |
| `Ctrl+N` | Create new lead              |
| `Escape` | Close modal/dialog           |
| `Tab`    | Navigate between fields      |
| `Enter`  | Submit form                  |

## Tips & Best Practices

### 1. Lead Organization

- Use consistent naming conventions for leads
- Always fill in email and phone when available
- Set appropriate priority levels
- Assign leads to responsible team members

### 2. Team Collaboration

- Use internal messages for team communication
- Add notes to leads for context
- Assign multiple team members to complex leads
- Track all activities in the activity log

### 3. Data Quality

- Verify email addresses before sending
- Keep company names consistent
- Update lead status regularly
- Remove duplicate leads

### 4. Reporting

- Export reports monthly for analysis
- Track conversion rates by source
- Monitor team performance
- Review revenue trends

### 5. Security

- Never share login credentials
- Use strong passwords for Manus OAuth
- Log out when leaving your desk
- Report suspicious activity immediately

## Frequently Asked Questions

**Q: How do I reset my password?**
A: Click "Forgot Password" on the login page. You'll receive a reset link via email.

**Q: Can I export lead data?**
A: Yes, go to Reports → Leads Report → Export CSV.

**Q: How do I assign a lead to multiple people?**
A: Open lead edit form → Add Assignee → Select multiple team members with roles.

**Q: What's the difference between Staff and Trainer roles?**
A: Staff manage leads and sales. Trainers manage customer training and development.

**Q: Can customers see all leads?**
A: No, customers only see their own account information and invoices.

**Q: How do I enable Stripe payments?**
A: Contact your admin to add Stripe API keys in Settings → Secrets.

## Getting Help

- **Documentation:** See DEPLOYMENT_GUIDE.md for technical details
- **Support:** Contact your system administrator
- **Bugs:** Report issues to the development team
- **Feature Requests:** Submit ideas to product@manus.im

## Next Steps

1. ✅ Log in and explore the dashboard
2. ✅ Create a test lead
3. ✅ Send an email to the test lead
4. ✅ Invite team members to the system
5. ✅ Set up role permissions
6. ✅ Configure integrations (Stripe, Zoom, etc.)
7. ✅ Import existing leads from CSV
8. ✅ Set up automated reports

---

**Version:** 1.0.0  
**Last Updated:** March 23, 2026  
**Status:** Production Ready
