import { CATS, art, applyLang, askTopup, enter, esc, get, lang, leave, me, t } from './store.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const num = n => n.toLocaleString('en-US');
const status = s => ({ wait: t('等待审核', 'Waiting'), ok: t('已到账', 'Added'), no: t('未通过', 'Declined') })[s];
let toastT; const toast = m => { const e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 3200); };

// captions along the street
const lines = {
  pc: ['大屏慢慢玩，坐下就不想走。', 'Big screens. Sit down and stay a while.'],
  pg: ['手机打开就能玩，边走边转。', 'Made for your phone. Play as you walk.'],
  card: ['麻将、斗地主，三缺一就等你。', 'Mahjong and Dou Dizhu. One seat is still open.'],
  fish: ['网撒下去，看看今晚河里有什么。', 'Cast the net and see what swims tonight.'],
  bac: ['茶已经泡好，牌刚刚洗过。', 'The tea is ready and the cards are fresh.'],
};
$('#caps').innerHTML = Object.keys(CATS).map((id, i) => `<div class="cap ${i % 2 ? 'r' : 'l'}"><h2 data-zh="${CATS[id].zh}" data-en="${CATS[id].en}"></h2><p data-zh="${lines[id][0]}" data-en="${lines[id][1]}"></p><button class="btn" data-go="${id}" data-zh="看看这个摊" data-en="See this stall"></button></div>`).join('');

// lobby
let cat = 'all';
function lobby() {
  $('#tabs').innerHTML = ['all', ...Object.keys(CATS)].map(c => `<button data-cat="${c}" aria-pressed="${c === cat}">${c === 'all' ? t('全部', 'All') : CATS[c][lang()]}</button>`).join('');
  $('#rail').innerHTML = get().games.filter(g => g.on && (cat === 'all' || g.cat === cat)).map(g => `<button class="sign" style="--c:color-mix(in srgb,${CATS[g.cat].color} 72%,#2a0f0a)" data-game="${g.id}"><svg viewBox="0 0 64 64" aria-hidden="true">${art[g.cat]}</svg><b>${esc(g[lang()])}</b><small>${CATS[g.cat][lang()]}</small></button>`).join('') || `<p>${t('这个摊位今天休息。', 'This stall is closed today.')}</p>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.lang) applyLang(b.dataset.lang);
  if (b.dataset.cat) { cat = b.dataset.cat; lobby(); $('#rail').scrollLeft = 0; }
  if (b.dataset.go) { cat = b.dataset.go; lobby(); $('#lobby').scrollIntoView(); }
  if (b.dataset.game) {
    if (!me()) { toast(t('先拿一张通行证，再进游戏。', 'Take a market pass first, then play.')); $('#pass').scrollIntoView(); return; }
    const g = get().games.find(x => x.id === b.dataset.game); g.plays++;
    const d = $('#game'); d.querySelector('svg').innerHTML = art[g.cat]; d.querySelector('h3').textContent = g[lang()];
    d.querySelector('.screen').style.setProperty('--c', `color-mix(in srgb,${CATS[g.cat].color} 45%,#06191f)`);
    d.querySelector('p').textContent = t('正式版会在这里打开游戏供应商的画面。', 'In the full version, the game provider screen opens here.'); d.showModal();
  }
});
$('#closeGame').onclick = () => $('#game').close();
$('#passBtn').onclick = () => $('#pass').scrollIntoView();

// coins
$('#tickets').innerHTML = [500, 1000, 3000, 5000].map((n, i) => `<label><input type="radio" name="pack" value="${n}" ${i === 1 ? 'checked' : ''}><span><b>${num(n)}</b><i data-zh="游戏币" data-en="play coins" style="font-style:normal"></i></span></label>`).join('');
$('#topup').onsubmit = e => {
  e.preventDefault();
  if (!me()) { toast(t('先拿一张通行证，再换币。', 'Take a market pass first, then get coins.')); $('#pass').scrollIntoView(); return; }
  const f = new FormData(e.target); askTopup(+f.get('pack'), f.get('way')); toast(t('已提交，去后台审核就到账。', 'Sent. Approve it in admin and the coins arrive.'));
};
$('#login').onsubmit = e => { e.preventDefault(); const n = $('#name').value.trim(); if (!n) return; toast(enter(n) ? t(`${n}，欢迎来到灯市！`, `Welcome to the lane, ${n}!`) : t('这个账号已停用。', 'This account is turned off.')); $('#name').value = ''; };
$('#out').onclick = leave;

