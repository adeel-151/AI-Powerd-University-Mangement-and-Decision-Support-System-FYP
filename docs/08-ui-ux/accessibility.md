# Accessibility & Inclusivity Guidelines (WCAG 2.1 AA)

## 1. Accessibility Commitment
**UniSmart AI** is designed to provide equitable access to all university members, including individuals with visual, motor, or cognitive impairments, adhering to **WCAG 2.1 Level AA** standards.

---

## 2. Implemented Accessibility Features

### 2.1 Color Contrast & Colorblindness Support
- **Contrast Ratios**: All text against background meets or exceeds a `4.5:1` contrast ratio; large text meets `3.0:1`.
- **Non-Color Indicators**: Critical alerts (such as < 75% attendance) never rely on color alone. They are accompanied by explicit text labels (`[DEBARRED RISK]`) and warning icons (`⚠️`).

### 2.2 Keyboard Navigation & Focus Management
- **Full Tab Traversal**: All interactive controls (buttons, links, inputs, dropdowns) are navigable using standard `Tab`, `Shift+Tab`, and `Enter`/`Space` keystrokes.
- **Focus Rings**: High-visibility focus indicator rings (`ring-2 ring-primary ring-offset-2`) are rendered around active elements.
- **Modal Focus Trapping**: Modals trap focus within the active dialog, returning focus to the trigger button upon closing via `Escape`.

### 2.3 Screen Reader Compatibility (ARIA)
- **Radix UI Primitives**: Built upon headless, accessible Radix UI components with native ARIA attributes (`aria-expanded`, `aria-haspopup`, `aria-controls`).
- **Live Regions**: Dynamic updates (e.g., real-time WebSocket toast notifications) are announced via `aria-live="polite"`.
- **Form Labels**: Every input possesses an explicit HTML `<label for="...">` association.
