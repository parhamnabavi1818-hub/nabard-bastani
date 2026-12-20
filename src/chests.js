// کارزار — صندوقچه‌های برداری (SVG): بدنه، درِ گرد، تسمه، قفل، گوهر و زینت ویژه‌ی هر نوع
const PAL = {
  choobi: { a: '#d08a48', b: '#7a4520', band: ['#c9d1d8', '#6d7680'], lock: ['#e6edf2', '#7a848e'], gem: null },
  noqre: { a: '#f2f6fa', b: '#8696a6', band: ['#3fd6d0', '#137c8b'], lock: ['#fff6c8', '#c48a22'], gem: '#3fe0ff' },
  tala: { a: '#ffe27a', b: '#c07c10', band: ['#9a5a1c', '#4a2608'], lock: ['#fff6d8', '#d79a2a'], gem: '#ff4a5a' },
  gohar: { a: '#c88bff', b: '#4a1a8a', band: ['#ffe27a', '#b07a12'], lock: ['#fff2b0', '#c48a22'], gem: '#ff6fd8', glow: '#d58bff' },
  shahi: { a: '#4a86ff', b: '#13287a', band: ['#ffe27a', '#b07a12'], lock: ['#fff6d8', '#e09a1a'], gem: '#ff8a3d', glow: '#ffb050' },
  darafsh: { a: '#3fe0d0', b: '#0b5f66', band: ['#ffe27a', '#b07a12'], lock: ['#fff6d8', '#c48a22'], gem: '#ffffff' },
  rayegan: { a: '#8ae06a', b: '#2f7a22', band: ['#ffe27a', '#c48a22'], lock: ['#fff6d8', '#c48a22'], gem: null }
};
let uid = 0;
export function chestSVG(type) {
  const p = PAL[type] || PAL.choobi, u = 'c' + (++uid), O = '#2a1408';
  const grad = (id, c1, c2, x2 = 0, y2 = 1) => `<linearGradient id="${u}${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`;
  const gem = (x, y, r) => p.gem ? `<path d="M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z" fill="${p.gem}" stroke="${O}" stroke-width="1.6"/><path d="M${x} ${y - r}L${x + r * 0.45} ${y - r * 0.1}L${x - r * 0.3} ${y - r * 0.2}Z" fill="#fff" opacity=".8"/>` : `<circle cx="${x}" cy="${y}" r="${r * 0.55}" fill="${p.band[0]}" stroke="${O}" stroke-width="1.4"/>`;
  let extra = '', back = '';
  if (p.glow) back = `<radialGradient id="${u}gl"><stop offset="0" stop-color="${p.glow}" stop-opacity=".85"/><stop offset="1" stop-color="${p.glow}" stop-opacity="0"/></radialGradient><circle cx="60" cy="56" r="58" fill="url(#${u}gl)" class="cglow"/>`;
  if (type === 'shahi') extra = `<path d="M44 14L48 2L55 10L60 0L65 10L72 2L76 14Z" fill="url(#${u}bd)" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/>${gem(60, 8, 3)}`;
  if (type === 'darafsh') extra = [24, 96].map(x => `<line x1="${x}" y1="22" x2="${x}" y2="-2" stroke="${O}" stroke-width="2.6"/><path d="M${x} -2L${x + (x < 60 ? -16 : 16)} 3L${x} 9Z" fill="#ffe27a" stroke="${O}" stroke-width="2" stroke-linejoin="round"/>`).join('');
  if (type === 'rayegan') extra = `<path d="M60 16C48 2 36 6 44 16C36 22 50 22 60 16C70 22 84 22 76 16C84 6 72 2 60 16Z" fill="url(#${u}bd)" stroke="${O}" stroke-width="2.4"/><circle cx="60" cy="16" r="5" fill="url(#${u}bd)" stroke="${O}" stroke-width="2.2"/>`;
  if (type === 'gohar' || type === 'shahi') extra += `<g fill="#fff" class="spark"><path d="M14 20l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><path d="M104 8l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z"/></g>`;
  const vb = (x, y1, y2) => `<rect x="${x}" y="${y1}" width="10" height="${y2 - y1}" fill="url(#${u}bd)" stroke="${O}" stroke-width="2.2"/>`;
  return `<svg viewBox="-4 -6 128 112" xmlns="http://www.w3.org/2000/svg"><defs>${grad('bo', p.a, p.b)}${grad('ld', mix(p.a, '#ffffff', 0.25), p.a)}${grad('bd', p.band[0], p.band[1])}${grad('lk', p.lock[0], p.lock[1])}</defs>
${back}<ellipse cx="60" cy="99" rx="50" ry="6" fill="#000" opacity=".3"/>
<g class="bx"><path d="M12 50H108V88Q108 96 100 96H20Q12 96 12 88Z" fill="url(#${u}bo)" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>
<path d="M20 58H100V86Q100 89 97 89H23Q20 89 20 86Z" fill="#000" opacity=".12"/>${vb(24, 50, 96)}${vb(86, 50, 96)}${gem(29, 84, 4)}${gem(91, 84, 4)}</g>
<g class="ld"><path d="M10 52V34Q10 12 60 12Q110 12 110 34V52Z" fill="url(#${u}ld)" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>
<path d="M18 30Q22 18 60 17Q92 18 100 27" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".45"/>
<path d="M24 52V22Q26 17 34 15V52Z" fill="url(#${u}bd)" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/><path d="M96 52V22Q94 17 86 15V52Z" fill="url(#${u}bd)" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
<rect x="8" y="45" width="104" height="9" rx="3" fill="url(#${u}bd)" stroke="${O}" stroke-width="2.4"/>${gem(29, 30, 4)}${gem(91, 30, 4)}${extra}</g>
<g class="lk"><path d="M49 42H71V60Q71 66 60 70Q49 66 49 60Z" fill="url(#${u}lk)" stroke="${O}" stroke-width="2.6" stroke-linejoin="round"/><circle cx="60" cy="52" r="3.4" fill="${O}"/><path d="M58.6 54h2.8l1 7h-4.8z" fill="${O}"/></g></svg>`;
}
function mix(a, b, t) { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16); const c = [16, 8, 0].map(s => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t)); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); }
