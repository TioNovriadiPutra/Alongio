# Alongio — Design & Motion Reference Gates (`design/**`)

> Read **on demand** before any FigCraft design, precision/responsive audit, or Lottie task. Global rules (FigCraft-first, Zero Minor Drift, FigCraft Lock, Cleanup) live in root `AGENTS.md`; social rules live in `social/AGENTS.md`.

## 1. Targeted Reading, Scope & Brand Identity

- **Targeted Reading:** Read `design/TOKENS.md` and relevant `design/references/`. Read **only relevant sections** of `design/DESIGN.md`, `docs/mvp.md`, and the target module spec (`docs/tiny-planner.md`, `docs/heart-diary.md`, `docs/little-sparks.md`); read `docs/product.md` only if needed.
- **MVP Scope:** Strictly **Tiny Planner**, **Heart Diary**, **Little Sparks** (+ Home, Auth/Onboarding, Couple Space, Profile & Settings, Little Updates). *Little Kitchen* is Post-MVP. Never design unrequested modules.
- **Source Priority:** (1) Latest owner instructions → (2) Approved visual references & master design → (3) `design/DESIGN.md` → (4) `design/TOKENS.md` → (5) External skills (never override Alongio's brand or turn it into generic SaaS).
- **Tools & Style:** Use `figcraft-cli` / `--control` socket only (**never FigCraft MCP**). Preserve *Romantic Playful Geometric Abstract* identity: unmistakably Alongio even without hero banner, geometric abstraction in real UI, meaningful accents, intentional whitespace, accessible. Inherit **Tiny Planner** structural craft without recoloring another module's layout—each module keeps its own emotional personality.

## 2. Workflow & Protection

1. Read relevant docs, references & existing components.
2. Author **editable** layers in `design/Alongio.figcraft` (never flatten/rasterize text or vectors).
3. Export PNG to `design/screens/` & visually inspect against approved references.
4. Pass Precision (A1–A10) + Responsive (R1–R10) Gates → get owner approval before next group or code edits.

- **Groups:** `00 — Design System`, `01 — Authentication & Onboarding`, `Home`, `03 — Tiny Planner`, `04 — Heart Diary`, `05 — Little Sparks`, `06 — Couple Space`, `07 — Profile & Settings`, `08 — Little Updates`.
- **Protection:** Never modify approved screens, master components, or tokens without permission; never reposition existing frames or duplicate design systems. Report a layer locked only after verifying native lock state. Do not create progress tracking docs.

## 3. Mandatory Precision Gate (A1–A10)

Inspect node properties, layout settings, dimensions, and bounding boxes via `figcraft-cli` (not screenshots alone):
- **A1 Spacing** (match `design/TOKENS.md`, identical padding/gaps across equivalents) · **A2 Icon centering** (≤ 1 logical px) · **A3 Button centering** (icon+text centered as one unit) · **A4 Text sizing** (content-based single-line, auto-height multiline, no oversized boxes) · **A5 Component consistency** (sizing, min-heights, padding, radius, icon sizes, alignment)
- **A6 Screen alignment** (margins, header/form/section) · **A7 Whitespace** (no unintended gaps/oversized containers; keep safe areas & bottom actions) · **A8 Visual integrity** (no clipping, overlap, truncation, proportion errors) · **A9 State consistency** (shared elements keep exact position/size across states) · **A10 Editability** (all text/vectors/components/layouts editable)
- **Report:** `PASS`, `FAIL`, or `NOT VERIFIABLE` per criterion with inspected count, violations fixed, and unresolved layer names.

## 4. Mandatory Responsive Gate (R1–R10)

Validate across small, standard, large, short, and tall viewports (fix repeated defects at component-family root):
- **R1** Horizontal (no overflow) · **R2** Vertical (no passive whitespace) · **R3** Safe areas · **R4** Text wrapping/readability · **R5** Component stability · **R6** Scroll · **R7** Keyboard · **R8** Visual fidelity · **R9** Native responsive constraints (never uniformly scale fixed frames) · **R10** Cross-device (`PASS`/`FAIL`/`NOT VERIFIABLE`; never claim hardware support until real-device tested).

## 5. Two-Layer Motion & Custom Lottie

1. **Cartoon Lottie (60fps):** Build via `cartoon-lottie-animator` (`FigCraft` + `python-lottie` + `Playwright MCP` visual QA) → export verified `.json` directly to `src/assets/animations/`.
2. **Functional UI Motion:** Prototype in `01 — Alongio Motion System` matching `design/MOTION.md` & `design/system/tokens.json` 1:1 for Reanimated; include static final-pose Reduce Motion states.
3. **Verification:** Automated checks never replace owner visual approval; report Structural, Functional & Visual QA (`PASS`/`FAIL`/`NOT VERIFIED`).
