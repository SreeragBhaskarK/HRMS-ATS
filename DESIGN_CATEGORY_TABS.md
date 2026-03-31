# Category-Based Leads Tab Design

## Current UI (To Be Replaced)

```
┌─────────────────────────────────────────────────────────┐
│ Manage Leads                                            │
├─────────────────────────────────────────────────────────┤
│ Filters                                                 │
│ [Name] [Status] [Added By] [Email] [Phone]             │
│ [Search] [Reset] [Save]                                │
├─────────────────────────────────────────────────────────┤
│ [New Lead] [Columns] [Adjust] [Order] [25] [Export]   │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  Total Leads    Open        Won         Lost            │
│     49          43          4           2               │
│                                                         │
├─────────────────────────────────────────────────────────┤
│ Leads Table (showing all 49 leads)                      │
└─────────────────────────────────────────────────────────┘
```

## NEW UI (Category-Based Tabs)

```
┌─────────────────────────────────────────────────────────┐
│ Manage Leads                                            │
├─────────────────────────────────────────────────────────┤
│ Filters                                                 │
│ [Name] [Status] [Added By] [Email] [Phone]             │
│ [Search] [Reset] [Save]                                │
├─────────────────────────────────────────────────────────┤
│ [New Lead] [Columns] [Adjust] [Order] [25] [Export]   │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  [Pipeline]  [Onboarded]  [Backout]  [Placed]          │
│      25          12          8         4                │
│                                                         │
├─────────────────────────────────────────────────────────┤
│ Leads Table (showing only leads from selected category) │
└─────────────────────────────────────────────────────────┘
```

## Key Changes

### 1. Tab Structure

- **Old**: Total Leads | Open | Won | Lost
- **New**: Pipeline | Onboarded | Backout | Placed

### 2. Tab Behavior

- Each tab shows count of leads in that category
- Clicking a tab filters the leads table below
- Default tab: "Pipeline" (first category)
- Active tab is highlighted/underlined

### 3. Leads Table Filtering

- When "Pipeline" tab is active → Show only leads in Pipeline category
- When "Onboarded" tab is active → Show only leads in Onboarded category
- When "Backout" tab is active → Show only leads in Backout category
- When "Placed" tab is active → Show only leads in Placed category

### 4. Visual Styling

- Tab bar similar to current design
- Active tab: Bold text + underline/border-bottom
- Inactive tabs: Regular text, lighter color
- Count displayed below tab name (optional) or next to it
- Smooth transition when switching tabs

## Implementation Steps

1. **Backend**: Add API procedure to get leads count by category
2. **Frontend**:
   - Remove old status tabs (Total Leads, Open, Won, Lost)
   - Add new category tabs (Pipeline, Onboarded, Backout, Placed)
   - Add state to track selected category
   - Update leads query to filter by selected category
   - Update table to show filtered leads

## Database Mapping

- **Pipeline** → category_id = 1
- **Onboarded** → category_id = 2
- **Backout** → category_id = 3
- **Placed** → category_id = 4

(Note: Currently leads don't have categoryId, but we'll use category names for filtering)
