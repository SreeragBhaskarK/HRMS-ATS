# Multi-Department Pipeline Tracking System - UI Design & Functionality

## System Overview

This document outlines the complete UI design and functionality for tracking candidates through multiple departments (Recruitment → Training → Marketing → Placement) with detailed activity logging and performance metrics.

---

## 1. RECRUITMENT DEPARTMENT DASHBOARD

### 1.1 Main Recruitment Dashboard View

**Location:** `/admin/recruitment` or `/admin/departments/recruitment`

**Layout:**

```
┌─────────────────────────────────────────────────────────────┐
│  RECRUITMENT DEPARTMENT DASHBOARD                            │
│  [Date Range Picker] [Export] [Settings]                    │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ RECRUITMENT FUNNEL OVERVIEW                         │   │
│  ├─────────────────────────────────────────────────────┤   │
│  │                                                     │   │
│  │  New Leads    Pitch    Interested  Agreement   Onboarded│
│  │     ↓           ↓          ↓         Sent ↓         ↓   │
│  │   [500]  →   [450]  →   [380]  →   [320]  →   [250]   │
│  │            90%        84%         84%        78%        │
│  │                                                     │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                              │
│  ┌──────────────────┬──────────────────┬──────────────────┐ │
│  │ KEY METRICS      │ KEY METRICS      │ KEY METRICS      │ │
│  ├──────────────────┼──────────────────┼──────────────────┤ │
│  │ Total Leads:     │ Conversion Rate: │ Avg Days to      │ │
│  │ 500              │ 50%              │ Onboard: 12      │ │
│  │                  │                  │                  │ │
│  │ Pitches Made:    │ Agreement Rate:  │ Backout Rate:    │ │
│  │ 450              │ 84%              │ 22%              │ │
│  └──────────────────┴──────────────────┴──────────────────┘ │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### 1.2 Agent Performance Table

**Below the funnel overview:**

```
┌─────────────────────────────────────────────────────────────┐
│ AGENT PERFORMANCE - RECRUITMENT                             │
│ [Filter by Team Lead] [Sort by Conversion] [View Details]   │
├─────────────────────────────────────────────────────────────┤
│ Agent Name    │ Leads │ Pitches │ Interested │ Onboarded    │
│               │ Contacted │ Made │ Rate │ Conversion Rate  │
├─────────────────────────────────────────────────────────────┤
│ John Smith    │ 50    │ 45     │ 84%  │ 60%              │
│ Sarah Johnson │ 45    │ 42     │ 88%  │ 64%              │
│ Mike Davis    │ 38    │ 35     │ 79%  │ 54%              │
│ Lisa Brown    │ 52    │ 48     │ 92%  │ 58%              │
│ [View More]   │       │        │      │                  │
└─────────────────────────────────────────────────────────────┘
```

### 1.3 Recruitment Stages Breakdown

**Expandable section showing details for each stage:**

```
┌─────────────────────────────────────────────────────────────┐
│ STAGE-WISE BREAKDOWN (Expandable)                           │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│ ▼ STAGE 1: NEW LEADS (500 candidates)                      │
│   ├─ Contacted: 450 (90%)                                  │
│   ├─ Not Contacted: 50 (10%)                               │
│   └─ [View Candidates] [Export]                            │
│                                                              │
│ ▼ STAGE 2: PITCH (450 candidates)                          │
│   ├─ Interested: 380 (84%)                                 │
│   ├─ Not Interested: 50 (11%)                              │
│   ├─ No Answer: 20 (5%)                                    │
│   └─ [View Candidates] [Export]                            │
│                                                              │
│ ▼ STAGE 3: INTERESTED (380 candidates)                     │
│   ├─ Agreement Sent: 320 (84%)                             │
│   ├─ Waiting for Response: 40 (11%)                        │
│   ├─ Rejected: 20 (5%)                                     │
│   └─ [View Candidates] [Export]                            │
│                                                              │
│ ▼ STAGE 4: AGREEMENT SENT (320 candidates)                 │
│   ├─ Agreement Signed: 250 (78%)                           │
│   ├─ Pending: 50 (16%)                                     │
│   ├─ Rejected: 20 (6%)                                     │
│   └─ [View Candidates] [Export]                            │
│                                                              │
│ ▼ STAGE 5: ONBOARDED (250 candidates)                      │
│   ├─ Moves to Training: 250 (100%)                         │
│   └─ [View Candidates] [Export]                            │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. CANDIDATE DETAIL VIEW (Recruitment Context)

