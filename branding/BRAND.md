# Hired: Brand Guidelines

> **Source of truth for every visual decision in this repo.** Humans and AI agents must follow this file.
> Do not invent colors, fonts, logo variants or icon styles. If something is missing, propose an addition to this file first, then implement it.

Last updated: 2026-12-11

---

## 1. Identity

- **Product name:** Hired
- **Stylized wordmark:** `h!red` (lowercase, with an exclamation mark replacing the "i"). It exists **only inside the logo artwork**.
- In all text (UI copy, page titles, `<title>`, docs, emails, README, commit messages, alt text) write **"Hired"**. Never type `h!red` as text.
- **Personality:** modern, confident, clean, high-contrast. Energetic but restrained: coral is a spark, not a flood.
- **Visual summary:** crisp off-white canvas, pure white cards, deep charcoal typography and navigation, electric coral used sparingly for action and emphasis.

---

## 2. Logo

### Variants

| Variant                 | Use                                            | Source file                             | Component usage                    |
| ----------------------- | ---------------------------------------------- | --------------------------------------- | ---------------------------------- |
| Full wordmark           | Navbar, auth pages, landing, README            | `branding/hired-logo-full.svg`          | `<Logo />`                         |
| Full wordmark, reversed | On charcoal (`#1E293B`) backgrounds            | `branding/hired-logo-full_reversed.svg` | `<Logo reversed />`                |
| Icon `h!`               | Compact spaces on light backgrounds            | `branding/hired-icon_nobox.svg`         | `<Logo variant="icon" />`          |
| Icon `h!`, reversed     | Compact spaces on charcoal (collapsed sidebar) | `branding/hired-icon_noboxreversed.svg` | `<Logo variant="icon" reversed />` |
| Icon `h!`, boxed        | App icon, favicon, avatar-like spots           | `branding/hired-icon_box.svg`           | `<Logo variant="icon" boxed />`    |

Files with `_reversed` have light letters for charcoal backgrounds; the others have charcoal letters. The full wordmark files are cropped tight to the artwork. The icon files are 512×512 squares with built-in padding around the `h!`; `Logo.jsx` crops the plain icon to the artwork so it lines up with text. `Logo.jsx` holds a copy of the path data, so after changing a master file, regenerate the paths in `Logo.jsx` too.

### Rules

- The wordmark is **outlined vector paths**, not live text. Never recreate it by typing `h!red` in HTML/CSS with any font.
- The `!` is **always** coral `#FF5A5F`. The rest is charcoal `#1E293B` on light backgrounds, or light `#F8FAFC` (the `nav-text` color) in the reversed variants. These are the only approved colorways.
- Boxed icon colors are exactly as defined in `branding/hired-icon_box.svg` (charcoal box, light `h`, coral `!`). Do not alter them.
- Do **not**: recolor, stretch, skew, rotate, outline, add shadows or gradients, change the font, change letter spacing, or place on busy backgrounds or low-contrast fills.
- Keep generous negative space around the logo.
- Proposed defaults (adjust once final files exist): clear space on every side equals the height of the `!` glyph; minimum width 80px for the full wordmark, 16px for the icon.
- Implementation: a single `frontend/src/components/Logo.jsx` renders inline SVG, takes `variant`, `boxed`, `reversed`, `className` props, and sets `role="img"` and `aria-label="Hired"`. Colors are hardcoded inside the component, not passed in and not `currentColor`.

---

## 3. Color

Hex values are canonical. shadcn generated `src/index.css` with OKLCH values; hex values work in the same CSS variables, so replace them with the hex values below (no conversion needed). This file stays the reference.

### 3.1 Brand: Electric Coral

| Token               | Hex       | Usage                                                                        |
| ------------------- | --------- | ---------------------------------------------------------------------------- |
| `coral`             | `#FF5A5F` | Primary buttons, the logo `!`, active indicators, key highlights, focus ring |
| `coral-hover`       | `#FF6F73` | Hover state of coral fills                                                   |
| `coral-pressed`     | `#FF8589` | Pressed/active state of coral fills                                          |
| `coral-tint`        | `#FFF1F1` | Subtle highlighted backgrounds, Interview badge background                   |
| `coral-tint-border` | `#FFD3D4` | Borders on coral-tint surfaces                                               |
| `coral-text`        | `#CF2F35` | Coral **as text** on light backgrounds (links, small highlights)             |

