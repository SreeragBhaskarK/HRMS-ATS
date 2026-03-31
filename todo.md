# CRM Application TODO

## Phase 1: Database Schema & Setup

- [x] Extended user roles schema (admin, staff, trainer, customer)
- [x] Role permissions table
- [x] Leads table with pipeline stages
- [x] Lead stages table (customizable)
- [x] Customers table
- [x] Tasks table
- [x] Meetings table
- [x] Invoices table
- [x] Payments table
- [x] Activity logs table
- [x] Notifications table
- [x] Training sessions table
- [x] Zoom call logs table

## Phase 2: Backend API

- [x] Auth procedures (login, logout, Manus OAuth, JWT)
- [x] Role-based middleware (admin, staff, trainer, customer procedures)
- [x] User management CRUD router
- [x] Permissions management router
- [x] Leads CRUD router
- [x] Lead stages CRUD router
- [x] Customers CRUD router
- [x] Tasks CRUD router
- [x] Meetings CRUD router
- [x] Invoices CRUD router
- [x] Payments router (Stripe checkout)
- [x] Activity logs router
- [x] Notifications router
- [x] Training sessions router
- [x] Dashboard stats router
- [x] Stripe webhook handler

## Phase 3: Admin Panel

- [x] Admin dashboard with data tables (leads overview, customer stats, revenue)
- [x] User management (Staff, Trainers, Customers CRUD)
- [x] Role permissions editor (per-role module access: view/create/edit/delete)
- [x] Lead stages pipeline manager (color picker, reorder)
- [x] Leads management table (full CRUD with filters)
- [x] Customers management table
- [x] Invoices management
- [x] Meetings management
- [x] Activity logs viewer
- [x] Reports section with CSV export
- [x] Integrations page (Google Calendar, Zoom, Stripe, WhatsApp setup guides)

## Phase 4: Staff Panel

- [x] Staff dashboard
- [x] Leads management (permission-based)
- [x] Customer communication view
- [x] Tasks view (full CRUD)
- [x] Meetings view
- [x] Permission-restricted navigation

## Phase 5: Trainer Panel

- [x] Trainer dashboard
- [x] Assigned customers view
- [x] Training sessions management
- [x] Schedule meetings
- [x] Limited CRM data access

## Phase 6: Customer Portal

- [x] Customer dashboard
- [x] Invoices list and PDF download
- [x] Payment history
- [x] Scheduled meetings view
- [x] Stripe payment (card + ACH via Stripe Checkout)

## Phase 7: Lead Management (Kanban)

- [x] Kanban board with drag-and-drop (dnd-kit)
- [x] Custom pipeline stages (Admin-controlled)
- [x] Lead cards with priority, value, assignment
- [x] Stage transition via drag

## Phase 8: Integrations

- [x] Google Calendar integration stub with setup guide (credentials needed)
- [x] Zoom Meetings integration stub with setup guide (credentials needed)
- [x] Zoom Phone integration stub
- [x] Click-to-call placeholder in Call Logs
- [x] Stripe Payments (fully integrated)

## Phase 9: Advanced Features

- [x] Activity logs UI (with entity type filter)
- [x] In-app notification system (bell icon, unread count, mark read)
- [x] CSV export for leads, customers, invoices
- [x] Invoice PDF download (client-side HTML print)
- [x] WhatsApp integration placeholder
- [x] Calendar page (monthly view with meetings)
- [x] Call Logs page

## Phase 10: Polish & QA

- [x] Mobile responsive design (hamburger menu, responsive tables)
- [x] Role-based sidebar navigation
- [x] Notification bell with live unread count (30s polling)
- [x] Vitest unit tests (41 tests passing)
- [x] Final checkpoint

## Known Limitations / Future Work

- [ ] Google Calendar two-way sync (requires GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET in Settings → Secrets)
- [ ] Zoom meeting creation (requires ZOOM_ACCOUNT_ID + ZOOM_CLIENT_ID + ZOOM_CLIENT_SECRET in Settings → Secrets)
- [ ] WhatsApp messaging (requires Meta Business API credentials)
- [ ] Email SMTP notifications (requires SMTP credentials)
- [ ] Real-time notifications via WebSocket (currently 30s polling)

