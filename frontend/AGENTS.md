# frontend/AGENTS.md

Applies to everything in `frontend/`. The root `AGENTS.md` also applies.

## Commands (run inside frontend/)

```bash
npm run dev                        # dev server, http://localhost:5173
npm run build                      # production build, must pass with no errors
npm run lint                       # ESLint
npx shadcn@latest add <component>  # add a shadcn component
npx shadcn@latest info             # shows the shadcn setup (style, base, aliases)
```

## Stack facts that matter

- JavaScript only: `.jsx` for components, `.js` for everything else. No TypeScript.
- Tailwind CSS v4 is configured in CSS. There is no `tailwind.config.js`: do not create one. Theme tokens live in `src/index.css` (`:root` variables and `@theme` blocks).
- Import alias: `@/` points to `src/`. Use it for all non-relative imports.
- Class helper: `import { cn } from "@/lib/utils"` (re-exports the `cn` package). Do not install `clsx` or `tailwind-merge`.
- Fonts come from the installed `@fontsource-variable/*` packages, imported once in `src/main.jsx`.

## shadcn/ui: Base UI variant, NOT Radix

This project uses shadcn's Base UI variant (style `base-vega`). Most online examples and model training data use Radix patterns, which do not work here.

- Add components with the CLI only. Never hand-write a component shadcn provides. They are generated into `src/components/ui/`.
- Composition uses the `render` prop, never `asChild`:

  ```jsx
  // Correct (Base UI)
  <Button render={<Link to="/applications/new" />} nativeButton={false}>
    Add application
  </Button>

  // Wrong (Radix pattern): do not use
  <Button asChild>
    <Link to="/applications/new">Add application</Link>
  </Button>
  ```

- When `render` turns a Button into a non-button element (a link), add `nativeButton={false}`.
- Other components also differ from Radix (Select, Accordion, ToggleGroup, Slider). Before using a component for the first time, read its Base UI docs at `https://ui.shadcn.com/docs/components/base/<component>.md` and follow the patterns in the generated files in `src/components/ui/`.
- Never import from `@radix-ui/*`.
- Theme through CSS variables only. Do not hardcode colors inside `src/components/ui/` files.

## Styling: details in branding/BRAND.md

Read `branding/BRAND.md` before any UI work. Non-negotiables:

- Use tokens (Tailwind classes mapped to CSS variables), never raw hex values in components.
- Coral is rare: primary action, active state, key highlight. When unsure, use charcoal or a neutral.
- Primary buttons: coral background with charcoal label text.
- No gradients. No heavy shadows (at most `shadow-sm`). Prefer borders.
- Fonts: `font-display` for headings, the default (`font-sans`, Inter) for body and UI, `font-accent` only for numbers, badges and small labels.
- Status badges always show icon + label + color, as defined in BRAND.md section 3.5.
- Icons: `lucide-react` only, 16px inline, 20px in buttons and navigation, 24px in empty states.
- The logo is rendered only through `<Logo />`. Never type `h!red` as text.

## Structure

```
src/
  components/      Navbar, BottomNav, ApplicationCard, AddToCalendarLink, NeedsAttention, StatusBadge,
                   ProtectedRoute, Logo, AiImport, EmailSuggestion, CollapsibleCard,
                   DeleteApplicationButton, ApplicationBoard, BoardCard, SmartPaste,
                   FollowUpDraft, AiNotice, JobInterestsPicker, InboxSuggestions, MailboxCard,
                   PageColumns (main column + side column on wide screens), UpcomingCalendar,
                   PageLoading (shown while a page loads on demand)
  components/ui/   shadcn components (generated)
  pages/           Login, Register, Account, Dashboard, ApplicationDetail, ApplicationForm, Upcoming, Insights,
                   Discover, Welcome
  layouts/         MainLayout (logged-in pages), AuthLayout (login/register)
  services/        api.js (fetch wrapper), authService.js, applicationService.js, aiService.js,
                   eventService.js, discoverService.js, calendarService.js, inboxService.js
  context/         AuthContext.jsx
  hooks/           useAuth.js
  lib/             utils.js (cn helper), dates.js (date helpers), statuses.js (status list),
                   timeline.js (status history -> timeline steps, days to first answer, interviews awaiting an update),
                   sorting.js (dashboard sort options), board.js (board columns),
                   images.js (screenshot checks, Base64), suggestions.js (AI suggestion -> form changes)
```

New files go into the matching folder. Ask before adding a new top-level folder in `src/`.

## Routes

| Path                     | Page                     | Access                                         |
| ------------------------ | ------------------------ | ---------------------------------------------- |
| `/login`                 | Login                    | Public (redirects to `/` if already logged in) |
| `/register`              | Register                 | Public (redirects to `/` if already logged in) |
| `/`                      | Dashboard                | Logged in                                      |
| `/applications/new`      | ApplicationForm (create) | Logged in                                      |
| `/applications/:id`      | ApplicationDetail        | Logged in                                      |
| `/applications/:id/edit` | ApplicationForm (edit)   | Logged in                                      |
| `/upcoming`              | Upcoming                 | Logged in                                      |
| `/insights`              | Insights                 | Logged in                                      |
| `/discover`              | Discover                 | Logged in (search in `?q=`)                    |
| `/welcome`               | Welcome                  | Logged in (shown after registering: job interests) |
| `/account`               | Account                  | Logged in (account menu: change password, job interests, calendar subscription, email sync mailbox, Discover sharing, delete account) |

## Talking to the backend

- All HTTP requests go through `src/services/api.js`. Pages and components never call `fetch` directly.
- Use the relative base path `/api`. Never hardcode `http://localhost:8080` in app code; the dev proxy handles it.
- Authentication is a session cookie (HttpOnly). Never store tokens or user data in `localStorage` or `sessionStorage`.
- `AuthContext` loads the current user with `GET /api/auth/me` on startup and exposes it through `useAuth()`.
- A `401` from any request: clear the user and redirect to `/login`.
- Errors arrive as `{ "error": "message" }`. Show the message to the user; never show raw technical errors.
- `docs/API.md` is the contract for paths, request bodies and responses. Do not invent fields.

## Dev proxy (vite.config.js)

`vite.config.js` must look like this. The `cookiePathRewrite` line is required: WildFly sets the session cookie for `/hired`, and without the rewrite the browser would not send it to `/api` requests.

```js
import path from "path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "./src") } },
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:8080/hired",
        changeOrigin: true,
        cookiePathRewrite: { "/hired": "/" },
      },
    },
  },
});
```

## Accessibility

- Every input has a visible label. Icon-only buttons have an `aria-label`. Decorative icons get `aria-hidden="true"`.
- Keep the visible focus ring on all interactive elements.

## Do not

- Add npm packages without asking.
- Use `asChild` or `@radix-ui/*` imports.
- Create `tailwind.config.js`.
- Store auth data in browser storage.
- Write raw hex colors in components.
