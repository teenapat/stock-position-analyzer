# Design System: Stock Position Analyzer

---
name: Stock Position Analyzer
description: Soft Split operate dashboard for personal stock positions
colors:
  canvas-bg: "#0e1115"
  panel-bg: "#15181e"
  foreground: "#f3f5f7"
  border-subtle: "#272c34"
  muted-text: "#8792a1"
  action-blue: "#2589f4"
  profit-green: "#30a66f"
  loss-coral: "#eb655c"
typography:
  display:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2rem"
    fontWeight: 700
    lineHeight: "1"
    letterSpacing: "-0.02em"
    fontFeature: "tnum"
  headline:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: "1.25"
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: "1.3"
  body:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: "1.625"
  label:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: "1.2"
    letterSpacing: "0.04em"
rounded:
  sm: "4px"
  md: "6px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "24px"
components:
  button-secondary:
    backgroundColor: "hsl(220 14% 14%)"
    textColor: "{colors.foreground}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "44px"
  chip-status:
    backgroundColor: "{colors.panel-bg}"
    textColor: "{colors.foreground}"
    rounded: "9999px"
    padding: "2px 10px"
  panel-surface:
    backgroundColor: "{colors.panel-bg}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.md}"
    padding: "16px"
---

## Overview

**Creative North Star: "Soft Split"**

A single scroll story on mobile (hero → chart → position → analytics) and a calm two-pane split on large screens—without boxing every block in bordered cards. Restrained blue for actions; green/red only on signed P/L. Hero keeps logo ambient and a solid quote scrim (no text-shadow glow).

Visual anti-references: gradient headline text, pulsing status dots, nested card-in-card stacks, side-tab borders, and drop shadows on panels.

**Key Characteristics:**

- Sections separated by vertical rhythm (`soft-section`) and `h2` headings—not perimeter borders on each panel
- 6px radius on controls; pills reserved for status chips only
- Inter + tabular numerals for all money fields
- Mobile sticky app bar; tables become card lists below `md`

## Colors

Palette is cool graphite with a single action blue and strict profit/loss semantics.

### Primary

- **Action Blue** (#2589f4): Primary buttons, focus rings, highlighted target price—not decorative fills.

### Tertiary

- **Profit Green** (#30a66f): Positive P/L and ROI only.
- **Loss Coral** (#eb655c): Negative P/L, offline chip, and form errors (HSL source `4 78% 64%` in `src/index.css` for WCAG on dark panels).

### Neutral

- **Canvas** (#0e1115): Page background (`--background`).
- **Panel** (#15181e): Cards and sections (`--card`).
- **Border** (#272c34): 1px separation; prefer borders over extra nested boxes.
- **Foreground** (#f3f5f7): Body text.
- **Muted** (#8792a1): Labels, timestamps, helper copy.

### Named Rules

**The P/L Only Rule.** Green and red tokens appear on signed metrics, chips for offline state, and explicit error copy—never on static chrome or section titles.

**The One Accent Rule.** Blue is for actions and focus; do not use it for large decorative backgrounds except subtle highlight fills (`bg-primary/5`) on selected rows.

## Typography

**Body / Label Fonts:** Inter (self-hosted via `@fontsource-variable/inter`), with `font-feature-settings: "tnum"` on `body` for aligned amounts.

### Hierarchy

- **Display** (700, 28–32px, tight tracking): Hero quote price on dashboard.
- **Headline** (600, 20px): Page title (`h1`, mobile app bar).
- **Title** (600, 18px): Section headings (`h2` via `SectionHeading`).
- **Body** (400, 14px): Default copy, table cells, descriptions.
- **Label** (500, 12px uppercase or medium): KPI captions, table headers—minimum 12px, never 11px.

Measure: descriptions capped with `max-w-prose` (~42ch).

## Layout

- **Container:** `max-w-6xl`, horizontal padding 12px mobile / 24px `sm+`.
- **Mobile stack:** Hero → chart → your position → markets → overview → simulators (one column, `gap-10`–`12`).
- **Desktop:** `lg:grid-cols-2` — left: position + markets (sticky optional); right: overview, targets, tools.
- **Breakpoints:** Tailwind defaults; `md` switches what-if table vs card list; `sm` shows full page header.
- **Spacing rhythm:** 40–48px between major sections; dividers only inside markets rows and data tables.

## Elevation & Depth

Flat operate surface: no drop shadows on sections. Depth from subtle `bg-muted/25` metric tiles, hero `bg-card/35`, and quote `hero-quote-block` scrim. Sticky mobile app bar may use light backdrop blur with opaque fallback.

**Shadow Vocabulary:** Legacy `box-shadow: glow` exists in Tailwind config but is unused in product UI—do not introduce glow on new work.

## Shapes

- **Panels and inputs:** 6px radius (`--radius` / `rounded-md`).
- **Chips:** Full pill radius on status chips only; badges use `rounded-md`.
- **Hero / metric tiles:** Same radius as panels; full border highlight instead of left-only accent bars.

## Components

**Soft section** — Spacing + heading per concern via `.soft-section`; no outer card border. Inputs keep their own border.

**Status chip** — Pill with border tinted to state; text label always present (Live, Loading, Stale quote, Offline).

**Buttons** — Secondary refresh on mobile (h-11); ghost icon actions in target cards; primary blue reserved for substantive commits elsewhere.

**Metric tile** — Label 12px uppercase, value 18–24px bold tabular; optional Lucide icon desktop-only.

**Market rows** — Divider-separated rows inside Markets panel, not nested bordered mini-cards.

**Forms** — Radix `Label` at `text-sm`; errors in `text-loss` at 12px minimum.

**Auth chrome** — `ProfileMenu` top-right when Google sign-in is configured; `PortfolioSignInHint` in position section if unsigned. Portfolio save controls gated by `PortfolioAuthGate`; no marketing signup hero.

## Do's and Don'ts

### Do:

- **Do** use `soft-section` per major block; separate inner content with row dividers or spacing, not stacked Cards.
- **Do** keep financial figures in `tabular-nums` and disclose THB as reference FX.
- **Do** honor `prefers-reduced-motion` for spinning refresh indicators.
- **Do** show a visible `h1` on all breakpoints.

### Don't:

- **Don't** use `border-l-[3px]` side accents on hero or target cards (reads as side-tab navigation).
- **Don't** use gradient text, decorative blur orbs, or marketing-style hero bands.
- **Don't** rely on color alone for market status—always pair with chip text.
- **Don't** load display fonts from third-party CDNs in production; Inter is bundled locally.