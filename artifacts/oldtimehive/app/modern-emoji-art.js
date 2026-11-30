/* ============================================================================
   Oldtime Original Modern Emoji Renderer (100% Non-Copyrighted Custom Vector Art)
   - Soft glossy 3D-shaded squircle-round Oldtime original face & reaction SVGs
   - Sleek unified glossy rounded-flag SVGs covering ALL country & special flags
   - Cohesive modern studio treatment for extended Unicode emojis
   ============================================================================ */

const BASE_ORB = `<defs>
  <radialGradient id="otE-y" cx="32%" cy="24%" r="74%" fx="28%" fy="20%">
    <stop offset="0%" stop-color="#FFF8C4"/>
    <stop offset="32%" stop-color="#FFE05D"/>
    <stop offset="72%" stop-color="#F8A81E"/>
    <stop offset="94%" stop-color="#D97706"/>
    <stop offset="100%" stop-color="#F6B83A"/>
  </radialGradient>
  <radialGradient id="otE-r" cx="32%" cy="24%" r="74%" fx="28%" fy="20%">
    <stop offset="0%" stop-color="#FFB8A8"/>
    <stop offset="32%" stop-color="#FF5B6B"/>
    <stop offset="74%" stop-color="#D91E3A"/>
    <stop offset="94%" stop-color="#991129"/>
    <stop offset="100%" stop-color="#E13B52"/>
  </radialGradient>
  <radialGradient id="otE-b" cx="32%" cy="24%" r="74%" fx="28%" fy="20%">
    <stop offset="0%" stop-color="#D8F5FF"/>
    <stop offset="34%" stop-color="#58C4FF"/>
    <stop offset="74%" stop-color="#2277E8"/>
    <stop offset="94%" stop-color="#1646A8"/>
    <stop offset="100%" stop-color="#489AF4"/>
  </radialGradient>
  <radialGradient id="otE-p" cx="32%" cy="24%" r="74%" fx="28%" fy="20%">
    <stop offset="0%" stop-color="#F1D4FF"/>
    <stop offset="34%" stop-color="#A860EA"/>
    <stop offset="75%" stop-color="#6A25C9"/>
    <stop offset="95%" stop-color="#431487"/>
    <stop offset="100%" stop-color="#8A48DA"/>
  </radialGradient>
  <radialGradient id="otE-g" cx="32%" cy="24%" r="74%" fx="28%" fy="20%">
    <stop offset="0%" stop-color="#E4FCC0"/>
    <stop offset="34%" stop-color="#4FE688"/>
    <stop offset="75%" stop-color="#1A9E4A"/>
    <stop offset="95%" stop-color="#116631"/>
    <stop offset="100%" stop-color="#37C56D"/>
  </radialGradient>
  <radialGradient id="otE-k" cx="32%" cy="24%" r="74%" fx="28%" fy="20%">
    <stop offset="0%" stop-color="#FFE0F0"/>
    <stop offset="34%" stop-color="#FF6BB0"/>
    <stop offset="75%" stop-color="#DE2878"/>
    <stop offset="95%" stop-color="#9F1454"/>
    <stop offset="100%" stop-color="#EE4F94"/>
  </radialGradient>
  <radialGradient id="otE-w" cx="34%" cy="24%" r="74%">
    <stop offset="0%" stop-color="#FFFFFF"/>
    <stop offset="62%" stop-color="#EEF3FA"/>
    <stop offset="100%" stop-color="#CBD5E1"/>
  </radialGradient>
  <linearGradient id="otE-gl" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.78"/>
    <stop offset="55%" stop-color="#FFFFFF" stop-opacity="0.22"/>
    <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="otE-rim" x1="0" y1="1" x2="0" y2="0">
    <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.34"/>
    <stop offset="45%" stop-color="#FFFFFF" stop-opacity="0"/>
  </linearGradient>
  <radialGradient id="otE-sh" cx="50%" cy="50%" r="50%">
    <stop offset="0%" stop-color="#0F172A" stop-opacity="0.24"/>
    <stop offset="100%" stop-color="#0F172A" stop-opacity="0"/>
  </radialGradient>
</defs>`;

function orbFace(body, fill = "url(#otE-y)", extra = "") {
  return `<svg class="ot-me-svg" viewBox="0 0 36 36" aria-hidden="true">${BASE_ORB}<ellipse cx="18" cy="33.4" rx="11.2" ry="2" fill="url(#otE-sh)"/><rect x="2.5" y="2.2" width="31" height="31" rx="15" fill="${fill}"/><rect x="3.1" y="2.8" width="29.8" height="29.8" rx="14.4" fill="none" stroke="url(#otE-rim)" stroke-width="1.2"/><ellipse cx="13.6" cy="8.2" rx="7.6" ry="3.6" transform="rotate(-10 13.6 8.2)" fill="url(#otE-gl)"/><circle cx="9.2" cy="11.6" r="1.35" fill="#FFFFFF" opacity="0.52"/>${body}${extra}</svg>`;
}

function glossyHeart(gradId, extra = "") {
  return `<svg class="ot-me-svg" viewBox="0 0 36 36" aria-hidden="true">${BASE_ORB}<ellipse cx="18" cy="33.2" rx="9.4" ry="1.8" fill="url(#otE-sh)"/><path d="M18 31.2C18 31.2 4.5 22.8 4.5 13.1C4.5 8.1 8.4 4.8 12.8 4.8C15.5 4.8 17.2 6.3 18 7.8C18.8 6.3 20.5 4.8 23.2 4.8C27.6 4.8 31.5 8.1 31.5 13.1C31.5 22.8 18 31.2 18 31.2Z" fill="${gradId}"/><ellipse cx="11.6" cy="10.4" rx="3.8" ry="2.1" transform="rotate(-26 11.6 10.4)" fill="url(#otE-gl)"/><circle cx="24.2" cy="10.2" r="1.5" fill="#FFFFFF" opacity="0.34"/>${extra}</svg>`;
}

const EYE_L = `<ellipse cx="12.6" cy="16" rx="2.3" ry="2.55" fill="#23140B"/><circle cx="11.8" cy="15" r="0.82" fill="#FFF"/><circle cx="13.4" cy="16.9" r="0.38" fill="#FFF" opacity="0.55"/>`;
const EYE_R = `<ellipse cx="23.4" cy="16" rx="2.3" ry="2.55" fill="#23140B"/><circle cx="22.6" cy="15" r="0.82" fill="#FFF"/><circle cx="24.2" cy="16.9" r="0.38" fill="#FFF" opacity="0.55"/>`;
const CHEEKS = `<ellipse cx="8.9" cy="19.8" rx="3.1" ry="1.75" fill="#FF5D73" opacity="0.38"/><ellipse cx="27.1" cy="19.8" rx="3.1" ry="1.75" fill="#FF5D73" opacity="0.38"/>`;

