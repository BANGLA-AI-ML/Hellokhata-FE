# HelloKhata Frontend (`Hellokhata-FE`) — Workspace Rules & AI Agent Guide

This document is the authoritative engineering and UI/UX rulebook for AI agents working in `Hellokhata-FE`. Read and follow these rules before creating or modifying any component, page, hook, or stylesheet.

---

## 1. Architecture & Tech Stack Overview

- **Framework**: Next.js (App Router) + React + TypeScript
  - `src/app/(dashboard)/`: Main HelloKhata ERP web dashboard modules (`sales`, `purchases`, `parties`, `inventory`, `finance`, `hrm`, `reports`, `reminders`, `sms`, `ai`, `settings`)
  - `src/app/(sme-store)/`: Offline-first mobile-frame SME Store (`@capacitor-community/sqlite` + `jeep-sqlite`)
  - `src/app/(auth)/`: Authentication flows (`login`, `register`, OTP, password reset)
- **Styling**: Tailwind CSS v4 (`@tailwindcss/postcss`) configured in `src/app/globals.css`
- **UI Primitives**: Radix UI / `shadcn/ui` in `src/components/ui/*`, shared ERP widgets in `src/components/common/*`, and dashboard primitives (`KPICard`, `Badge`) in `src/components/ui/premium.tsx`
- **Data & State**:
  - Server state: TanStack React Query (`src/hooks/api/use*.ts`) + Axios client (`src/lib/axios.ts`) + service modules (`src/services/*.services.ts`)
  - Client state: Zustand (`src/stores/*`)
- **Notifications**: `toast` from `sonner`
- **Localization**: Bilingual English & Bangla via `useAppTranslation()` (`isBangla`, `t`), `useCurrency()`, and `useDateFormat()` from `@/hooks/useAppTranslation`

---

## 2. CRITICAL Layout, Width & Sizing Rules (Prevent Broken UI)

### 2.1 NEVER Use `max-w-xs` through `max-w-2xl`
`src/app/globals.css` defines custom `--spacing-xs` (`4px`) through `--spacing-2xl` (`48px`) tokens inside `@theme inline`. In **Tailwind CSS v4**, those tokens override named `max-w-*` utilities (`max-w-xs` = `4px`, `max-w-sm` = `8px`, `max-w-md` = `16px`, `max-w-lg` = `24px`, `max-w-xl` = `32px`, `max-w-2xl` = `48px`).

- **FORBIDDEN CLASSES**: Never write `max-w-xs`, `max-w-sm`, `max-w-md`, `max-w-lg`, `max-w-xl`, or `max-w-2xl` (including responsive variants like `sm:max-w-md` or `md:max-w-lg`).
- **Do NOT add arbitrary `max-w-*` caps where none are needed** (do not copy `shadcn/ui` boilerplate `max-w-sm` / `max-w-md` onto search inputs, tab lists, cards, or table cells).
- If an explicit maximum width is genuinely required (such as on a modal, tooltip, or centered conversation column), use **explicit bracketed values** (`max-w-[320px]`, `sm:max-w-[480px]`, `sm:max-w-[640px]`, `max-w-[800px]`) or `max-w-3xl` and above.

### 2.2 Buttons Must Never Shrink, Wrap, or Clip
- Always use `<Button>` from `@/components/ui/button` for standard actions (it includes `shrink-0 whitespace-nowrap`).
- If using a custom `<button>` inside a `flex` container next to a `w-full` or `flex-1` input, **always** include `shrink-0 whitespace-nowrap` so Flexbox never minimizes or crushes the button.
- **Never put narrow fixed widths** (e.g., `w-28`, `w-36`, `w-[120px]`) on buttons that render bilingual English/Bangla labels; let padding (`px-3.5 sm:px-4`) size the button naturally to fit both languages.

### 2.3 Search Inputs & Filter Toolbars
- Inside filter rows (`flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3`), wrap the search input in `<div className="relative flex-1 min-w-0 w-full">` with `<Input className="pl-10 w-full ..." />`.
- Never restrict search bars with `max-w-xs` or `max-w-sm`. If a standalone search input should not span the entire row on desktop, use explicit width utilities like `w-full sm:w-72` or `w-full sm:w-80`.

### 2.4 Empty States & "Not Found" Messages
- Whenever a list, grid, or table has zero matching items, the empty/"not found" state **must span 100% width** (`w-full flex flex-col items-center justify-center text-center`, or `<td colSpan={totalColumns} className="w-full text-center">`).
- Never put `max-w-sm`, `max-w-md`, or `whitespace-nowrap` on empty-state headings or descriptions—allow text to wrap naturally across the full container width.

