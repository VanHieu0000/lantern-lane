import { CATS, fav, get, lang, me, t } from './store.js';
import { $, signCard, start, toast } from './shell.js';
const q = new URLSearchParams(location.search); let cat = CATS[q.get('c')] ? q.get('c') : 'all', sort = 'hot', word = '';
function draw() {
  const s = get(), u = me(), open = s.games.filter(g => g.on);
  $('#tabs').innerHTML = [['all', t('全部', 'All')], ...Object.entries(CATS).map(([k, c]) => [k, c[lang()]]), ['fav', t('收藏', 'Saved')], ['recent', t('最近玩过', 'Recent')]].map(([k, n]) => `<button data-cat="${k}" aria-pressed="${k === cat}">${n}</button>`).join('');
  let list = cat === 'fav' ? open.filter(g => u?.fav.includes(g.id)) : cat === 'recent' ? (u?.recent || []).map(id => open.find(g => g.id === id)).filter(Boolean) : open.filter(g => cat === 'all' || g.cat === cat);
  if (word) list = list.filter(g => (g.zh + g.en).toLowerCase().includes(word)); if (cat !== 'recent') list = [...list].sort(sort === 'hot' ? (a, b) => b.plays - a.plays : (a, b) => s.games.indexOf(b) - s.games.indexOf(a));
  $('#sort').innerHTML = `<option value="hot" ${sort === 'hot' ? 'selected' : ''}>${t('最多人玩', 'Most played')}</option><option value="new" ${sort === 'new' ? 'selected' : ''}>${t('最新', 'Newest')}</option>`; $('#find').placeholder = t('找游戏', 'Find a game');
  $('#rows').innerHTML = list.length ? list.map(signCard).join('') : `<p class="none">${cat === 'fav' ? t('还没有收藏。点招牌上的心就能留住它。', 'Nothing saved yet. Tap the heart on a sign to keep it.') : cat === 'recent' ? t('还没有玩过。先挑一块招牌吧。', 'No games played yet. Pick a sign to start.') : t('没有找到这个游戏，换个词试试。', 'No game found. Try another word.')}</p>`;
}
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.cat) { cat = b.dataset.cat; draw(); } if (b.dataset.fav && !fav(b.dataset.fav)) toast(t('登录后就能收藏。', 'Log in to save games.')); });
$('#find').oninput = e => { word = e.target.value.trim().toLowerCase(); draw(); }; $('#sort').onchange = e => { sort = e.target.value; draw(); };
start(draw);