## Enhancement Round 2

### 1. Dynamic Lead Fields

- [x] leadFieldDefinitions table (id, name, label, type, options, required, order, isActive)
- [x] leadFieldValues table (leadId, fieldDefinitionId, value JSON)
- [x] Admin: Lead Fields editor (add/edit/delete custom fields with type selector)
- [x] Dynamic fields rendered in lead create form
- [x] Dynamic fields rendered in lead edit form
- [x] Dynamic fields shown in lead detail view

### 2. Staff Management Fix

- [x] Admin can create new users (name, email, phone, role, status)
- [x] Admin can edit existing users
- [x] Admin can delete/deactivate users
- [x] Role assignment: admin, staff, trainer, customer
- [x] Status toggle: Active/Inactive

### 3. Multi-Assign Leads

- [x] leadAssignments table (leadId, userId, role: recruiter/trainer/marketing/other)
- [x] Multi-select assignment field in lead create/edit
- [x] Show all assigned users in lead detail
- [x] Filter leads by assigned user
- [x] Permissions: who can assign leads

### 4. Inline Action Icons on Lead Row

- [x] Meeting icon (Zoom) → create/start Zoom meeting
- [x] Call icon (Zoom Phone) → log call / click-to-call
- [x] Email icon → email modal with pre-filled recipient
- [x] Message icon → internal message
- [x] WhatsApp icon → WhatsApp chat trigger
- [x] Tooltips on hover for all icons
- [x] Responsive and clean UI

### 5. Integration Optimization

- [x] One-click create Zoom meeting from lead row
- [x] One-click log call from lead row
- [x] Activity auto-logged on each action
- [x] Google Calendar sync note in meeting creation

### 6. Permissions Enhancement

- [x] canAssignLeads permission per role
- [x] canViewAllAssignments permission per role
- [x] Enforce in backend procedures

## Enhancement Round 3 — Lead Profile Tabs, Notes, Activity Panel

### 1. Lead Profile Tab System

- [ ] leadTabDefinitions table (id, label, icon, order, isDefault, isActive, roles JSON)
- [ ] Seed default tabs: Profile, Contract, Proposals, Tasks, Attachments, Notes, Reminders
- [ ] Scrollable tab bar UI matching screenshot design
- [ ] Admin tab management: add/remove/reorder tabs, role visibility

### 2. Notes with Collaboration

- [ ] leadNotes table (id, leadId, authorId, content, createdAt, updatedAt)
- [ ] noteMentions table (noteId, userId, notifiedAt)
- [ ] noteReadStatus table (noteId, userId, seenAt, deliveredAt)
- [ ] Add/edit/delete notes with timestamp + creator name
- [ ] @mention tagging with user autocomplete
- [ ] Seen/Delivered/Pending status per note
- [ ] In-app notification on mention

### 3. Attachments Module

- [ ] leadAttachments table (id, leadId, uploaderId, filename, fileUrl, fileKey, mimeType, size)
- [ ] Upload files to S3 via server
- [ ] Preview images inline, download all file types
- [ ] Tag files to specific leads

### 4. Reminders Module

- [ ] leadReminders table (id, leadId, createdBy, title, dueAt, isCompleted, notified)
- [ ] Create reminders with date/time picker
- [ ] In-app notification when reminder is due
- [ ] Mark reminders as complete

### 5. Eye Button Activity Panel

- [ ] Eye icon button on every lead row
- [ ] Side drawer/modal showing unified timeline
- [ ] Aggregate: notes, meetings, calls, attachments, reminders, activity logs
- [ ] Chronological timeline with type icons
- [ ] Filter bar: All / Calls / Meetings / Messages / Notes / Files
- [ ] Playback placeholder for recordings (Zoom/phone)
- [ ] Auto-detect lead by phone/email for unmapped activities
- [ ] "Create Lead from Activity" option for unmapped items

### 6. Admin Tab Customization

- [ ] Admin → Lead Tabs page (add/remove/reorder)
- [ ] Role visibility toggles per tab
- [ ] Custom tab labels and icons

## Enhancement Round 4 — Financial & Reporting Module

