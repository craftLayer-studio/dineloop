# DineLoop design

Last checked against the code: 28 December 2026. This describes the shipped design system.

## Direction

**The order slip on a paper counter.** Indian kitchens run on the KOT, a narrow paper slip with a table number, quantities and a torn edge. DineLoop uses that slip on every screen. The guest writes it, the waiter confirms it, the kitchen cooks from it and it becomes the bill.

Around the slip there are three working materials:

- **Paper:** a warm, light canvas with white tiles.
- **Ink:** near-black panels for the one figure or place that matters most on a page.
- **Pastel tiles:** butter, sky, mint, blush and lilac. They separate subjects, so a page can be scanned without reading.

Food lies on a fourth: **kraft**, torn at the edges, with photos held by tape and dishes cut out as stickers. It is for the public pages and the guest menu. Working screens have no kraft.

**Saffron is for the next action only.** If two things on a screen are saffron, one of them is wrong. The current page in the side menu is ink, not saffron.

## Theme

Source: `themes/dineloop/`. Compiled to `src/themes/dineloop/` and wired in `src/astryx-themes.ts`. Change values with `astryx experimental theme editor set dineloop …`, not in the compiled files. Own tokens are in `themes/dineloop/dineloop.theme.ts`.

### Base colours

| Role | Light | Dark | Use |
| --- | --- | --- | --- |
| Canvas | `#F6F2EB` | `#15110E` | Page background |
| Card | `#FFFFFF` | `#1F1915` | White tiles |
| Muted | `#EFE9DF` | `#15110E` | Quiet fills |
| Text | `#17120E` | from the base theme | All text |

These six are the seeds of the palette. The theme works out the exact shade for each use.

| Seed | Value | Use |
| --- | --- | --- |
| Accent | `#B5470F` burnt saffron | The next action |
| Neutral | `#7A706A` warm steel | Lines and quiet text |
| Success | `#2F7A3A` banana leaf | Ready, paid, veg |
| Warning | `#B58200` | Waiting for a person |
| Danger | `#C0262D` | Late, needs help, cannot be undone |
| Info | `#1F6F8B` | Sent to the kitchen, notes |

### Own tokens

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--dl-ink` | `#17120E` | `#0E0B09` | Ink panels, current page in the menu |
| `--dl-ink-raised` | `#2A231D` | `#241D18` | A raised part on ink |
| `--dl-on-ink` | `#F8F3EA` | same | Text on ink |
| `--dl-on-ink-soft` | `#C9BFB2` | same | Second-level text on ink |
| `--dl-butter` | `#F9E3A0` | `#4A3B14` | Tile |
| `--dl-sky` | `#CFE1F4` | `#1F3446` | Tile |
| `--dl-mint` | `#CDE7D5` | `#20392A` | Tile |
| `--dl-blush` | `#F9D6C6` | `#4B2A1C` | Tile, also when someone is waiting |
| `--dl-lilac` | `#E3DAF2` | `#352B49` | Tile |
| `--dl-slip` | `#FFFDF8` | `#221B17` | Slip paper |
| `--dl-slip-rule` | `#2A1A0C` at 25% | `#F7E2B5` at 25% | Tear line |
| `--dl-leaf` | `#2F7A3A` | `#85BB89` | Veg mark |
| `--dl-nonveg` | `#8C2A12` | `#F18D65` | Non-veg mark |
| `--dl-kraft`, `--dl-kraft-tear` | `#8F6138`, `#E2C08F` | same | Torn strips under food |
| `--dl-tape`, `--dl-grain` | see `globals.css` | same | Tape, and the grain on large fields |
| `--dl-turmeric` | `#F2B33D` | `#3A2C12` | Highlights |
| `--dl-turmeric-soft` | `#FBE8BE` | `#2E2414` | Soft highlights |
| `--dl-on-turmeric` | `#2A1A0C` | `#F7E2B5` | Text on turmeric |

### Type

- **Schibsted Grotesk** for headings and text. Mukta follows it in the stack for Devanagari.
- Page titles and large figures are heavy and tightly spaced. Text is regular and never tight.
- Tabular figures stay off. In this font they also widen commas, dots and colons, so "₹2,499" falls apart (`globals.css`).

