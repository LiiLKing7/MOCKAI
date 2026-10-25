# MOCKAI AGENT RULES & DESIGN SPECIFICATION

## 1. UI Kit: second.html
- All UI components, buttons, badges, cards, inputs, and modals MUST use the `second.html` Neo-Brutalist Paper Design System.
- Palette: `--paper` (#fdfcf0), `--card` (#fffef8), `--ink` (#1a1a1a), `--mut` (#706f64), `--o` (#ff5722), `--y` (#ffd84d), `--g` (#b6ef88), `--b` (#a8d9ff), `--p` (#d9c3ff), `--r` (#ff8f85).
- Buttons (`.btn`): `border: 3px solid #1a1a1a; box-shadow: 4px 4px 0 #1a1a1a; border-radius: 13px;` Hover: `translateY(-2px); box-shadow: 6px 6px 0 #1a1a1a;` Active: `translate(3px, 3px); box-shadow: 1px 1px 0 #1a1a1a;`
- Badges (`.badge`): `border: 2px solid #1a1a1a; border-radius: 99px; font-weight: 900; font-size: 11px/12px;`

## 2. Iconography: iconic.html & BilimIcon
- Always use `<BilimIcon name="..." size={...} />` representing authentic `iconic.html` dual-tone paper cutout SVGs with `#1a1a1a` 2.5px strokes and palette fills.
- Generic icons or ad-hoc emoji placeholders are strictly prohibited.

## 3. Layout: Immersive Screen-Filling Architecture (ANTI-DESERT RULE)
- **STRICTLY PROHIBITED:** Small 400x500px cards floating alone in the dead center of a 1080p widescreen with large empty deserts of whitespace surrounding them.
- **MANDATORY:**
  - Content must fill the screen ergonomically (`w-full min-h-[calc(100vh-64px)] max-w-[1520px]`).
  - Use multi-column split views (e.g., 60% left action/hero + 40% right rules/rubric/coach sidebar).
  - High information density with CEFR rubrics, tips, audio preview tests, coach advice, and clear tactile actions.
  - Tight, snug spacing (12px–20px) leaving zero awkward blank voids.