- [x] subscriptions table (customerId, totalAmount, monthlyAmount, paidAmount, remainingBalance, stripeSubscriptionId, status, startDate, nextDueDate)
- [x] subscriptionInvoices table (subscriptionId, customerId, amount, status, stripeInvoiceId, dueDate, paidAt, type: monthly/extra)
- [x] Recruiter Performance Report (stage-wise leads per recruiter, date filter, dynamic columns, CSV export)
- [x] Conversion Report (leads worked vs converted, conversion rate %, date range + recruiter filter)
- [x] Monthly Revenue Report (total invoiced, collected, pending, active customers per month)
- [x] Subscription management page (create subscription, track balance, extra payments, next due date)
- [x] Financial Dashboard widgets (MTD revenue, 3-month forecast, active subscriptions, overdue payments, conversion rate)
- [x] CSV export for all reports
- [x] 13 new tests for subscriptions and reports (54 total passing)
- [ ] Customer Financial View (total amount, paid, remaining, monthly plan, invoice history) — future
- [ ] Stripe subscription creation + webhook handling — future (requires Stripe keys)

## Bug Fix: Lead Update / Create Failure

- [x] Backend: sanitize empty strings → null for optional fields (phone, company, source, value)
- [x] Backend: ensure value field is stored as decimal string, null if empty
- [x] Backend: use dynamic update (only update provided fields via Object.fromEntries filter)
- [x] Backend: Zod schema with .or(z.literal("")).transform() for all optional string fields
- [x] Frontend: prevent sending empty strings for optional fields (sanitize helper)
- [x] Frontend: required field validation (name required, email format check)
- [x] Frontend: clear error messages via toast on validation failure
- [x] Fixed in AdminLeads.tsx, StaffLeads.tsx, and LeadDetail.tsx

## Lead Detail Redesign

- [x] Remove top-right "Activity" tab button from LeadDetail page
- [x] Redesign LeadDetail with clean horizontal top tab bar (Profile, Notes, Attachments, Reminders, Tasks)
- [x] Dynamic tabs driven by leadTabDefinitions (admin-customizable order/visibility)
- [x] Profile tab: clean 2-column form layout with inline edit, cancel button, currency-formatted value
- [x] Notes tab: multi-user notes thread, seen/delivered tracking, permission control (creator/admin can edit/delete)
- [x] Notes: mark as "Delivered" on creation, "Seen" when user opens Notes tab
- [x] Notes: show Seen by / Delivered / Pending status per note (eye toggle per note)
- [x] Attachments tab: instant file list with name, uploader, date, preview + download, drag-and-drop upload
- [x] Reminders tab: create/complete reminders with due date, overdue/upcoming/completed grouping
- [x] Tasks tab: create/complete tasks linked to lead, pending/completed grouping
- [x] Apply currency formatting ($X,XXX.XX) to lead value in AdminLeads, StaffLeads, KanbanBoard, and LeadDetail
- [x] Quick action Call and Email buttons in LeadDetail header

## Lead Detail UI Redesign v2 (Reference Image Match)

- [x] Pill-style horizontal tab bar with count badges (Notes, Attachments, Tasks, Reminders counters)
- [x] Active tab underline indicator (red/accent color)
- [x] Profile tab: 2-column form with inline edit mode, Save/Cancel buttons
- [x] Profile tab: Show all lead fields including custom dynamic fields
- [x] Profile tab: Currency formatting for value field ($X,XXX.XX)
- [x] Notes tab: Thread-style notes with creator avatar, timestamp, content
- [x] Notes tab: Seen/Delivered/Pending status indicators
- [x] Notes tab: Edit/Delete buttons for creator + admin
- [x] Attachments tab: File list with uploader, date, file size, download/preview
- [x] Attachments tab: Drag-and-drop upload area
- [x] Reminders tab: List with due date, completion status, edit/delete
- [x] Tasks tab: List with assignee, due date, completion status
- [x] Activity tab: Timeline of all changes (notes, attachments, reminders, tasks, field edits)
- [x] Modal header: Lead name, status badge, quick actions (Call, Email, Edit, Menu)
- [x] Modal footer: Close button, Save button (if in edit mode)

## Enhancement Round 5 — Collaborative Lead Editing

