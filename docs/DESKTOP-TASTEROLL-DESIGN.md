# Desktop Taste Roll — Design & SOP Notes

Taste Roll solves one recurring design-workflow problem: agents restyle pages without a side-by-side baseline or an honest browser verdict before you ship. This workspace puts the unchanged page next to sandboxed rolled variants, binds its chrome to the active Hermes Desktop theme, and stamps every roll with its checked `SHIP` or `HOLD` reasons.

Scope: `plugins/tastecheck-hermes/desktop/src/pane.js` (built into `plugins/tastecheck-hermes/desktop/plugin.js` via `node build.mjs`).

## Theme & Token Strategy

The single frozen `TOKENS` block at the top of `src/pane.js` (`/* === TOKENS:START === */` … `/* === TOKENS:END === */`) holds every colour literal, enforced by `tests/harness.test.mjs`:

- **Host variable binding:** Chrome binds directly to Hermes Desktop host CSS variables (`--ui-bg-chrome`, `--ui-bg-sidebar`, `--ui-text-primary`, `--ui-text-secondary`, `--theme-primary`, `--theme-foreground`, `--dt-ring`, `--dt-font-sans`, `--dt-font-mono`). Primary action buttons read `var(--tc-accent)`, `var(--tc-on-accent)`, and `var(--tc-ink)` rather than hardcoded colours.
- **Progressive `color-mix()` guard:** Static hex fallbacks live directly on `.tc-tr-pane`; all `color-mix()` overrides (`--tc-raised`, `--tc-line`, `--tc-line-strong`, primary button hover) sit inside `@supports (color: color-mix(in srgb, red, blue))` so older engines never hit invalid-at-computed-value-time variables.
- **Single-world fallback:** When host variables are absent, chrome falls back to TasteCheck's single-world dark-first instrument palette (gunmetal + tiger's-eye gold).
- **Rolled columns:** `TOKENS.roll` keeps the verbatim `tasteroll.html` token sets inside the same single block; Resonant Field presets apply their contrast-checked palettes inside column iframes.

### Measured Contrast Ratios (WCAG 2.2)

| Pair | Colour values | Ratio | Floor |
| --- | --- | --- | --- |
| Body ink on ground | `#f2ece1` / `#161513` | 15.52:1 | 4.5:1 |
| Body ink on surface | `#f2ece1` / `#1f1d1a` | 14.30:1 | 4.5:1 |
| Muted ink on surface | `#b8ae9e` / `#1f1d1a` | 7.68:1 | 4.5:1 |
| Accent on ground | `#e0a84b` / `#161513` | 8.58:1 | 4.5:1 |
| On-accent ink on accent | `#1b1407` / `#e0a84b` | 8.59:1 | 4.5:1 |
| Primary button hover (dark, `color-mix` 90% accent / 10% bg) | `#1b1407` / `#cc9945` | 7.15:1 | 4.5:1 |
| Primary button hover (light, `color-mix` 90% accent / 10% bg) | `#fffdf8` / `#956b26` | 4.69:1 | 4.5:1 |
| `SHIP` stamp | `#fffdf8` / `#0c6b52` | 6.37:1 | 4.5:1 |
| `HOLD` stamp | `#fffdf8` / `#b43a10` | 5.81:1 | 4.5:1 |
| `GATE…` pending stamp | `#fffdf8` / `#4b4842` | 8.96:1 | 4.5:1 |
| Control border, static fallback (on bg / surface) | `#8c8375` / `#161513` · `#1f1d1a` | 4.88:1 · 4.50:1 | 3.0:1 |
| Control border, `color-mix` 52% ink dark (on bg / surface) | `#88857e` / `#161513` · `#1f1d1a` | 4.95:1 · 4.56:1 | 3.0:1 |
| Control border, `color-mix` 52% ink light (on bg / surface) | `#87827a` / `#f6f2ea` · `#fffdf8` | 3.41:1 · 3.74:1 | 3.0:1 |
| Backend-unavailable notice | `#f6d196` / `#2a2214` | 10.83:1 | 4.5:1 |