export const CUSTOM_MODERN_EMOJIS = {
  "😀": orbFace(`${EYE_L}${EYE_R}<path d="M11 21.2Q18 28.8 25 21.2Z" fill="#2A1A10"/><path d="M12.8 22.2Q18 24.4 23.2 22.2" stroke="#FFF" stroke-width="1.9" stroke-linecap="round"/>`),
  "😃": orbFace(`${EYE_L}${EYE_R}${CHEEKS}<path d="M11 21.2Q18 29 25 21.2Z" fill="#2A1A10"/><path d="M14.2 25.4Q18 27.2 21.8 25.4" fill="#FF6B81"/>`),
  "😄": orbFace(`<path d="M9.8 15.8Q12.6 12.2 15.4 15.8M20.6 15.8Q23.4 12.2 26.2 15.8" fill="none" stroke="#2A1A10" stroke-width="2.4" stroke-linecap="round"/>${CHEEKS}<path d="M11 20.8Q18 28.8 25 20.8Z" fill="#2A1A10"/><path d="M13 21.7H23" stroke="#FFF" stroke-width="1.7" stroke-linecap="round"/>`),
  "😁": orbFace(`<path d="M9.8 15.6Q12.6 12.2 15.4 15.6M20.6 15.6Q23.4 12.2 26.2 15.6" fill="none" stroke="#2A1A10" stroke-width="2.4" stroke-linecap="round"/><rect x="10.8" y="20.4" width="14.4" height="5.4" rx="2.7" fill="#FFF" stroke="#2A1A10" stroke-width="1.7"/>`),
  "😆": orbFace(`<path d="M10.2 13.6L15 15.8L10.2 18M25.8 13.6L21 15.8L25.8 18" fill="none" stroke="#2A1A10" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/><path d="M11.2 21.2Q18 28.8 24.8 21.2Z" fill="#2A1A10"/>`),
  "😅": orbFace(`<path d="M10 15.6Q12.6 12.5 15.2 15.6M20.8 15.6Q23.4 12.5 26 15.6" fill="none" stroke="#2A1A10" stroke-width="2.3" stroke-linecap="round"/><path d="M11.4 21.2Q18 28.2 24.6 21.2Z" fill="#2A1A10"/><path d="M27.8 8.2C27.8 8.2 31.4 12.2 31.4 14.3A3.6 3.6 0 0 1 24.2 14.3C24.2 12.2 27.8 8.2 27.8 8.2Z" fill="url(#otE-b)" stroke="#FFF" stroke-width="0.9"/>`),
  "😂": orbFace(`<path d="M9.8 15.2Q12.6 12 15.4 15.2M20.6 15.2Q23.4 12 26.2 15.2" fill="none" stroke="#2A1A10" stroke-width="2.3" stroke-linecap="round"/><path d="M11.2 20.6Q18 28.8 24.8 20.6Z" fill="#2A1A10"/><path d="M13 21.5H23" stroke="#FFF" stroke-width="1.6" stroke-linecap="round"/><path d="M6.8 18.2C4.2 19.6 3.5 22.2 5.4 23.6C7.2 24.8 9.2 22.8 8.6 20.4Z" fill="url(#otE-b)"/><path d="M29.2 18.2C31.8 19.6 32.5 22.2 30.6 23.6C28.8 24.8 26.8 22.8 27.4 20.4Z" fill="url(#otE-b)"/>`),
  "🤣": `<svg class="ot-me-svg" viewBox="0 0 36 36" aria-hidden="true">${BASE_ORB}<ellipse cx="18" cy="33.4" rx="11" ry="1.9" fill="url(#otE-sh)"/><g transform="rotate(-14 18 18)"><rect x="2.5" y="2.2" width="31" height="31" rx="15" fill="url(#otE-y)"/><ellipse cx="13.6" cy="8.2" rx="7.6" ry="3.6" transform="rotate(-10 13.6 8.2)" fill="url(#otE-gl)"/><path d="M10.2 13.6L15 15.8L10.2 18M25.8 13.6L21 15.8L25.8 18" fill="none" stroke="#2A1A10" stroke-width="2.3" stroke-linecap="round"/><path d="M11.2 20.6Q18 28.8 24.8 20.6Z" fill="#2A1A10"/><path d="M6.6 18.4C4 19.8 3.6 22.4 5.5 23.8C7.3 25 9 23 8.5 20.5Z" fill="url(#otE-b)"/><path d="M29.4 18.4C32 19.8 32.4 22.4 30.5 23.8C28.7 25 27 23 27.5 20.5Z" fill="url(#otE-b)"/></g></svg>`,
  "😊": orbFace(`<path d="M9.8 16.4Q12.6 13.2 15.4 16.4M20.6 16.4Q23.4 13.2 26.2 16.4" fill="none" stroke="#2A1A10" stroke-width="2.3" stroke-linecap="round"/>${CHEEKS}<path d="M13 22.4Q18 26.4 23 22.4" fill="none" stroke="#2A1A10" stroke-width="2.3" stroke-linecap="round"/>`),
  "😇": orbFace(`<path d="M10 16.6Q12.6 13.6 15.2 16.6M20.8 16.6Q23.4 13.6 26 16.6" fill="none" stroke="#2A1A10" stroke-width="2.2" stroke-linecap="round"/>${CHEEKS}<path d="M13.2 22.4Q18 26 22.8 22.4" fill="none" stroke="#2A1A10" stroke-width="2.2" stroke-linecap="round"/>`, "url(#otE-y)", `<ellipse cx="18" cy="4.4" rx="10.2" ry="2.6" fill="none" stroke="#60D5FF" stroke-width="2.5"/>`),
  "🙂": orbFace(`${EYE_L}${EYE_R}<path d="M13.2 22.5Q18 25.8 22.8 22.5" fill="none" stroke="#2A1A10" stroke-width="2.2" stroke-linecap="round"/>`),
  "😉": orbFace(`${EYE_L}<path d="M20.6 15.8Q23.4 13.2 26.2 15.8" fill="none" stroke="#2A1A10" stroke-width="2.3" stroke-linecap="round"/>${CHEEKS}<path d="M13 22.2Q18 26.4 23.2 22" fill="none" stroke="#2A1A10" stroke-width="2.3" stroke-linecap="round"/>`),
  "😍": orbFace(`<path d="M12.4 18.6C12.4 18.6 8.2 16 8.2 13.2A2.4 2.4 0 0 1 12.4 11.6A2.4 2.4 0 0 1 16.6 13.2C16.6 16 12.4 18.6 12.4 18.6Z" fill="url(#otE-r)"/><path d="M23.6 18.6C23.6 18.6 19.4 16 19.4 13.2A2.4 2.4 0 0 1 23.6 11.6A2.4 2.4 0 0 1 27.8 13.2C27.8 16 23.6 18.6 23.6 18.6Z" fill="url(#otE-r)"/><path d="M12.2 21.8Q18 27.8 23.8 21.8Z" fill="#2A1A10"/>`),
  "🥰": orbFace(`<path d="M10 16.6Q12.6 13.6 15.2 16.6M20.8 16.6Q23.4 13.6 26 16.6" fill="none" stroke="#2A1A10" stroke-width="2.2" stroke-linecap="round"/>${CHEEKS}<path d="M13.5 22.2Q18 25.8 22.5 22.2" fill="none" stroke="#2A1A10" stroke-width="2.2" stroke-linecap="round"/>`, "url(#otE-y)", `<path d="M7.5 11.5C7.5 11.5 4.8 9.7 4.8 7.8A1.6 1.6 0 0 1 7.5 6.8A1.6 1.6 0 0 1 10.2 7.8C10.2 9.7 7.5 11.5 7.5 11.5Z" fill="url(#otE-r)"/><path d="M28.8 12.4C28.8 12.4 26.2 10.6 26.2 8.8A1.5 1.5 0 0 1 28.8 7.8A1.5 1.5 0 0 1 31.4 8.8C31.4 10.6 28.8 12.4 28.8 12.4Z" fill="url(#otE-r)"/><path d="M18 32.8C18 32.8 15.2 31 15.2 29.1A1.6 1.6 0 0 1 18 28.1A1.6 1.6 0 0 1 20.8 29.1C20.8 31 18 32.8 18 32.8Z" fill="url(#otE-r)"/>`),
  "😘": orbFace(`${EYE_L}<path d="M20.8 15.8Q23.4 13.4 26 15.8" fill="none" stroke="#2A1A10" stroke-width="2.2" stroke-linecap="round"/>${CHEEKS}<path d="M16.5 21.2C18.8 21.2 18.8 23.2 16.8 23.5C19 23.8 19 25.8 16.5 25.8" fill="none" stroke="#2A1A10" stroke-width="2.1" stroke-linecap="round"/>`, "url(#otE-y)", `<path d="M26.5 29.5C26.5 29.5 22.8 27 22.8 24.4A2.2 2.2 0 0 1 26.5 23A2.2 2.2 0 0 1 30.2 24.4C30.2 27 26.5 29.5 26.5 29.5Z" fill="url(#otE-r)"/>`),
  "😎": orbFace(`<rect x="6.6" y="11.8" width="10.4" height="7.2" rx="3.3" fill="#181B22"/><rect x="19" y="11.8" width="10.4" height="7.2" rx="3.3" fill="#181B22"/><path d="M17 14.5H19" stroke="#181B22" stroke-width="2.2"/><path d="M8.5 13.6L11.8 13.6M21 13.6L24.2 13.6" stroke="#FFF" stroke-width="1.4" stroke-linecap="round" opacity="0.62"/><path d="M13.2 23.2Q18 26.6 22.8 22.4" fill="none" stroke="#2A1A10" stroke-width="2.3" stroke-linecap="round"/>`),
  "🤩": orbFace(`<path d="M12.2 10.6L13.5 13.4L16.5 13.8L14.3 15.9L14.9 18.9L12.2 17.4L9.5 18.9L10.1 15.9L7.9 13.8L10.9 13.4Z" fill="url(#otE-r)"/><path d="M23.8 10.6L25.1 13.4L28.1 13.8L25.9 15.9L26.5 18.9L23.8 17.4L21.1 18.9L21.7 15.9L19.5 13.8L22.5 13.4Z" fill="url(#otE-r)"/><path d="M11.6 22Q18 28.4 24.4 22Z" fill="#2A1A10"/>`),
  "🥳": orbFace(`<path d="M10.2 17.2Q12.6 14.6 15 17.2M21 17.2Q23.4 14.6 25.8 17.2" fill="none" stroke="#2A1A10" stroke-width="2.2" stroke-linecap="round"/><circle cx="18" cy="23.4" r="2.2" fill="#2A1A10"/>`, "url(#otE-y)", `<path d="M10 9L17 2L24 9Z" fill="url(#otE-k)"/><circle cx="17" cy="2.2" r="1.9" fill="#FFD93D"/><path d="M20 23.4L29.5 21.5L29 25.5Z" fill="url(#otE-b)"/>`),
  "😏": orbFace(`<path d="M10.2 13.6Q12.8 12.2 15.2 13.4M20.8 13.4Q23.2 12.2 25.8 13.6" fill="none" stroke="#2A1A10" stroke-width="1.8" stroke-linecap="round"/><circle cx="13.6" cy="16.2" r="2.1" fill="#2A1A10"/><circle cx="24.4" cy="16.2" r="2.1" fill="#2A1A10"/><path d="M14.2 23.4Q20.5 25.2 24.2 21.4" fill="none" stroke="#2A1A10" stroke-width="2.3" stroke-linecap="round"/>`),
  "🥺": orbFace(`<circle cx="12.4" cy="16.2" r="3.4" fill="#2A1A10"/><circle cx="11.2" cy="14.8" r="1.4" fill="#FFF"/><circle cx="13.8" cy="17.2" r="0.65" fill="#FFF"/><circle cx="23.6" cy="16.2" r="3.4" fill="#2A1A10"/><circle cx="22.4" cy="14.8" r="1.4" fill="#FFF"/><circle cx="25" cy="17.2" r="0.65" fill="#FFF"/>${CHEEKS}<path d="M14.6 24.4Q18 22.4 21.4 24.4" fill="none" stroke="#2A1A10" stroke-width="2.1" stroke-linecap="round"/>`),
  "😢": orbFace(`${EYE_L}${EYE_R}<path d="M14 24.6Q18 21.6 22 24.6" fill="none" stroke="#2A1A10" stroke-width="2.2" stroke-linecap="round"/><path d="M24.2 19.6C24.2 19.6 27 23 27 24.8A2.8 2.8 0 0 1 21.4 24.8C21.4 23 24.2 19.6 24.2 19.6Z" fill="url(#otE-b)"/>`),
  "😭": orbFace(`<path d="M9.8 15.8Q12.6 13.6 15.4 15.8M20.6 15.8Q23.4 13.6 26.2 15.8" fill="none" stroke="#2A1A10" stroke-width="2.3" stroke-linecap="round"/><rect x="10.4" y="16.8" width="4.2" height="14.8" rx="2.1" fill="url(#otE-b)" opacity="0.92"/><rect x="21.4" y="16.8" width="4.2" height="14.8" rx="2.1" fill="url(#otE-b)" opacity="0.92"/><ellipse cx="18" cy="24.2" rx="4.2" ry="3.4" fill="#2A1A10"/>`),
  "😤": orbFace(`<path d="M9.8 13.2L15.4 15.4M26.2 13.2L20.6 15.4" stroke="#2A1A10" stroke-width="2.3" stroke-linecap="round"/><path d="M14.5 23.6Q18 21.6 21.5 23.6" fill="none" stroke="#2A1A10" stroke-width="2.2" stroke-linecap="round"/><circle cx="11.5" cy="23.5" r="2.6" fill="url(#otE-w)" opacity="0.95"/><circle cx="24.5" cy="23.5" r="2.6" fill="url(#otE-w)" opacity="0.95"/>`),
  "😡": orbFace(`<path d="M9.6 13.2L15.6 15.6M26.4 13.2L20.4 15.6" stroke="#2A1A10" stroke-width="2.4" stroke-linecap="round"/><circle cx="12.6" cy="17.2" r="2" fill="#2A1A10"/><circle cx="23.4" cy="17.2" r="2" fill="#2A1A10"/><path d="M13 25.4Q18 21.4 23 25.4" fill="none" stroke="#2A1A10" stroke-width="2.4" stroke-linecap="round"/>`, "url(#otE-r)"),
  "🤯": orbFace(`<circle cx="12.4" cy="18.2" r="2.6" fill="#FFF"/><circle cx="12.4" cy="18.2" r="1.4" fill="#2A1A10"/><circle cx="23.6" cy="18.2" r="2.6" fill="#FFF"/><circle cx="23.6" cy="18.2" r="1.4" fill="#2A1A10"/><ellipse cx="18" cy="25.2" rx="3.4" ry="3.8" fill="#2A1A10"/>`, "url(#otE-y)", `<path d="M8 10C7 5.5 11.5 3 15 4.8C16.5 2 21.5 2 22.5 5C26 3.5 30 6.5 28 10.5Z" fill="url(#otE-r)"/><circle cx="18" cy="6.2" r="3" fill="#FFD93D"/>`),
  "😳": orbFace(`<circle cx="12.2" cy="15.8" r="3.4" fill="#FFF"/><circle cx="12.2" cy="15.8" r="1.7" fill="#2A1A10"/><circle cx="23.8" cy="15.8" r="3.4" fill="#FFF"/><circle cx="23.8" cy="15.8" r="1.7" fill="#2A1A10"/><ellipse cx="8.6" cy="21" rx="3.2" ry="1.8" fill="#FF5A78" opacity="0.5"/><ellipse cx="27.4" cy="21" rx="3.2" ry="1.8" fill="#FF5A78" opacity="0.5"/><path d="M15.4 24.4H20.6" stroke="#2A1A10" stroke-width="2.2" stroke-linecap="round"/>`),
  "😱": orbFace(`<ellipse cx="12.6" cy="15.6" rx="2.6" ry="3.4" fill="#FFF"/><circle cx="12.6" cy="16" r="1.3" fill="#2A1A10"/><ellipse cx="23.4" cy="15.6" rx="2.6" ry="3.4" fill="#FFF"/><circle cx="23.4" cy="16" r="1.3" fill="#2A1A10"/><ellipse cx="18" cy="25.2" rx="3.8" ry="5" fill="#2A1A10"/>`, "url(#otE-b)"),
  "🤔": orbFace(`<path d="M9.8 12.6Q12.8 11.4 15.2 12.8M20.8 13.8Q23.4 12.6 26 11.6" fill="none" stroke="#2A1A10" stroke-width="1.9" stroke-linecap="round"/>${EYE_L}${EYE_R}<path d="M14.5 23.4Q18 22.2 21.5 23.8" fill="none" stroke="#2A1A10" stroke-width="2.2" stroke-linecap="round"/><path d="M11 26.8H19.5C20.8 26.8 21.4 28.4 20.2 29.3L16 31.4H11.5Z" fill="#E89A2C" stroke="#2A1A10" stroke-width="1.4"/>`),
  "🙄": orbFace(`<circle cx="12.4" cy="15.6" r="3.4" fill="#FFF"/><circle cx="12.4" cy="13.6" r="1.6" fill="#2A1A10"/><circle cx="23.6" cy="15.6" r="3.4" fill="#FFF"/><circle cx="23.6" cy="13.6" r="1.6" fill="#2A1A10"/><path d="M14.6 24.2H21.4" stroke="#2A1A10" stroke-width="2.2" stroke-linecap="round"/>`),
  "😴": orbFace(`<path d="M9.8 16.4Q12.6 18.6 15.4 16.4M20.6 16.4Q23.4 18.6 26.2 16.4" fill="none" stroke="#2A1A10" stroke-width="2.2" stroke-linecap="round"/><circle cx="18" cy="23.6" r="2.4" fill="#2A1A10"/>`, "url(#otE-y)", `<text x="24" y="11" font-size="8.5" font-weight="800" fill="#2563EB" font-family="system-ui,sans-serif">Z</text>`),
  "😈": orbFace(`<path d="M9.6 13.2L15.4 15.4M26.4 13.2L20.6 15.4" stroke="#1E1030" stroke-width="2.3" stroke-linecap="round"/><circle cx="12.6" cy="17" r="2" fill="#1E1030"/><circle cx="23.4" cy="17" r="2" fill="#1E1030"/><path d="M12.6 22.4Q18 26.8 23.4 22.4" fill="none" stroke="#1E1030" stroke-width="2.3" stroke-linecap="round"/>`, "url(#otE-p)", `<path d="M7.5 6.8L5.2 2L11.6 4.8Z" fill="#7C3AED"/><path d="M28.5 6.8L30.8 2L24.4 4.8Z" fill="#7C3AED"/>`),
  "👻": `<svg class="ot-me-svg" viewBox="0 0 36 36" aria-hidden="true">${BASE_ORB}<ellipse cx="18" cy="33.4" rx="9" ry="1.8" fill="url(#otE-sh)"/><path d="M18 3.6C10.8 3.6 6.8 8.8 6.8 16.4V29.8C6.8 31.2 8.4 31.8 9.5 30.8L12.6 28.2L15.8 31C17 32 19 32 20.2 31L23.4 28.2L26.5 30.8C27.6 31.8 29.2 31.2 29.2 29.8V16.4C29.2 8.8 25.2 3.6 18 3.6Z" fill="url(#otE-w)" stroke="#CBD5E1" stroke-width="1.1"/><ellipse cx="14" cy="8.5" rx="4.5" ry="2.2" fill="url(#otE-gl)"/><circle cx="13.8" cy="15.2" r="2.3" fill="#1E293B"/><circle cx="22.2" cy="15.2" r="2.3" fill="#1E293B"/><ellipse cx="18" cy="21" rx="2.6" ry="3.2" fill="#1E293B"/></svg>`,
  "💀": `<svg class="ot-me-svg" viewBox="0 0 36 36" aria-hidden="true">${BASE_ORB}<ellipse cx="18" cy="33.4" rx="8.8" ry="1.7" fill="url(#otE-sh)"/><path d="M18 3.5C10.6 3.5 5.5 8.8 5.5 15.8C5.5 20.4 7.8 23.6 10.6 25.4V29.4C10.6 31 11.8 32 13.4 32H22.6C24.2 32 25.4 31 25.4 29.4V25.4C28.2 23.6 30.5 20.4 30.5 15.8C30.5 8.8 25.4 3.5 18 3.5Z" fill="url(#otE-w)" stroke="#CBD5E1" stroke-width="1.2"/><ellipse cx="14" cy="8.2" rx="5" ry="2.2" fill="url(#otE-gl)"/><ellipse cx="13" cy="16.8" rx="3.2" ry="3.6" fill="#1E293B"/><ellipse cx="23" cy="16.8" rx="3.2" ry="3.6" fill="#1E293B"/><path d="M16.5 22.8L18 20.4L19.5 22.8Z" fill="#1E293B"/><path d="M14.5 27.6V31.5M18 27.6V31.5M21.5 27.6V31.5" stroke="#94A3B8" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  "🔥": `<svg class="ot-me-svg" viewBox="0 0 36 36" aria-hidden="true">${BASE_ORB}<ellipse cx="18" cy="33.5" rx="9" ry="1.8" fill="url(#otE-sh)"/><path d="M19.2 3C21.4 9.2 28.5 12.2 28.5 20.6C28.5 27.2 23.8 32.5 17.8 32.5C11.6 32.5 7.5 27.4 7.5 21C7.5 16.4 10.2 12.6 12.4 10.4C12.2 13.2 13.6 14.8 14.8 15.2C14.2 10.2 16.4 5.8 19.2 3Z" fill="url(#otE-r)"/><path d="M18.2 14.2C19.8 17.6 23.8 19.6 23.8 24C23.8 28 21.1 31 17.8 31C14.5 31 12.2 28.2 12.2 24.4C12.2 20.8 15.5 17.5 18.2 14.2Z" fill="url(#otE-y)"/><ellipse cx="17.6" cy="24.8" rx="2.6" ry="3.4" fill="#FFF8D6" opacity="0.62"/></svg>`,
  "✨": `<svg class="ot-me-svg" viewBox="0 0 36 36" aria-hidden="true">${BASE_ORB}<path d="M18 3.5L20.8 13.2L30.5 16L20.8 18.8L18 28.5L15.2 18.8L5.5 16L15.2 13.2Z" fill="url(#otE-y)"/><path d="M18 7.5L19.6 13.8L25.5 16L19.6 18.2L18 24.5L16.4 18.2L10.5 16L16.4 13.8Z" fill="#FFF9DB" opacity="0.58"/><path d="M27.5 21.5L28.8 25.7L33 27L28.8 28.3L27.5 32.5L26.2 28.3L22 27L26.2 25.7Z" fill="url(#otE-y)"/><path d="M9 5.5L9.9 8.4L12.8 9.3L9.9 10.2L9 13.1L8.1 10.2L5.2 9.3L8.1 8.4Z" fill="#FFE066"/></svg>`,
  "⭐": `<svg class="ot-me-svg" viewBox="0 0 36 36" aria-hidden="true">${BASE_ORB}<ellipse cx="18" cy="32.4" rx="9" ry="1.8" fill="url(#otE-sh)"/><path d="M18 3.4L22.2 12.1L31.8 13.4L24.8 20.1L26.5 29.6L18 25L9.5 29.6L11.2 20.1L4.2 13.4L13.8 12.1Z" fill="url(#otE-y)" stroke="#D97706" stroke-width="0.9" stroke-linejoin="round"/><ellipse cx="15.5" cy="13.2" rx="4.2" ry="1.8" transform="rotate(-14 15.5 13.2)" fill="url(#otE-gl)"/></svg>`,
  "💯": `<svg class="ot-me-svg" viewBox="0 0 36 36" aria-hidden="true">${BASE_ORB}<text x="18" y="22.5" text-anchor="middle" font-size="17" font-weight="900" font-style="italic" fill="url(#otE-r)" font-family="system-ui,sans-serif" letter-spacing="-1">100</text><path d="M6.5 26.8H29.5M8.5 30.8H27.5" stroke="url(#otE-r)" stroke-width="2.8" stroke-linecap="round"/></svg>`,
  "❤️": glossyHeart("url(#otE-r)"),
  "🧡": glossyHeart("url(#otE-y)"),
  "💛": glossyHeart("url(#otE-y)"),
  "💚": glossyHeart("url(#otE-g)"),
  "💙": glossyHeart("url(#otE-b)"),
  "💜": glossyHeart("url(#otE-p)"),
  "🩷": glossyHeart("url(#otE-k)"),
  "🖤": `<svg class="ot-me-svg" viewBox="0 0 36 36" aria-hidden="true">${BASE_ORB}<ellipse cx="18" cy="33.2" rx="9.4" ry="1.8" fill="url(#otE-sh)"/><path d="M18 31.2C18 31.2 4.5 22.8 4.5 13.1C4.5 8.1 8.4 4.8 12.8 4.8C15.5 4.8 17.2 6.3 18 7.8C18.8 6.3 20.5 4.8 23.2 4.8C27.6 4.8 31.5 8.1 31.5 13.1C31.5 22.8 18 31.2 18 31.2Z" fill="#1F242D"/><ellipse cx="11.6" cy="10.4" rx="3.8" ry="2.1" transform="rotate(-26 11.6 10.4)" fill="url(#otE-gl)"/></svg>`,
  "🤍": `<svg class="ot-me-svg" viewBox="0 0 36 36" aria-hidden="true">${BASE_ORB}<ellipse cx="18" cy="33.2" rx="9.4" ry="1.8" fill="url(#otE-sh)"/><path d="M18 31.2C18 31.2 4.5 22.8 4.5 13.1C4.5 8.1 8.4 4.8 12.8 4.8C15.5 4.8 17.2 6.3 18 7.8C18.8 6.3 20.5 4.8 23.2 4.8C27.6 4.8 31.5 8.1 31.5 13.1C31.5 22.8 18 31.2 18 31.2Z" fill="url(#otE-w)" stroke="#CBD5E1" stroke-width="1.2"/><ellipse cx="11.6" cy="10.4" rx="3.8" ry="2.1" transform="rotate(-26 11.6 10.4)" fill="url(#otE-gl)"/></svg>`,
  "💔": glossyHeart("url(#otE-r)", `<path d="M18 7.8L15.2 14L20.4 17.8L16.5 24.5L18.2 31.2" fill="none" stroke="#FFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`),
  "💖": glossyHeart("url(#otE-k)", `<path d="M29 7L30 10L33 11L30 12L29 15L28 12L25 11L28 10Z" fill="#FFD93D"/><path d="M7 22L7.8 24.4L10.2 25.2L7.8 26L7 28.4L6.2 26L3.8 25.2L6.2 24.4Z" fill="#FFD93D"/>`),
  "❤️‍🔥": glossyHeart("url(#otE-r)", `<path d="M20.5 8C22 12 26.5 14 26.5 19.5C26.5 24 23 27.5 18.5 27.5C14.5 27.5 11.8 24.5 11.8 20.2C11.8 17.2 13.6 14.8 15.2 13.4C15.2 15.6 16.4 16.6 17.2 16.8C17 13.2 18.4 10 20.5 8Z" fill="url(#otE-y)" opacity="0.94"/>`),
  "👍": `<svg class="ot-me-svg" viewBox="0 0 36 36" aria-hidden="true">${BASE_ORB}<ellipse cx="18" cy="33.2" rx="10" ry="1.8" fill="url(#otE-sh)"/><rect x="5" y="16" width="6.5" height="14" rx="2.5" fill="url(#otE-b)"/><path d="M12.5 16.5L16.6 7.5C17.4 5.8 20.4 6 20.4 8.5V13.8H27.2C29.4 13.8 30.8 15.8 30.2 18L28.2 26.8C27.6 29 25.8 30.4 23.6 30.4H14.2C13 30.4 12.2 29.6 12.2 28.4V17.4Z" fill="url(#otE-y)" stroke="#D97706" stroke-width="0.9"/><ellipse cx="21" cy="17.2" rx="5" ry="1.8" fill="url(#otE-gl)"/></svg>`,
  "👏": `<svg class="ot-me-svg" viewBox="0 0 36 36" aria-hidden="true">${BASE_ORB}<path d="M8 10L11 6M14 8L15 3.5M20 9L23 5.5" stroke="#FF7A1A" stroke-width="2" stroke-linecap="round"/><path d="M10 19L17 11.5C18.2 10.2 20.2 10.4 21 11.8L27.5 21.5C29.2 24.2 28.2 28 25.2 29.8C22 31.6 17.8 31 15.2 28.2L9.8 22.5C8.8 21.4 8.9 20 10 19Z" fill="url(#otE-y)" stroke="#D97706" stroke-width="0.9"/><ellipse cx="18.5" cy="17.6" rx="4.5" ry="1.8" transform="rotate(32 18.5 17.6)" fill="url(#otE-gl)"/></svg>`,
  "🙏": `<svg class="ot-me-svg" viewBox="0 0 36 36" aria-hidden="true">${BASE_ORB}<path d="M17.5 6.5C16.2 6.5 15 7.6 14.5 9.2L9.8 23.6L17.5 27.2V6.5Z" fill="url(#otE-y)" stroke="#D97706" stroke-width="0.9"/><path d="M18.5 6.5C19.8 6.5 21 7.6 21.5 9.2L26.2 23.6L18.5 27.2V6.5Z" fill="url(#otE-y)" stroke="#D97706" stroke-width="0.9"/><path d="M7.5 24.5L15 28L13.2 31.6L5.8 28.2Z" fill="url(#otE-b)"/><path d="M28.5 24.5L21 28L22.8 31.6L30.2 28.2Z" fill="url(#otE-b)"/></svg>`,
  "🎉": `<svg class="ot-me-svg" viewBox="0 0 36 36" aria-hidden="true">${BASE_ORB}<path d="M5.5 30.5L12.6 12.2L23.8 23.4Z" fill="url(#otE-y)" stroke="#D97706" stroke-width="0.9" stroke-linejoin="round"/><path d="M12.6 12.2L23.8 23.4" stroke="#FF4757" stroke-width="2.4"/><circle cx="24" cy="9" r="2.2" fill="url(#otE-k)"/><circle cx="29.5" cy="15.5" r="2" fill="url(#otE-b)"/><circle cx="17.5" cy="6.5" r="1.8" fill="url(#otE-g)"/><path d="M21 15Q25 11 29.5 10.5M24 20Q28.5 19.5 31 22" fill="none" stroke="#007AFF" stroke-width="2" stroke-linecap="round"/></svg>`,
  "👀": `<svg class="ot-me-svg" viewBox="0 0 36 36" aria-hidden="true">${BASE_ORB}<ellipse cx="11.2" cy="18" rx="6.8" ry="10.2" fill="url(#otE-w)" stroke="#CBD5E1" stroke-width="1.2"/><ellipse cx="24.8" cy="18" rx="6.8" ry="10.2" fill="url(#otE-w)" stroke="#CBD5E1" stroke-width="1.2"/><circle cx="9.2" cy="18.6" r="3.4" fill="#181A20"/><circle cx="8.2" cy="17.4" r="1.2" fill="#FFF"/><circle cx="22.8" cy="18.6" r="3.4" fill="#181A20"/><circle cx="21.8" cy="17.4" r="1.2" fill="#FFF"/></svg>`,
  "✅": `<svg class="ot-me-svg" viewBox="0 0 36 36" aria-hidden="true">${BASE_ORB}<rect x="3" y="3" width="30" height="30" rx="10" fill="url(#otE-g)"/><ellipse cx="15" cy="8.2" rx="8" ry="2.8" fill="url(#otE-gl)"/><path d="M10.5 18.5L15.6 23.6L25.8 13" fill="none" stroke="#FFF" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  "❌": `<svg class="ot-me-svg" viewBox="0 0 36 36" aria-hidden="true">${BASE_ORB}<rect x="3" y="3" width="30" height="30" rx="10" fill="url(#otE-r)"/><ellipse cx="15" cy="8.2" rx="8" ry="2.8" fill="url(#otE-gl)"/><path d="M12 12L24 24M24 12L12 24" stroke="#FFF" stroke-width="3.4" stroke-linecap="round"/></svg>`,
};

/* ---- Modern Rounded Glossy Flag Vector Engine (100% Original Unified Style) ---- */
const FLAG_PATTERNS = {
  US: `<rect width="36" height="26" fill="#D92D3A"/><rect y="3.7" width="36" height="3.2" fill="#FFF"/><rect y="10.2" width="36" height="3.2" fill="#FFF"/><rect y="16.7" width="36" height="3.2" fill="#FFF"/><rect y="22.8" width="36" height="3.2" fill="#FFF"/><rect width="16" height="14" fill="#1D3E8A"/><circle cx="4.5" cy="4.2" r="1.1" fill="#FFF"/><circle cx="8.5" cy="4.2" r="1.1" fill="#FFF"/><circle cx="12.5" cy="4.2" r="1.1" fill="#FFF"/><circle cx="6.5" cy="7.4" r="1.1" fill="#FFF"/><circle cx="10.5" cy="7.4" r="1.1" fill="#FFF"/><circle cx="4.5" cy="10.5" r="1.1" fill="#FFF"/><circle cx="8.5" cy="10.5" r="1.1" fill="#FFF"/><circle cx="12.5" cy="10.5" r="1.1" fill="#FFF"/>`,
  GB: `<rect width="36" height="26" fill="#1B3A8C"/><path d="M0 0L36 26M36 0L0 26" stroke="#FFF" stroke-width="5"/><path d="M0 0L36 26M36 0L0 26" stroke="#D92D3A" stroke-width="2.2"/><path d="M18 0V26M0 13H36" stroke="#FFF" stroke-width="7"/><path d="M18 0V26M0 13H36" stroke="#D92D3A" stroke-width="4"/>`,
  CA: `<rect width="36" height="26" fill="#FFF"/><rect width="9" height="26" fill="#E11D2E"/><rect x="27" width="9" height="26" fill="#E11D2E"/><path d="M18 5.5L20 10.5L23.5 9.5L22 13.5L24.5 15L20 16.5L19 20.5H17L16 16.5L11.5 15L14 13.5L12.5 9.5L16 10.5Z" fill="#E11D2E"/>`,
  FR: `<rect width="12" height="26" fill="#1D4ED8"/><rect x="12" width="12" height="26" fill="#FFF"/><rect x="24" width="12" height="26" fill="#E11D2E"/>`,
  DE: `<rect width="36" height="8.7" fill="#18181B"/><rect y="8.7" width="36" height="8.7" fill="#DC2626"/><rect y="17.3" width="36" height="8.7" fill="#FACC15"/>`,
  IT: `<rect width="12" height="26" fill="#16A34A"/><rect x="12" width="12" height="26" fill="#FFF"/><rect x="24" width="12" height="26" fill="#DC2626"/>`,
  ES: `<rect width="36" height="26" fill="#DC2626"/><rect y="6.5" width="36" height="13" fill="#FACC15"/><circle cx="11" cy="13" r="3" fill="#B91C1C"/>`,
  NG: `<rect width="12" height="26" fill="#15803D"/><rect x="12" width="12" height="26" fill="#FFF"/><rect x="24" width="12" height="26" fill="#15803D"/>`,
  GH: `<rect width="36" height="8.7" fill="#DC2626"/><rect y="8.7" width="36" height="8.7" fill="#FACC15"/><rect y="17.3" width="36" height="8.7" fill="#15803D"/><path d="M18 9.2L19.2 12.2L22.2 12.4L19.8 14.3L20.6 17.2L18 15.5L15.4 17.2L16.2 14.3L13.8 12.4L16.8 12.2Z" fill="#18181B"/>`,
  JM: `<rect width="36" height="26" fill="#15803D"/><path d="M0 0L18 13L0 26Z" fill="#18181B"/><path d="M36 0L18 13L36 26Z" fill="#18181B"/><path d="M0 0L36 26M36 0L0 26" stroke="#FACC15" stroke-width="4.2"/>`,
  JP: `<rect width="36" height="26" fill="#FFF"/><circle cx="18" cy="13" r="6.5" fill="#DC2626"/>`,
  KR: `<rect width="36" height="26" fill="#FFF"/><path d="M12 13A6 6 0 0 1 24 13A3 3 0 0 1 18 13A3 3 0 0 0 12 13Z" fill="#DC2626"/><path d="M24 13A6 6 0 0 1 12 13A3 3 0 0 1 18 13A3 3 0 0 0 24 13Z" fill="#1D4ED8"/>`,
  BR: `<rect width="36" height="26" fill="#16A34A"/><polygon points="18,3 32,13 18,23 4,13" fill="#FACC15"/><circle cx="18" cy="13" r="5" fill="#1D4ED8"/><path d="M13.5 12.5Q18 10.8 22.5 13.8" fill="none" stroke="#FFF" stroke-width="1.3"/>`,
  MX: `<rect width="12" height="26" fill="#15803D"/><rect x="12" width="12" height="26" fill="#FFF"/><rect x="24" width="12" height="26" fill="#DC2626"/><circle cx="18" cy="13" r="3" fill="#92400E"/>`,
  IN: `<rect width="36" height="8.7" fill="#F97316"/><rect y="8.7" width="36" height="8.7" fill="#FFF"/><rect y="17.3" width="36" height="8.7" fill="#16A34A"/><circle cx="18" cy="13" r="3" fill="none" stroke="#1D4ED8" stroke-width="1.3"/>`,
  CN: `<rect width="36" height="26" fill="#DC2626"/><circle cx="8.5" cy="7.5" r="3.2" fill="#FACC15"/><circle cx="14.5" cy="4.5" r="1" fill="#FACC15"/><circle cx="16" cy="7.5" r="1" fill="#FACC15"/><circle cx="15" cy="10.5" r="1" fill="#FACC15"/>`,
  ZA: `<rect width="36" height="13" fill="#DC2626"/><rect y="13" width="36" height="13" fill="#1D4ED8"/><path d="M0 0L16 13L0 26" fill="#18181B"/><path d="M0 0L16 13H36M0 26L16 13" fill="none" stroke="#FFF" stroke-width="6.5"/><path d="M0 0L16 13H36M0 26L16 13" fill="none" stroke="#15803D" stroke-width="4.2"/>`,
  KE: `<rect width="36" height="8.2" fill="#18181B"/><rect y="9.5" width="36" height="7" fill="#DC2626"/><rect y="17.8" width="36" height="8.2" fill="#15803D"/><ellipse cx="18" cy="13" rx="3.4" ry="5.6" fill="#B91C1C" stroke="#FFF" stroke-width="1"/>`,
  HT: `<rect width="36" height="13" fill="#1D4ED8"/><rect y="13" width="36" height="13" fill="#DC2626"/><rect x="14" y="9.5" width="8" height="7" rx="1" fill="#FFF"/>`,
  DO: `<rect width="16" height="11" fill="#1D4ED8"/><rect x="20" width="16" height="11" fill="#DC2626"/><rect y="15" width="16" height="11" fill="#DC2626"/><rect x="20" y="15" width="16" height="11" fill="#1D4ED8"/><circle cx="18" cy="13" r="2.2" fill="#15803D"/>`,
  PR: `<rect width="36" height="26" fill="#DC2626"/><rect y="5.2" width="36" height="5.2" fill="#FFF"/><rect y="15.6" width="36" height="5.2" fill="#FFF"/><polygon points="0,0 16,13 0,26" fill="#1D4ED8"/><circle cx="5.8" cy="13" r="2.4" fill="#FFF"/>`,
  CO: `<rect width="36" height="13" fill="#FACC15"/><rect y="13" width="36" height="6.5" fill="#1D4ED8"/><rect y="19.5" width="36" height="6.5" fill="#DC2626"/>`,
  AR: `<rect width="36" height="8.7" fill="#38BDF8"/><rect y="8.7" width="36" height="8.7" fill="#FFF"/><rect y="17.3" width="36" height="8.7" fill="#38BDF8"/><circle cx="18" cy="13" r="2.8" fill="#F59E0B"/>`,
  AU: `<rect width="36" height="26" fill="#1E3A8A"/><rect width="16" height="12" fill="#1D4ED8"/><path d="M0 0L16 12M16 0L0 12" stroke="#FFF" stroke-width="2.4"/><path d="M8 0V12M0 6H16" stroke="#FFF" stroke-width="3.6"/><path d="M8 0V12M0 6H16" stroke="#DC2626" stroke-width="2"/><circle cx="26" cy="9" r="1.4" fill="#FFF"/><circle cx="29" cy="15" r="1.4" fill="#FFF"/><circle cx="25" cy="19" r="1.4" fill="#FFF"/><circle cx="8" cy="19" r="2" fill="#FFF"/>`,
  PH: `<rect width="36" height="13" fill="#1D4ED8"/><rect y="13" width="36" height="13" fill="#DC2626"/><polygon points="0,0 15,13 0,26" fill="#FFF"/><circle cx="5.5" cy="13" r="2.6" fill="#FACC15"/>`,
  NL: `<rect width="36" height="8.7" fill="#DC2626"/><rect y="8.7" width="36" height="8.7" fill="#FFF"/><rect y="17.3" width="36" height="8.7" fill="#1D4ED8"/>`,
  BE: `<rect width="12" height="26" fill="#18181B"/><rect x="12" width="12" height="26" fill="#FACC15"/><rect x="24" width="12" height="26" fill="#DC2626"/>`,
  SE: `<rect width="36" height="26" fill="#1D4ED8"/><rect x="10" width="5" height="26" fill="#FACC15"/><rect y="10.5" width="36" height="5" fill="#FACC15"/>`,
  CH: `<rect width="36" height="26" fill="#DC2626"/><rect x="15" y="5.5" width="6" height="15" rx="1" fill="#FFF"/><rect x="10.5" y="10" width="15" height="6" rx="1" fill="#FFF"/>`,
  IE: `<rect width="12" height="26" fill="#16A34A"/><rect x="12" width="12" height="26" fill="#FFF"/><rect x="24" width="12" height="26" fill="#F97316"/>`,
  PT: `<rect width="14" height="26" fill="#15803D"/><rect x="14" width="22" height="26" fill="#DC2626"/><circle cx="14" cy="13" r="4.2" fill="#FACC15"/>`,
  TR: `<rect width="36" height="26" fill="#DC2626"/><circle cx="15" cy="13" r="5.5" fill="#FFF"/><circle cx="16.8" cy="13" r="4.4" fill="#DC2626"/><circle cx="22.8" cy="13" r="1.8" fill="#FFF"/>`,
  EG: `<rect width="36" height="8.7" fill="#DC2626"/><rect y="8.7" width="36" height="8.7" fill="#FFF"/><rect y="17.3" width="36" height="8.7" fill="#18181B"/><circle cx="18" cy="13" r="2.2" fill="#D97706"/>`,
  MA: `<rect width="36" height="26" fill="#DC2626"/><circle cx="18" cy="13" r="4.4" fill="none" stroke="#15803D" stroke-width="2"/>`,
  AE: `<rect x="10" width="26" height="8.7" fill="#15803D"/><rect x="10" y="8.7" width="26" height="8.7" fill="#FFF"/><rect x="10" y="17.3" width="26" height="8.7" fill="#18181B"/><rect width="10" height="26" fill="#DC2626"/>`,
  SA: `<rect width="36" height="26" fill="#15803D"/><rect x="8" y="10" width="20" height="3" rx="1.5" fill="#FFF"/><rect x="10" y="15.5" width="16" height="2" rx="1" fill="#FFF"/>`,
  UA: `<rect width="36" height="13" fill="#2563EB"/><rect y="13" width="36" height="13" fill="#FACC15"/>`,
  PL: `<rect width="36" height="13" fill="#FFF"/><rect y="13" width="36" height="13" fill="#DC2626"/>`,
  GR: `<rect width="36" height="26" fill="#2563EB"/><rect y="5" width="36" height="3" fill="#FFF"/><rect y="11" width="36" height="3" fill="#FFF"/><rect y="17" width="36" height="3" fill="#FFF"/><rect y="23" width="36" height="3" fill="#FFF"/><rect width="13" height="13" fill="#2563EB"/><rect x="5" width="3" height="13" fill="#FFF"/><rect y="5" width="13" height="3" fill="#FFF"/>`,
  EU: `<rect width="36" height="26" fill="#1D4ED8"/><circle cx="18" cy="13" r="7" fill="none" stroke="#FACC15" stroke-width="2" stroke-dasharray="1.8 2.6"/>`,
  UN: `<rect width="36" height="26" fill="#38BDF8"/><circle cx="18" cy="13" r="6.2" fill="none" stroke="#FFF" stroke-width="1.6"/>`,
};

const SPECIAL_FLAGS = {
  "🏳️‍🌈": `<rect width="36" height="4.4" fill="#EF4444"/><rect y="4.4" width="36" height="4.4" fill="#F97316"/><rect y="8.8" width="36" height="4.4" fill="#FACC15"/><rect y="13.2" width="36" height="4.4" fill="#22C55E"/><rect y="17.6" width="36" height="4.4" fill="#3B82F6"/><rect y="22" width="36" height="4" fill="#9333EA"/>`,
  "🏳️‍⚧️": `<rect width="36" height="5.2" fill="#5BCEFA"/><rect y="5.2" width="36" height="5.2" fill="#F5A9B8"/><rect y="10.4" width="36" height="5.2" fill="#FFF"/><rect y="15.6" width="36" height="5.2" fill="#F5A9B8"/><rect y="20.8" width="36" height="5.2" fill="#5BCEFA"/>`,
  "🏁": `<rect width="36" height="26" fill="#FFF"/><rect width="9" height="8.7" fill="#18181B"/><rect x="18" width="9" height="8.7" fill="#18181B"/><rect x="9" y="8.7" width="9" height="8.7" fill="#18181B"/><rect x="27" y="8.7" width="9" height="8.7" fill="#18181B"/><rect y="17.3" width="9" height="8.7" fill="#18181B"/><rect x="18" y="17.3" width="9" height="8.7" fill="#18181B"/>`,
  "🚩": `<rect width="36" height="26" fill="#EF4444"/>`,
  "🏳️": `<rect width="36" height="26" fill="#F8FAFC"/>`,
  "🏴": `<rect width="36" height="26" fill="#18181B"/>`,
  "🏴‍☠️": `<rect width="36" height="26" fill="#18181B"/><circle cx="18" cy="11.5" r="4.8" fill="#FFF"/><circle cx="16.2" cy="11" r="1.1" fill="#18181B"/><circle cx="19.8" cy="11" r="1.1" fill="#18181B"/><path d="M12 19.5L24 16M24 19.5L12 16" stroke="#FFF" stroke-width="2" stroke-linecap="round"/>`,
};

function regionalIndicatorToCode(emoji) {
  const cps = [...String(emoji || "")].map(ch => ch.codePointAt(0));
  if (cps.length === 2 && cps.every(cp => cp >= 0x1f1e6 && cp <= 0x1f1ff)) {
    return String.fromCharCode(cps[0] - 127397, cps[1] - 127397);
  }
  return "";
}

function deterministicFlagBody(code) {
  const palettes = [
    ["#2563EB", "#FFFFFF", "#EF4444"],
    ["#16A34A", "#FACC15", "#DC2626"],
    ["#0EA5E9", "#FFFFFF", "#1E3A8A"],
    ["#E11D48", "#FFFFFF", "#18181B"],
    ["#F97316", "#FFFFFF", "#15803D"],
    ["#7C3AED", "#FACC15", "#0EA5E9"],
  ];
  const hash = (code.charCodeAt(0) * 31 + code.charCodeAt(1)) % palettes.length;
  const [c1, c2, c3] = palettes[hash];
  const vertical = (code.charCodeAt(0) + code.charCodeAt(1)) % 2 === 0;
  const stripes = vertical
    ? `<rect width="12" height="26" fill="${c1}"/><rect x="12" width="12" height="26" fill="${c2}"/><rect x="24" width="12" height="26" fill="${c3}"/>`
    : `<rect width="36" height="8.7" fill="${c1}"/><rect y="8.7" width="36" height="8.7" fill="${c2}"/><rect y="17.3" width="36" height="8.7" fill="${c3}"/>`;
  return `${stripes}<rect x="9.5" y="7" width="17" height="12" rx="4" fill="rgba(15,23,42,0.72)"/><text x="18" y="15.8" text-anchor="middle" font-size="8.2" font-weight="800" fill="#FFF" font-family="system-ui,sans-serif">${code}</text>`;
}

function renderModernFlagSvg(emoji) {
  const code = regionalIndicatorToCode(emoji);
  const special = SPECIAL_FLAGS[emoji];
  if (!code && !special) return "";
  const body = special || FLAG_PATTERNS[code] || deterministicFlagBody(code);
  const clipId = `otF-${code || emoji.codePointAt(0)}`;
  return `<svg class="ot-me-svg ot-me-flag-svg" viewBox="0 0 36 26" aria-hidden="true">
    <defs>
      <clipPath id="${clipId}"><rect x="1" y="1" width="34" height="24" rx="6"/></clipPath>
      <linearGradient id="${clipId}-s" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.34"/>
        <stop offset="45%" stop-color="#FFFFFF" stop-opacity="0"/>
        <stop offset="100%" stop-color="#0F172A" stop-opacity="0.14"/>
      </linearGradient>
    </defs>
    <g clip-path="url(#${clipId})">${body}<rect x="1" y="1" width="34" height="24" fill="url(#${clipId}-s)"/></g>
    <rect x="1" y="1" width="34" height="24" rx="6" fill="none" stroke="rgba(15,23,42,0.12)" stroke-width="1"/>
  </svg>`;
}

export function renderModernEmojiHtml(emoji) {
  const clean = String(emoji || "").trim();
  if (!clean) return "";
  if (CUSTOM_MODERN_EMOJIS[clean]) {
    return `<span class="ot-mod-emoji is-vector" aria-hidden="true">${CUSTOM_MODERN_EMOJIS[clean]}</span>`;
  }
  const flagSvg = renderModernFlagSvg(clean);
  if (flagSvg) {
    return `<span class="ot-mod-emoji is-flag" aria-hidden="true">${flagSvg}</span>`;
  }
  return `<span class="ot-mod-emoji is-glyph" aria-hidden="true">${clean}</span>`;
}