### 1. Multiple User Assignment & Editing

- [x] Allow multiple team members to be assigned to the same lead
- [x] Show all assigned users in LeadDetailModal
- [x] Track who is currently editing a lead (edit lock mechanism)
- [x] Display edit lock status with user avatar and timestamp
- [x] Prevent simultaneous edits with conflict resolution
- [x] Real-time updates when another user edits the lead
- [ ] Notification when another user starts/stops editing (future enhancement)

### 2. Assignment History Tracking

- [x] Create leadAssignmentHistory table to track all assignment changes
- [x] Record who assigned the lead to whom and when
- [x] Track assignment role changes (recruiter to trainer, etc.)
- [x] Track unassignments with timestamp and who removed them
- [x] Display assignment history in Activity Log tab with full audit trail
- [x] Show timeline with who made each assignment change
- [ ] Filter activity by type (assignments, edits, etc.) (future enhancement)

### 3. Backend Implementation

- [x] Create leadEditLocks table for edit lock tracking
- [x] Create leadChangeHistory table for audit trail
- [x] Create leadAssignmentHistory table for assignment tracking
- [x] Implement database helpers: acquireEditLock, releaseEditLock, getEditLock
- [x] Implement database helpers: recordFieldChange, getLeadChangeHistory
- [x] Implement database helpers: recordAssignmentChange, getLeadAssignmentHistory
- [x] Implement database helpers: getLeadFullHistory, cleanupExpiredLocks

### 4. tRPC Procedures

- [x] leads.acquireEditLock mutation
- [x] leads.releaseEditLock mutation
- [x] leads.getEditLock query
- [x] leads.updateLockHeartbeat mutation
- [x] leads.getChangeHistory query
- [x] leads.getAssignmentHistory query
- [x] leads.getFullHistory query

### 5. Frontend Integration

- [x] Update LeadDetailModal to fetch and display edit lock status
- [x] Display edit lock indicator when another user is editing
- [x] Show assignment history timeline in Activity Log tab
- [x] Show change history timeline in Activity Log tab
- [x] Real-time lock status refresh (5-second polling)
- [x] Format timestamps and user names in history display

### 6. Integration with UI Actions

- [x] Record assignment changes when leads are assigned via setAssignments procedure
- [x] Detect new assignments, removed assignments, and role changes
- [x] Record field changes when leads are updated via update procedure
- [x] Track old value and new value for each field change
- [x] Log change type (field_edit) for audit trail

### 7. Cleanup & Maintenance

- [x] Create cleanupExpiredLocks job that runs every 5 minutes
- [x] Auto-remove expired edit locks to prevent stale locks
- [x] Import cleanup job in server startup
- [x] Handle cleanup errors gracefully with logging

## Enhancement Round 6 — Customizable Real-time Notifications

### 1. Database & Schema

- [x] Add notificationPreference field to users table
- [x] Run migration to add new field with default value 'right-to-left'

### 2. WhatsApp-style Toast Component

- [x] Create WhatsAppNotification component with animations
- [x] Support right-to-left and left-to-right variants
- [x] Auto-dismiss after 5 seconds
- [x] Include close button (X)
- [x] Show notification icon, title, and message
- [x] Different colors for notification types

### 3. Notification Service & Context

- [x] Create useNotificationService hook for preference-based sending
- [x] Create NotificationContext for global notification management
- [x] Check user's notification preference before showing toast
- [x] Always send to bell icon regardless of preference
- [x] Support different notification types (info, success, warning, error)

### 4. Integration with Collaborative Editing

- [x] Send notification when another user starts editing a lead
- [x] Send notification when another user stops editing
- [x] Integrated into LeadDetailModal with edit lock detection
- [x] Include relevant lead details in notification
- [ ] Send notification when lead assignment changes (future)

### 5. User Settings

- [ ] Add notification preference selector in user settings
- [ ] Show three options: Right-to-Left, Left-to-Right, Bell Icon Only
- [ ] Save preference to database
- [ ] Real-time preference update without page reload

## Enhancement Round 7 — User Settings, Assignment Notifications & WebSocket

### 1. User Settings Page

