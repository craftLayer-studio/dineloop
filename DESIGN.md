# DineLoop design

## Direction

**The order slip.** Every Indian restaurant runs on the KOT (kitchen order ticket): a narrow paper slip with a table number, quantities in a column and a torn edge. DineLoop uses that slip as its one signature object. The guest sees their order as a slip, the waiter confirms slips, the kitchen bumps slips. One object across three roles makes the system legible: the thing the guest placed is literally the thing the kitchen cooks.

Two registers:

- **Persuade** (landing page): a charcoal pass with a plated dish, food-photo menu cards, kitchen tickets and owner tiles, big condensed signboard type, one primary action ("Order at table T1") that reaches a working menu in one tap, plus direct links to the kitchen and owner demos.
- **Operate** (every app screen): calm warm-steel neutrals, burnt-saffron only on actions and the current selection, status carried by badges, dense data in rows. The kitchen display is forced to the dark theme to cut glare and read from a distance.

## Theme

Source: `themes/dineloop/` (made with `astryx experimental theme editor`), compiled to `src/themes/dineloop/` and wired in `src/astryx-themes.ts`.

| Role | Value | Why |
| --- | --- | --- |
| Accent | `#B5470F` burnt saffron | Appetising, warm, reads as "act here"; passes contrast with white text |
| Neutral | `#7A706A` warm steel | Steel thali and kitchen counters; warmer than grey so food colours do not look cold |
| Success | `#2F7A3A` banana leaf | Veg mark and "ready" share the same green |
| Warning | `#B58200` | Waiting for staff; darkened from a brighter amber that failed fill contrast |
| Danger | `#C0262D` | Needs help, late, destructive |
| Info | `#1F6F8B` | Sent to kitchen, informational banners |
| Corners | 6 px | Paper slips and cards, not pills |
| Body font | Hind | Indian foundry (Indian Type Foundry), clear at small sizes, has Devanagari for Hindi menus |
| Heading font | Khand | Condensed signboard lettering common on Indian shopfronts; Devanagari too |

Local tokens (in `dineloop.theme.ts`): `--dl-turmeric`, `--dl-on-turmeric`, `--dl-turmeric-soft` (landing field, table chip, loyalty card), `--dl-leaf` and `--dl-nonveg` (FSSAI veg and non-veg marks), `--dl-slip` and `--dl-slip-rule` (slip paper and tear line). Each has a light and a dark value.

## Components and rules

- Astryx components only; no raw `div`/`span` layout, no hex or px in app code. Extra styling lives in `src/components/ui/dl.module.css` and uses tokens only.
- `OrderSlip` (`src/components/ui/OrderSlip.tsx`): title, status badge, meta line, dashed tear rule, tabular quantity column, footer actions. Size `lg` on the kitchen display.
- Veg and non-veg marks are authored SVGs (`marks.tsx`), always with a text label for screen readers. No emoji as icons; icons come from Heroicons.
- Status colours come from `src/components/ui/status.ts` so a state looks the same on every screen.
- Guest screens: sticky Menu / Orders / Bill tabs at the top, sticky action bar at the bottom (call waiter, view order), cart in a bottom sheet, touch targets at least 44 px.
- Staff screens: `StaffShell` (Astryx AppShell + SideNav grouped into Service, Restaurant and Campus) with links filtered by role. Destructive or irreversible actions (reset demo, record STOP, delete dish, re-issue a QR code, send a campaign) go through an AlertDialog.
- Feedback: every action reports through a toast (`useRun`); loading uses Skeletons; empty states say what will appear and how.
- Numbers use tabular figures (`.num`, `.qty`).
- Motion: only the spin-the-wheel highlight, and it is skipped under `prefers-reduced-motion`.
- Consent UI: two separate unticked checkboxes, notice text above them, the notice version and data owner below. Never pre-tick, never make ordering depend on it.

## Checks

- `pnpm exec astryx doctor` must report 0 failures.
- Click through the guest, kitchen and owner flows at 390x844 and 1440x900 before shipping a UI change.
- Contrast: text 4.5:1, large text and UI parts 3:1, in light and dark.
