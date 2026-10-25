# MockAi Design & Layout Rules

1. **Strict UI Kit (`second.html`):**
   - Every component, button, badge, input, and panel must adhere strictly to `second.html` Neo-Brutalist Paper styling.
   - Buttons: `.btn` with thick `3px solid #1a1a1a` border, `box-shadow: 4px 4px 0 #1a1a1a`, `transform: translateY(-2px)` on hover, and `translate(3px, 3px)` on click. Colors: `.blue`, `.gold`, `.green`, `.purple`, `.red`, `.orange`, `.out`.
   - Badges: `.badge` with `2px solid #1a1a1a` border and `.bb`, `.by`, `.bg`, `.bp`, `.br`.
   - Inputs: `border: 3px solid #1a1a1a; border-radius: 13px; font-weight: 800; background: #fffef8; box-shadow: 4px 4px 0 #ff5722 on focus`.

2. **Iconography (`iconic.html` & `BilimIcon`):**
   - Only use authentic paper icons from `iconic.html` via `<BilimIcon name="..." size={...} />`.
   - Never insert random generic external icons or emojis as placeholders.

3. **Screen-Filling Architecture (STRICT ANTI-DESERT RULE):**
   - **NEVER** place a small centered floating card in the middle of a huge blank screen with empty space on the left, right, top, and bottom.
   - Layouts must be screen-filling (`w-full`, `min-h-[calc(100vh-64px)]`, high density).
   - Use multi-column split layouts (e.g., 60% left workspace/hero + 40% right rules/rubric/coach sidebar) to make full and rich use of widescreen real estate.
   - Keep paddings and margins tight and purposeful (12px–20px) without awkward dead voids.
