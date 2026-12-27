# DESIGN.md — Berkah Jaya Motor Purwokerto (`/awwwards`)

## Phase 0: Brief
- **Subject:** Berkah Jaya Motor Purwokerto — neighborhood motorcycle workshop in Arcawinangun, Purwokerto Timur specializing in fuel-injected (`FI`) & automatic (`matic`) daily commuter bikes, plus bebek & sport maintenance.
- **Audience:** Everyday riders in Purwokerto (students, commuters, non-technical riders) and VIBEIT 2026 competition judges.
- **Job of the site:** Create an unmistakable first-3-second workshop identity ("whoa!" factor), then let visitors explore 12 interactive 3D motorcycles, check periodic oil schedules, estimate service costs transparently, and send a structured WhatsApp brief before visiting.
- **Constraints:** 100% frontend-only React 19 + Vite + Tailwind v4 (`AGENTS.md`), zero fabricated business data, strict `prefers-reduced-motion` support, 0px horizontal overflow across `360×740`, `390×844`, and `1440×900`, `AssistantShell.jsx` props contract preserved.

---

## Phase 1: Concept Card — *Ignition Reveal*

```text
Idea:        Opening the site performs the 1.4-second key-on ignition self-check of a fuel-injected motorcycle—tachometer arc sweeping 0 -> 10,000 RPM -> IDLE while FI/OIL diagnostic lamps resolve—illuminating the dark workshop stage and interactive scooter behind the brand title.
Metaphor:    An FI motorcycle instrument cluster waking up on the stand before a mechanic inspects the bike.
Signature:   Precision SVG radial tachometer sweep (0 -> 10k -> living 1,400 RPM idle pulse) paired with a pointer-tracking diagnostic spotlight over the studio-lit motorcycle in the dark Purwokerto workshop bay, plus instant four-corner instrument switches (Anatomi 3D, Jadwal Oli, Estimasi).
Emotion:     Sharp, mechanical, calm confidence—like turning a freshly tuned Honda key in a dim garage and hearing the engine settle into a smooth idle.
Motion verb: Sweep & settle (fast expo-out calibration sweep that locks crisply into a gentle living idle).
Screenshot:  Giant EB Garamond "Berkah Jaya Motor" framed behind a studio-lit scooter inside the dark workshop bay, surrounded by a razor-thin crimson-and-brass tachometer arc ticking at IDLE, live WIB status LED in the corner, and three mechanical quick-action switches along the bottom edge.
```

**Anchor:** Real Indonesian FI commuter motorcycles (BeAT, Scoopy, Vario, NMAX) perform an automatic 1.4-second tachometer/indicator self-check every time the rider turns the key to `ON`. Swapping another business (cafe, agency, florist) into this sentence immediately breaks it (`Portability: 1/5`).

---

## Phase 2: Art Direction System

### Palette (Role-Based — Dark Automotive Craft)
| Role | Hex | Usage |
|---|---|---|
| `ground` | `#0B0D11` | Obsidian page canvas & studio stage |
| `surface` | `#131720` | Elevated cards, switches, panels |
| `ink` | `#F8FAFC` | Primary display & body typography (>15:1 on ground) |
| `muted` | `#A3B1C6` | Secondary descriptions & telemetry labels (>8:1 on ground) |
| `line` | `rgba(148, 163, 184, 0.18)` | Precision instrument hairlines & tick marks |
| `accent` | `#DC2626` / `#EF4444` | Redline tachometer zone, primary CTA fill, active switch |
| `signal` | `#E5B869` / `#3ECF8E` | Brass FI/eyebrow telemetry & live OPEN status LED |

### Typography
- **Display:** `EB Garamond Variable` (tight `-0.045em` tracking, `0.96–1.02` leading — high-contrast editorial monumentality contrasting the mechanical telemetry).
- **UI & Body:** `Geist Variable` (14–16px, crisp legibility).
- **Instrument Readouts:** `Sometype Mono Variable` (`tabular-nums`, RPM counter, km intervals, operating hours, section indices `01`–`04`).

### Hero Composition Plan (Four-Corners Instrument Stage, `100svh`)
```text
+-------------------------------------------------------------------+
| [WA · Maps]                  BJM                   [NAVIGASI ===] |
|                                                                   |
|  [● BUKA / TUTUP · WIB]           ARCAWINANGUN · PURWOKERTO TIMUR |
|                                                                   |
|                    (  Thin Radial RPM Arc  )                      |
|               B e r k a h   J a y a   M o t o r                   |
|                    [  Studio Scooter +   ]                        |
|                    [  Diagnostic Beam    ]                        |
|                 [ FI · OIL · ECU  |  1.400 RPM ]                  |
|                                                                   |
|  Spesialis injeksi & matic —         [01 Anatomi 3D]              |
|  bedah anatomi, cek oli &            [02 Jadwal Oli]              |
|  estimasi servis transparan.         [03 Estimasi]                |
+-------------------------------------------------------------------+
```

### Genericness Test
- **Killed:** Closed brown rolling door blocking the entire first screen with `"TUTUP"`, `700svh` scroll trap before core tools, heavy `4.9 MB` video preload, and generic centered pill box over a photo.
- **Kept & elevated:** Authentic Purwokerto workshop photography (`ruang.webp` subtle architectural depth), live WIB operating status (`workshop.js`), studio-lit scooter (`02-*.webp`) as the immediate focal hero object, and cohesive dark-obsidian instrument visual grammar connecting Hero → Gallery → Story → 3D Anatomy → Oil Dial → Service Estimator → Footer → 404.
- **Reduced Motion:** Skips the 1.4s sweep animation completely; renders immediately settled at `IDLE` with full opacity, calm spotlight, and zero running keyframes.