No `opacity:` declarations exist anywhere in `src/pane.js` (asserted by `tests/harness.test.mjs`).

## Motion & Accessibility

- **Keyboard & focus:** Every interactive control uses a native `<button type="button">` with an explicit `aria-label`. Scoped `:focus-visible` rules draw a `2px solid var(--tc-focus)` outline with `2px` offset. Users can focus and scroll the column strip horizontally (`tabIndex={0}`, `role="region"`).
- **Reduced motion:** `@media (prefers-reduced-motion: reduce)` turns off the pending-gate spinner, ruler pulse, hover/active transitions, and smooth scrolling (`animation: none !important; transition: none !important; scroll-behavior: auto !important;`).
- **Non-colour verdict stamps:** Each stamp combines its explicit word (`SHIP`, `HOLD`, `GATE…`, `GATE BUSY`, `NOT AUDITABLE`, `NOT AUDITED`, `GATE —`, `BASELINE`), distinct border or edge pattern (solid emerald bar for `SHIP`, diagonal hatched terracotta bar + inset left notch for `HOLD`, dashed outline for `UNAUDITED`), inline geometric SVG icon, and readable reason text.
- **Live announcements:** One pane-level polite `role="status"` region announces only the column that changed.
- **Touch targets:** `Keep`, `Pass`, and reason chips enforce `minHeight: 2.75rem` (44px), with `minWidth: 2.75rem` on `Keep`/`Pass`. Pressed buttons signal state by shape (`2px solid currentColor` border and bold text), not tint alone.

## 10-Minute SOP Self-Check

| Check | Status | Evidence |
| --- | --- | --- |
| Single token block, zero scattered hex literals | Pass | `TOKENS` block in `src/pane.js`; asserted by `tests/harness.test.mjs` |
| Host theme CSS variable binding + `@supports` fallback | Pass | `PANE_CSS` binds `--ui-*`, `--theme-*`, `--dt-*`; `color-mix()` guarded |
| SC 1.4.11 control border contrast (`color-mix` 52% ink) | Pass | Dark 4.56–4.95:1, light 3.41–3.74:1 |
| Keyboard reachability, `:focus-visible`, ARIA names | Pass | Native `<button type="button">`, `aria-label`, `2px` focus ring |
| `prefers-reduced-motion` handling | Pass | Scoped media query disables animations, transitions, and smooth scroll |
| Brand header, mark, wordmark, descriptor & signature visual | Pass | `TasteCheckMark`, `BrandLockup`, `FirstRollSchematic`, `RollRuler` |
| Plain-language result sentence above columns | Pass | `resultSummary()` (e.g., `3 rolls compared — 2 shipped, 1 held.`) |
| Honest non-colour `SHIP` / `HOLD` stamps with reasons | Pass | Text + inline SVG icon + border/hatch pattern + reason copy |
| Distinct rendered states (first roll, columns, no page, auditing, gate unavailable) | Pass | 4 PNG screenshots captured from built `desktop/plugin.js` + unit tests |
| No fake/private data, paths, or unsupported effectiveness claims | Pass | Synthetic demo page (`Harbor Notes`) and synthetic paths only |

## Screenshots

Captured in headless Chromium directly from the built `plugins/tastecheck-hermes/desktop/plugin.js`:

- `docs/screenshots/desktop-tasteroll-first-roll.png` — initial first-roll workspace (`1280×800`)
- `docs/screenshots/desktop-tasteroll-columns-ship-hold.png` — baseline plus 3 rolled columns with `SHIP` and `HOLD` (`1540×860`)
- `docs/screenshots/desktop-tasteroll-no-page.png` — workspace with no HTML page configured (`1280×800`)
- `docs/screenshots/desktop-tasteroll-gate-unavailable.png` — audit gate backend unavailable (`1280×800`)
