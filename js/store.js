// Demo data. Everything lives in this browser only (localStorage). No server, no real money.
const KEY = 'lantern-lane-v1';
export const CATS = {
  pc:   { zh: '电脑游戏', en: 'PC games',  th: 'เกมพีซี',   color: '#3fb8c9' },
  pg:   { zh: 'PG 游戏',  en: 'PG games',  th: 'เกมพีจี',   color: '#ff8a3c' },
  card: { zh: '棋牌',     en: 'Card & board', th: 'เกมไพ่', color: '#e5533d' },
  fish: { zh: '捕鱼',     en: 'Fishing',   th: 'เกมยิงปลา', color: '#2f9e8f' },
  bac:  { zh: '百家乐',   en: 'Baccarat',  th: 'บาคาร่า',   color: '#c8963e' },
};
const G = (id, cat, zh, en, plays) => ({ id, cat, zh, en, plays, on: true });
const seed = () => ({
  user: null,
  games: [
    G('g1','pc','云上飞车','Cloud Racer',842), G('g2','pg','灯笼转转','Lantern Spin',1630),
    G('g3','card','街口麻将','Corner Mahjong',1218), G('g4','fish','夜河捕鱼','Night River',1477),
    G('g5','bac','茶楼百家乐','Teahouse Baccarat',965), G('g6','pg','糖画小龙','Sugar Dragon',1104),
    G('g7','card','斗地主','Dou Dizhu',1389), G('g8','fish','珊瑚湾','Coral Bay',731),
    G('g9','pc','夜市大亨','Market Tycoon',598), G('g10','bac','月光百家乐','Moonlight Baccarat',512),
    G('g11','pg','芒果派对','Mango Party',877), G('g12','card','十三张','Thirteen Cards',640),
  ],
  users: [
    { name: '小林', coins: 3200, joined: '2026-12-21', on: true },
    { name: 'Somchai', coins: 1500, joined: '2026-12-23', on: true },
    { name: '阿美', coins: 8800, joined: '2026-12-24', on: true },
    { name: 'Linh', coins: 640, joined: '2026-12-27', on: false },
  ],
  topups: [
    { id: 'T1004', user: '阿美', coins: 5000, method: 'demo-qr', at: '2026-12-28 20:14', status: 'ok' },
    { id: 'T1003', user: 'Somchai', coins: 1000, method: 'demo-bank', at: '2026-12-28 19:40', status: 'wait' },
    { id: 'T1002', user: '小林', coins: 3000, method: 'demo-qr', at: '2026-12-27 21:05', status: 'ok' },
    { id: 'T1001', user: 'Linh', coins: 500, method: 'demo-bank', at: '2026-12-27 18:22', status: 'no' },
  ],
});
let s;
const load = () => { try { s = JSON.parse(localStorage.getItem(KEY)) || seed(); } catch { s = seed(); } };
load();
export const get = () => s;
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} dispatchEvent(new Event('store')); };
export const reset = () => { s = seed(); save(); };
export const me = () => s.users.find(u => u.name === s.user);
export const now = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`; };
export function enter(name) {
  let u = s.users.find(x => x.name === name);
  if (u && !u.on) return false;
  if (!u) { u = { name, coins: 500, joined: now().slice(0, 10), on: true }; s.users.unshift(u); }
  s.user = name; save(); return true;
}
export const leave = () => { s.user = null; save(); };
export function askTopup(coins, method) {
  const n = Math.max(1000, ...s.topups.map(t => +t.id.slice(1))) + 1;
  s.topups.unshift({ id: 'T' + n, user: s.user, coins, method, at: now(), status: 'wait' }); save();
}
export function settle(id, ok) {
  const t = s.topups.find(x => x.id === id);
  if (!t || t.status !== 'wait') return;
  t.status = ok ? 'ok' : 'no';
  if (ok) { const u = s.users.find(x => x.name === t.user); if (u) u.coins += t.coins; }
  save();
}
addEventListener('storage', e => { if (e.key === KEY) { load(); dispatchEvent(new Event('store')); } });

// language
let L = 'zh'; try { L = localStorage.getItem('lang') || 'zh'; } catch {}
export const lang = () => L;
export const t = (zh, en) => (L === 'zh' ? zh : en);
export function applyLang(next) {
  if (next) { L = next; try { localStorage.setItem('lang', L); } catch {} }
  document.documentElement.lang = L === 'zh' ? 'zh-CN' : 'en';
  document.querySelectorAll('[data-zh]').forEach(e => { e.textContent = e.dataset[L]; });
  document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === L));
  dispatchEvent(new Event('lang'));
}
export const esc = v => String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const art = {
  pc: '<path d="M10 14h44v30H10zM26 44h12v8H26zM20 52h24"/><path d="M20 36l8-12 6 8 4-5 7 9"/>',
  pg: '<rect x="18" y="6" width="28" height="52" rx="5"/><path d="M18 18h28M18 46h28M27 18v28M37 18v28"/><circle cx="32" cy="52" r="2"/>',
  card: '<rect x="12" y="16" width="24" height="36" rx="3" transform="rotate(-12 24 34)"/><rect x="28" y="14" width="24" height="36" rx="3" transform="rotate(10 40 32)"/><path d="M41 25l5 7-6 6-5-7z"/>',
  fish: '<path d="M8 32c10-16 28-16 38 0-10 16-28 16-38 0z"/><path d="M46 32l12-10v20z"/><circle cx="19" cy="29" r="2"/><path d="M29 23c4 5 4 13 0 18"/>',
  bac: '<path d="M6 24h52c0 18-12 28-26 28S6 42 6 24z"/><rect x="19" y="29" width="10" height="14" rx="1.5"/><rect x="35" y="29" width="10" height="14" rx="1.5"/><path d="M6 24c4-8 48-8 52 0"/>',
};