Rules:

- Coral is used **sparingly**. If a screen has more than one or two coral elements competing for attention, remove some.
- Plain `#FF5A5F` on white has only about 3:1 contrast, so it is **never used for body text or small text**. Use `coral-text` for text, `coral` for fills and shapes.
- Hover and pressed states **lighten** (not darken), so that charcoal labels keep their contrast on the button.

### 3.2 Neutrals (slate scale)

| Token            | Hex       | Usage                                                         |
| ---------------- | --------- | ------------------------------------------------------------- |
| `background`     | `#F8FAFC` | App canvas / page background                                  |
| `surface`        | `#FFFFFF` | Cards, popovers, inputs, dialogs                              |
| `charcoal`       | `#1E293B` | Primary text, navigation background                           |
| `charcoal-hover` | `#334155` | Hover/active background inside charcoal navigation            |
| `text-secondary` | `#475569` | Secondary text, descriptions, table headers                   |
| `text-subtle`    | `#64748B` | Icons, timestamps, placeholder. Not for essential information |
| `text-disabled`  | `#94A3B8` | Disabled text only                                            |
| `surface-muted`  | `#F1F5F9` | Muted backgrounds, hover on ghost items, skeletons            |
| `border`         | `#E2E8F0` | Default borders and dividers                                  |
| `border-strong`  | `#CBD5E1` | Emphasized borders                                            |
| `input-border`   | `#94A3B8` | Form field borders                                            |

### 3.3 Navigation (on charcoal)

| Token                  | Hex       | Usage                                   |
| ---------------------- | --------- | --------------------------------------- |
| `nav-bg`               | `#1E293B` | Sidebar / navbar background             |
| `nav-text`             | `#F8FAFC` | Nav text on charcoal                    |
| `nav-text-muted`       | `#CBD5E1` | Inactive nav items on charcoal          |
| `nav-hover-bg`         | `#334155` | Hover and active item background        |
| `nav-active-indicator` | `#FF5A5F` | 3px active bar and/or active icon color |

### 3.4 Semantic colors

| Token          | Hex                     | Usage                                                           |
| -------------- | ----------------------- | --------------------------------------------------------------- |
| `success`      | `#16A34A`               | Success icons, dots                                             |
| `success-text` | `#166534`               | Success text                                                    |
| `success-bg`   | `#ECFDF3`               | Success backgrounds                                             |
| `error`        | `#B91C1C`               | Errors and destructive actions (deliberately darker than coral) |
| `error-bg`     | `#FEF2F2`               | Error backgrounds                                               |
| `error-border` | `#FECACA`               | Error borders                                                   |
| `warning-text` | `#B45309`               | Reserved for later (reminders)                                  |
| `warning-bg`   | `#FFFBEB`               | Reserved for later (reminders)                                  |
| `overlay`      | `rgba(30, 41, 59, 0.4)` | Modal scrim                                                     |

Error states must **never rely on color alone**: always add an icon and a message, so they cannot be confused with coral UI.

### 3.5 Application status colors

Used by `StatusBadge`. Every status shows **icon + label + color**, never color alone.

| Status    | Lucide icon     | Badge background | Badge text | Dot / accent | Style                    |
| --------- | --------------- | ---------------- | ---------- | ------------ | ------------------------ |
| Applied   | `Send`          | `#FFFFFF`        | `#334155`  | `#64748B`    | Outlined (1px `#CBD5E1`) |
| Interview | `CalendarClock` | `#FFF1F1`        | `#CF2F35`  | `#FF5A5F`    | Filled, active state     |
| Offer     | `CircleCheck`   | `#ECFDF3`        | `#166534`  | `#16A34A`    | Filled                   |
| Rejected  | `CircleX`       | `#F1F5F9`        | `#475569`  | `#94A3B8`    | Filled, muted            |

---

## 4. Typography

| Role           | Font                  | Weights       | Use                                                               |
| -------------- | --------------------- | ------------- | ----------------------------------------------------------------- |
| Display        | **Plus Jakarta Sans** | 600, 700, 800 | Page titles, section headings, card titles, hero text             |
| Body (default) | **Inter**             | 400, 500, 600 | Paragraphs, forms, tables, buttons, all general UI copy           |
| Accent         | **Space Grotesk**     | 500, 600      | Stat/KPI numbers, status badges, small uppercase labels, counters |