### Shape

Containers have 20 px corners, dashboard tiles 28 px, buttons are pills. Depth comes from colour, not from shadows.

## Parts

### Signed-in screens: `src/components/ui`

| Part | Use |
| --- | --- |
| `Bento` | The grid of a page. Six columns on a laptop, one on a phone. |
| `Panel` | One tile with an icon disc, a title, a `tone`, a `span` and one optional action. `ArrowLink` is the round arrow to the screen behind it. |
| `Dial`, `ArcGauge`, `Ring` | Share of a whole: open orders and cooking time, tables, returning guests. The number always stands beside the drawing in text. |
| `Figure`, `Figures` | A number with its label. `big` for the one number a tile is about. |
| `ShareBar` | An amount against the largest in its list, with the amount written out |
| `WeekBars` | Bars per day. Past days are dotted, today is saffron, and the amount stands on the bar. |
| `Paper` | `Tape`, `TapedPhoto`, `DishSticker`, `Doodle`, `Phone`, `Monitor`. Decoration only, never the message. |
| `OrderSlip` | The slip: title, status, lines, tear line, actions |
| `FoodMark` | Veg or non-veg mark with a text label |
| `Brand`, `marks` | Logo and drawn marks |
| `useRun` | Runs an action, blocks double taps, shows the result as a toast |
| `status.ts` | One colour per order and table state, the same on every screen |

Styles: `app.module.css` for tiles and rows, `dl.module.css` for the slip and shared pieces.

### Public pages: `src/components/site`

`SiteShell` is the frame. `parts.tsx` has `PageIntro`, `Section`, `Tile`, `OpenTile`, `PlanCards`, `Ticks`, `Questions`, `StartButtons` and `ClosingPanel`. Links live in `links.ts`, so the header, the footer and the sitemap agree.

### Guest, service and business

- `src/components/guest`: menu, dish sheet, order bar, orders, bill, payment, thanks.
- `src/components/service`: kitchen ticket, floor tiles, bill shares, confirm button.
- `src/components/business`: setup, team, outlets, plan, reports, activity.

## Rules by screen

**Guest.** Tabs for Menu, Orders and Bill at the top. The next action stays at the bottom, in reach of the thumb. A strip of dish photos on kraft leads the menu. A dish with one size is added with one tap. Dishes without a photo get no empty frame.

**Floor.** People first: who is waiting, then money to collect, then orders, then tables. An order that needs a waiter comes before one that is cooking.

**Kitchen.** Always dark. Text is sized to be read from two metres. Late tickets carry a red bar with words, not only a colour.

**Owner.** Today starts with the dish that sells most. An outlet without photos gets the name in large type. One ink tile per page for what needs attention. The label says what the number means. Charts have the number written beside them.

**Public pages.** Real dish photos from the demo menu. Sample figures are labelled as samples. No customer logos, quotes or growth numbers.

## Rules for every screen

1. Use Astryx components and tokens. No hex values or pixel sizes in components.
2. Touch targets are at least 44 px high (`.touch`).
3. A button says what happens: "Send to kitchen", "Confirm ₹500". Never "Submit" or "OK".
4. Money received, deleting, cancelling and sending go through a dialog that repeats the amount or the name.
5. Colour never carries a meaning alone. There is always a word.
6. An empty screen says what will appear and how.
7. Loading shows the shape of the page. A lost connection says so and keeps the last data.
8. Consent is two separate, empty boxes with the notice above them. Ordering never depends on them.
9. Movement is small and stops when the phone asks for reduced motion. The wheel then shows its result at once.
10. Icons come from Heroicons or are drawn in `marks.tsx`. No emoji.

## Words

Short and plain, in the reader's words: "Tables and codes", not "QR management". Simulated things say "simulated". Missing things say "not connected yet".

## Before a UI change ships

- `pnpm typecheck`, `pnpm lint` and `pnpm test` pass.
- `pnpm exec astryx doctor` reports no failures.
- The guest, floor, kitchen and owner screens were opened at 390 × 844 and 1440 × 900.
- Text has a contrast of at least 4.5:1, and large text and controls 3:1, in light and dark.
- The page works with a keyboard.
