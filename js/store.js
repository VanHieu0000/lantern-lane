// Preview data layer. Everything is kept in this browser (localStorage): no server, no real money.
// For production, replace the functions below with API calls. Pages do not need to change.
const KEY = 'lantern-lane-v2';
export const CATS = {
  pc:   { zh: '电脑游戏', en: 'PC games', th: 'เกมพีซี', color: '#3fb8c9' },
  pg:   { zh: 'PG 游戏', en: 'PG games', th: 'เกมพีจี', color: '#ff8a3c' },
  card: { zh: '棋牌', en: 'Card & board', th: 'เกมไพ่', color: '#e5533d' },
  fish: { zh: '捕鱼', en: 'Fishing', th: 'เกมยิงปลา', color: '#2f9e8f' },
  bac:  { zh: '百家乐', en: 'Baccarat', th: 'บาคาร่า', color: '#c8963e' },
};
const p2 = n => String(n).padStart(2, '0');
const stamp = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}`;
const ago = (days, h = 20, m = 10) => { const d = new Date(); d.setDate(d.getDate() - days); d.setHours(h, m); return stamp(d); };
export const today = () => stamp().slice(0, 10);
const G = (id, cat, zh, en, look, plays, hot = false) => ({ id, cat, zh, en, look, plays, hot, on: true, source: 'builtin' });
const U = (id, name, coins, joined, on = true) => ({ id, name, coins, joined, on, limit: 2000, fav: [], recent: [], note: '' });
const seed = () => ({
  user: null,
  users: [U('U1004', '阿美', 8800, ago(5).slice(0, 10)), U('U1003', 'Somchai', 1500, ago(6).slice(0, 10)), U('U1002', '小林', 3200, ago(8).slice(0, 10)), U('U1001', 'Linh', 640, ago(9).slice(0, 10), false)],
  games: [
    G('g1', 'pc', '云上飞车', 'Cloud Racer', 0, 842, true), G('g2', 'pg', '灯笼转转', 'Lantern Spin', 0, 1630, true), G('g3', 'card', '街口麻将', 'Corner Mahjong', 0, 1218, true), G('g4', 'fish', '夜河捕鱼', 'Night River', 0, 1477, true), G('g5', 'bac', '茶楼百家乐', 'Teahouse Baccarat', 0, 965, true),
    G('g6', 'pg', '糖画小龙', 'Sugar Dragon', 1, 1104), G('g7', 'card', '竹牌对对碰', 'Bamboo Pairs', 1, 889), G('g8', 'fish', '珊瑚湾', 'Coral Bay', 1, 731), G('g9', 'pc', '雨夜快车', 'Rainy Night Run', 1, 598), G('g10', 'bac', '月光百家乐', 'Moonlight Baccarat', 1, 512), G('g11', 'pg', '芒果派对', 'Mango Party', 2, 877), G('g12', 'card', '午夜牌桌', 'Midnight Tiles', 2, 640),
  ],
  topups: [
    { id: 'T1004', user: 'U1004', coins: 5000, method: 'qr', at: ago(1, 20, 14), status: 'ok' }, { id: 'T1003', user: 'U1003', coins: 1000, method: 'bank', at: ago(1, 19, 40), status: 'wait' },
    { id: 'T1002', user: 'U1002', coins: 3000, method: 'qr', at: ago(2, 21, 5), status: 'ok' }, { id: 'T1001', user: 'U1001', coins: 500, method: 'bank', at: ago(2, 18, 22), status: 'no' },
  ],
  ledger: [], days: [412, 468, 455, 530, 612, 705, 0],
  packs: [{ coins: 500, on: true }, { coins: 1000, on: true }, { coins: 3000, on: true }, { coins: 5000, on: true }],
  notice: { on: true, zh: '今晚灯市开门，新朋友送 500 游戏币。', en: 'The lane is open tonight. New friends get 500 play coins.' },
  staff: [{ name: '老板', role: 'owner' }, { name: '小陈', role: 'finance' }, { name: 'Nok', role: 'support' }],
  log: [], cfg: { bonus: 500, signup: true, closed: false },
});
let s; const load = () => { try { s = JSON.parse(localStorage.getItem(KEY)) || seed(); } catch { s = seed(); } }; load();
export const get = () => s;
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} dispatchEvent(new Event('store')); };
export const reset = () => { s = seed(); save(); };
addEventListener('storage', e => { if (e.key === KEY) { load(); dispatchEvent(new Event('store')); } });

export const me = () => s.users.find(u => u.id === s.user && u.on);
export const byId = id => s.users.find(u => u.id === id);
const entry = (u, kind, delta, ref) => { u.coins += delta; s.ledger.unshift({ user: u.id, kind, delta, bal: u.coins, ref, at: stamp() }); s.ledger.length = Math.min(s.ledger.length, 400); };
export const audit = (zh, en) => { s.log.unshift({ at: stamp(), zh, en }); s.log.length = Math.min(s.log.length, 200); };

export function register(name) {
  if (!s.cfg.signup) return 'closed'; if (s.users.some(u => u.name.toLowerCase() === name.toLowerCase())) return 'taken';
  const u = U('U' + (Math.max(...s.users.map(x => +x.id.slice(1))) + 1), name, 0, today()); s.users.unshift(u); s.user = u.id; if (s.cfg.bonus) entry(u, 'bonus', s.cfg.bonus); save(); return 'ok';
}
export function login(name) { const u = s.users.find(x => x.name.toLowerCase() === name.toLowerCase()); if (!u) return 'none'; if (!u.on) return 'off'; s.user = u.id; save(); return 'ok'; }
export const logout = () => { s.user = null; save(); };
export function rename(name) { const u = me(); if (s.users.some(x => x !== u && x.name.toLowerCase() === name.toLowerCase())) return false; u.name = name; save(); return true; }

export function askTopup(coins, method) { const id = 'T' + (Math.max(1000, ...s.topups.map(t => +t.id.slice(1))) + 1); s.topups.unshift({ id, user: s.user, coins, method, at: stamp(), status: 'wait' }); save(); return id; }
export function settle(id, ok) { const t = s.topups.find(x => x.id === id); if (!t || t.status !== 'wait') return; const u = byId(t.user); t.status = ok ? 'ok' : 'no'; if (ok && u) entry(u, 'topup', t.coins, t.id); audit(`${ok ? '通过' : '拒绝'}充值 ${t.id}`, `${ok ? 'Approved' : 'Declined'} top-up ${t.id}`); save(); }
export function adjust(id, delta) { const u = byId(id); if (!u || !delta || u.coins + delta < 0) return false; entry(u, 'admin', delta); audit(`调整 ${u.name} 的游戏币 ${delta > 0 ? '+' : ''}${delta}`, `Changed ${u.name}'s coins by ${delta > 0 ? '+' : ''}${delta}`); save(); return true; }

