// Draft cartoon icons for the Insights redesign (2 options × 5 cards = 10 icons).
// Follows src/icons/cartoonIcons.ts style rules:
//   - 24 × 24 viewBox, 2px optical padding (live area 2–22)
//   - zero dark outlines; depth from 2–3 flat layered tones + white cutouts
//   - palette tokens ONLY: {G} {GD} {GS} {Y} {YD} {W} {S} {SD} {O} {OD} {R} {RD} {P} {PD} {B} {BD}
//   - badges (+, !, -) at (18, 18) r=4 with white halo r=5
//   - crisp at 20px; no faces, no emojis, no motion

function badge(color: string, inside: string): string {
  return (
    `<circle cx="18" cy="18" r="5" fill="{W}"/>` +
    `<circle cx="18" cy="18" r="4" fill="{${color}}"/>` +
    inside
  );
}

export const INSIGHTS_DRAFT_ICONS = {
  // ── 1. Next 7 days (forecast) ──
  // Option A: Mint forecast card with rising green curve + dotted future projection to a bright yellow target dot
  forecastA:
    `<rect x="2.5" y="3.5" width="19" height="17" rx="3.2" fill="{GS}"/>` +
    `<path d="M2.5 16.5L8.2 12.6L12.6 14.5L18.2 8.2V17.3C18.2 19.1 16.8 20.5 15 20.5H5.7C3.9 20.5 2.5 19.1 2.5 17.3V16.5Z" fill="{G}" opacity="0.28"/>` +
    `<path d="M5.2 15.8L9.2 12.2L12.8 13.8L17.6 8.6" fill="none" stroke="{G}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<circle cx="17.8" cy="8.4" r="2.8" fill="{Y}"/>` +
    `<circle cx="17.8" cy="8.4" r="1.2" fill="{W}"/>`,

  // Option B: Warm sunrise horizon behind 3 ascending week bars
  forecastB:
    `<circle cx="12" cy="10.5" r="5.6" fill="{Y}"/>` +
    `<path d="M7.6 10.5C7.6 8.1 9.6 6.1 12 6.1C14.4 6.1 16.4 8.1 16.4 10.5H7.6Z" fill="{O}"/>` +
    `<rect x="2.5" y="10.5" width="19" height="11" rx="2.6" fill="{GS}"/>` +
    `<rect x="4.6" y="15.4" width="3.8" height="4.4" rx="1.2" fill="{GD}"/>` +
    `<rect x="10.1" y="13.2" width="3.8" height="6.6" rx="1.2" fill="{G}"/>` +
    `<rect x="15.6" y="11.4" width="3.8" height="8.4" rx="1.2" fill="{Y}"/>`,

  // ── 2. Running out (items that will run out soon) ──
  // Option A: Flat-layered hourglass with low orange sand + red urgency drop
  runningOutA:
    `<rect x="5" y="2.5" width="14" height="2.6" rx="1.3" fill="{GD}"/>` +
    `<rect x="5" y="18.9" width="14" height="2.6" rx="1.3" fill="{GD}"/>` +
    `<path d="M6.8 5.1H17.2V7.2C17.2 9.4 15.4 11.1 13.4 12C15.4 12.9 17.2 14.6 17.2 16.8V18.9H6.8V16.8C6.8 14.6 8.6 12.9 10.6 12C8.6 11.1 6.8 9.4 6.8 7.2V5.1Z" fill="{GS}"/>` +
    `<path d="M9.4 7.4H14.6C14.3 9 13.2 10.2 12 10.8C10.8 10.2 9.7 9 9.4 7.4Z" fill="{O}"/>` +
    `<path d="M8.4 18.9C8.8 16.6 10.2 15.4 12 15.4C13.8 15.4 15.2 16.6 15.6 18.9H8.4Z" fill="{R}"/>` +
    `<circle cx="12" cy="13.4" r="1.1" fill="{R}"/>`,

  // Option B: Almost-empty shelf with 1 lone orange box + red ! badge
  runningOutB:
    `<rect x="2.5" y="15.2" width="19" height="3.2" rx="1.4" fill="{GD}"/>` +
    `<rect x="4" y="6.8" width="7.2" height="8.4" rx="1.8" fill="{O}"/>` +
    `<rect x="3.4" y="5.2" width="8.4" height="3" rx="1.2" fill="{OD}"/>` +
    `<rect x="6.5" y="5.2" width="2.2" height="4.2" rx="0.6" fill="{Y}"/>` +
    `<rect x="13" y="8.2" width="6.5" height="7" rx="1.6" fill="{SD}"/>` +
    badge(
      "R",
      `<path d="M18 15.8V18.2" fill="none" stroke="{W}" stroke-width="1.8" stroke-linecap="round"/><circle cx="18" cy="20.1" r="0.9" fill="{W}"/>`
    ),

  // ── 3. When people buy (days + hours) ──
  // Option A: Green clock with golden peak-hours pie wedge
  whenPeopleBuyA:
    `<circle cx="12" cy="12" r="9.4" fill="{G}"/>` +
    `<circle cx="12" cy="12" r="6.8" fill="{GS}"/>` +
    `<path d="M12 12V5.2A6.8 6.8 0 0 1 18.4 14.3L12 12Z" fill="{Y}"/>` +
    `<path d="M12 7.4V12L15.4 13.4" fill="none" stroke="{GD}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<circle cx="12" cy="12" r="1.4" fill="{W}"/>`,

  // Option B: Blue clock dial with warm orange rush-hour arc + crisp white hands
  whenPeopleBuyB:
    `<circle cx="12" cy="12" r="9.4" fill="{B}"/>` +
    `<path d="M12 2.6A9.4 9.4 0 0 1 21.4 12H12V2.6Z" fill="{O}"/>` +
    `<circle cx="12" cy="12" r="6.2" fill="{W}"/>` +
    `<path d="M12 12V5.8A6.2 6.2 0 0 1 18.2 12H12Z" fill="{Y}"/>` +
    `<path d="M12 8V12H15.4" fill="none" stroke="{BD}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<circle cx="12" cy="12" r="1.3" fill="{BD}"/>`,

  // ── 4. What earns (tubo + category) ──
  // Option A: Stacked golden coins with a green upward profit arrow
  whatEarnsA:
    `<ellipse cx="9.2" cy="18.2" rx="6" ry="2.6" fill="{YD}"/>` +
    `<ellipse cx="9.2" cy="15.2" rx="6" ry="2.6" fill="{Y}"/>` +
    `<ellipse cx="9.2" cy="12.2" rx="6" ry="2.6" fill="{YD}"/>` +
    `<ellipse cx="9.2" cy="9.4" rx="6" ry="2.6" fill="{Y}"/>` +
    `<path d="M15.8 18.8V7.6" fill="none" stroke="{G}" stroke-width="2.6" stroke-linecap="round"/>` +
    `<path d="M12.4 10.6L15.8 6.4L19.2 10.6" fill="none" stroke="{GD}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,

  // Option B: Emerald & gold ribbon medal with crisp white ₱
  whatEarnsB:
    `<path d="M8 14.5L6 21.5L10 19.6L12 21.5V14.5H8Z" fill="{O}"/>` +
    `<path d="M16 14.5L18 21.5L14 19.6L12 21.5V14.5H16Z" fill="{OD}"/>` +
    `<circle cx="12" cy="9.8" r="7.2" fill="{G}"/>` +
    `<circle cx="12" cy="9.8" r="5.2" fill="{Y}"/>` +
    `<path d="M10.4 12.8V7H12.8C13.8 7 14.5 7.6 14.5 8.5C14.5 9.4 13.8 10 12.8 10H10.4M9.5 8.5H14.8" fill="none" stroke="{GD}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,

  // ── 5. Slow movers (items sitting on the shelf) ──
  // Option A: Geometric flat snail (soft green base, orange shell, yellow spiral — no face)
  slowMoversA:
    `<path d="M3 17.5C3 16.1 4.1 15 5.5 15H18.2C19.8 15 21 16.2 21 17.8C21 19.3 19.8 20.5 18.2 20.5H5.5C4.1 20.5 3 19.4 3 17.5Z" fill="{G}"/>` +
    `<circle cx="11.2" cy="11.5" r="6.4" fill="{O}"/>` +
    `<circle cx="11.2" cy="11.5" r="4" fill="{Y}"/>` +
    `<circle cx="11.2" cy="11.5" r="1.8" fill="{OD}"/>` +
    `<path d="M18.2 15.2L19.6 11.4M16.4 15.2L17.2 12" fill="none" stroke="{GD}" stroke-width="1.8" stroke-linecap="round"/>`,

  // Option B: Muted box sitting still with blue pause badge
  slowMoversB:
    `<rect x="3" y="9" width="18" height="12" rx="2.5" fill="{SD}"/>` +
    `<rect x="2" y="4" width="20" height="5.5" rx="2" fill="{GS}"/>` +
    `<rect x="9.5" y="4" width="5" height="7.5" rx="1" fill="{Y}"/>` +
    badge(
      "B",
      `<rect x="16.3" y="15.8" width="1.3" height="4.4" rx="0.6" fill="{W}"/><rect x="18.4" y="15.8" width="1.3" height="4.4" rx="0.6" fill="{W}"/>`
    ),
} as const;

export type InsightsDraftIconName = keyof typeof INSIGHTS_DRAFT_ICONS;