### 2.1 Single Candidate Journey

**Location:** `/admin/candidates/{candidateId}/recruitment`

```
┌─────────────────────────────────────────────────────────────┐
│ CANDIDATE: John Doe | ID: CAND-001                          │
│ [Edit] [View Full Profile] [Move to Next Stage]            │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│ CURRENT STATUS: Agreement Signed                            │
│ Current Stage Progress: ████████░░ 80%                      │
│                                                              │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ RECRUITMENT JOURNEY TIMELINE                           │ │
│ ├─────────────────────────────────────────────────────────┤ │
│ │                                                         │ │
│ │ ✓ New Lead (Mar 1, 2026)                              │ │
│ │   Added by: Admin                                      │ │
│ │                                                         │ │
│ │ ✓ Pitch (Mar 3, 2026) - Agent: Sarah Johnson          │ │
│ │   Response: Interested                                 │ │
│ │   Duration: 2 days                                     │ │
│ │                                                         │ │
│ │ ✓ Interested (Mar 3, 2026)                            │ │
│ │   Agreement Sent: Mar 5, 2026                          │ │
│ │   Duration: 2 days                                     │ │
│ │                                                         │ │
│ │ ✓ Agreement Sent (Mar 5, 2026)                        │ │
│ │   Agreement Signed: Mar 8, 2026                        │ │
│ │   Duration: 3 days                                     │ │
│ │                                                         │ │
│ │ → Onboarded (Pending)                                 │ │
│ │   Expected: Mar 10, 2026                              │ │
│ │   [Mark as Onboarded] [Delay] [Reject]               │ │
│ │                                                         │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                              │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ ACTIVITY LOG                                           │ │
│ ├─────────────────────────────────────────────────────────┤ │
│ │ Mar 8, 10:30 AM - Agreement Signed                    │ │
│ │   By: Sarah Johnson | Verified: Yes                   │ │
│ │                                                         │ │
│ │ Mar 5, 02:15 PM - Agreement Sent                      │ │
│ │   By: Sarah Johnson | Method: Email                   │ │
│ │   Email: john@example.com                             │ │
│ │                                                         │ │
│ │ Mar 3, 04:45 PM - Pitch Call                          │ │
│ │   By: Sarah Johnson | Duration: 12 mins               │ │
│ │   Outcome: Interested                                 │ │
│ │   Notes: "Excited about opportunity"                  │ │
│ │                                                         │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## 3. TRAINING DEPARTMENT DASHBOARD

### 3.1 Training Overview

**Location:** `/admin/training`

```
┌─────────────────────────────────────────────────────────────┐
│ TRAINING DEPARTMENT DASHBOARD                               │
│ [Date Range Picker] [Export] [Settings]                    │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ TRAINING FUNNEL                                        │ │
│ ├─────────────────────────────────────────────────────────┤ │
│ │                                                         │ │
│ │  Onboarded  Training Started  In Progress  Completed  │ │
│ │      ↓            ↓                ↓           ↓       │ │
│ │    [250]  →    [240]   →      [180]   →   [150]      │ │
│ │             96%           75%           83%            │ │
│ │                                                         │ │
│ │  Backout: 60 (24%)                                    │ │
│ │                                                         │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                              │
│ ┌──────────────────┬──────────────────┬──────────────────┐ │
│ │ KEY METRICS      │ KEY METRICS      │ KEY METRICS      │ │
│ ├──────────────────┼──────────────────┼──────────────────┤ │
│ │ Total Onboarded: │ Completion Rate: │ Avg Training     │ │
│ │ 250              │ 60%              │ Days: 25         │ │
│ │                  │                  │                  │ │
│ │ In Training:     │ Backout Rate:    │ Success Rate:    │ │
│ │ 180              │ 24%              │ 83%              │ │
│ └──────────────────┴──────────────────┴──────────────────┘ │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### 3.2 Training Status Breakdown

