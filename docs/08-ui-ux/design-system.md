# UI / UX Design System Specification (Option A: Sovereign Oxford & Burnished Teal)

## 1. Design Philosophy
**UniSmart AI** implements an executive, high-contrast academic design system anchored in **Sovereign Oxford & Burnished Teal** (`frontend/src/styles/index.css`, Tailwind CSS v4 + Radix UI primitives + `lucide-react` + `recharts`), supporting seamless **Light Mode (Chancellor Porcelain)** and **Dark Mode (Sovereign Obsidian)**.

- **Solid Bento Physical Depth**: Cards (`.bento-card`, `.metric-card`, `.modal-surface`) use solid surface backgrounds paired with subtle hairline borders and crisp elevation—zero washed-out glass overlap.
- **Role-Consistent Action Hierarchy**: Standardized uniform sizing (`min-height: 2.375rem`, `border-radius: 0.75rem`) across `.btn-primary`, `.btn-ai`, `.btn-secondary`, `.btn-success`, `.btn-gold`, `.btn-danger`, `.btn-soft-*`, `.btn-icon`, and `.btn-tab`.
- **Accessibility First**: Light and Dark mode text tokens enforce WCAG 2.1 AA contrast (`text-emerald-700 dark:text-emerald-400`, `text-amber-700 dark:text-amber-400`, `text-rose-700 dark:text-rose-400`) alongside icons on every alert/badge.

---

## 2. Canonical Color Palette & CSS Tokens (`styles/index.css`)

```css
/* Light Mode (Chancellor Porcelain) */
:root {
  --background: 220 20% 97%;       /* #F6F7F9 Crisp Porcelain Ice */
  --foreground: 213 59% 11%;       /* #0B192C Deep Oxford Ink */
  --card: 0 0% 100%;               /* #FFFFFF Solid Card Surface */
  --primary: 180 83% 29%;          /* #0C8787 Imperial Precision Teal */
  --secondary: 214 32% 94%;        /* #EAF0F6 Elevated Porcelain Well */
  --muted-foreground: 213 20% 41%; /* #54667D Steel Blue-Gray */
  --destructive: 347 77% 41%;      /* #B81D3E Imperial Burgundy */
  --oxford: 214 61% 22%;           /* #16345C Official Oxford Navy */
  --champagne: 43 67% 46%;         /* #C59B27 Burnished Champagne Gold */
  --border: 216 28% 89%;           /* #DCE2EB Crisp Hairline */
  --radius: 0.75rem;
}

/* Dark Mode (Sovereign Obsidian) */
.dark {
  --background: 223 47% 4.5%;      /* #060A13 Rich Sovereign Obsidian */
  --foreground: 214 36% 96%;       /* #F1F5FA Crushed Pearl */
  --card: 221 46% 8.5%;            /* #0C1220 Solid Midnight Bento */
  --popover: 220 45% 11%;          /* #10192A Elevated Popover */
  --primary: 180 82% 34%;          /* #0F9E9E Luminous Precision Teal */
  --secondary: 220 42% 14%;        /* #152035 Elevated Slate-Navy */
  --muted-foreground: 214 20% 63%; /* #8E9FB5 Muted Pewter */
  --destructive: 348 72% 48%;      /* #D32245 Editorial Crimson */
  --champagne: 43 72% 54%;         /* #DFB437 Burnished Champagne Gold */
  --border: 220 36% 17%;           /* #1B273D Steel Hairline */
}
```

### Executive Chart Palette (`frontend/src/lib/chart-theme.js`)
- `teal`: `#10A6A6`, `sapphire`: `#2B5B9E`, `gold`: `#C59B27`, `slate`: `#64748B`, `emerald`: `#159E71`, `amber`: `#D4882A`, `crimson`: `#C94A5A`.

---

## 3. Typography & Utility Classes
- **Headings (`--font-heading`)**: `'Plus Jakarta Sans'`, tight tracking (`-0.025em`), `.text-gradient-primary` & `.text-gradient-ai`.
- **Body (`--font-body`)**: `'Inter'` with `cv02`/`cv03`/`cv04`/`cv11` stylistic alternates.
- **Monospace (`--font-mono`)**: `'JetBrains Mono'` for course codes, roll numbers, CGPA, and telemetry counters.
- **Reusable Primitive Classes**:
  - Surfaces: `.bento-card`, `.metric-card`, `.modal-surface`, `.modal-header`, `.modal-footer`, `.modal-well`, `.skeleton-shimmer`.
  - Form Controls: `.input-pro` (unified inputs/selects/textareas with `--ring` focus shadow).
  - Status Badges: `.badge-ai`, `.badge-success`, `.badge-warning`, `.badge-danger`, `.badge-honor`.
  - Shared Interactive Primitives: `DataTablePro` (`data-table-pro.jsx`), `confirmAction` (`confirm-dialog.jsx`), `CommandPalette` (`Ctrl+K`), `HotkeysModal` (`?`), `Breadcrumbs`.
