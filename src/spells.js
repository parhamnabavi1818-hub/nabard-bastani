// کارزار — تصویر کارت طلسم‌ها (برداری، ۳۰۰×۳۶۰، پس‌زمینه شفاف؛ پس‌زمینه‌ی کارت جدا کشیده می‌شود)
const O = '#2a1006';
const star = (cx, cy, r, f, op) => `<path d="M${cx} ${cy - r}l${r * .22} ${r * .78} ${r * .78} ${r * .22}-${r * .78} ${r * .22}-${r * .22} ${r * .78}-${r * .22}-${r * .78}-${r * .78}-${r * .22} ${r * .78}-${r * .22}z" fill="${f || '#fff'}" opacity="${op || 1}"/>`;
function arrow(x, y, ang, len, s, gold) {
  const sh = gold ? 'url(#gS)' : '#8a5a2c';
  return `<g transform="translate(${x} ${y}) rotate(${ang}) scale(${s})">
  <rect x="${-len}" y="-5" width="${len}" height="10" rx="4" fill="${sh}" stroke="${O}" stroke-width="4"/>
  <path d="M0 -16L38 0L0 16L7 0Z" fill="${gold ? '#fff3b0' : 'url(#steel)'}" stroke="${O}" stroke-width="4" stroke-linejoin="round"/>
  <path d="M${-len + 2} -4L${-len - 22} -22L${-len + 22} -22L${-len + 38} -4Z" fill="#14b8b0" stroke="${O}" stroke-width="4" stroke-linejoin="round"/>
  <path d="M${-len + 2} 4L${-len - 22} 22L${-len + 22} 22L${-len + 38} 4Z" fill="#0e8a86" stroke="${O}" stroke-width="4" stroke-linejoin="round"/></g>`;
}
const DEFS = `<defs>
<linearGradient id="gS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2a8"/><stop offset=".5" stop-color="#f2b830"/><stop offset="1" stop-color="#a86a10"/></linearGradient>
<linearGradient id="steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#8a9aa8"/></linearGradient>
<radialGradient id="fire" cx=".45" cy=".45" r=".6"><stop offset="0" stop-color="#fffbe6"/><stop offset=".3" stop-color="#ffe066"/><stop offset=".65" stop-color="#ff8a1c"/><stop offset="1" stop-color="#d42a0c"/></radialGradient>
<radialGradient id="glowY"><stop offset="0" stop-color="#fff2b0" stop-opacity=".95"/><stop offset="1" stop-color="#ffb030" stop-opacity="0"/></radialGradient>
<radialGradient id="glowB"><stop offset="0" stop-color="#e8fdff" stop-opacity=".95"/><stop offset="1" stop-color="#60d8ff" stop-opacity="0"/></radialGradient>
<radialGradient id="glowG"><stop offset="0" stop-color="#e8ffd8" stop-opacity=".95"/><stop offset="1" stop-color="#40e070" stop-opacity="0"/></radialGradient>
<radialGradient id="glowR"><stop offset="0" stop-color="#ffe0c0" stop-opacity=".95"/><stop offset="1" stop-color="#ff4020" stop-opacity="0"/></radialGradient>
<linearGradient id="ice" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#bff2ff"/><stop offset="1" stop-color="#3aa8e0"/></linearGradient>
<linearGradient id="glass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff" stop-opacity=".55"/><stop offset=".3" stop-color="#ffffff" stop-opacity=".1"/><stop offset="1" stop-color="#ffffff" stop-opacity=".3"/></linearGradient>
<linearGradient id="potR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb060"/><stop offset=".5" stop-color="#ff3a20"/><stop offset="1" stop-color="#a0100a"/></linearGradient>
<linearGradient id="potG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8ff90"/><stop offset=".5" stop-color="#3ed060"/><stop offset="1" stop-color="#0e7a3a"/></linearGradient>
<linearGradient id="wind" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7fe6e0"/><stop offset=".5" stop-color="#ffffff"/><stop offset="1" stop-color="#5fc8d8"/></linearGradient>
</defs>`;
const ART = {
  atash: `<circle cx="150" cy="190" r="125" fill="url(#glowY)"/>
    <path d="M90 230C60 170 110 120 150 60C150 110 200 90 210 50C250 110 250 190 210 240Z" fill="#ff7a1c" stroke="${O}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M110 230C95 185 125 150 150 110C155 140 185 135 195 110C220 160 215 210 190 240Z" fill="#ffc23d"/>
    <circle cx="150" cy="215" r="70" fill="url(#fire)" stroke="${O}" stroke-width="5"/>
    <path d="M150 168l9 22 23 0-18 15 7 23-21-13-21 13 7-23-18-15 23 0z" fill="#fff6c8" opacity=".55"/>
    <path d="M108 195Q118 165 148 158" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".7"/>
    ${[[70, 120, 6], [232, 140, 7], [220, 290, 5], [80, 280, 6], [250, 220, 4], [60, 200, 4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffd040" stroke="${O}" stroke-width="2.5"/>`).join('')}`,
  baran: `<circle cx="150" cy="190" r="130" fill="url(#glowY)" opacity=".6"/>
    ${[[95, 120], [175, 95], [245, 140], [120, 215], [205, 200], [80, 300], [165, 300], [245, 270]].map(([x, y], i) => `<path d="M${x - 60} ${y - 90}L${x - 8} ${y - 12}" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".45"/>` + arrow(x, y, 57, 70, 0.62 + (i % 3) * 0.08)).join('')}`,
  tir: `<circle cx="160" cy="170" r="135" fill="url(#glowY)"/>
    <path d="M30 330L215 110" stroke="url(#gS)" stroke-width="26" stroke-linecap="round" opacity=".35"/>
    <path d="M45 320L215 110" stroke="#fff6c8" stroke-width="10" stroke-linecap="round" opacity=".6"/>
    ${arrow(222, 102, -50, 190, 1.05, true)}
    ${star(250, 60, 22)}${star(70, 140, 14, '#fff6c8')}${star(240, 250, 12, '#fff6c8')}${star(110, 250, 9)}`,
  khashm: `<circle cx="150" cy="200" r="130" fill="url(#glowR)"/>
    <path d="M60 110L95 150L80 158L118 205" fill="none" stroke="#ffe24a" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M245 95L212 140L228 146L190 190" fill="none" stroke="#ffe24a" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M128 92H172V140Q232 165 228 228Q222 300 150 302Q78 300 72 228Q68 165 128 140Z" fill="url(#potR)" stroke="${O}" stroke-width="6" stroke-linejoin="round"/>
    <path d="M80 210Q150 190 220 210Q222 296 150 296Q78 296 80 210Z" fill="#a0100a" opacity=".35"/>
    <path d="M128 92H172V140Q232 165 228 228Q222 300 150 302Q78 300 72 228Q68 165 128 140Z" fill="url(#glass)"/>
    <path d="M95 200Q100 165 132 152" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".75"/>
    <rect x="118" y="66" width="64" height="32" rx="8" fill="url(#gS)" stroke="${O}" stroke-width="5"/>
    <rect x="110" y="90" width="80" height="14" rx="6" fill="url(#gS)" stroke="${O}" stroke-width="4.5"/>
    ${[[130, 250, 10], [170, 232, 7], [155, 268, 5], [185, 262, 9]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffd0a0" opacity=".8"/>`).join('')}`,
  gerdbad: `<circle cx="150" cy="180" r="130" fill="url(#glowB)" opacity=".6"/>
    ${[[70, 108, 30], [95, 82, 24], [125, 60, 18], [155, 42, 13], [178, 30, 9], [195, 20, 6]].map(([y, rx, ry], i) => `<ellipse cx="${150 + Math.sin(i * 1.3) * 14}" cy="${y + i * 38}" rx="${rx}" ry="${ry}" fill="none" stroke="${O}" stroke-width="${17 - i}"/><ellipse cx="${150 + Math.sin(i * 1.3) * 14}" cy="${y + i * 38}" rx="${rx}" ry="${ry}" fill="none" stroke="url(#wind)" stroke-width="${11 - i}" stroke-dasharray="${rx * 3} ${rx * 0.6}"/>`).join('')}
    ${[[70, 150, 20], [235, 120, -30], [225, 250, 50], [85, 260, -10]].map(([x, y, a]) => `<path transform="translate(${x} ${y}) rotate(${a})" d="M0 -14Q12 0 0 14Q-12 0 0 -14Z" fill="#5fc040" stroke="${O}" stroke-width="3"/>`).join('')}
    ${[[110, 300, 8], [200, 315, 6], [60, 210, 6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#b8a080" stroke="${O}" stroke-width="2.5"/>`).join('')}`,
  yakh: `<circle cx="150" cy="185" r="135" fill="url(#glowB)"/>
    <g transform="translate(150 185)">${[0, 60, 120, 180, 240, 300].map(a => `<g transform="rotate(${a})"><path d="M-11 0L-11 -88L0 -110L11 -88L11 0Z" fill="url(#ice)" stroke="${O}" stroke-width="5" stroke-linejoin="round"/><path d="M0 -58L-30 -84L-22 -92L0 -74L22 -92L30 -84Z" fill="url(#ice)" stroke="${O}" stroke-width="4" stroke-linejoin="round"/></g>`).join('')}
    <path d="M0 -40L35 -20L35 20L0 40L-35 20L-35 -20Z" fill="url(#ice)" stroke="${O}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M-20 -18L0 -30L18 -20" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>
    ${star(60, 90, 14)}${star(245, 280, 16)}${star(250, 95, 10)}${star(60, 285, 9)}`,
  nushdaru: `<circle cx="150" cy="200" r="135" fill="url(#glowG)"/>
    <path d="M130 70H170V130Q218 150 222 205Q226 290 150 300Q74 290 78 205Q82 150 130 130Z" fill="url(#potG)" stroke="${O}" stroke-width="6" stroke-linejoin="round"/>
    <path d="M84 200Q150 182 216 200Q220 292 150 294Q80 292 84 200Z" fill="#0e7a3a" opacity=".3"/>
    <path d="M130 70H170V130Q218 150 222 205Q226 290 150 300Q74 290 78 205Q82 150 130 130Z" fill="url(#glass)"/>
    <path d="M150 168C150 168 120 200 120 224C120 244 134 256 150 256C166 256 180 244 180 224C180 200 150 168 150 168Z" fill="#fff6c8" stroke="${O}" stroke-width="4"/>
    <path d="M150 200V240M130 220H170" stroke="#3ed060" stroke-width="10" stroke-linecap="round"/>
    <path d="M98 190Q104 160 132 148" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".75"/>
    <rect x="122" y="46" width="56" height="30" rx="8" fill="url(#gS)" stroke="${O}" stroke-width="5"/>
    <path d="M82 175Q60 150 74 120M218 175Q240 150 226 120" fill="none" stroke="url(#gS)" stroke-width="7" stroke-linecap="round"/>
    ${star(62, 110, 12, '#eaffd0')}${star(240, 100, 14, '#eaffd0')}${star(250, 260, 10, '#fff')}${star(55, 255, 11, '#fff')}`
};
export const SPELL_IMG = {};
export function loadSpellArt() {
  return Promise.all(Object.keys(ART).map(k => new Promise(res => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="360" viewBox="0 0 300 360">${DEFS}${ART[k]}</svg>`;
    const im = new Image(); im.onload = () => { SPELL_IMG[k] = im; res(); }; im.onerror = () => res();
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  })));
}