```
┌─────────────────────────────────────────────────────────────┐
│ TRAINING STATUS BREAKDOWN                                   │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│ ▼ NOT STARTED (10 candidates)                              │
│   ├─ Waiting for Trainer Assignment: 8                     │
│   ├─ Scheduled: 2                                          │
│   └─ [View Candidates]                                     │
│                                                              │
│ ▼ IN PROGRESS (180 candidates)                             │
│   ├─ Week 1-2: 60                                          │
│   ├─ Week 3-4: 80                                          │
│   ├─ Week 5+: 40                                           │
│   └─ [View Candidates]                                     │
│                                                              │
│ ▼ COMPLETED (150 candidates)                               │
│   ├─ Passed: 125 (83%)  → Move to Marketing               │
│   ├─ Failed: 15 (10%)   → Backout                          │
│   ├─ Pending Review: 10 (7%)                               │
│   └─ [View Candidates]                                     │
│                                                              │
│ ▼ BACKOUT (60 candidates)                                  │
│   ├─ During Training: 45                                   │
│   ├─ Post-Training: 15                                     │
│   ├─ Reasons: [Show Breakdown]                             │
│   └─ [View Candidates]                                     │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## 4. MARKETING DEPARTMENT DASHBOARD (WITH SHIFT TRACKING)

### 4.1 Marketing Overview with Shift Tabs

**Location:** `/admin/marketing`

```
┌─────────────────────────────────────────────────────────────┐
│ MARKETING DEPARTMENT DASHBOARD                              │
│ [Shift Tabs] [Date Range] [Export] [Settings]              │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│ ┌─ DAY SHIFT ─┬─ NIGHT SHIFT ─┬─ COMBINED ─┐              │
│ │ (Selected)  │               │            │              │
│ └─────────────┴───────────────┴────────────┘              │
│                                                              │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ DAY SHIFT MARKETING FUNNEL                             │ │
│ ├─────────────────────────────────────────────────────────┤ │
│ │                                                         │ │
│ │  In Training  Screening  Interview  Placed  Backout   │ │
│ │      ↓            ↓          ↓        ↓        ↓       │ │
│ │    [125]  →    [110]  →   [85]  →  [60]    [25]      │ │
│ │             88%        77%        71%                  │ │
│ │                                                         │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                              │
│ ┌──────────────────┬──────────────────┬──────────────────┐ │
│ │ KEY METRICS      │ KEY METRICS      │ KEY METRICS      │ │
│ ├──────────────────┼──────────────────┼──────────────────┤ │
│ │ Total Candidates:│ Placement Rate:  │ Avg Days to     │ │
│ │ 125              │ 48%              │ Placement: 18   │ │
│ │                  │                  │                 │ │
│ │ Screenings Done: │ Interview Rate:  │ Backout Rate:   │ │
│ │ 110              │ 77%              │ 20%             │ │
│ └──────────────────┴──────────────────┴──────────────────┘ │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### 4.2 Shift Comparison View