- [ ] Create Settings page route in App.tsx
- [ ] Add Settings link in user profile dropdown menu
- [ ] Settings page layout with tabs (Notifications, Account, Preferences)
- [ ] Notifications tab: Radio buttons for notification preferences
  - [ ] Right-to-Left (default)
  - [ ] Left-to-Right
  - [ ] Bell Icon Only
- [ ] Save preference via tRPC mutation
- [ ] Real-time preference update without page reload
- [ ] Show current preference with visual indicator
- [ ] Account tab: View user profile, email, phone (future)
- [ ] Preferences tab: Other user settings (future)

### 2. Assignment Change Notifications

- [ ] Add notification trigger in setAssignments procedure
- [ ] Send notification when new user is assigned to lead
- [ ] Send notification when user is removed from lead assignment
- [ ] Send notification when assignment role changes
- [ ] Include lead name and assignment details in notification
- [ ] Notify all assigned users of assignment changes
- [ ] Track notification preferences for each recipient
- [ ] Test with multiple users

### 3. WebSocket Infrastructure

- [ ] Create WebSocket server endpoint at /api/ws/pipeline
- [ ] Implement connection manager for tracking active clients
- [ ] Create message types for different events (edit_lock, assignment, notification)
- [ ] Implement heartbeat/ping-pong for connection health
- [ ] Handle client disconnection gracefully
- [ ] Broadcast edit lock changes to all connected clients
- [ ] Broadcast assignment changes to all connected clients
- [ ] Broadcast notifications to relevant users

### 4. WebSocket Client Integration

- [ ] Create useWebSocket hook for client-side connection
- [ ] Connect on component mount, disconnect on unmount
- [ ] Handle reconnection with exponential backoff
- [ ] Listen for edit lock updates from server
- [ ] Listen for assignment updates from server
- [ ] Listen for notification updates from server
- [ ] Update UI in real-time when events received
- [ ] Replace 5-second polling with WebSocket for edit locks
- [ ] Show connection status indicator (optional)

### 5. Real-time Features

- [ ] Edit lock updates via WebSocket (instant instead of 5s polling)
- [ ] Assignment notifications via WebSocket (instant delivery)
- [ ] Lead change notifications via WebSocket
- [ ] Remove polling interval from LeadDetailModal
- [ ] Test with multiple users editing same lead simultaneously
- [ ] Test with rapid assignment changes
- [ ] Performance optimization: batch updates if needed

## Enhancement Round 8 — User Management System

### 1. Database Schema Updates

- [ ] Add department field to users table
- [ ] Add manager_id field (foreign key to users)
- [ ] Add team_lead_id field (foreign key to users)
- [ ] Add in_training boolean field
- [ ] Add training_program field
- [ ] Add training_start_date field
- [ ] Add training_end_date field
- [ ] Add is_active boolean field (default true)
- [ ] Create migration and apply to database

### 2. tRPC CRUD Procedures

- [ ] users.list - Get all users with filters
- [ ] users.getById - Get single user details
- [ ] users.create - Create new user
- [ ] users.update - Update user information
- [ ] users.delete - Delete user
- [ ] users.changeStatus - Toggle active/inactive
- [ ] users.bulkDelete - Delete multiple users
- [ ] users.bulkChangeStatus - Change status for multiple users

### 3. User Management Page

- [ ] Create UserManagement.tsx page component
- [ ] Build users list table with pagination
- [ ] Add search functionality
- [ ] Add filter by role, department, status
- [ ] Add "Add New User" button
- [ ] Implement user selection (checkboxes)

### 4. User Detail Panel (Tab-based)

- [ ] Tab 1: Basic Information
- [ ] Tab 2: Assignment & Hierarchy
- [ ] Tab 3: Permissions
- [ ] Tab 4: Activity Log

## Enhancement Round 9 — Inline Lead Editing

- [ ] Add inline editing mode to LeadDetailModal
- [ ] Convert all fields to editable inputs when in edit mode
- [ ] Implement save functionality with tRPC mutation
- [ ] Remove old LeadEditModal
- [ ] Test inline editing workflow

## Enhancement Round 10 — Attachment Management & Resume Parsing

### 1. File Upload & Storage

