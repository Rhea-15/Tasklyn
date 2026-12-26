# Tasklyn — Design System

## 1. Visual Identity
Tasklyn uses a **soft botanical glassmorphism** aesthetic built on pastel sage-mint surfaces, translucent frosted panels, subtle white inner highlights, and crisp dark-forest typography.

## 2. Color Tokens (`src/index.css`)
- `--color-canvas`: `#edf3ee` (page background with soft radial sage/mint gradients)
- `--color-surface`: `#f8fbf8` (card & modal surface)
- `--color-ink`: `#223229` (primary text)
- `--color-muted`: `#52645a` (secondary text & icons)
- `--color-line`: `#d9e4dc` (1px borders & dividers)
- `--color-brand`: `#244d3b` (primary buttons, active nav, brand accents)
- `--color-brand-hover`: `#35654f` (hover state & notification dot)
- `--color-sage`: `#dce9dc` (badges, secondary icon containers)
- `--color-sage-line`: `#a4bfaa` (active chip borders)
- `--color-mint`: `#d9f0e5` (selected states & hero banner tint)
- `--color-mist`: `#eef5ef` (table headers, subtle hover fills)

### Workflow Stage Colors
- `OPEN`: `#aab98a` (pill bg `#ecf0df`, text `#465533`)
- `IN_PROGRESS`: `#8bbdef` (pill bg `#e0effd`, text `#24567f`)
- `IN_REVIEW`: `#efa28f` (pill bg `#fce9e3`, text `#823e2d`)
- `CLOSED`: `#65ac92` (pill bg `#d9f0e5`, text `#285c47`)

## 3. Typography
- **Font Family:** `Manrope` (`400`, `500`, `600`, `700`, `800`), loaded in `src/index.css`.
- **Headings:** Tight negative tracking (`-.035em` to `-.055em`), `font-extrabold`.
- **Body:** `text-sm` (`14px`) with `leading-relaxed` for Markdown content.

## 4. Layout & Component Patterns
- **Shell:** Collapsible desktop sidebar (`220px`/`234px` expanded, `76px` collapsed), sticky frosted top header (`68px`), mobile `<dialog>` navigation drawer.
- **Surfaces:** `panel` (`rounded-[22px] border border-white bg-surface/85 shadow-[0_4px_18px_#244d3b08]`) and `glassPanel` (`backdrop-blur-xl` with inner top highlight).
- **Controls:** `44px` (`min-h-11`) minimum touch targets on buttons, inputs, selects, and nav items.
- **Accessibility:** Visible `:focus-visible` outlines, `role="alert"` for errors, `role="status"` for toasts, `aria-pressed` / `aria-current` / `aria-expanded` attributes, and `prefers-reduced-motion` support.

