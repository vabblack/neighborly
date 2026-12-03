# Neighborly visual system

## Product and direction

Neighborly is a cooperative gig services platform for household and community services. The redesign draws directly from an editorial long-exposure studio aesthetic: deep obsidian surfaces (`#0C0E11`), quiet serif headlines (`Newsreader`) paired with geometric sans UI (`Figtree`) and monospace labels (`JetBrains Mono`), frosted glass overlays, and a shared WebGL2 shader engine drawing both the interactive Hero Glass Prism and drifting long-exposure landscapes.

## Tokens

| Role | Value | Use |
| --- | --- | --- |
| Obsidian canvas | `#0C0E11` | Primary dark background |
| Elevated surface | `#14171B` | Stat tiles, cards, panels, and FAQ items |
| Bone ink | `#EEF1F3` | Primary text and dark-mode primary buttons |
| Muted ink | `#9AA4AC` | Supporting copy and metadata |
| Frosted glass | `rgba(14, 17, 21, 0.54)` | Prism chips, flow nodes, and sticky glass navbar |
| Oxide amber | `#E8996B` | Warm editorial emphasis and accent highlights |

## Interactive WebGL2 & Components

- **Hero Live Glass Prism (`static/home/js/prism.js`)**: Shared single-context WebGL2 shader (`mode: prism`) dispersing light into warm amber and cool teal fringes that track the pointer and spin up on click, framed by frosted glass chips and an outlined serif watermark (`neighborly`). Falls back cleanly to a dark gradient if WebGL2 is unavailable.
- **What Neighbors Share (`#services`)**: Keyboard-accessible vertical accordion-tabs switching live WebGL2 long-exposure landscapes (`ember`, `moss`, `copper`, `glacier`, `dusk`) behind an animated workflow signal diagram (`lx-flow`) and proof points.
- **How Neighborly Works (`#how-it-works`)**: Four-step onboarding flow with a draggable timeline scrubber.
- **Illustrative Board (`#board`) & Quick Jump (`Ctrl+K`)**: Filterable board cards over hover-activated drifting landscapes, neighbor quote carousel, FAQ accordion, footer Dark/Light theme switch (defaulting to Dark), and native `<dialog closedby="any">` Quick Jump palette.