```
┌─────────────────────────────────────────────────────────────┐
│ DAY SHIFT vs NIGHT SHIFT COMPARISON                         │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│ Metric              │ Day Shift │ Night Shift │ Total      │
│ ─────────────────────┼───────────┼─────────────┼────────    │
│ Candidates Working  │ 125       │ 110         │ 235*      │
│ Screenings Done     │ 110       │ 98          │ 208       │
│ Interviews Done     │ 85        │ 72          │ 157       │
│ Placements          │ 60        │ 45          │ 105       │
│ Backout             │ 25        │ 28          │ 53        │
│ Placement Rate      │ 48%       │ 41%         │ 45%       │
│                                                              │
│ * Same candidates worked by both shifts                     │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### 4.3 Activity Tracking by Shift

```
┌─────────────────────────────────────────────────────────────┐
│ ACTIVITY LOG - DAY SHIFT                                    │
│ [Filter by Agent] [Filter by Activity Type] [Export]       │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│ Timestamp      │ Agent Name  │ Candidate │ Activity      │ │
│                │             │ Name      │ Type          │ │
│ ───────────────┼─────────────┼───────────┼───────────    │ │
│ Mar 26, 10:30  │ John Smith  │ Jane Doe  │ Screening     │ │
│ Mar 26, 10:15  │ Sarah J.    │ Mike B.   │ Interview     │ │
│ Mar 26, 09:45  │ John Smith  │ Alex P.   │ Screening     │ │
│ Mar 26, 09:20  │ Lisa Brown  │ Emma W.   │ Interview     │ │
│ Mar 26, 08:50  │ Sarah J.    │ Chris M.  │ Placement     │ │
│                                                              │
│ [Load More]                                                 │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## 5. CANDIDATE DETAIL VIEW (Marketing Context)

### 5.1 Candidate Journey in Marketing

**Location:** `/admin/candidates/{candidateId}/marketing`

```
┌─────────────────────────────────────────────────────────────┐
│ CANDIDATE: Jane Doe | ID: CAND-125                          │
│ Department: Marketing | Status: In Interview                │
│ [Edit] [View Full Profile] [Move to Placement]             │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│ CURRENT STATUS: Interview Scheduled                         │
│ Current Stage Progress: ███████░░░ 70%                      │
│                                                              │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ MARKETING JOURNEY TIMELINE                             │ │
│ ├─────────────────────────────────────────────────────────┤ │
│ │                                                         │ │
│ │ ✓ Training Completed (Mar 10, 2026)                   │ │
│ │   Trainer: Mike Davis | Status: Passed                │ │
│ │                                                         │ │
│ │ ✓ Screening (Mar 12, 2026) - DAY SHIFT               │ │
│ │   Agent: John Smith | Duration: 30 mins               │ │
│ │   Outcome: Passed                                      │ │
│ │   Notes: "Good communication skills"                   │ │
│ │                                                         │ │
│ │ → Interview (Mar 15, 2026) - NIGHT SHIFT             │ │
│ │   Agent: Sarah Johnson | Scheduled: 3:00 PM           │ │
│ │   Status: Pending                                      │ │
│ │   [Reschedule] [Mark Complete] [Cancel]              │ │
│ │                                                         │ │
│ │ ○ Placement (Pending)                                 │ │
│ │   Expected: Mar 20, 2026                              │ │
│ │                                                         │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                              │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ ACTIVITY LOG - ALL SHIFTS                              │ │
│ ├─────────────────────────────────────────────────────────┤ │
│ │                                                         │ │
│ │ Mar 12, 02:30 PM - Screening Completed (DAY SHIFT)   │ │
│ │   By: John Smith | Status: Passed                     │ │
│ │   Notes: "Ready for interview"                        │ │
│ │                                                         │ │
│ │ Mar 10, 11:00 AM - Training Completed                │ │
│ │   By: Mike Davis | Status: Passed                     │ │
│ │   Score: 85/100                                       │ │
│ │                                                         │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## 6. CROSS-DEPARTMENT FUNNEL ANALYSIS

### 6.1 Executive Dashboard

**Location:** `/admin/executive-dashboard` or `/admin/analytics/funnel`

```
┌─────────────────────────────────────────────────────────────┐
│ CROSS-DEPARTMENT FUNNEL ANALYSIS                            │
│ [Date Range Picker] [Export] [Settings]                    │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ COMPLETE CANDIDATE JOURNEY                             │ │
│ ├─────────────────────────────────────────────────────────┤ │
│ │                                                         │ │
│ │  RECRUITMENT  →  TRAINING  →  MARKETING  →  PLACEMENT │ │
│ │       ↓              ↓             ↓            ↓       │ │
│ │     [500]  →      [250]   →    [150]   →    [105]     │ │
│ │      50%            60%         60%          70%        │ │
│ │                                                         │ │
│ │  Total Conversion: 21% (500 → 105)                    │ │
│ │  Total Backout: 79%                                    │ │
│ │                                                         │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                              │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ DEPARTMENT-WISE METRICS                                │ │
│ ├─────────────────────────────────────────────────────────┤ │
│ │                                                         │ │
│ │ Department      │ Input  │ Output │ Rate │ Backout    │ │
│ │ ────────────────┼────────┼────────┼──────┼────────    │ │
│ │ Recruitment     │ 500    │ 250    │ 50%  │ 250 (50%) │ │
│ │ Training        │ 250    │ 150    │ 60%  │ 100 (40%) │ │
│ │ Marketing       │ 150    │ 105    │ 70%  │ 45 (30%)  │ │
│ │ Placement       │ 105    │ 105    │ 100% │ 0 (0%)    │ │
│ │                                                         │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## 7. PERFORMANCE REPORTS

