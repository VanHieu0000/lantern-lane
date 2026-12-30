// The street walk as a pre-rendered film that follows the scroll. Used on phones and weak PCs, and while the live 3D loads.
export function startFilm(canvas, { calm }) {
  const tall = innerWidth / innerHeight < .8, dir = tall ? 'm' : 'd', N = tall ? 96 : 144, x = canvas.getContext('2d'), F = []; let want = 0, cur = 0, shown = -1, stop = false;
  const fit = () => { const r = Math.min(devicePixelRatio, 2); canvas.width = canvas.clientWidth * r; canvas.height = canvas.clientHeight * r; shown = -1; }; fit(); addEventListener('resize', fit);
  const order = [], seen = new Set(); for (const st of [N - 1, 24, 12, 6, 3, 2, 1]) for (let i = 0; i < N; i += st) if (!seen.has(i)) { seen.add(i); order.push(i); }
  let first; const ready = new Promise(r => { first = r; });
  const next = async () => { while (order.length && !stop) { const i = order.shift(), m = new Image(); m.src = `assets/film/${dir}/${String(i).padStart(3, '0')}.webp`; try { await m.decode(); F[i] = m; shown = -1; if (i === 0) first(); } catch {} } }; for (let i = 0; i < 6; i++) next();
  (function loop() { if (stop) return; requestAnimationFrame(loop); cur += (want - cur) * (calm ? 1 : .16); const n = Math.round(cur * (N - 1)); if (n === shown) return; let b = -1; for (let d = 0; d < N && b < 0; d++) b = F[n - d] ? n - d : F[n + d] ? n + d : -1; if (b < 0) return; shown = n; const m = F[b], s = Math.max(canvas.width / m.width, canvas.height / m.height), w = m.width * s, h = m.height * s; x.drawImage(m, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h); })();
  return { set: v => { want = v; }, ready, dispose: () => { stop = true; removeEventListener('resize', fit); } };
}