export function opened(gid) { const g = s.games.find(x => x.id === gid), u = me(); g.plays++; s.days[6]++; if (u) u.recent = [gid, ...u.recent.filter(x => x !== gid)].slice(0, 8); save(); }
export const netToday = u => -s.ledger.filter(l => l.user === u.id && l.at.startsWith(today()) && ['play', 'win'].includes(l.kind)).reduce((a, l) => a + l.delta, 0);
export function pay(n, gid) { const u = me(); if (!u) return 'login'; if (u.coins < n) return 'coins'; if (netToday(u) + n > u.limit) return 'limit'; entry(u, 'play', -n, gid); save(); return 'ok'; }
export function win(n, gid) { const u = me(); if (u && n > 0) { entry(u, 'win', Math.round(n), gid); save(); } }
export function fav(gid) { const u = me(); if (!u) return false; u.fav = u.fav.includes(gid) ? u.fav.filter(x => x !== gid) : [gid, ...u.fav]; save(); return true; }

// language
let L = 'zh'; try { L = localStorage.getItem('lang') || 'zh'; } catch {}
export const lang = () => L;
export const t = (zh, en) => (L === 'zh' ? zh : en);
export function applyLang(next) {
  if (next) { L = next; try { localStorage.setItem('lang', L); } catch {} }
  document.documentElement.lang = L === 'zh' ? 'zh-CN' : 'en'; document.querySelectorAll('[data-zh]').forEach(e => { e.textContent = e.dataset[L]; });
  document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === L)); dispatchEvent(new Event('lang'));
}
export const num = n => Number(n).toLocaleString('en-US');
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const art = {
  pc: '<path d="M10 14h44v30H10zM26 44h12v8H26zM20 52h24"/><path d="M20 36l8-12 6 8 4-5 7 9"/>',
  pg: '<rect x="18" y="6" width="28" height="52" rx="5"/><path d="M18 18h28M18 46h28M27 18v28M37 18v28"/><circle cx="32" cy="52" r="2"/>',
  card: '<rect x="12" y="16" width="24" height="36" rx="3" transform="rotate(-12 24 34)"/><rect x="28" y="14" width="24" height="36" rx="3" transform="rotate(10 40 32)"/><path d="M41 25l5 7-6 6-5-7z"/>',
  fish: '<path d="M8 32c10-16 28-16 38 0-10 16-28 16-38 0z"/><path d="M46 32l12-10v20z"/><circle cx="19" cy="29" r="2"/><path d="M29 23c4 5 4 13 0 18"/>',
  bac: '<path d="M6 24h52c0 18-12 28-26 28S6 42 6 24z"/><rect x="19" y="29" width="10" height="14" rx="1.5"/><rect x="35" y="29" width="10" height="14" rx="1.5"/><path d="M6 24c4-8 48-8 52 0"/>',
};
export const topStatus = x => ({ wait: t('等待审核', 'Waiting'), ok: t('已到账', 'Added'), no: t('未通过', 'Declined') })[x];
export const way = m => (m === 'qr' ? t('扫码', 'QR code') : t('银行转账', 'Bank transfer'));
export const kind = k => ({ bonus: t('新人礼', 'Welcome gift'), topup: t('充值', 'Top-up'), play: t('游戏支出', 'Played'), win: t('游戏获得', 'Won'), admin: t('客服调整', 'Adjusted by staff') })[k];
