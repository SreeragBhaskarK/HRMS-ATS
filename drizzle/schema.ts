import {
  boolean,
  foreignKey,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  decimal,
  index,
} from "drizzle-orm/mysql-core";

// ─── Users ────────────────────────────────────────────────────────────────────
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  phone: varchar("phone", { length: 32 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", [
    "admin",
    "staff",
    "trainer",
    "customer",
    "manager",
    "team_lead",
    "agent",
  ])
    .default("customer")
    .notNull(),
  managerId: int("managerId").references(() => users.id, {
    onDelete: "set null",
  }),
  teamLeadId: int("teamLeadId").references(() => users.id, {
    onDelete: "set null",
  }),
  department: varchar("department", { length: 128 }),
  inTraining: boolean("inTraining").default(false).notNull(),
  trainingProgram: varchar("trainingProgram", { length: 256 }),
  trainingStartDate: timestamp("trainingStartDate"),
  trainingEndDate: timestamp("trainingEndDate"),
  isActive: boolean("isActive").default(true).notNull(),
  avatarUrl: text("avatarUrl"),
  googleAccessToken: text("googleAccessToken"),
  googleRefreshToken: text("googleRefreshToken"),
  googleCalendarId: varchar("googleCalendarId", { length: 256 }),
  zoomUserId: varchar("zoomUserId", { length: 128 }),
  passwordHash: text("passwordHash"), // bcrypt hash for email/password login
  googleAuthEnabled: boolean("googleAuthEnabled").default(false).notNull(), // true if user can login via Google
  notificationPreference: mysqlEnum("notificationPreference", [
    "right-to-left",
    "left-to-right",
    "bell-only",
  ])
    .default("right-to-left")
    .notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ─── Password Reset Tokens ────────────────────────────────────────────────────