- [x] Fix attachment upload functionality in Attachments tab
- [x] Create leadAttachments table to store file metadata
- [x] Implement S3 storage for attachment files
- [x] Add file type validation and size limits
- [ ] Display upload progress indicator

### 2. File Preview & Download

- [x] Add hover effect to show preview/download buttons on attachments
- [x] Implement file preview in new tab for PDFs, images, documents
- [x] Add download button to save files locally
- [x] Display file type icons and metadata (name, size, upload date)
- [x] Support multiple file types (PDF, DOC, DOCX, JPG, PNG, etc.)

### 3. Resume Parsing Integration

- [x] Route parsed resume files to Attachments tab (not Resume tab)
- [x] Store original resume file as attachment after parsing
- [x] Link parsed data to attachment for reference
- [ ] Show resume parsing status in attachment metadata

### 4. Attachment Management

- [x] Delete attachment with confirmation dialog
- [ ] Rename attachment files
- [ ] Sort attachments by date, type, or name
- [ ] Show total attachment count in tab badge

## Enhancement Round 11 — Editable Lead Detail Tabs

### 1. Tab Configuration Management

- [x] Create leadTabDefinitions table (id, label, icon, order, isActive, isDefault, roles)
- [x] Add tRPC procedures for tab CRUD (create, update, delete, reorder)
- [x] Create admin page for tab management with toggle/reorder UI
- [x] Seed default tabs: Profile, Tasks, Attachments, Reminders, Notes, Activity Log

### 2. Dynamic Tab Loading

- [x] Update LeadDetailModal to fetch tabs from database
- [x] Cache tabs in context to avoid repeated queries
- [x] Respect role-based tab visibility
- [x] Maintain active tab state across modal reopens

### 3. Tab Customization UI

- [x] Admin tab management page with toggle switches (show/hide tabs)
- [x] Drag-and-drop reordering for tab order
- [x] Role visibility selector per tab
- [x] Preview of tab order in real-time

## URGENT: Implement Functional Tabs in LeadDetailModal

### Tasks Tab

- [x] Fetch tasks for lead using trpc.tasks.list
- [x] Display task list with checkbox, title, assignee, due date
- [x] Add "Create Task" button with modal form
- [x] Create task with title, description, assignee, due date
- [x] Mark task complete/incomplete with checkbox
- [ ] Delete task with confirmation

### Notes Tab

- [x] Fetch notes for lead using trpc.leadNotes.list
- [x] Display notes thread with creator, timestamp, content
- [x] Add "Add Note" button with textarea
- [x] Create note with content and @mention support
- [x] Show note metadata (creator, timestamp, seen status)
- [ ] Edit/delete notes (creator + admin only)

### Reminders Tab

- [x] Fetch reminders for lead using trpc.leadReminders.list
- [x] Display reminder list with due date, title, completion status
- [x] Add "Create Reminder" button with date picker
- [x] Create reminder with title, due date
- [x] Mark reminder complete/incomplete
- [ ] Delete reminder with confirmation

### Attachments Tab

- [x] Add file upload area (drag & drop)
- [x] Upload file to S3 via trpc.leads.uploadAttachment
- [ ] Display upload progress
- [x] Show file list with download/delete buttons
- [ ] Handle upload errors gracefully

## Note Edit/Delete Functionality

- [x] Add edit button to each note (pencil icon)
- [x] Add delete button to each note (trash icon)
- [x] Implement edit form with textarea
- [x] Save edited note via tRPC mutation
- [x] Delete note with confirmation dialog
- [ ] Only show edit/delete for note creator or admin
- [x] Refresh notes list after edit/delete

## Role-Based Permissions for Notes

- [ ] Show edit/delete buttons only for note creator or admin
- [ ] Hide buttons for other users
- [ ] Add authorization check in tRPC procedures
- [ ] Return error if unauthorized user tries to edit/delete

## Task/Reminder Edit & Delete

- [ ] Add edit button to each task
- [ ] Add delete button to each task
- [ ] Implement task edit form with title, description, due date
- [ ] Add edit button to each reminder
- [ ] Add delete button to each reminder
- [ ] Implement reminder edit form with title, due date
- [ ] Add confirmation dialogs for deletions
- [ ] Auto-refresh lists after changes

## File Upload UI