Rules:

- Space Grotesk is for the places listed above only. Do not use it for paragraphs or headings.
- Always lowercase-style geometric feel in headings: no all-caps headings. Small uppercase labels (accent font, with letter spacing) are allowed.
- Fonts are self-hosted with the `@fontsource-variable/*` packages (already installed), imported once in `src/main.jsx`. Do not load them from the Google Fonts CDN. The variable packages register the families as `Inter Variable`, `Plus Jakarta Sans Variable` and `Space Grotesk Variable`.
- Tailwind v4 mapping, in `src/index.css` (there is no `tailwind.config.js`). If shadcn already defines `--font-sans` in an `@theme` block, edit that line instead of adding a duplicate:

```css
@theme inline {
  --font-sans: "Inter Variable", sans-serif; /* default body font → font-sans */
  --font-display: "Plus Jakarta Sans Variable", sans-serif; /* → font-display */
  --font-accent: "Space Grotesk Variable", sans-serif; /* → font-accent */
}
```

- Suggested scale: page title 30/36 (display, 700); section title 20/28 (display, 700); card title 16/24 (display, 600); body 14/20 or 16/24 (Inter, 400); caption 12/16 (Inter, 500).

---

## 5. Layout, shape and elevation

- **Canvas:** `background` `#F8FAFC`. **Cards:** `surface` `#FFFFFF` with a 1px `border` `#E2E8F0`.
- **Radius:** base `--radius: 0.75rem` (12px). Buttons and inputs `rounded-lg`, cards and dialogs `rounded-xl`. Keep it consistent with the rounded box of the boxed icon.
- **Elevation:** prefer borders over shadows. At most `shadow-sm` on cards. No heavy drop shadows.
- **No gradients** (complex or decorative). Flat fills only.
- **Spacing:** 4px grid, generous whitespace, comfortable padding in cards.
- **Focus ring:** 2px coral (`#FF5A5F`) with 2px offset, visible on every interactive element.
- **One accent only:** coral. Do not introduce blue, purple or other accent colors. Green appears only for the Offer status and success states.

### 5.1 App frame (logged-in pages)