### 2.5 Modals (`DialogContent` & `AlertDialogContent`)
- Note that `src/components/ui/dialog.tsx` sets default width constraints. When sizing a modal, always pass explicit responsive max-widths using bracketed values:
  - Compact modal: `className="w-[95vw] sm:max-w-[460px] rounded-2xl bg-card border-border"`
  - Medium modal: `className="w-[95vw] sm:max-w-[560px] rounded-2xl bg-card border-border"`
  - Wide form modal: `className="w-[95vw] sm:max-w-[680px] rounded-2xl bg-card border-border"`

### 2.6 Tabs & Segmented Switchers
- Use `inline-flex w-fit` or `w-full sm:w-fit` for segmented tab bars so tabs size cleanly to their labels without crushing buttons or stretching unnecessarily.

---

## 3. Theme, Color Tokens & Dual-Mode Rules

HelloKhata supports **both Dark Mode (default) and Light Mode**:
- **Dark Mode**: Deep slate background (`--background: #0B0F19`), elevated card/table surfaces (`bg-card` / `dark:bg-[#131823]`), subtle slate borders (`border-border` / `dark:border-[#1e2738]`).
- **Light Mode**: Warm cream background (`--background: #F6F1E5`), crisp white cards (`--card: #FFFFFF`), warm sand borders (`--border: #E5DEC9`), dark forest-green sidebar (`#052B20`).
- **Brand & Semantic Accents**:
  - Primary CTA & Brand Accent: Forest Green (`--primary: #0E5B43`, `--primary-hover: #052B20` -> `bg-primary text-primary-foreground hover:bg-primary-hover`)
  - Positive / Financial Gain: Emerald (`text-emerald-600 dark:text-emerald-400`)
  - Warning / Pending: Amber (`text-amber-600 dark:text-amber-400`)
  - Danger / Due / Rejected: Destructive / Rose (`text-destructive` or `text-rose-600 dark:text-rose-400`)

**Strict Color Rules**:
1. Never hardcode foreign brand colors (such as bright orange `#ff8a00` or unrelated hex palettes) when adapting external UI references. Always translate reference designs into HelloKhata's tokens.
2. Never hardcode light-only page wrappers like `bg-[#f5f7fa] text-slate-800` or `bg-white` without theme tokens—always use `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, and `border-border`.

---

## 4. Component Selection & ERP Page Conventions

### 4.1 Resolving `@/components/ui/*` vs `@/components/ui/premium`
The codebase contains both standard `shadcn/ui` primitives and `@/components/ui/premium.tsx`. Use them consistently:
- **Forms, Filters & Modals**: Always use `@/components/ui/button` (`Button`), `@/components/ui/input` (`Input`), `@/components/ui/select` (`Select`, `SelectTrigger`, `SelectValue`, `SelectContent`, `SelectItem`), `@/components/ui/textarea` (`Textarea`), `@/components/ui/checkbox` (`Checkbox`), and `@/components/ui/label` (`Label`).
  - Do **not** use raw HTML `<select>` or unstyled `<input>` in ERP pages (native OS `<select>` menus break dark-mode styling).
  - Be aware that `Input` and `Card` in `premium.tsx` wrap elements in extra `<div>` containers; prefer `@/components/ui/input` and `@/components/ui/card` (or semantic `rounded-2xl border border-border bg-card` containers) when controlling flex/grid child widths directly.
- **Dashboard Metrics & Status Pills**: Use `<KPICard />` and `<Badge />` from `@/components/ui/premium`.
- **Page Headers**: Use `<PageHeader showBack title="..." titleBn="..." subtitle="..." subtitleBn="..." actions={...} />` from `@/components/common`.

### 4.2 Standard ERP Table Pattern
Match the table pattern used in Sales, Inventory, and Reminders:
- Outer wrapper: `rounded-2xl border border-border dark:border-[#1e2738] bg-card dark:bg-[#131823] shadow-sm dark:shadow-xl overflow-hidden`
- Header row (`<thead>`): `border-b border-border dark:border-b-[#1f283c] bg-muted/40 dark:bg-[#131823] text-muted-foreground dark:text-[#718296] text-[12px] font-semibold tracking-wide`
- Body (`<tbody>`): `divide-y divide-border dark:divide-[#1b2231] bg-card dark:bg-[#131823]`
- Row hover: `hover:bg-muted/50 dark:hover:bg-[#1a2130]/80 transition-colors`
- Serial numbers (`SL.`): Zero-padded (`01`, `02`, …) in `font-mono text-xs text-muted-foreground`

---

## 5. API, Localization & Editing Discipline

1. **Reuse Existing APIs & Hooks First**: Always inspect `src/services/*.services.ts` and `src/hooks/api/use*.ts` before writing any data-fetching code. Never create duplicate API clients or overwrite existing hooks unless explicitly asked.
2. **Read Before Editing**: Always read target files immediately before editing so manual user changes made in parallel are preserved.
3. **Strict File Scope**: Edit only the files required for the user's request. Do not modify unrelated modules or shared primitives unless asked.
4. **Bilingual Polish**: Support `isBangla` (`useAppTranslation`) across headings, labels, placeholders, empty states, and toast messages.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