export const passwordResetTokens = mysqlTable("password_reset_tokens", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  token: varchar("token", { length: 256 }).notNull().unique(),
  expiresAt: timestamp("expiresAt").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type PasswordResetToken = typeof passwordResetTokens.$inferSelect;
export type InsertPasswordResetToken = typeof passwordResetTokens.$inferInsert;

// ─── Role Permissions ─────────────────────────────────────────────────────────
export const rolePermissions = mysqlTable("role_permissions", {
  id: int("id").autoincrement().primaryKey(),
  role: mysqlEnum("role", ["staff", "trainer", "customer"]).notNull(),
  module: varchar("module", { length: 64 }).notNull(), // e.g. "leads", "customers", "meetings"
  canView: boolean("canView").default(false).notNull(),
  canCreate: boolean("canCreate").default(false).notNull(),
  canEdit: boolean("canEdit").default(false).notNull(),
  canDelete: boolean("canDelete").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type RolePermission = typeof rolePermissions.$inferSelect;
export type InsertRolePermission = typeof rolePermissions.$inferInsert;

// ─── Lead Stages ──────────────────────────────────────────────────────────────
export const leadStages = mysqlTable("lead_stages", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 128 }).notNull(),
  color: varchar("color", { length: 32 }).default("#6366f1").notNull(),
  position: int("position").default(0).notNull(),
  isDefault: boolean("isDefault").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type LeadStage = typeof leadStages.$inferSelect;
export type InsertLeadStage = typeof leadStages.$inferInsert;

// ─── ATS Candidates ──────────────────────────────────────────────────────────────
export const candidates = mysqlTable(
  "candidates",
  {
    id: int("id").autoincrement().primaryKey(),
    fullName: varchar("fullName", { length: 256 }).notNull(),
    email: varchar("email", { length: 320 }).notNull(),
    phone: varchar("phone", { length: 32 }),
    location: varchar("location", { length: 256 }),

    // Professional Information
    currentTitle: varchar("currentTitle", { length: 256 }),
    currentCompany: varchar("currentCompany", { length: 256 }),
    yearsExperience: int("yearsExperience"),
    skills: json("skills").$type<string[]>(), // Array of skill strings
    expectedSalary: decimal("expectedSalary", { precision: 12, scale: 2 }),
    availability: varchar("availability", { length: 64 }), // e.g. "2 weeks", "Immediate"

    // Education Information
    degree: varchar("degree", { length: 256 }),
    university: varchar("university", { length: 256 }),
    graduationYear: int("graduationYear"),

    // ATS Specific Fields
    status: mysqlEnum("status", [
      "screening",
      "interview",
      "offer",
      "onboarding",
      "converted",
      "rejected",
    ])
      .default("screening")
      .notNull(),
    screeningNotes: text("screeningNotes"),
    resumeUrl: text("resumeUrl"),
    resumeKey: varchar("resumeKey", { length: 512 }), // S3 key for resume file
    source: varchar("source", { length: 128 })
      .default("resume_upload")
      .notNull(), // e.g. "resume_upload", "manual"

    // Conversion Tracking
    convertedToLeadId: int("convertedToLeadId").references(() => leads.id, {
      onDelete: "set null",
    }),
    convertedAt: timestamp("convertedAt"),
    convertedBy: int("convertedBy").references(() => users.id, {
      onDelete: "set null",
    }),

    // Metadata
    internalNotes: text("internalNotes"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [
    index("candidates_email_idx").on(table.email),
    index("candidates_status_idx").on(table.status),
    index("candidates_convertedToLeadId_idx").on(table.convertedToLeadId),
  ]
);

export type Candidate = typeof candidates.$inferSelect;
export type InsertCandidate = typeof candidates.$inferInsert;

// ─── Leads ────────────────────────────────────────────────────────────────────
export const leads = mysqlTable(
  "leads",
  {
    id: int("id").autoincrement().primaryKey(),
    name: varchar("name", { length: 256 }).notNull(),
    email: varchar("email", { length: 320 }),
    phone: varchar("phone", { length: 32 }),
    company: varchar("company", { length: 256 }),
    source: varchar("source", { length: 128 }),
    stageId: int("stageId").references(() => leadStages.id),
    assignedToId: int("assignedToId").references(() => users.id),
    value: decimal("value", { precision: 12, scale: 2 }),
    notes: text("notes"),
    status: mysqlEnum("status", ["open", "won", "lost"])
      .default("open")
      .notNull(),
    priority: mysqlEnum("priority", ["low", "medium", "high"])
      .default("medium")
      .notNull(),
    expectedCloseDate: timestamp("expectedCloseDate"),
    resumeUrl: text("resumeUrl"), // S3 URL to the resume file
    resumeKey: varchar("resumeKey", { length: 512 }), // S3 file key for reference
    resumeUploadedAt: timestamp("resumeUploadedAt"), // When the resume was uploaded
    // Workflow integration
    categoryId: int("categoryId")
      .references(() => categories.id)
      .default(1), // Default to Pipeline
    statusId: int("statusId").references(() => statuses.id), // Specific status within category
    backoutReasonId: int("backoutReasonId").references(() => backoutReasons.id), // Only set if categoryId = 3 (Backout)
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [
    index("leads_stageId_idx").on(table.stageId),
    index("leads_assignedToId_idx").on(table.assignedToId),
    index("leads_categoryId_idx").on(table.categoryId),
    index("leads_statusId_idx").on(table.statusId),
    index("leads_backoutReasonId_idx").on(table.backoutReasonId),
  ]
);

export type Lead = typeof leads.$inferSelect;
export type InsertLead = typeof leads.$inferInsert;

// ─── Lead Assignees (Multi-assign support) ────────────────────────────────────
export const leadAssignees = mysqlTable(
  "lead_assignees",
  {
    id: int("id").autoincrement().primaryKey(),
    leadId: int("leadId")
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    userId: int("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    assignedAt: timestamp("assignedAt").defaultNow().notNull(),
    assignedBy: int("assignedBy").references(() => users.id),
  },
  table => [
    index("la_leadId_idx").on(table.leadId),
    index("la_userId_idx").on(table.userId),
  ]
);

export type LeadAssignee = typeof leadAssignees.$inferSelect;
export type InsertLeadAssignee = typeof leadAssignees.$inferInsert;

// ─── Customers ────────────────────────────────────────────────────────────────
export const customers = mysqlTable(
  "customers",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").references(() => users.id),
    name: varchar("name", { length: 256 }).notNull(),
    email: varchar("email", { length: 320 }),
    phone: varchar("phone", { length: 32 }),
    company: varchar("company", { length: 256 }),
    address: text("address"),
    assignedTrainerId: int("assignedTrainerId").references(() => users.id),
    assignedStaffId: int("assignedStaffId").references(() => users.id),
    totalRevenue: decimal("totalRevenue", { precision: 12, scale: 2 }).default(
      "0"
    ),
    stripeCustomerId: varchar("stripeCustomerId", { length: 128 }),
    notes: text("notes"),
    isActive: boolean("isActive").default(true).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [
    index("customers_userId_idx").on(table.userId),
    index("customers_assignedTrainerId_idx").on(table.assignedTrainerId),
  ]
);

export type Customer = typeof customers.$inferSelect;
export type InsertCustomer = typeof customers.$inferInsert;

// ─── Tasks ────────────────────────────────────────────────────────────────────
export const tasks = mysqlTable("tasks", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 256 }).notNull(),
  description: text("description"),
  assignedToId: int("assignedToId").references(() => users.id),
  relatedLeadId: int("relatedLeadId").references(() => leads.id),
  relatedCustomerId: int("relatedCustomerId").references(() => customers.id),
  status: mysqlEnum("status", [
    "pending",
    "in_progress",
    "completed",
    "cancelled",
  ])
    .default("pending")
    .notNull(),
  priority: mysqlEnum("priority", ["low", "medium", "high"])
    .default("medium")
    .notNull(),
  dueDate: timestamp("dueDate"),
  completedAt: timestamp("completedAt"),
  createdById: int("createdById").references(() => users.id),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Task = typeof tasks.$inferSelect;
export type InsertTask = typeof tasks.$inferInsert;

// ─── Meetings ─────────────────────────────────────────────────────────────────
export const meetings = mysqlTable("meetings", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 256 }).notNull(),
  description: text("description"),
  organizerId: int("organizerId").references(() => users.id),
  relatedLeadId: int("relatedLeadId").references(() => leads.id),
  relatedCustomerId: int("relatedCustomerId").references(() => customers.id),
  startTime: timestamp("startTime").notNull(),
  endTime: timestamp("endTime").notNull(),
  status: mysqlEnum("status", [
    "scheduled",
    "in_progress",
    "completed",
    "cancelled",
  ])
    .default("scheduled")
    .notNull(),
  meetingType: mysqlEnum("meetingType", [
    "zoom",
    "google_meet",
    "in_person",
    "phone",
  ])
    .default("zoom")
    .notNull(),
  zoomMeetingId: varchar("zoomMeetingId", { length: 128 }),
  zoomJoinUrl: text("zoomJoinUrl"),
  zoomStartUrl: text("zoomStartUrl"),
  zoomPasscode: varchar("zoomPasscode", { length: 64 }),
  zoomAutoRecording: mysqlEnum("zoomAutoRecording", ["none", "local", "cloud"])
    .default("none")
    .notNull(),
  zoomRecordingUrl: text("zoomRecordingUrl"),
  zoomRecordingStatus: mysqlEnum("zoomRecordingStatus", [
    "not_recorded",
    "recording",
    "completed",
    "processing",
    "failed",
  ])
    .default("not_recorded")
    .notNull(),
  googleEventId: varchar("googleEventId", { length: 256 }),
  calendarSynced: boolean("calendarSynced").default(false).notNull(),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Meeting = typeof meetings.$inferSelect;
export type InsertMeeting = typeof meetings.$inferInsert;

// ─── Meeting Attendees ────────────────────────────────────────────────────────
export const meetingAttendees = mysqlTable("meeting_attendees", {
  id: int("id").autoincrement().primaryKey(),
  meetingId: int("meetingId")
    .references(() => meetings.id)
    .notNull(),
  userId: int("userId")
    .references(() => users.id)
    .notNull(),
  status: mysqlEnum("status", ["invited", "accepted", "declined", "tentative"])
    .default("invited")
    .notNull(),
});

export type MeetingAttendee = typeof meetingAttendees.$inferSelect;

// ─── Training Sessions ────────────────────────────────────────────────────────
export const trainingSessions = mysqlTable("training_sessions", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 256 }).notNull(),
  description: text("description"),
  trainerId: int("trainerId").references(() => users.id),
  customerId: int("customerId").references(() => customers.id),
  meetingId: int("meetingId").references(() => meetings.id),
  scheduledAt: timestamp("scheduledAt").notNull(),
  duration: int("duration").default(60), // minutes
  status: mysqlEnum("status", ["scheduled", "completed", "cancelled"])
    .default("scheduled")
    .notNull(),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type TrainingSession = typeof trainingSessions.$inferSelect;
export type InsertTrainingSession = typeof trainingSessions.$inferInsert;

// ─── Invoices ─────────────────────────────────────────────────────────────────
export const invoices = mysqlTable(
  "invoices",
  {
    id: int("id").autoincrement().primaryKey(),
    invoiceNumber: varchar("invoiceNumber", { length: 64 }).notNull().unique(),
    customerId: int("customerId")
      .references(() => customers.id)
      .notNull(),
    amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
    tax: decimal("tax", { precision: 12, scale: 2 }).default("0"),
    total: decimal("total", { precision: 12, scale: 2 }).notNull(),
    status: mysqlEnum("status", [
      "draft",
      "sent",
      "paid",
      "overdue",
      "cancelled",
    ])
      .default("draft")
      .notNull(),
    dueDate: timestamp("dueDate"),
    paidAt: timestamp("paidAt"),
    description: text("description"),
    lineItems: json("lineItems"), // Array of {description, qty, unitPrice, total}
    notes: text("notes"),
    createdById: int("createdById").references(() => users.id),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("invoices_customerId_idx").on(table.customerId)]
);

export type Invoice = typeof invoices.$inferSelect;
export type InsertInvoice = typeof invoices.$inferInsert;

// ─── Payments ─────────────────────────────────────────────────────────────────
export const payments = mysqlTable(
  "payments",
  {
    id: int("id").autoincrement().primaryKey(),
    invoiceId: int("invoiceId")
      .references(() => invoices.id)
      .notNull(),
    customerId: int("customerId")
      .references(() => customers.id)
      .notNull(),
    amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
    method: mysqlEnum("method", [
      "card",
      "ach",
      "bank_transfer",
      "cash",
      "other",
    ]).notNull(),
    status: mysqlEnum("status", [
      "pending",
      "processing",
      "completed",
      "failed",
      "refunded",
    ])
      .default("pending")
      .notNull(),
    stripePaymentIntentId: varchar("stripePaymentIntentId", { length: 256 }),
    stripePaymentMethodId: varchar("stripePaymentMethodId", { length: 256 }),
    transactionId: varchar("transactionId", { length: 256 }),
    notes: text("notes"),
    paidAt: timestamp("paidAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [
    index("payments_invoiceId_idx").on(table.invoiceId),
    index("payments_customerId_idx").on(table.customerId),
  ]
);

export type Payment = typeof payments.$inferSelect;
export type InsertPayment = typeof payments.$inferInsert;

// ─── Activity Logs ────────────────────────────────────────────────────────────
export const activityLogs = mysqlTable(
  "activity_logs",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").references(() => users.id),
    action: varchar("action", { length: 128 }).notNull(), // e.g. "created_lead", "updated_customer"
    entityType: varchar("entityType", { length: 64 }), // e.g. "lead", "customer"
    entityId: int("entityId"),
    description: text("description"),
    metadata: json("metadata"),
    ipAddress: varchar("ipAddress", { length: 64 }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [
    index("activity_logs_userId_idx").on(table.userId),
    index("activity_logs_entityType_idx").on(table.entityType),
  ]
);

export type ActivityLog = typeof activityLogs.$inferSelect;
export type InsertActivityLog = typeof activityLogs.$inferInsert;

// ─── Notifications ────────────────────────────────────────────────────────────
export const notifications = mysqlTable(
  "notifications",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId")
      .references(() => users.id)
      .notNull(),
    title: varchar("title", { length: 256 }).notNull(),
    message: text("message").notNull(),
    type: mysqlEnum("type", ["info", "success", "warning", "error"])
      .default("info")
      .notNull(),
    isRead: boolean("isRead").default(false).notNull(),
    relatedEntityType: varchar("relatedEntityType", { length: 64 }),
    relatedEntityId: int("relatedEntityId"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("notifications_userId_idx").on(table.userId)]
);

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;

// ─── Call Logs (Zoom Phone) ───────────────────────────────────────────────────
export const callLogs = mysqlTable("call_logs", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").references(() => users.id),
  customerId: int("customerId").references(() => customers.id),
  leadId: int("leadId").references(() => leads.id),
  direction: mysqlEnum("direction", ["inbound", "outbound"]).notNull(),
  status: mysqlEnum("status", ["completed", "missed", "voicemail", "failed"])
    .default("completed")
    .notNull(),
  duration: int("duration").default(0), // seconds
  phoneNumber: varchar("phoneNumber", { length: 32 }),
  zoomCallId: varchar("zoomCallId", { length: 128 }),
  recordingUrl: text("recordingUrl"),
  notes: text("notes"),
  calledAt: timestamp("calledAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type CallLog = typeof callLogs.$inferSelect;
export type InsertCallLog = typeof callLogs.$inferInsert;

// ─── Calendar Events ──────────────────────────────────────────────────────────
export const calendarEvents = mysqlTable(
  "calendar_events",
  {
    id: int("id").autoincrement().primaryKey(),
    createdBy: int("createdBy")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 255 }).notNull(),
    description: text("description"),
    startTime: timestamp("startTime").notNull(),
    endTime: timestamp("endTime").notNull(),
    location: varchar("location", { length: 255 }),
    attendees: text("attendees"), // JSON array of user IDs or emails
    visibility: mysqlEnum("visibility", ["public", "private", "shared"])
      .default("private")
      .notNull(),
    googleEventId: varchar("googleEventId", { length: 256 }),
    googleCalendarId: varchar("googleCalendarId", { length: 256 }),
    isSyncedFromGoogle: boolean("isSyncedFromGoogle").default(false).notNull(),
    isRecurring: boolean("isRecurring").default(false).notNull(),
    recurrenceRule: text("recurrenceRule"),
    color: varchar("color", { length: 32 }).default("blue"),
    meetingId: int("meetingId").references(() => meetings.id),
    syncStatus: mysqlEnum("syncStatus", ["synced", "pending", "failed"])
      .default("pending")
      .notNull(),
    lastSyncedAt: timestamp("lastSyncedAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [
    index("calendar_events_createdBy_idx").on(table.createdBy),
    index("calendar_events_startTime_idx").on(table.startTime),
    index("calendar_events_visibility_idx").on(table.visibility),
    index("calendar_events_googleEventId_idx").on(table.googleEventId),
  ]
);

export type CalendarEvent = typeof calendarEvents.$inferSelect;
export type InsertCalendarEvent = typeof calendarEvents.$inferInsert;

// ─── Lead Field Definitions (Dynamic Custom Fields) ───────────────────────────
export const leadFieldDefinitions = mysqlTable("lead_field_definitions", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 64 }).notNull().unique(),
  label: varchar("label", { length: 128 }).notNull(),
  fieldType: mysqlEnum("fieldType", [
    "text",
    "number",
    "date",
    "dropdown",
    "file",
    "textarea",
  ]).notNull(),
  options: json("options"),
  isRequired: boolean("isRequired").default(false).notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  sortOrder: int("sortOrder").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type LeadFieldDefinition = typeof leadFieldDefinitions.$inferSelect;
export type InsertLeadFieldDefinition =
  typeof leadFieldDefinitions.$inferInsert;

// ─── Lead Field Values ────────────────────────────────────────────────────────
export const leadFieldValues = mysqlTable(
  "lead_field_values",
  {
    id: int("id").autoincrement().primaryKey(),
    leadId: int("leadId")
      .references(() => leads.id, { onDelete: "cascade" })
      .notNull(),
    fieldDefinitionId: int("fieldDefinitionId")
      .references(() => leadFieldDefinitions.id, { onDelete: "cascade" })
      .notNull(),
    value: text("value"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [
    index("lead_field_values_leadId_idx").on(table.leadId),
    index("lead_field_values_fieldDef_idx").on(table.fieldDefinitionId),
  ]
);
export type LeadFieldValue = typeof leadFieldValues.$inferSelect;
export type InsertLeadFieldValue = typeof leadFieldValues.$inferInsert;

// ─── Lead Assignments (Many-to-Many) ─────────────────────────────────────────
export const leadAssignments = mysqlTable(
  "lead_assignments",
  {
    id: int("id").autoincrement().primaryKey(),
    leadId: int("leadId")
      .references(() => leads.id, { onDelete: "cascade" })
      .notNull(),
    userId: int("userId")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    assignmentRole: mysqlEnum("assignmentRole", [
      "recruiter",
      "trainer",
      "marketing",
      "other",
    ])
      .default("other")
      .notNull(),
    assignedAt: timestamp("assignedAt").defaultNow().notNull(),
  },
  table => [
    index("lead_assignments_leadId_idx").on(table.leadId),
    index("lead_assignments_userId_idx").on(table.userId),
  ]
);
export type LeadAssignment = typeof leadAssignments.$inferSelect;
export type InsertLeadAssignment = typeof leadAssignments.$inferInsert;

// ─── Lead Tab Definitions ─────────────────────────────────────────────────────
export const leadTabDefinitions = mysqlTable("lead_tab_definitions", {
  id: int("id").autoincrement().primaryKey(),
  label: varchar("label", { length: 64 }).notNull(),
  icon: varchar("icon", { length: 32 }).default("file").notNull(),
  sortOrder: int("sortOrder").default(0).notNull(),
  isDefault: boolean("isDefault").default(false).notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  visibleToRoles: json("visibleToRoles")
    .$type<string[]>()
    .default(["admin", "staff", "trainer", "customer"])
    .notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type LeadTabDefinition = typeof leadTabDefinitions.$inferSelect;
export type InsertLeadTabDefinition = typeof leadTabDefinitions.$inferInsert;

// ─── Lead Notes ───────────────────────────────────────────────────────────────
export const leadNotes = mysqlTable(
  "lead_notes",
  {
    id: int("id").autoincrement().primaryKey(),
    leadId: int("leadId")
      .references(() => leads.id, { onDelete: "cascade" })
      .notNull(),
    authorId: int("authorId")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    content: text("content").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [
    index("lead_notes_leadId_idx").on(table.leadId),
    index("lead_notes_authorId_idx").on(table.authorId),
  ]
);
export type LeadNote = typeof leadNotes.$inferSelect;
export type InsertLeadNote = typeof leadNotes.$inferInsert;

// ─── Note Mentions ────────────────────────────────────────────────────────────
export const noteMentions = mysqlTable(
  "note_mentions",
  {
    id: int("id").autoincrement().primaryKey(),
    noteId: int("noteId")
      .references(() => leadNotes.id, { onDelete: "cascade" })
      .notNull(),
    userId: int("userId")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    notifiedAt: timestamp("notifiedAt").defaultNow().notNull(),
  },
  table => [
    index("note_mentions_noteId_idx").on(table.noteId),
    index("note_mentions_userId_idx").on(table.userId),
  ]
);
export type NoteMention = typeof noteMentions.$inferSelect;
export type InsertNoteMention = typeof noteMentions.$inferInsert;

// ─── Note Read Status ─────────────────────────────────────────────────────────
export const noteReadStatus = mysqlTable(
  "note_read_status",
  {
    id: int("id").autoincrement().primaryKey(),
    noteId: int("noteId")
      .references(() => leadNotes.id, { onDelete: "cascade" })
      .notNull(),
    userId: int("userId")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    deliveredAt: timestamp("deliveredAt").defaultNow().notNull(),
    seenAt: timestamp("seenAt"),
  },
  table => [
    index("note_read_status_noteId_idx").on(table.noteId),
    index("note_read_status_userId_idx").on(table.userId),
  ]
);
export type NoteReadStatus = typeof noteReadStatus.$inferSelect;
export type InsertNoteReadStatus = typeof noteReadStatus.$inferInsert;

// ─── Lead Attachments ─────────────────────────────────────────────────────────
export const leadAttachments = mysqlTable(
  "lead_attachments",
  {
    id: int("id").autoincrement().primaryKey(),
    leadId: int("leadId")
      .references(() => leads.id, { onDelete: "cascade" })
      .notNull(),
    uploaderId: int("uploaderId")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    filename: varchar("filename", { length: 255 }).notNull(),
    fileUrl: text("fileUrl").notNull(),
    fileKey: varchar("fileKey", { length: 512 }).notNull(),
    mimeType: varchar("mimeType", { length: 128 })
      .default("application/octet-stream")
      .notNull(),
    fileSize: int("fileSize").default(0).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("lead_attachments_leadId_idx").on(table.leadId)]
);
export type LeadAttachment = typeof leadAttachments.$inferSelect;
export type InsertLeadAttachment = typeof leadAttachments.$inferInsert;

// ─── Lead Reminders ───────────────────────────────────────────────────────────
export const leadReminders = mysqlTable(
  "lead_reminders",
  {
    id: int("id").autoincrement().primaryKey(),
    leadId: int("leadId")
      .references(() => leads.id, { onDelete: "cascade" })
      .notNull(),
    createdBy: int("createdBy")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    title: varchar("title", { length: 255 }).notNull(),
    description: text("description"),
    dueAt: timestamp("dueAt").notNull(),
    isCompleted: boolean("isCompleted").default(false).notNull(),
    notified: boolean("notified").default(false).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [
    index("lead_reminders_leadId_idx").on(table.leadId),
    index("lead_reminders_dueAt_idx").on(table.dueAt),
  ]
);
export type LeadReminder = typeof leadReminders.$inferSelect;
export type InsertLeadReminder = typeof leadReminders.$inferInsert;

// ─── Subscriptions ────────────────────────────────────────────────────────────
export const subscriptions = mysqlTable(
  "subscriptions",
  {
    id: int("id").autoincrement().primaryKey(),
    customerId: int("customerId")
      .references(() => customers.id, { onDelete: "cascade" })
      .notNull(),
    userId: int("userId").references(() => users.id, { onDelete: "set null" }),
    title: varchar("title", { length: 255 }).notNull(),
    totalAmount: int("totalAmount").default(0).notNull(), // in cents
    monthlyAmount: int("monthlyAmount").default(0).notNull(), // in cents
    paidAmount: int("paidAmount").default(0).notNull(), // in cents
    remainingBalance: int("remainingBalance").default(0).notNull(), // in cents
    durationMonths: int("durationMonths").default(12).notNull(),
    stripeSubscriptionId: varchar("stripeSubscriptionId", { length: 255 }),
    stripeCustomerId: varchar("stripeCustomerId", { length: 255 }),
    status: mysqlEnum("status", ["active", "paused", "cancelled", "completed"])
      .default("active")
      .notNull(),
    startDate: timestamp("startDate").notNull(),
    nextDueDate: timestamp("nextDueDate"),
    notes: text("notes"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [
    index("subscriptions_customerId_idx").on(table.customerId),
    index("subscriptions_status_idx").on(table.status),
  ]
);
export type Subscription = typeof subscriptions.$inferSelect;
export type InsertSubscription = typeof subscriptions.$inferInsert;

// ─── Subscription Invoices ────────────────────────────────────────────────────
export const subscriptionInvoices = mysqlTable(
  "subscription_invoices",
  {
    id: int("id").autoincrement().primaryKey(),
    subscriptionId: int("subscriptionId")
      .references(() => subscriptions.id, { onDelete: "cascade" })
      .notNull(),
    customerId: int("customerId")
      .references(() => customers.id, { onDelete: "cascade" })
      .notNull(),
    amount: int("amount").default(0).notNull(), // in cents
    type: mysqlEnum("type", ["monthly", "extra", "manual"])
      .default("monthly")
      .notNull(),
    status: mysqlEnum("status", ["pending", "paid", "overdue", "cancelled"])
      .default("pending")
      .notNull(),
    stripeInvoiceId: varchar("stripeInvoiceId", { length: 255 }),
    stripePaymentIntentId: varchar("stripePaymentIntentId", { length: 255 }),
    dueDate: timestamp("dueDate").notNull(),
    paidAt: timestamp("paidAt"),
    description: text("description"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [
    index("sub_invoices_subscriptionId_idx").on(table.subscriptionId),
    index("sub_invoices_customerId_idx").on(table.customerId),
    index("sub_invoices_status_idx").on(table.status),
    index("sub_invoices_dueDate_idx").on(table.dueDate),
  ]
);
export type SubscriptionInvoice = typeof subscriptionInvoices.$inferSelect;
export type InsertSubscriptionInvoice =
  typeof subscriptionInvoices.$inferInsert;

// ─── Profile Layout Sections ──────────────────────────────────────────────────
// Each section appears as a column/panel on the Lead Detail Profile tab.
// System sections (isSystem=true) can be renamed/reordered but cannot be deleted.
export const profileSections = mysqlTable("profile_sections", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 64 }).notNull(),
  sortOrder: int("sortOrder").default(0).notNull(),
  isSystem: boolean("isSystem").default(false).notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  visibleToRoles: json("visibleToRoles")
    .$type<string[]>()
    .default(["admin", "staff", "trainer", "customer"])
    .notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type ProfileSection = typeof profileSections.$inferSelect;
export type InsertProfileSection = typeof profileSections.$inferInsert;

// ─── Profile Section Fields ───────────────────────────────────────────────────
// Maps a field (system field by fieldKey, or custom field by customFieldId) to a section.
// fieldKey references built-in lead columns (name, email, phone, etc.)
// customFieldId references leadFieldDefinitions.id for custom fields
export const profileSectionFields = mysqlTable(
  "profile_section_fields",
  {
    id: int("id").autoincrement().primaryKey(),
    sectionId: int("sectionId").notNull(),
    fieldKey: varchar("fieldKey", { length: 64 }), // null if custom field
    customFieldId: int("customFieldId"),
    label: varchar("label", { length: 128 }).notNull(),
    sortOrder: int("sortOrder").default(0).notNull(),
    isRequired: boolean("isRequired").default(false).notNull(),
    isVisible: boolean("isVisible").default(true).notNull(),
    isLocked: boolean("isLocked").default(false).notNull(), // locked system fields (name, email) cannot be deleted
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [
    index("psf_sectionId_idx").on(table.sectionId),
    index("psf_customFieldId_idx").on(table.customFieldId),
    foreignKey({
      name: "psf_sectionId_ps_id_fk",
      columns: [table.sectionId],
      foreignColumns: [profileSections.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "psf_customFieldId_lfd_id_fk",
      columns: [table.customFieldId],
      foreignColumns: [leadFieldDefinitions.id],
    }).onDelete("cascade"),
  ]
);
export type ProfileSectionField = typeof profileSectionFields.$inferSelect;
export type InsertProfileSectionField =
  typeof profileSectionFields.$inferInsert;

// ─── Contracts ────────────────────────────────────────────────────────────────
export const contracts = mysqlTable(
  "contracts",
  {
    id: int("id").autoincrement().primaryKey(),
    leadId: int("leadId")
      .references(() => leads.id, { onDelete: "cascade" })
      .notNull(),
    title: varchar("title", { length: 256 }).notNull(),
    content: text("content").notNull(), // HTML/markdown body
    status: mysqlEnum("status", [
      "draft",
      "sent",
      "viewed",
      "signed",
      "cancelled",
    ])
      .default("draft")
      .notNull(),
    // Signing token (public, time-limited)
    signingToken: varchar("signingToken", { length: 128 }).unique(),
    tokenExpiresAt: timestamp("tokenExpiresAt"),
    // Sent event
    sentAt: timestamp("sentAt"),
    sentBy: int("sentBy").references(() => users.id),
    sentIp: varchar("sentIp", { length: 64 }),
    // Viewed event
    viewedAt: timestamp("viewedAt"),
    viewedIp: varchar("viewedIp", { length: 64 }),
    viewedUserAgent: text("viewedUserAgent"),
    viewedLocation: varchar("viewedLocation", { length: 256 }),
    // Signed event
    signedAt: timestamp("signedAt"),
    signedIp: varchar("signedIp", { length: 64 }),
    signedUserAgent: text("signedUserAgent"),
    signedLocation: varchar("signedLocation", { length: 256 }),
    signatureData: text("signatureData"), // base64 signature image
    // Certificate
    certificateUrl: text("certificateUrl"), // S3 URL of signed PDF
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [
    index("contracts_leadId_idx").on(table.leadId),
    index("contracts_token_idx").on(table.signingToken),
  ]
);
export type Contract = typeof contracts.$inferSelect;
export type InsertContract = typeof contracts.$inferInsert;

// ─── Contract Audit Logs ──────────────────────────────────────────────────────
export const contractAuditLogs = mysqlTable(
  "contract_audit_logs",
  {
    id: int("id").autoincrement().primaryKey(),
    contractId: int("contractId")
      .references(() => contracts.id, { onDelete: "cascade" })
      .notNull(),
    event: mysqlEnum("event", [
      "created",
      "sent",
      "viewed",
      "signed",
      "cancelled",
    ]).notNull(),
    userId: int("userId").references(() => users.id), // null for anonymous (customer viewing)
    ipAddress: varchar("ipAddress", { length: 64 }).notNull(),
    userAgent: text("userAgent"),
    country: varchar("country", { length: 128 }),
    city: varchar("city", { length: 128 }),
    location: varchar("location", { length: 256 }), // "City, Country"
    timestamp: timestamp("timestamp").defaultNow().notNull(),
  },
  table => [index("cal_contractId_idx").on(table.contractId)]
);
export type ContractAuditLog = typeof contractAuditLogs.$inferSelect;
export type InsertContractAuditLog = typeof contractAuditLogs.$inferInsert;

// ─── Contract Templates ───────────────────────────────────────────────────────
export const contractTemplates = mysqlTable(
  "contract_templates",
  {
    id: int("id").autoincrement().primaryKey(),
    title: varchar("title", { length: 255 }).notNull(),
    description: text("description"),
    content: text("content").notNull(), // HTML from rich text editor
    usageCount: int("usageCount").default(0).notNull(),
    createdBy: int("createdBy").references(() => users.id),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("ct_createdBy_idx").on(table.createdBy)]
);
export type ContractTemplate = typeof contractTemplates.$inferSelect;
export type InsertContractTemplate = typeof contractTemplates.$inferInsert;

// ─── Email Templates ──────────────────────────────────────────────────────────
export const emailTemplates = mysqlTable(
  "email_templates",
  {
    id: int("id").autoincrement().primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    subject: varchar("subject", { length: 500 }).notNull(),
    content: text("content").notNull(),
    // visibility: private | role | global
    visibility: varchar("visibility", { length: 20 })
      .default("private")
      .notNull(),
    // JSON array of roles: ["admin","staff","trainer"]
    visibleToRoles: text("visibleToRoles").default("[]").notNull(),
    isLocked: boolean("isLocked").default(false).notNull(),
    usageCount: int("usageCount").default(0).notNull(),
    createdBy: int("createdBy").references(() => users.id),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [
    index("et_createdBy_idx").on(table.createdBy),
    index("et_visibility_idx").on(table.visibility),
  ]
);
export type EmailTemplate = typeof emailTemplates.$inferSelect;
export type InsertEmailTemplate = typeof emailTemplates.$inferInsert;

// Email template attachments (default files attached to a template)
export const emailTemplateAttachments = mysqlTable(
  "email_template_attachments",
  {
    id: int("id").autoincrement().primaryKey(),
    templateId: int("templateId")
      .notNull()
      .references(() => emailTemplates.id, { onDelete: "cascade" }),
    filename: varchar("filename", { length: 500 }).notNull(),
    fileUrl: text("fileUrl").notNull(),
    fileKey: varchar("fileKey", { length: 500 }).notNull(),
    mimeType: varchar("mimeType", { length: 100 }).notNull(),
    size: int("size").notNull(),
    uploadedBy: int("uploadedBy").references(() => users.id),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("eta_templateId_idx").on(table.templateId)]
);
export type EmailTemplateAttachment =
  typeof emailTemplateAttachments.$inferSelect;
export type InsertEmailTemplateAttachment =
  typeof emailTemplateAttachments.$inferInsert;

// ─── Custom Roles ─────────────────────────────────────────────────────────────
// Admin-defined roles (Recruiter, Trainer, Marketing, Team Lead, Manager, etc.)
// These are separate from the system enum role (admin/staff/trainer/customer)
export const customRoles = mysqlTable(
  "custom_roles",
  {
    id: int("id").autoincrement().primaryKey(),
    name: varchar("name", { length: 128 }).notNull(),
    slug: varchar("slug", { length: 128 }).notNull().unique(),
    description: text("description"),
    // JSON: { leads: {view,create,edit,delete}, contracts: {...}, ... }
    moduleAccess: text("moduleAccess").default("{}").notNull(),
    // Data visibility scope: own | team | global
    dataScope: varchar("dataScope", { length: 16 }).default("own").notNull(),
    isSystem: boolean("isSystem").default(false).notNull(), // system roles can't be deleted
    createdBy: int("createdBy").references(() => users.id),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("cr_slug_idx").on(table.slug)]
);
export type CustomRole = typeof customRoles.$inferSelect;
export type InsertCustomRole = typeof customRoles.$inferInsert;

// Maps users to custom roles (a user can have one custom role)
export const userCustomRoles = mysqlTable(
  "user_custom_roles",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    customRoleId: int("customRoleId")
      .notNull()
      .references(() => customRoles.id, { onDelete: "cascade" }),
    assignedBy: int("assignedBy").references(() => users.id),
    assignedAt: timestamp("assignedAt").defaultNow().notNull(),
  },
  table => [
    index("ucr_userId_idx").on(table.userId),
    index("ucr_customRoleId_idx").on(table.customRoleId),
  ]
);
export type UserCustomRole = typeof userCustomRoles.$inferSelect;
export type InsertUserCustomRole = typeof userCustomRoles.$inferInsert;

// ─── Teams ────────────────────────────────────────────────────────────────────
export const teams = mysqlTable("teams", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 128 }).notNull(),
  description: text("description"),
  createdBy: int("createdBy").references(() => users.id),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type Team = typeof teams.$inferSelect;
export type InsertTeam = typeof teams.$inferInsert;

// Team memberships — a user can belong to multiple teams
// Supports hierarchical structure: Manager > Team Lead > Agent
export const teamMembers = mysqlTable(
  "team_members",
  {
    id: int("id").autoincrement().primaryKey(),
    teamId: int("teamId")
      .notNull()
      .references(() => teams.id, { onDelete: "cascade" }),
    userId: int("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // member | lead  (lead = Team Lead for this team)
    memberRole: varchar("memberRole", { length: 16 })
      .default("member")
      .notNull(),
    // Hierarchical role: manager, team_lead, or agent
    hierarchicalRole: mysqlEnum("hierarchicalRole", [
      "manager",
      "team_lead",
      "agent",
    ]),
    // Manager ID for reporting line
    managerId: int("managerId").references(() => users.id, {
      onDelete: "set null",
    }),
    joinedAt: timestamp("joinedAt").defaultNow().notNull(),
  },
  table => [
    index("tm_teamId_idx").on(table.teamId),
    index("tm_userId_idx").on(table.userId),
    index("tm_managerId_idx").on(table.managerId),
  ]
);
export type TeamMember = typeof teamMembers.$inferSelect;
export type InsertTeamMember = typeof teamMembers.$inferInsert;

// ─── ATS Candidates ──────────────────────────────────────────────────────────
// Separate from leads - candidates are sourced through ATS and can be converted to leads
export const atsCandidates = mysqlTable(
  "ats_candidates",
  {
    id: int("id").autoincrement().primaryKey(),
    fullName: varchar("fullName", { length: 256 }).notNull(),
    email: varchar("email", { length: 320 }),
    phone: varchar("phone", { length: 32 }),
    currentTitle: varchar("currentTitle", { length: 256 }),
    currentCompany: varchar("currentCompany", { length: 256 }),
    location: varchar("location", { length: 256 }),
    yearsOfExperience: int("yearsOfExperience"),
    skills: text("skills"), // JSON array of skills
    education: text("education"), // JSON array of education entries
    expectedSalary: varchar("expectedSalary", { length: 128 }),
    availability: timestamp("availability"),
    noticePeriod: varchar("noticePeriod", { length: 128 }),
    resumeUrl: text("resumeUrl"),
    resumeKey: varchar("resumeKey", { length: 512 }),
    status: mysqlEnum("status", [
      "new",
      "screening",
      "interview",
      "offer",
      "onboarded",
      "rejected",
      "hired",
    ])
      .default("new")
      .notNull(),
    source: varchar("source", { length: 128 })
      .default("resume_upload")
      .notNull(),
    internalNotes: text("internalNotes"),
    convertedToLeadId: int("convertedToLeadId").references(() => leads.id, {
      onDelete: "set null",
    }),
    convertedAt: timestamp("convertedAt"),
    convertedBy: int("convertedBy").references(() => users.id),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [
    index("ats_candidates_email_idx").on(table.email),
    index("ats_candidates_status_idx").on(table.status),
    index("ats_candidates_convertedToLeadId_idx").on(table.convertedToLeadId),
  ]
);

export type AtsCandidate = typeof atsCandidates.$inferSelect;
export type InsertAtsCandidate = typeof atsCandidates.$inferInsert;

// ─── ATS Candidate Notes ──────────────────────────────────────────────────────
export const atsCandidateNotes = mysqlTable(
  "ats_candidate_notes",
  {
    id: int("id").autoincrement().primaryKey(),
    candidateId: int("candidateId")
      .references(() => atsCandidates.id, { onDelete: "cascade" })
      .notNull(),
    authorId: int("authorId")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    content: text("content").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [
    index("ats_candidate_notes_candidateId_idx").on(table.candidateId),
    index("ats_candidate_notes_authorId_idx").on(table.authorId),
  ]
);

export type AtsCandidateNote = typeof atsCandidateNotes.$inferSelect;
export type InsertAtsCandidateNote = typeof atsCandidateNotes.$inferInsert;

// ─── ATS Candidate Attachments ────────────────────────────────────────────────
export const atsCandidateAttachments = mysqlTable(
  "ats_candidate_attachments",
  {
    id: int("id").autoincrement().primaryKey(),
    candidateId: int("candidateId")
      .references(() => atsCandidates.id, { onDelete: "cascade" })
      .notNull(),
    uploaderId: int("uploaderId")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    filename: varchar("filename", { length: 255 }).notNull(),
    fileUrl: text("fileUrl").notNull(),
    fileKey: varchar("fileKey", { length: 512 }).notNull(),
    mimeType: varchar("mimeType", { length: 128 })
      .default("application/octet-stream")
      .notNull(),
    fileSize: int("fileSize").default(0).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [
    index("ats_candidate_attachments_candidateId_idx").on(table.candidateId),
  ]
);

export type AtsCandidateAttachment =
  typeof atsCandidateAttachments.$inferSelect;
export type InsertAtsCandidateAttachment =
  typeof atsCandidateAttachments.$inferInsert;

// ─── Impersonation Logs ───────────────────────────────────────────────────────
export const impersonationLogs = mysqlTable(
  "impersonation_logs",
  {
    id: int("id").autoincrement().primaryKey(),
    adminId: int("adminId")
      .notNull()
      .references(() => users.id),
    // Either targetUserId OR targetRole is set (not both)
    targetUserId: int("targetUserId").references(() => users.id),
    targetRole: varchar("targetRole", { length: 128 }), // custom role slug or system role
    startedAt: timestamp("startedAt").defaultNow().notNull(),
    endedAt: timestamp("endedAt"),
    ipAddress: varchar("ipAddress", { length: 64 }),
  },
  table => [
    index("il_adminId_idx").on(table.adminId),
    index("il_startedAt_idx").on(table.startedAt),
  ]
);
export type ImpersonationLog = typeof impersonationLogs.$inferSelect;
export type InsertImpersonationLog = typeof impersonationLogs.$inferInsert;

// ─── Integration Settings ─────────────────────────────────────────────────────
export const integrationSettings = mysqlTable("integration_settings", {
  id: int("id").autoincrement().primaryKey(),
  integrationName: varchar("integrationName", { length: 64 })
    .notNull()
    .unique(), // "google_calendar", "zoom", "stripe"
  // Encrypted JSON containing all credentials for this integration
  encryptedConfig: text("encryptedConfig").notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  lastUpdatedBy: int("lastUpdatedBy").references(() => users.id),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type IntegrationSetting = typeof integrationSettings.$inferSelect;
export type InsertIntegrationSetting = typeof integrationSettings.$inferInsert;

// ─── Calendar Event Permissions ───────────────────────────────────────────────
export const calendarEventPermissions = mysqlTable(
  "calendar_event_permissions",
  {
    id: int("id").autoincrement().primaryKey(),
    eventId: int("eventId")
      .notNull()
      .references(() => calendarEvents.id, { onDelete: "cascade" }),
    userId: int("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    permission: mysqlEnum("permission", ["view", "edit", "admin"])
      .default("view")
      .notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [
    index("calendar_event_permissions_eventId_idx").on(table.eventId),
    index("calendar_event_permissions_userId_idx").on(table.userId),
  ]
);
export type CalendarEventPermission =
  typeof calendarEventPermissions.$inferSelect;
export type InsertCalendarEventPermission =
  typeof calendarEventPermissions.$inferInsert;

// ─── Calendar Subscriptions (for staff to follow calendars) ────────────────────
export const calendarSubscriptions = mysqlTable(
  "calendar_subscriptions",
  {
    id: int("id").autoincrement().primaryKey(),
    subscriberId: int("subscriberId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    calendarOwnerId: int("calendarOwnerId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [
    index("calendar_subscriptions_subscriberId_idx").on(table.subscriberId),
    index("calendar_subscriptions_calendarOwnerId_idx").on(
      table.calendarOwnerId
    ),
  ]
);
export type CalendarSubscription = typeof calendarSubscriptions.$inferSelect;
export type InsertCalendarSubscription =
  typeof calendarSubscriptions.$inferInsert;

// ─── Team Calendars ──────────────────────────────────────────────────────────
export const teamCalendars = mysqlTable(
  "team_calendars",
  {
    id: int("id").autoincrement().primaryKey(),
    name: varchar("name", { length: 128 }).notNull(),
    description: text("description"),
    ownerId: int("ownerId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    departmentId: int("departmentId"),
    isActive: boolean("isActive").default(true).notNull(),
    color: varchar("color", { length: 7 }).default("#3b82f6"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("team_calendars_ownerId_idx").on(table.ownerId)]
);
export type TeamCalendar = typeof teamCalendars.$inferSelect;
export type InsertTeamCalendar = typeof teamCalendars.$inferInsert;

// ─── Team Calendar Members ───────────────────────────────────────────────────
export const teamCalendarMembers = mysqlTable(
  "team_calendar_members",
  {
    id: int("id").autoincrement().primaryKey(),
    calendarId: int("calendarId")
      .notNull()
      .references(() => teamCalendars.id, { onDelete: "cascade" }),
    userId: int("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: mysqlEnum("role", ["member", "editor", "admin"])
      .default("member")
      .notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [
    index("team_calendar_members_calendarId_idx").on(table.calendarId),
    index("team_calendar_members_userId_idx").on(table.userId),
  ]
);
export type TeamCalendarMember = typeof teamCalendarMembers.$inferSelect;
export type InsertTeamCalendarMember = typeof teamCalendarMembers.$inferInsert;

// ─── Calendar Sharing (for individual calendar sharing) ──────────────────────
export const calendarSharing = mysqlTable(
  "calendar_sharing",
  {
    id: int("id").autoincrement().primaryKey(),
    calendarOwnerId: int("calendarOwnerId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    sharedWithUserId: int("sharedWithUserId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    permission: mysqlEnum("permission", ["view", "edit"])
      .default("view")
      .notNull(),
    isPublic: boolean("isPublic").default(false).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [
    index("calendar_sharing_calendarOwnerId_idx").on(table.calendarOwnerId),
    index("calendar_sharing_sharedWithUserId_idx").on(table.sharedWithUserId),
  ]
);
export type CalendarSharing = typeof calendarSharing.$inferSelect;
export type InsertCalendarSharing = typeof calendarSharing.$inferInsert;

// ─── User Calendar Visibility ────────────────────────────────────────────────
export const userCalendarVisibility = mysqlTable("user_calendar_visibility", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  isPublic: boolean("isPublic").default(false).notNull(),
  showBusyOnly: boolean("showBusyOnly").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type UserCalendarVisibility = typeof userCalendarVisibility.$inferSelect;
export type InsertUserCalendarVisibility =
  typeof userCalendarVisibility.$inferInsert;

// ─── Resume Parsing Logs ────────────────────────────────────────────────────
export const resumeParsingLogs = mysqlTable("resume_parsing_logs", {
  id: int("id").autoincrement().primaryKey(),
  fileName: varchar("fileName", { length: 255 }).notNull(),
  fileSize: int("fileSize").notNull(), // in bytes
  fileType: varchar("fileType", { length: 50 }).notNull(), // pdf, docx, doc, txt, etc
  parsingStatus: mysqlEnum("parsingStatus", [
    "success",
    "partial",
    "failed",
  ]).notNull(),
  fieldsExtracted: json("fieldsExtracted").$type<Record<string, boolean>>(), // {name: true, email: true, phone: false, ...}
  extractionAccuracy: decimal("extractionAccuracy", {
    precision: 5,
    scale: 2,
  }).notNull(), // 0-100 percentage
  errorMessage: text("errorMessage"), // error details if parsing failed
  parsingDuration: int("parsingDuration").notNull(), // in milliseconds
  userId: int("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  leadId: int("leadId").references(() => leads.id, { onDelete: "set null" }), // nullable, in case lead creation fails
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ResumeParsingLog = typeof resumeParsingLogs.$inferSelect;
export type InsertResumeParsingLog = typeof resumeParsingLogs.$inferInsert;

// ─── Resume Versions ────────────────────────────────────────────────────────
export const resumeVersions = mysqlTable("resume_versions", {
  id: int("id").autoincrement().primaryKey(),
  leadId: int("leadId")
    .notNull()
    .references(() => leads.id, { onDelete: "cascade" }),
  resumeUrl: text("resumeUrl").notNull(),
  resumeKey: varchar("resumeKey", { length: 255 }).notNull(), // S3 key
  versionNumber: int("versionNumber").notNull(), // 1, 2, 3, etc
  isCurrent: boolean("isCurrent").default(false).notNull(),
  uploadedBy: int("uploadedBy")
    .notNull()
    .references(() => users.id, { onDelete: "restrict" }),
  uploadedAt: timestamp("uploadedAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ResumeVersion = typeof resumeVersions.$inferSelect;
export type InsertResumeVersion = typeof resumeVersions.$inferInsert;

// ─── Resume Audit Logs ──────────────────────────────────────────────────────
export const resumeAuditLogs = mysqlTable("resume_audit_logs", {
  id: int("id").autoincrement().primaryKey(),
  leadId: int("leadId")
    .notNull()
    .references(() => leads.id, { onDelete: "cascade" }),
  action: mysqlEnum("action", [
    "upload",
    "replace",
    "delete",
    "restore",
  ]).notNull(),
  userId: int("userId")
    .notNull()
    .references(() => users.id, { onDelete: "restrict" }),
  oldResumeKey: varchar("oldResumeKey", { length: 255 }), // nullable for initial upload
  newResumeKey: varchar("newResumeKey", { length: 255 }), // nullable for delete
  reason: text("reason"), // optional reason for the change
  timestamp: timestamp("timestamp").defaultNow().notNull(),
});

export type ResumeAuditLog = typeof resumeAuditLogs.$inferSelect;
export type InsertResumeAuditLog = typeof resumeAuditLogs.$inferInsert;

// ─── Workflow Management ────────────────────────────────────────────────────
export const categories = mysqlTable("categories", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  position: int("position").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type Category = typeof categories.$inferSelect;
export type InsertCategory = typeof categories.$inferInsert;

export const statuses = mysqlTable("statuses", {
  id: int("id").autoincrement().primaryKey(),
  categoryId: int("categoryId")
    .notNull()
    .references(() => categories.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 255 }).notNull(),
  color: varchar("color", { length: 7 }).default("#3B82F6").notNull(),
  position: int("position").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type Status = typeof statuses.$inferSelect;
export type InsertStatus = typeof statuses.$inferInsert;

export const backoutReasons = mysqlTable("backout_reasons", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  position: int("position").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type BackoutReason = typeof backoutReasons.$inferSelect;
export type InsertBackoutReason = typeof backoutReasons.$inferInsert;

// ─── Workflow Templates ───────────────────────────────────────────────────────
export const workflowTemplates = mysqlTable("workflow_templates", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  icon: varchar("icon", { length: 50 }).default("layers").notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  data: json("data").notNull(), // JSON containing categories, statuses, backout reasons
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type WorkflowTemplate = typeof workflowTemplates.$inferSelect;
export type InsertWorkflowTemplate = typeof workflowTemplates.$inferInsert;

// ─── Multi-Department Pipeline: Candidate Journey ────────────────────────────
export const candidateJourney = mysqlTable(
  "candidate_journey",
  {
    id: int("id").autoincrement().primaryKey(),
    candidateId: int("candidateId")
      .notNull()
      .references(() => candidates.id, { onDelete: "cascade" }),
    department: mysqlEnum("department", [
      "recruitment",
      "training",
      "marketing",
    ]).notNull(),
    stage: varchar("stage", { length: 128 }).notNull(), // e.g., "new_lead", "pitch", "interested", "agreement_sent", "agreement_signed", "onboarded"
    stageEnteredAt: timestamp("stageEnteredAt").defaultNow().notNull(),
    stageExitedAt: timestamp("stageExitedAt"),
    assignedToId: int("assignedToId").references(() => users.id, {
      onDelete: "set null",
    }),
    backoutReasonId: int("backoutReasonId").references(
      () => backoutReasons.id,
      { onDelete: "set null" }
    ),
    backoutNotes: text("backoutNotes"),
    metadata: json("metadata").$type<Record<string, any>>(), // Additional department-specific data
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => ({
    candidateIdIdx: index("cj_candidateId_idx").on(table.candidateId),
    departmentIdx: index("cj_department_idx").on(table.department),
    stageIdx: index("cj_stage_idx").on(table.stage),
    assignedToIdx: index("cj_assignedToId_idx").on(table.assignedToId),
  })
);
export type CandidateJourney = typeof candidateJourney.$inferSelect;
export type InsertCandidateJourney = typeof candidateJourney.$inferInsert;

// ─── Recruitment Activities ───────────────────────────────────────────────────
export const recruitmentActivities = mysqlTable(
  "recruitment_activities",
  {
    id: int("id").autoincrement().primaryKey(),
    candidateJourneyId: int("candidateJourneyId").notNull(),
    agentId: int("agentId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    activityType: mysqlEnum("activityType", [
      "pitch",
      "interested",
      "not_interested",
      "no_answer",
      "agreement_sent",
      "agreement_signed",
      "onboarded",
    ]).notNull(),
    duration: int("duration"), // in minutes
    notes: text("notes"),
    callRecordingUrl: varchar("callRecordingUrl", { length: 512 }),
    metadata: json("metadata").$type<Record<string, any>>(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => ({
    candidateJourneyIdx: index("ra_candidateJourneyId_idx").on(
      table.candidateJourneyId
    ),
    agentIdx: index("ra_agentId_idx").on(table.agentId),
    activityTypeIdx: index("ra_activityType_idx").on(table.activityType),
    raCjFk: foreignKey({
      columns: [table.candidateJourneyId],
      foreignColumns: [candidateJourney.id],
      name: "ra_candidateJourneyId_cj_id_fk",
    }).onDelete("cascade"),
  })
);
export type RecruitmentActivity = typeof recruitmentActivities.$inferSelect;
export type InsertRecruitmentActivity =
  typeof recruitmentActivities.$inferInsert;

// ─── Training Activities ──────────────────────────────────────────────────────
export const trainingActivities = mysqlTable(
  "training_activities",
  {
    id: int("id").autoincrement().primaryKey(),
    candidateJourneyId: int("candidateJourneyId")
      .notNull()
      .references(() => candidateJourney.id, { onDelete: "cascade" }),
    trainerId: int("trainerId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    sessionType: mysqlEnum("sessionType", [
      "orientation",
      "classroom",
      "hands_on",
      "assessment",
      "placement_prep",
    ]).notNull(),
    duration: int("duration"), // in minutes
    completionStatus: mysqlEnum("completionStatus", [
      "pending",
      "in_progress",
      "completed",
      "failed",
    ])
      .default("pending")
      .notNull(),
    score: decimal("score", { precision: 5, scale: 2 }), // 0-100
    notes: text("notes"),
    certificateUrl: varchar("certificateUrl", { length: 512 }),
    metadata: json("metadata").$type<Record<string, any>>(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => ({
    candidateJourneyIdx: index("ta_candidateJourneyId_idx").on(
      table.candidateJourneyId
    ),
    trainerIdx: index("ta_trainerId_idx").on(table.trainerId),
    sessionTypeIdx: index("ta_sessionType_idx").on(table.sessionType),
  })
);
export type TrainingActivity = typeof trainingActivities.$inferSelect;
export type InsertTrainingActivity = typeof trainingActivities.$inferInsert;

// ─── Marketing Activities ────────────────────────────────────────────────────
export const marketingActivities = mysqlTable(
  "marketing_activities",
  {
    id: int("id").autoincrement().primaryKey(),
    candidateJourneyId: int("candidateJourneyId")
      .notNull()
      .references(() => candidateJourney.id, { onDelete: "cascade" }),
    agentId: int("agentId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    shift: mysqlEnum("shift", ["day", "night"]).notNull(),
    activityType: mysqlEnum("activityType", [
      "screening",
      "interview",
      "client_meeting",
      "placement_offer",
      "placement_confirmed",
      "placement_failed",
    ]).notNull(),
    duration: int("duration"), // in minutes
    clientName: varchar("clientName", { length: 256 }),
    jobTitle: varchar("jobTitle", { length: 256 }),
    salary: decimal("salary", { precision: 12, scale: 2 }),
    outcome: mysqlEnum("outcome", [
      "pending",
      "success",
      "rejected",
      "withdrawn",
    ])
      .default("pending")
      .notNull(),
    notes: text("notes"),
    metadata: json("metadata").$type<Record<string, any>>(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => ({
    candidateJourneyIdx: index("ma_candidateJourneyId_idx").on(
      table.candidateJourneyId
    ),
    agentIdx: index("ma_agentId_idx").on(table.agentId),
    shiftIdx: index("ma_shift_idx").on(table.shift),
    activityTypeIdx: index("ma_activityType_idx").on(table.activityType),
  })
);
export type MarketingActivity = typeof marketingActivities.$inferSelect;
export type InsertMarketingActivity = typeof marketingActivities.$inferInsert;

// ─── Unified Activity Log ─────────────────────────────────────────────────────
export const departmentActivityLog = mysqlTable(
  "department_activity_log",
  {
    id: int("id").autoincrement().primaryKey(),
    candidateJourneyId: int("candidateJourneyId").notNull(),
    department: mysqlEnum("department", [
      "recruitment",
      "training",
      "marketing",
    ]).notNull(),
    agentId: int("agentId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    action: varchar("action", { length: 255 }).notNull(),
    details: text("details"),
    metadata: json("metadata").$type<Record<string, any>>(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => ({
    candidateJourneyIdx: index("dal_candidateJourneyId_idx").on(
      table.candidateJourneyId
    ),
    departmentIdx: index("dal_department_idx").on(table.department),
    agentIdx: index("dal_agentId_idx").on(table.agentId),
    createdAtIdx: index("dal_createdAt_idx").on(table.createdAt),
    dalCjFk: foreignKey({
      columns: [table.candidateJourneyId],
      foreignColumns: [candidateJourney.id],
      name: "dal_candidateJourneyId_cj_id_fk",
    }).onDelete("cascade"),
  })
);
export type DepartmentActivityLog = typeof departmentActivityLog.$inferSelect;
export type InsertDepartmentActivityLog =
  typeof departmentActivityLog.$inferInsert;

// ─── Notification Analytics ───────────────────────────────────────────────────
export const notificationEvents = mysqlTable(
  "notification_events",
  {
    id: int("id").autoincrement().primaryKey(),
    notificationId: varchar("notificationId", { length: 64 })
      .notNull()
      .unique(),
    type: mysqlEnum("type", [
      "stage_changed",
      "bottleneck_detected",
      "shift_change",
      "placement_success",
    ]).notNull(),
    department: mysqlEnum("department", [
      "recruitment",
      "training",
      "marketing",
    ]).notNull(),
    severity: mysqlEnum("severity", ["low", "medium", "high"]).notNull(),
    title: text("title").notNull(),
    message: text("message").notNull(),
    senderId: int("senderId").references(() => users.id, {
      onDelete: "set null",
    }),
    candidateId: int("candidateId"),
    candidateName: varchar("candidateName", { length: 255 }),
    metadata: json("metadata").$type<Record<string, any>>(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => ({
    typeIdx: index("ne_type_idx").on(table.type),
    departmentIdx: index("ne_department_idx").on(table.department),
    severityIdx: index("ne_severity_idx").on(table.severity),
    createdAtIdx: index("ne_createdAt_idx").on(table.createdAt),
  })
);
export type NotificationEvent = typeof notificationEvents.$inferSelect;
export type InsertNotificationEvent = typeof notificationEvents.$inferInsert;

// Track notification delivery to individual users
export const notificationDeliveries = mysqlTable(
  "notification_deliveries",
  {
    id: int("id").autoincrement().primaryKey(),
    notificationEventId: int("notificationEventId").notNull(),
    recipientId: int("recipientId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    channel: mysqlEnum("channel", [
      "websocket",
      "email",
      "sms",
      "in_app",
    ]).notNull(),
    status: mysqlEnum("status", [
      "pending",
      "sent",
      "delivered",
      "failed",
      "read",
    ])
      .default("pending")
      .notNull(),
    deliveredAt: timestamp("deliveredAt"),
    readAt: timestamp("readAt"),
    failureReason: text("failureReason"),
    retryCount: int("retryCount").default(0).notNull(),
    metadata: json("metadata").$type<Record<string, any>>(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => ({
    notificationEventIdx: index("nd_notificationEventId_idx").on(
      table.notificationEventId
    ),
    recipientIdx: index("nd_recipientId_idx").on(table.recipientId),
    channelIdx: index("nd_channel_idx").on(table.channel),
    statusIdx: index("nd_status_idx").on(table.status),
    createdAtIdx: index("nd_createdAt_idx").on(table.createdAt),
    ndNeFk: foreignKey({
      columns: [table.notificationEventId],
      foreignColumns: [notificationEvents.id],
      name: "nd_notificationEventId_ne_id_fk",
    }).onDelete("cascade"),
  })
);
export type NotificationDelivery = typeof notificationDeliveries.$inferSelect;
export type InsertNotificationDelivery =
  typeof notificationDeliveries.$inferInsert;

// Track user engagement with notifications
export const notificationEngagement = mysqlTable(
  "notification_engagement",
  {
    id: int("id").autoincrement().primaryKey(),
    notificationEventId: int("notificationEventId").notNull(),
    userId: int("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    action: mysqlEnum("action", [
      "viewed",
      "clicked",
      "dismissed",
      "archived",
    ]).notNull(),
    actionUrl: text("actionUrl"),
    metadata: json("metadata").$type<Record<string, any>>(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => ({
    notificationEventIdx: index("neng_notificationEventId_idx").on(
      table.notificationEventId
    ),
    userIdx: index("neng_userId_idx").on(table.userId),
    actionIdx: index("neng_action_idx").on(table.action),
    createdAtIdx: index("neng_createdAt_idx").on(table.createdAt),
    nengNeFk: foreignKey({
      columns: [table.notificationEventId],
      foreignColumns: [notificationEvents.id],
      name: "neng_notificationEventId_ne_id_fk",
    }).onDelete("cascade"),
  })
);
export type NotificationEngagement = typeof notificationEngagement.$inferSelect;
export type InsertNotificationEngagement =
  typeof notificationEngagement.$inferInsert;

// Daily notification statistics
export const notificationStats = mysqlTable(
  "notification_stats",
  {
    id: int("id").autoincrement().primaryKey(),
    date: varchar("date", { length: 10 }).notNull(), // YYYY-MM-DD format
    department: mysqlEnum("department", [
      "recruitment",
      "training",
      "marketing",
    ]).notNull(),
    totalSent: int("totalSent").default(0).notNull(),
    totalDelivered: int("totalDelivered").default(0).notNull(),
    totalRead: int("totalRead").default(0).notNull(),
    totalClicked: int("totalClicked").default(0).notNull(),
    totalFailed: int("totalFailed").default(0).notNull(),
    averageReadTime: int("averageReadTime").default(0).notNull(), // in seconds
    engagementRate: decimal("engagementRate", { precision: 5, scale: 2 })
      .default("0.00")
      .notNull(), // percentage
    metadata: json("metadata").$type<Record<string, any>>(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => ({
    dateIdx: index("ns_date_idx").on(table.date),
    departmentIdx: index("ns_department_idx").on(table.department),
    dateDepIdx: index("ns_date_department_idx").on(
      table.date,
      table.department
    ),
  })
);
export type NotificationStat = typeof notificationStats.$inferSelect;
export type InsertNotificationStat = typeof notificationStats.$inferInsert;

// ─── Lead Edit Locks (Collaborative Editing) ──────────────────────────────────
// Tracks who is currently editing a lead to prevent simultaneous conflicting edits
export const leadEditLocks = mysqlTable(
  "lead_edit_locks",
  {
    id: int("id").autoincrement().primaryKey(),
    leadId: int("leadId")
      .references(() => leads.id, { onDelete: "cascade" })
      .notNull(),
    userId: int("userId")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    lockedAt: timestamp("lockedAt").defaultNow().notNull(),
    expiresAt: timestamp("expiresAt").notNull(), // Auto-release after 30 mins
    lastHeartbeat: timestamp("lastHeartbeat").defaultNow().notNull(), // Keep-alive signal
  },
  table => [
    index("lead_edit_locks_leadId_idx").on(table.leadId),
    index("lead_edit_locks_userId_idx").on(table.userId),
    index("lead_edit_locks_expiresAt_idx").on(table.expiresAt),
  ]
);
export type LeadEditLock = typeof leadEditLocks.$inferSelect;
export type InsertLeadEditLock = typeof leadEditLocks.$inferInsert;

// ─── Lead Change History (Audit Trail & Conflict Detection) ─────────────────
// Records all changes to lead fields for audit trail and conflict resolution
export const leadChangeHistory = mysqlTable(
  "lead_change_history",
  {
    id: int("id").autoincrement().primaryKey(),
    leadId: int("leadId")
      .references(() => leads.id, { onDelete: "cascade" })
      .notNull(),
    userId: int("userId")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    fieldName: varchar("fieldName", { length: 128 }).notNull(), // e.g. "name", "email", "company"
    oldValue: text("oldValue"), // JSON stringified
    newValue: text("newValue"), // JSON stringified
    changeType: mysqlEnum("changeType", [
      "field_edit",
      "assignment_added",
      "assignment_removed",
      "assignment_role_changed",
    ])
      .default("field_edit")
      .notNull(),
    metadata: json("metadata"), // Additional context: {assignedUserId, previousRole, assignedBy, etc}
    version: int("version").default(1).notNull(), // Optimistic locking version
    changedAt: timestamp("changedAt").defaultNow().notNull(),
  },
  table => [
    index("lead_change_history_leadId_idx").on(table.leadId),
    index("lead_change_history_userId_idx").on(table.userId),
    index("lead_change_history_changedAt_idx").on(table.changedAt),
  ]
);
export type LeadChangeHistory = typeof leadChangeHistory.$inferSelect;
export type InsertLeadChangeHistory = typeof leadChangeHistory.$inferInsert;

// ─── Lead Assignment History (Track Who Assigned To Whom) ──────────────────
// Complete audit trail of all lead assignment changes
export const leadAssignmentHistory = mysqlTable(
  "lead_assignment_history",
  {
    id: int("id").autoincrement().primaryKey(),
    leadId: int("leadId")
      .references(() => leads.id, { onDelete: "cascade" })
      .notNull(),
    userId: int("userId")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(), // User being assigned/unassigned
    action: mysqlEnum("action", [
      "assigned",
      "unassigned",
      "role_changed",
    ]).notNull(),
    role: mysqlEnum("role", [
      "recruiter",
      "trainer",
      "marketing",
      "other",
    ]).default("other"),
    previousRole: mysqlEnum("previousRole", [
      "recruiter",
      "trainer",
      "marketing",
      "other",
    ]), // null if new assignment
    assignedBy: int("assignedBy").references(() => users.id, {
      onDelete: "set null",
    }), // Who made this change
    changedAt: timestamp("changedAt").defaultNow().notNull(),
  },
  table => [
    index("lead_assignment_history_leadId_idx").on(table.leadId),
    index("lead_assignment_history_userId_idx").on(table.userId),
    index("lead_assignment_history_assignedBy_idx").on(table.assignedBy),
    index("lead_assignment_history_changedAt_idx").on(table.changedAt),
  ]
);
export type LeadAssignmentHistory = typeof leadAssignmentHistory.$inferSelect;
export type InsertLeadAssignmentHistory =
  typeof leadAssignmentHistory.$inferInsert;