- **Top bar:** `surface` white with `shadow-sm`, sticky at the top, so it sits above the off-white page; the full wordmark on the left, the account menu (initial avatar, name, "Log out") on the right. It holds no page links.
- **Floating bottom navigation** (`BottomNav`): a `nav-bg` pill plus a separate coral + circle, centered together, floating above the page (`bottom` 16px or the phone's safe area, whichever is larger), 1px `nav-hover-bg` border and a soft `shadow-lg` tinted charcoal at 20% opacity. This is the one exception to the `shadow-sm` limit, because the pill floats over the page.
  - Destinations show a 20px icon with a visible label; inactive items use `nav-text-muted`, the active one `nav-text` with a coral icon and a 3px coral bar.
  - The pill holds only the page links (Applications, Upcoming, Insights), each with the same fixed width (80px).
  - "Add application" floats on its own to the right of the pill, 8px apart: a coral circle, exactly as tall as the pill (both have an explicit 70px height so they match in every browser), a charcoal `+`, and the same soft shadow. It is the only coral fill in the navigation, and new links never move it.
  - Pages leave 128px of bottom padding so the pill never covers content.
- **Charts (Insights):** plain HTML bars, no chart library. Bars are `charcoal` on a `surface-muted` track; only the current week is coral. Status rows are identified by their `StatusBadge`, never by bar color. Numbers use `font-accent`.
- **Scrollbar:** `html` has `scrollbar-gutter: stable`, so pages do not shift sideways between long and short pages.

---

## 6. Component library and icons

### shadcn/ui

- Add components with the CLI (`npx shadcn@latest add <component>`) instead of writing them by hand. They live in `frontend/src/components/ui/`.
- Theme through the CSS variables, not by hardcoding colors in components. Mapping (hex canonical):

| shadcn variable                              | Value     |
| -------------------------------------------- | --------- |
| `--background`                               | `#F8FAFC` |
| `--foreground`                               | `#1E293B` |
| `--card` / `--popover`                       | `#FFFFFF` |
| `--card-foreground` / `--popover-foreground` | `#1E293B` |
| `--primary`                                  | `#FF5A5F` |
| `--primary-foreground`                       | `#1E293B` |
| `--secondary`                                | `#F1F5F9` |
| `--secondary-foreground`                     | `#1E293B` |
| `--muted`                                    | `#F1F5F9` |
| `--muted-foreground`                         | `#475569` |
| `--accent`                                   | `#F1F5F9` |
| `--accent-foreground`                        | `#1E293B` |
| `--destructive`                              | `#B91C1C` |
| `--destructive-foreground`                   | `#FFFFFF` |
| `--border`                                   | `#E2E8F0` |
| `--input`                                    | `#94A3B8` |
| `--ring`                                     | `#FF5A5F` |
| `--radius`                                   | `0.75rem` |
| `--sidebar`                                  | `#1E293B` |
| `--sidebar-foreground`                       | `#F8FAFC` |
| `--sidebar-primary`                          | `#FF5A5F` |
| `--sidebar-primary-foreground`               | `#1E293B` |
| `--sidebar-accent`                           | `#334155` |
| `--sidebar-accent-foreground`                | `#F8FAFC` |
| `--sidebar-border`                           | `#334155` |
| `--sidebar-ring`                             | `#FF5A5F` |

- Primary buttons: coral fill with **charcoal** label text (`#1E293B` on `#FF5A5F` is about 4.8:1; white on coral is only about 3:1 and fails for normal-size text). White labels on coral are allowed only for text 18.66px bold or larger.
- Secondary buttons: white surface with `border` outline. Ghost buttons: transparent with `surface-muted` hover.
- `accent` in shadcn is mapped to a neutral on purpose, so menus and ghost items do not turn coral.

### Lucide icons (`lucide-react`)

- The only icon library. Do not mix in other icon sets or emoji as UI icons.
- Sizes: 16px inline with text, 20px in buttons and navigation, 24px in empty states.
- Default stroke width. Icons inherit `currentColor`: charcoal or `text-subtle` by default, coral only for an active or selected state.
- Verify icon names against the installed lucide-react version.

---

## 7. Accessibility baseline

- Body text must meet WCAG AA contrast (4.5:1). Charcoal on white or off-white is about 14:1.
- Never use plain coral `#FF5A5F` for small text. Use `coral-text` or a charcoal label.
- Status and errors always include an icon and text, never color alone.
- Every interactive element has a visible focus state and a minimum 40px touch/click target.
- Logo has `aria-label="Hired"`. Decorative icons use `aria-hidden="true"`.

---

## 8. Where things live

```
branding/                         master logo files + this file (never bundled)
frontend/public/                  favicon.svg, favicon.ico, apple-touch-icon.png, og-image.png
frontend/src/components/Logo.jsx  the only place the logo is rendered
frontend/src/components/ui/       shadcn components (generated by the CLI)
frontend/src/index.css            Tailwind v4 config: CSS variables (sections 3 and 6) and @theme tokens (fonts, brand colors)
frontend/src/main.jsx             @fontsource-variable font imports
```

The files in `frontend/public/` are made from the master files with `rsvg-convert`; regenerate them after a logo change:

- `favicon.svg`: a copy of `hired-icon_box.svg`.
- `favicon.ico`: `hired-icon_box.svg` at 16, 32 and 48 px, as PNG images in one ICO file.
- `apple-touch-icon.png`: `hired-icon_box.svg` at 180 px with square corners (iOS rounds them itself and turns transparent corners black).
- `og-image.png`: 1200×630 link preview: `background` `#F8FAFC`, the full wordmark 560 px wide, and "Track every job application in one place." in Inter 500, 40 px, `text-secondary`.

---

## 9. Quick rules for agents

1. Read this file before touching any UI, style, color, font, icon or logo.
2. Use tokens (CSS variables / Tailwind classes), never raw hex values in components. The hex values live in `index.css` only.
3. Do not add colors, fonts, shadows or gradients that are not defined here. Ask or propose an update to this file first.
4. Use shadcn components and lucide icons. Do not write custom replacements for what shadcn already provides.
5. Coral is rare. When unsure, use charcoal or a neutral.
6. Write the product name as "Hired" in all text. `h!red` appears only in the logo artwork.
