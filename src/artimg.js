// کارزار — تصویرهای هنری (اگر ساخته شده باشند): کارت‌ها، صندوقچه‌ها، بافت‌ها، صفحه‌ی آغاز
// فهرست از art/manifest.json خوانده می‌شود؛ اگر نباشد بازی با نمای ساخته‌شده با کد ادامه می‌دهد.
export const IMG = {};
export let MANIFEST = { cards: [], chests: [], tex: [], splash: [] };
export async function loadArt() {
  try { const r = await fetch('art/manifest.json', { cache: 'no-cache' }); if (r.ok) MANIFEST = await r.json(); } catch (e) { }
  const jobs = [];
  for (const kind of ['cards', 'chests', 'tex', 'splash']) for (const name of (MANIFEST[kind] || [])) {
    const ext = kind === 'chests' ? '.png' : '.jpg', src = 'art/' + kind + '/' + name + ext;
    jobs.push(new Promise(res => { const im = new Image(); im.onload = () => { IMG[kind + '/' + name] = im; res(); }; im.onerror = () => res(); im.src = src; }));
  }
  await Promise.all(jobs);
}
export const has = (kind, name) => !!IMG[kind + '/' + name];
export const get = (kind, name) => IMG[kind + '/' + name];