function account() {
  const u = me();
  $('#passBtn').textContent = u ? `${num(u.coins)} ${t('币', 'coins')}` : t('登录 / 注册', 'Log in');
  $('#cardName').textContent = u ? u.name : t('你的名字', 'Your name');
  $('#cardCoins').textContent = u ? `${num(u.coins)} ${t('游戏币', 'play coins')}` : t('新人送 500 游戏币', '500 play coins to start');
  $('#out').hidden = !u;
  $('#mine').innerHTML = get().topups.filter(x => u && x.user === u.name).slice(0, 3).map(x => `<li><span>${x.id}</span><span>+${num(x.coins)}</span><b class="${x.status}">${status(x.status)}</b></li>`).join('');
  $('#ledger').innerHTML = '<tbody>' + get().topups.slice(0, 5).map(x => `<tr><td>${x.id}</td><td>${esc(x.user)}</td><td>+${num(x.coins)}</td><td class="${x.status}">${status(x.status)}</td></tr>`).join('') + '</tbody>';
}
const all = () => { lobby(); account(); };
addEventListener('store', all); addEventListener('lang', all); applyLang();

// scroll story
let street; const walk = $('.walk'), caps = $$('.cap'), hero = $('.hero'), dot = $('.path i'); const cl = v => Math.min(1, Math.max(0, v));
function onScroll() {
  const p = cl(scrollY / (walk.offsetHeight - innerHeight)), k = p * 6;
  $('.top').classList.toggle('solid', p >= 1); street?.set(p);
  const h = cl(1 - k * 2.6); hero.style.opacity = h; hero.style.visibility = h ? 'visible' : 'hidden';
  caps.forEach((c, i) => { const o = cl((.42 - Math.abs(k - i - 1)) * 6); c.style.opacity = o; c.style.visibility = o ? 'visible' : 'hidden'; });
  dot.style.top = p * 100 + '%';
}
addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll();
(async () => {
  const zh = '灯市电脑游戏PG棋牌捕鱼百家乐中發東南萬';
  await Promise.race([Promise.all([document.fonts.load('80px "ZCOOL XiaoWei"', zh), document.fonts.load('500 40px "Noto Sans Thai"', 'เกม')]).catch(() => {}), new Promise(r => setTimeout(r, 3500))]);
  try { street = (await import('./street.js')).startStreet($('#street'), { calm }); onScroll(); document.documentElement.dataset.ready = '1'; }
  catch (err) { console.warn('3D is not available, showing the photo instead', err); $('#street').remove(); }
})();

// pass tilts like a card in the hand
if (!calm) $('#pass').addEventListener('pointermove', e => { const c = $('#card'); c.style.setProperty('--ry', (e.clientX / innerWidth - .5) * 34 + 'deg'); c.style.setProperty('--rx', (e.clientY / innerHeight - .5) * -22 + 'deg'); });
new IntersectionObserver(es => es.forEach(e => e.isIntersecting && !calm ? e.target.play().catch(() => {}) : e.target.pause())).observe($('.pass video'));
new IntersectionObserver(es => es.forEach(e => e.isIntersecting && !calm ? e.target.play().catch(() => {}) : e.target.pause())).observe($('.rise video'));

// lantern release
const sky = $('#sky'), g = sky.getContext('2d'); let L = [], run = false;
const spawn = (x, y, s) => L.push({ x, y, s, v: 70 + Math.random() * 90, p: Math.random() * 6 });
function draw(prev) { let last = prev; const step = ts => {
  const dt = Math.min((ts - last) / 1000, .1); last = ts; g.clearRect(0, 0, sky.width, sky.height);
  L = L.filter(l => l.y > -80); for (const l of L) { l.y -= l.v * dt; const x = l.x + Math.sin(ts / 1400 + l.p) * 16, r = l.s;
    const gl = g.createRadialGradient(x, l.y, 0, x, l.y, r * 3.4); gl.addColorStop(0, '#ff9d4a88'); gl.addColorStop(1, '#ff9d4a00'); g.fillStyle = gl; g.fillRect(x - r * 4, l.y - r * 4, r * 8, r * 8);
    const b = g.createLinearGradient(0, l.y - r, 0, l.y + r); b.addColorStop(0, '#e8602c'); b.addColorStop(1, '#ffdf9a'); g.fillStyle = b; g.beginPath(); g.moveTo(x - r * .55, l.y + r); g.bezierCurveTo(x - r * 1.1, l.y - r * .4, x - r * .8, l.y - r * 1.2, x, l.y - r * 1.2); g.bezierCurveTo(x + r * .8, l.y - r * 1.2, x + r * 1.1, l.y - r * .4, x + r * .55, l.y + r); g.fill(); }
  if (L.length) requestAnimationFrame(step); else run = false; }; requestAnimationFrame(step); }
const fly = n => { if (!L.length) { sky.width = sky.clientWidth; sky.height = sky.clientHeight; } for (let i = 0; i < n; i++) spawn(Math.random() * sky.width, sky.height + 30 + Math.random() * 260, 10 + Math.random() * 20); if (!run) { run = true; draw(performance.now()); } };
$('#fly').onclick = () => { if (!L.length) { sky.width = sky.clientWidth; sky.height = sky.clientHeight; } spawn(sky.width / 2, sky.height * .72, 38); fly(calm ? 0 : 34); toast(t('愿你今晚好心情。', 'Have a lovely night.')); };
