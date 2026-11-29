// Unique brand emblem & sport vector icons for OldTime Pace (New Heights).
// Designed to stay razor-sharp from 18px toolbar icons up to hero badges.

export const PACE_ICON_SVG = `<svg class="ot-pace-brand-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true">
  <path d="M3 18.2L8.4 8.6a1.1 1.1 0 0 1 1.88-.06l2.35 3.68 3.22-6.12a1.1 1.1 0 0 1 1.94-.02L21 12.1" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M3.2 18.4C7.2 15.2 10.6 15.6 14 13.8c2.4-1.26 4.7-3.45 7-6.3" stroke="currentColor" stroke-width="2.15" stroke-linecap="round" opacity="0.92"/>
  <circle cx="19.6" cy="5.4" r="1.8" fill="currentColor"/>
</svg>`;

export const PACE_EMBLEM_SVG = `<svg class="ot-pace-emblem-svg" viewBox="0 0 40 40" fill="none" aria-hidden="true">
  <defs>
    <linearGradient id="otPaceBg" x1="4" y1="3" x2="36" y2="37" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#0f2523"/>
      <stop offset="55%" stop-color="#101826"/>
      <stop offset="100%" stop-color="#1d1428"/>
    </linearGradient>
    <linearGradient id="otPaceStroke" x1="7" y1="30" x2="33" y2="9" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#10f29a"/>
      <stop offset="55%" stop-color="#22d3ee"/>
      <stop offset="100%" stop-color="#ffb423"/>
    </linearGradient>
  </defs>
  <rect x="1" y="1" width="38" height="38" rx="11" fill="url(#otPaceBg)" stroke="rgba(255,255,255,0.14)" stroke-width="1.2"/>
  <path d="M6.5 29.5L14.2 15.5a1.5 1.5 0 0 1 2.58-.08l3.1 4.85 4.42-8.4a1.5 1.5 0 0 1 2.66-.04l6.54 11.4" stroke="rgba(255,255,255,0.22)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M6.8 29.4c5.2-4.6 9.8-3.8 14.3-6.6 3.5-2.15 6.8-5.9 10.6-11.2" stroke="url(#otPaceStroke)" stroke-width="2.8" stroke-linecap="round"/>
  <circle cx="31.7" cy="11.6" r="2.6" fill="#ffb423"/>
</svg>`;

export const PACE_SPORT_ICONS = {
  run: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="15.5" cy="4.5" r="2"/>
    <path d="M12.2 8.2l3.1 1.6 2.8-1.4"/>
    <path d="M8.5 10.2l3.7-2 1.2 4.3-3.6 3.2-3.4.3"/>
    <path d="M13.4 12.5l3.2 2.9 1.2 4.6"/>
  </svg>`,
  ride: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="6" cy="17" r="3.4"/>
    <circle cx="18" cy="17" r="3.4"/>
    <path d="M6 17l4.2-7.5h4.2l3.6 7.5"/>
    <path d="M10.2 9.5l2.2 4.5H17"/>
    <path d="M9.4 6.5h3.2"/>
    <path d="M14.4 9.5l1.6-3h2.4"/>
  </svg>`,
  walk: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="12.5" cy="4.5" r="2"/>
    <path d="M10.8 9.2l2.2-1 2.2 2.4 2.4 1"/>
    <path d="M13 8.2l-.9 5.3 3.1 2.9.8 4.1"/>
    <path d="M12.1 13.5l-2.6 3.1-1.3 3.9"/>
    <path d="M10.8 9.2L8.4 12"/>
  </svg>`,
};