### 7.1 Agent Performance Report

**Location:** `/admin/reports/agent-performance`

```
┌─────────────────────────────────────────────────────────────┐
│ AGENT PERFORMANCE REPORT                                    │
│ [Department Filter] [Date Range] [Export] [Print]          │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│ RECRUITMENT TEAM PERFORMANCE                                │
│                                                              │
│ Agent Name    │ Leads  │ Conversion │ Avg Days │ Rating   │
│               │ Contacted │ Rate    │ to Onboard │        │
│ ──────────────┼────────┼────────────┼──────────┼────────  │
│ Sarah Johnson │ 45     │ 64%        │ 10 days  │ ⭐⭐⭐⭐⭐ │
│ John Smith    │ 50     │ 60%        │ 12 days  │ ⭐⭐⭐⭐  │
│ Lisa Brown    │ 52     │ 58%        │ 14 days  │ ⭐⭐⭐   │
│ Mike Davis    │ 38     │ 54%        │ 15 days  │ ⭐⭐    │
│                                                              │
│ MARKETING TEAM PERFORMANCE (DAY SHIFT)                      │
│                                                              │
│ Agent Name    │ Screening │ Interview │ Placement │ Rating │
│               │ Rate      │ Rate      │ Rate      │        │
│ ──────────────┼───────────┼───────────┼───────────┼────────│
│ John Smith    │ 90%       │ 82%       │ 55%       │ ⭐⭐⭐⭐⭐ │
│ Sarah J.      │ 88%       │ 78%       │ 48%       │ ⭐⭐⭐⭐ │
│ Lisa Brown    │ 85%       │ 75%       │ 42%       │ ⭐⭐⭐  │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### 7.2 Department Performance Report

```
┌─────────────────────────────────────────────────────────────┐
│ DEPARTMENT PERFORMANCE REPORT                               │
│ [Date Range: Mar 1 - Mar 26, 2026]                         │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│ RECRUITMENT DEPARTMENT                                      │
│ ├─ Total Leads: 500                                        │
│ ├─ Onboarded: 250 (50%)                                    │
│ ├─ Backout: 250 (50%)                                      │
│ ├─ Avg Conversion Time: 12 days                            │
│ ├─ Top Performer: Sarah Johnson (64% conversion)           │
│ └─ Backout Reasons:                                        │
│    ├─ Not Interested: 120 (48%)                            │
│    ├─ No Response: 80 (32%)                                │
│    ├─ Agreement Rejected: 50 (20%)                         │
│                                                              │
│ TRAINING DEPARTMENT                                         │
│ ├─ Total Trainees: 250                                     │
│ ├─ Completed: 150 (60%)                                    │
│ ├─ In Progress: 80 (32%)                                   │
│ ├─ Backout: 20 (8%)                                        │
│ ├─ Avg Training Duration: 25 days                          │
│ ├─ Top Trainer: Mike Davis (95% completion rate)           │
│ └─ Backout Reasons:                                        │
│    ├─ Unable to Keep Up: 12 (60%)                          │
│    ├─ Personal Reasons: 5 (25%)                            │
│    ├─ Scheduling Conflicts: 3 (15%)                        │
│                                                              │
│ MARKETING DEPARTMENT                                        │
│ ├─ Total Candidates: 150                                   │
│ ├─ Placed: 105 (70%)                                       │
│ ├─ In Progress: 30 (20%)                                   │
│ ├─ Backout: 15 (10%)                                       │
│ ├─ Day Shift Performance: 48% placement rate               │
│ ├─ Night Shift Performance: 41% placement rate             │
│ └─ Backout Reasons:                                        │
│    ├─ Failed Interview: 8 (53%)                            │
│    ├─ Rejected Offer: 5 (33%)                              │
│    ├─ Other: 2 (14%)                                       │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## 8. KEY FEATURES & FUNCTIONALITY

