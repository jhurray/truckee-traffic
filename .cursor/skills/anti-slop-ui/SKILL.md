---
name: anti-slop-ui
description: Enforce high-craft, non-generic frontend UI engineering grounded in Vercel Web Interface Guidelines and anti-slop design standards. Use when designing, building, auditing, or refactoring web interfaces, layouts, typography, color systems, responsive views, or accessible React and Tailwind CSS components.
---

# Anti-Slop UI Craft & Web Interface Guidelines

**Core principle:** Every visual element, surface, border, badge, and word must earn its place. Avoid statistically average AI-template defaults; commit to a product-specific visual direction, dense scannable hierarchy, real keyboard/focus ergonomics, and verified rendered output.

---

## 1. Visual Direction & Anti-Slop Prohibitions

Before writing markup, define the interface's **purpose**, **primary user task**, and **two-word aesthetic tone** (e.g., *Alpine Telemetry*, *Broadcast Control*, *Swiss Editorial*). "Clean modern" is not a tone.

### Avoid Generic AI-Template Patterns
- **No decorative hero bloat on utility apps:** Operational dashboards and tools must surface primary content above the fold on both desktop (`1440×900`) and mobile (`390×844`). Do not burn 500–700px on marketing-style hero banners, prose paragraphs, or empty helper boxes.
- **No default AI palette:** Never default to Tailwind `indigo-500` / `violet-500` / `purple-500` or `from-indigo-500 to-purple-600` gradients. Choose a purposeful surface system and reserve semantic accents strictly for live state, safety, or primary focus.
- **No redundant card-in-card nesting:** Use subtle hairline borders (`border-white/10`) and tonal surface elevation (`canvas -> surface -> elevated`) rather than wrapping every control group in heavy `rounded-3xl shadow-lg` white boxes.
- **No badge/pill spam:** Never stack multiple noisy uppercase pills over imagery or repeat obvious labels (e.g., an `OPEN` badge on every clickable card). Keep badges quiet, truthful, and non-occluding.
- **No filler copy or dead controls:** Never render disabled placeholder buttons that explain why a control does not apply (omit inapplicable controls instead). Remove duplicate headings and instructional boilerplate.
- **No generic hover gimmicks:** Avoid blanket `hover:-translate-y-1 hover:shadow-xl` on cards and never use `transition-all`. List exact animated properties (`transition-colors`, `transition-opacity`, `transition-transform`).

---

## 2. Layout, Density & Responsiveness

- **Above-the-fold priority:** Navigation + primary controls should stay compact (≤112px combined sticky chrome on desktop) so real data/media owns the first viewport.
- **Single coherent shell:** Share navigation chrome and visual language across views; switching views should shift layout density, not swap into an unrelated theme.
- **Flex/Grid truncation hygiene:** Add `min-w-0` on flex children and `truncate` or `line-clamp-*` on dynamic titles so narrow columns never overflow or clip badges off-screen.
- **Responsive layout shifts, not shrunk grids:** When a fixed-viewport desktop grid (like a monitor wall or split map) becomes unreadable below `768px`, switch to a purposeful mobile layout (scrollable 1–2 column stack or map + list) instead of squishing micro-tiles.
- **Empty & error states:** Always render a clear, actionable empty state (e.g., one-click filter reset) and error recovery control (e.g., retry button).
- **Safe areas & scroll containment:** Prevent horizontal overflow (`overflow-x-clip`), use `overscroll-behavior: contain` inside dialogs/popovers/drawers, and set `color-scheme: dark` on `:root` for dark-first apps so scrollbars and native controls match.

---

## 3. Typography & Micro-Copy

- **Intentional pairing:** Avoid unconsidered `Inter`/`Roboto`/`Arial` defaults; preserve or choose a distinctive display/UI font paired with a crisp monospace font for telemetry, counts, timestamps, and identifiers.
- **Tabular numerals:** Apply `tabular-nums` (`font-variant-numeric: tabular-nums`) to all live counters, timestamps, and coordinates so numbers never jitter.
- **Punctuation & casing:** Use true ellipsis `…` (`Loading…`, `Search cameras…`), avoid raw parser artifacts (`**`), use numerals for counts (`21 live`), and use `text-wrap: balance` on multi-line headings.
- **Specific action labels:** Write direct, specific labels (`Start stream`, `Stop all`, `Reset filters`) instead of vague filler.

---

## 4. Accessibility, Focus & Interaction Craft (Vercel Web Interface Guidelines)

- **Headless accessible primitives first:** Prefer proven unstyled behavior libraries (such as `@ui-sdk/react` + `@ui-sdk/core` for Dialog, Popover, Tabs, Select, Collapsible) over hand-rolled `div` modals, custom dropdowns, or click handlers without keyboard support.
- **Tailwind CSS v4 + `@ui-sdk/react` layering:** Always declare `@layer ui-sdk;` **above** `@import 'tailwindcss';` in the global stylesheet and style component states via `data-slot` and data-state variants (`data-open:`, `data-selected:`, `data-highlighted:`, `data-pressed:`).
- **Visible keyboard focus:** Never strip focus outlines (`outline-none`) without a crisp `:focus-visible` ring replacement (`focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70`).
- **Accessible names:** Every icon-only button requires `aria-label`; decorative icons require `aria-hidden="true"`; form inputs require an associated `<label>` or `aria-label` plus `autoComplete="off"` on search fields.
- **URL-synced state:** Reflect primary view state in the URL so tabs and modes remain shareable and reload-safe.
- **Motion discipline:** Honor `prefers-reduced-motion: reduce` (disable pulse animations and transitions), animate compositor-friendly properties (`transform`, `opacity`) or measured collapsible heights cleanly, and keep animations interruptible.
- **Touch ergonomics:** Apply `touch-action: manipulation` on interactive controls and provide tap/click + keyboard alternatives for every hover-only affordance.

---

## 5. Mandatory Verification Checklist

Before finishing any UI change:
1. **Static verification:** Typecheck, lint, and production build pass cleanly.
2. **Real visual inspection:** Render and inspect screenshots across desktop (`1440×900`) and mobile (`390×844`) for every modified view—verify above-the-fold framing, text truncation, contrast, badge placement, and zero clipping or overlap.
3. **Interactive & a11y pass:** Verify keyboard navigation (Tab, Enter/Space, Arrow keys, Escape), focus visibility, empty states, and clean resource teardown on close/unmount.
