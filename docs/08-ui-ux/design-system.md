# UI / UX Design System Specification

## 1. Design Principles
**UniSmart AI** delivers an enterprise-grade academic user experience combining visual polish, clarity, high information density, and responsive fluidity. Built using **Tailwind CSS v4** and **shadcn/ui** (Radix UI primitives).

- **Clarity Over Clutter**: Academic interfaces require fast scanning of complex tabular data (attendance, timetables, grade curves).
- **Consistent Hierarchy**: Every page follows a unified layout: Page Header -> KPI Metrics -> Primary Action Area -> Data Table / Detail Cards.
- **Accessible Contrast**: All text elements meet WCAG 2.1 AA standards (minimum 4.5:1 contrast against backgrounds).

---

## 2. Color Palette & Semantic Tokens

```css
/* Color Tokens (Tailwind CSS v4 / HSL Variables) */
:root {
  /* Brand Primary: Deep University Sapphire */
  --primary: 221.2 83.2% 53.3%;          /* #2563EB */
  --primary-foreground: 210 40% 98%;

  /* Secondary: Slate Indigo */
  --secondary: 215 27.9% 16.9%;        /* #1E293B */
  --secondary-foreground: 210 40% 98%;

  /* Backgrounds */
  --background: 210 40% 98%;           /* #F8FAFC (Clean Off-White) */
  --foreground: 222.2 84% 4.9%;        /* #020817 (Rich Charcoal) */

  /* Surface Cards */
  --card: 0 0% 100%;                   /* Pure White */
  --card-foreground: 222.2 84% 4.9%;

  /* Semantic Alerts */
  --destructive: 0 84.2% 60.2%;        /* Red for <75% attendance alert & errors */
  --warning: 38 92% 50%;               /* Amber for pending drafts & warnings */
  --success: 142.1 76.2% 36.3%;        /* Green for present status & passing grade */

  /* Borders & Dividers */
  --border: 214.3 31.8% 91.4%;
  --radius: 0.5rem;                    /* 8px modern rounded corner */
}
```

---

## 3. Typography
- **Primary Font Family**: `Inter, system-ui, -apple-system, sans-serif`
- **Monospace Font**: `JetBrains Mono, Menlo, monospace` (for roll numbers, course codes, timetable slots).
- **Scale**:
  - `Display / H1`: 2rem (32px), Font Weight 700.
  - `H2 (Section Header)`: 1.5rem (24px), Font Weight 600.
  - `H3 (Card Title)`: 1.125rem (18px), Font Weight 600.
  - `Body`: 0.875rem (14px), Font Weight 400.
  - `Caption / Badges`: 0.75rem (12px), Font Weight 500.

---

## 4. UI Component Library (shadcn/ui Primitives)
- **Buttons**: Primary, Secondary, Destructive, Outline, Ghost, Link variants.
- **Data Tables**: Paginated, sortable columns, search filter bar, and status pills.
- **Dialogs & Drawers**: Focus-trapped accessible modals for roll calls and question drafting.
- **Badge Pills**: Green (`Present`), Red (`Absent`), Yellow (`Late`), Blue (`Excused`).