### 8.1 Date Range Filtering

- Apply custom date ranges to all dashboards
- Preset options: Today, This Week, This Month, Last 30 Days, Custom
- All metrics update based on selected date range

### 8.2 Export Functionality

- Export reports to CSV, Excel, PDF
- Include charts, tables, and summaries
- Email reports to team leads/managers

### 8.3 Real-Time Activity Logging

- Every action logged with timestamp
- Agent attribution for all activities
- Shift tracking for Marketing department
- Activity notes and outcomes

### 8.4 Candidate Status Tracking

- Visual timeline showing candidate journey
- Stage duration tracking
- Backout reason tracking
- Ability to move candidates between stages

### 8.5 Performance Metrics

- Conversion rates at each stage
- Average time in each stage
- Agent/team lead performance rankings
- Department-wide metrics

### 8.6 Shift Management (Marketing Only)

- Day shift vs Night shift tracking
- Shift-specific performance metrics
- Shift comparison reports
- Candidate handoff between shifts

### 8.7 Backout Tracking

- Reason tracking at each stage
- Backout rate by department
- Backout reason analysis
- Trend analysis over time

---

## 9. DATABASE SCHEMA REQUIREMENTS

### Tables Needed:

1. **candidates** (leads) - Basic candidate info
2. **candidate_journey** - Tracks candidate through departments
3. **recruitment_activities** - Pitch, agreement, etc.
4. **training_activities** - Training progress
5. **marketing_activities** - Screening, interview, placement
6. **activity_log** - Unified activity log
7. **backout_reasons** - Reason tracking
8. **agent_targets** - Agent placement targets (optional)
9. **shift_assignments** - Marketing shift tracking

---

## 10. USER ROLES & PERMISSIONS

- **Admin**: Full access to all departments and reports
- **Manager**: Access to their department + team performance
- **Team Lead**: Access to their team's candidates and activities
- **Agent**: Access to their assigned candidates only
- **Trainer**: Access to training candidates
- **Executive**: Access to cross-department funnel analysis

---

## Summary

This system provides:
✅ Complete candidate journey tracking across 3+ departments
✅ Real-time activity logging with agent attribution
✅ Department-specific funnels and metrics
✅ Shift tracking for Marketing department
✅ Performance analytics and comparisons
✅ Backout tracking and analysis
✅ Custom date range filtering
✅ Export and reporting capabilities
✅ Role-based access control