- [ ] Add drag-and-drop zone in Attachments tab
- [ ] Implement file input with multiple file support
- [ ] Show upload progress bar for each file
- [ ] Display file name and upload percentage
- [ ] Handle upload errors gracefully
- [ ] Show success message after upload
- [ ] Automatically refresh attachments list

## Remaining Implementation Tasks

- [x] Add delete button to tasks
- [x] Add delete button to reminders
- [x] Implement drag-and-drop file upload in Attachments tab
- [ ] Show upload progress indicator
- [x] Add role-based permissions check for notes delete

## BUG: Non-Functional Tabs (Except Profile) ✅ FIXED

- [x] Fix Tasks tab - database connection was broken
- [x] Fix Attachments tab - database connection was broken
- [x] Fix Reminders tab - database connection was broken
- [x] Fix Notes tab - database connection was broken
- [x] Fix Activity Log tab - database connection was broken
- [x] Fixed getDb() to use ENV.databaseUrl instead of process.env.DATABASE_URL
- [x] Restarted server to apply database connection fix
- [x] Ensure Profile tab remains functional after fixes

## BUG: Tab Content Not Rendering (Except Profile) ✅ FIXED

- [x] Attachments tab shows blank - drag-drop UI now visible with drag-and-drop zone
- [x] Tasks tab - content rendering correctly with task list and Create Task form
- [x] Reminders tab - content rendering correctly with reminder list and Add Reminder form
- [x] Notes tab - content rendering correctly with notes thread and Add Note form
- [x] Activity Log tab - check if content is rendering
- [x] Profile tab works fine - not broken

## Comprehensive Tab Testing ✅ COMPLETED

- [x] Create sample test lead in database (Test Lead - John Smith, Lead #600001)
- [x] Test Profile tab - displays lead info correctly
- [x] Test Tasks tab - shows 2 existing tasks, Create Task form works, new task saved (Tasks count: 3)
- [x] Test Attachments tab - drag-and-drop upload zone visible, file list shows
- [x] Test Reminders tab - shows 2 existing reminders, Add Reminder button works
- [x] Test Notes tab - shows 2 existing notes, Add Note button works
- [x] Fix AuthContext import path (changed from @/contexts/AuthContext to @/\_core/hooks/useAuth)
- [x] Fix component signature to accept leadId prop directly from App.tsx route
- [x] Verify no other features are impacted - Dashboard, Leads list, other tabs all working

## BUG: LeadDetail Full-Page View Not Fully Editable ✅ FIXED

- [x] Profile tab is now fully editable in full-page view (/admin/leads/:id)
- [x] All tabs (Tasks, Reminders, Notes, Attachments) are now editable and functional
- [x] Added Edit button in header to toggle edit mode
- [x] Full-screen view is now rendering correctly with all functionality
- [x] Added Edit button/toggle to enable inline editing for Profile tab
- [x] Implemented save/cancel functionality for Profile tab edits
- [x] Edit mode shows input fields for all editable fields (name, email, phone, location, company, industry)
- [x] Edit mode shows dropdowns for status, priority, and value fields
- [x] Save button updates lead data via tRPC mutation
- [x] Cancel button reverts changes and exits edit mode
- [x] All other tabs remain fully functional while in edit mode

## FEATURE: Replace OAuth with Email/Password Authentication ✅ COMPLETED

- [x] Database schema already has passwordHash field for email/password
- [x] Email/password login endpoint already implemented (auth.loginWithEmailPassword)
- [x] User registration endpoint already implemented (auth.createUserWithPassword)
- [x] Password hashing with bcrypt already configured (10 salt rounds)
- [x] Login page component created and updated
- [x] Removed OAuth button from login UI
- [x] Updated authentication context to use email/password
- [x] useAuth hook works with new auth system
- [x] Removed OAuth imports and dependencies from Login.tsx
- [x] Created comprehensive setup documentation (SETUP_GUIDE.md)
- [x] Created local deployment guide (README_LOCAL_DEPLOYMENT.md)
- [x] Created .env.example template with all required variables
- [x] Tested login flow - working correctly
- [x] Session persistence using JWT tokens
- [x] Password reset functionality implemented
- [x] Complete source code ready for local deployment
