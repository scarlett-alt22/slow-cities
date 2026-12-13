// 无头跑 cecilia.html：桩掉 DOM/canvas，两种眼睛各看一遍，再一年年按「又过了很多年」到头，每一帧录下全部绘图调用。
// 地是从画出来的格子读回来的（60×60 的 fillRect：--rule 色＝城，别的＝草），人是从 SC.figure 的调用读的，名字是记号之后的 fillText。
// 测试往页面里插一个记号：画名字之前 names。
// 检查（书里的东西写在这个文件里，不从页面读）：
// ① 第一年：我的眼睛只给城起名（切奇利雅、另一座城），牧羊人的眼睛只给草场起名，书里那三个（岩下、青坡、绿草）都在
// ② 换眼睛只换名字：名字以外的调用逐个相同，名字不同
// ③ 城只长不缩，草场每次都少，交通岛那一格一直是草；到头除了交通岛全是城
// ④ 我每年都站在城里；从第二次起，这一年的我跟上一年的我之间有一条只走城格的路；两座城连上之前，我在的那座城里没有切奇利雅；到头我和牧羊人都挨着交通岛
// ⑤ 羊只会少不会多：开头一群，到头「几只」
// ⑥ 到头：我的眼睛只剩一个名字「切奇利雅」，牧羊人的眼睛只剩一个名字，写在交通岛上；moral 是「各地都混合起来了」；按钮不能再按
// ⑦ 任何一年：牧羊人的名字从不落在城格上，我的名字从不落在草格上
// 变异（自检用）：MUT=1..8 各弄坏一处，这个文件必须以非 0 退出。
const fs = require('fs');
const html = fs.readFileSync(process.argv[2], 'utf8');
const shared = fs.readFileSync(process.argv[3], 'utf8');
let inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n');

const MUT = process.env.MUT || '';
function swap(a, b){ if (!inline.includes(a)) throw new Error('mutation anchor missing: ' + a); inline = inline.replace(a, b); }
if (MUT === '1') swap("pasturePieces(g).forEach(p => { const k", "pieces(g, (a, b) => a.pasture === b.pasture).forEach(p => { const k");
if (MUT === '2') swap("if (x.city || (x.c === ISLAND[0] && x.r === ISLAND[1])) return;", "if (x.city) return;");
if (MUT === '3') swap("out[LAST] = MEET.slice();", "out[LAST] = ISLAND.slice();");
if (MUT === '4') swap("const spread = inTown ? 120 : 34;", "const spread = inTown || eyes === 'him' ? 120 : 34;");
if (MUT === '5') swap("Math.max(4, 9 - Math.round(5 * y / LAST))", "(Math.max(4, 9 - Math.round(5 * y / LAST)) + (y === 3 ? 2 : 0))");
if (MUT === '6') swap("put(has(p, CECILIA) ? '切奇利雅' : '另一座城'", "put('切奇利雅'");
if (MUT === '7') swap("moral = '「各地都混合起来了」，他说。", "moral = '他说。");
if (MUT === '8') swap("const next = prev.map(x => Object.assign({}, x));", "const next = prev.map(x => Object.assign({}, x, (x.c === 6 && x.r === 5 && out.length === 3) ? { city: 0 } : {}));");

function hook(a, b){ if (!inline.includes(a)) throw new Error('hook point missing: ' + a); inline = inline.replace(a, b); }
hook("  function names(ctx, g){\n", "  function names(ctx, g){\n    ctx.__mark('names');\n");

const BOOK = { pastures: ['岩下', '青坡', '绿草'], city: '切奇利雅', last: '各地都混合起来了' };
const COLS = 24, ROWS = 12, CS = 60, OX = 80, OY = 150;   // the page's grid; read back from the drawing
const CECILIA = [4, 5];                                    // a cell in the middle of the first Cecilia (checked in ①)

const els = {}, handlers = {};
function el(id){ return els[id] || (els[id] = { id, textContent: '', disabled: false, classList: { add(){}, remove(){} },
  setAttribute(){}, addEventListener(ev, f){ handlers[id + ':' + ev] = f; },
  getBoundingClientRect(){ return { left: 0, top: 0, width: 800, height: 500 }; }, getContext(){ return ctx; } }); }
let calls = [];
const ctx = new Proxy({ canvas: { width: 1600, height: 1000 } }, { get(t, k){ if (k in t) return t[k];
  if (k === 'createLinearGradient' || k === 'createRadialGradient') return (...a) => { calls.push([String(k), a]); return { addColorStop(...b){ calls.push(['addColorStop', b]); } }; };
  return (...a) => { for (const v of a) if (typeof v === 'number' && !isFinite(v)) throw new Error('non-finite arg to ' + String(k)); calls.push([String(k), a]); }; },
  set(t, k, v){ calls.push(['=' + String(k), v]); t[k] = v; return true; } });
global.window = { matchMedia: () => ({ matches: false }), addEventListener(){}, devicePixelRatio: 1 };
global.document = { getElementById: el, createElement: () => ({ getContext(){ return ctx; } }), documentElement: {}, fonts: null };
global.getComputedStyle = () => ({ getPropertyValue: n => n });
global.performance = { now: () => 0 };
global.requestAnimationFrame = () => {};
eval(shared); global.SC = window.SC;
const realFigure = SC.figure;
SC.figure = function(c, color, x, y, s, sway){ calls.push(['__figure', [color, x, y]]); return realFigure.apply(this, arguments); };
calls = [];
eval(inline);

let fail = 0; const check = (ok, msg) => { console.log((ok ? '✓ ' : '✗ ') + msg); if (!ok) fail++; };

function frame(){
  let start = -1;
  for (let i = calls.length - 1; i >= 0; i--) if (calls[i][0] === 'createLinearGradient'){ start = i; break; }
  const f = calls.slice(start);
  const m = f.findIndex(c => c[0] === '__mark' && c[1][0] === 'names');
  if (m < 0) throw new Error('no names mark');
  const before = f.slice(0, m), after = f.slice(m + 1);
  // ground: 60x60 rects at grid positions; the last fillStyle before each decides city/grass
  const grid = {}; let fill = null;
  before.forEach(c => {
    if (c[0] === '=fillStyle') fill = c[1];
    if (c[0] === 'fillRect' && c[1][2] === CS && c[1][3] === CS){
      const col = (c[1][0] - OX) / CS, row = (c[1][1] - OY) / CS;
      if (Number.isInteger(col) && Number.isInteger(row)) grid[col + ',' + row] = fill === '--rule' ? 'city' : 'grass';
    }
  });
  const figs = before.filter(c => c[0] === '__figure').map(c => c[1]);
  const cellOf = (x, y) => [Math.floor((x - OX) / CS), Math.floor((y - OY) / CS)];
  const me = figs.find(f => f[0] === '--lamp'), him = figs.find(f => f[0] === '--ink');
  const goats = before.filter(c => c[0] === 'ellipse' && ((c[1][2] === 10 && c[1][3] === 6) || (c[1][2] === 7 && c[1][3] === 4))).length;
  const labels = after.filter(c => c[0] === 'fillText').map(c => ({ text: c[1][0], cell: cellOf(c[1][1], c[1][2] + 8) }));
  return { grid, me: cellOf(me[1], me[2] - 6), him: cellOf(him[1], him[2] - 6), goats, labels, rest: JSON.stringify(before) };
}
const kind = (fr, c) => fr.grid[c[0] + ',' + c[1]];
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function cityPiece(fr, from){
  const seen = new Set([from + '']), q = [from];
  while (q.length){ const c = q.shift(); N4.forEach(([dc, dr]) => { const n = [c[0] + dc, c[1] + dr]; if (kind(fr, n) === 'city' && !seen.has(n + '')){ seen.add(n + ''); q.push(n); } }); }
  return seen;
}
function cityPieces(fr){ const all = Object.keys(fr.grid).filter(k => fr.grid[k] === 'city'), seen = new Set(); let n = 0;
  all.forEach(k => { if (seen.has(k)) return; n++; cityPiece(fr, k.split(',').map(Number)).forEach(x => seen.add(x)); }); return n; }
const eyes = () => handlers['eyes:click']();
const next = () => handlers['go:click']();

// year 0, both eyes
const M0 = frame(); eyes(); const H0 = frame(); eyes();
check(Object.keys(M0.grid).length === COLS * ROWS, '地读回来 ' + Object.keys(M0.grid).length + ' 格（应为 ' + COLS * ROWS + '）');
check(kind(M0, CECILIA) === 'city', '① 切奇利雅那一格是城');
const m0names = M0.labels.map(l => l.text).sort().join('、');
check(m0names === '切奇利雅、另一座城' || m0names === '另一座城、切奇利雅', '① 我的眼睛：第一年只有两个名字，切奇利雅和另一座城（「' + m0names + '」）');
const cecLabel = M0.labels.find(l => l.text === BOOK.city);
check(cecLabel && cityPiece(M0, CECILIA).has(cecLabel.cell + ''), '① 「切奇利雅」写在切奇利雅那座城上');
check(BOOK.pastures.every(n => H0.labels.some(l => l.text === n)), '① 牧羊人的眼睛：书里三个草场的名字都在（「' + H0.labels.map(l => l.text).join('、') + '」）');
check(!H0.labels.some(l => l.text === BOOK.city || l.text === '另一座城'), '① 牧羊人的眼睛里城没有名字');
check(M0.goats >= 6, '⑤ 开头是一群羊（' + M0.goats + ' 只）');

let prev = M0, years = 0, monotone = true, shrinking = true, island = null, onlyLabels = true, labelsDiffer = true,
  meInCity = true, meWalks = true, notYetCecilia = true, goatsDown = true, hisNamesOnGrass = true, myNamesOnCity = true, firstBad = '';
const frames = [[M0, H0]];
while (!els.go.disabled && years < 60){
  next(); years++;
  const M = frame(); eyes(); const H = frame(); eyes();
  frames.push([M, H]);
  if (M.rest !== H.rest){ onlyLabels = false; if (!firstBad) firstBad = '第 ' + years + ' 年换眼睛画面变了'; }
  if (JSON.stringify(M.labels) === JSON.stringify(H.labels)) labelsDiffer = false;
  const pc = Object.values(prev.grid).filter(v => v === 'grass').length, nc = Object.values(M.grid).filter(v => v === 'grass').length;
  if (Object.keys(prev.grid).some(k => prev.grid[k] === 'city' && M.grid[k] !== 'city')) monotone = false;
  if (!(nc < pc)) shrinking = false;
  if (kind(M, M.me) !== 'city') meInCity = false;
  if (years >= 2 && !cityPiece(M, prev.me).has(M.me + '')) meWalks = false;
  if (cityPieces(M) > 1 && cityPiece(M, M.me).has(CECILIA + '')) notYetCecilia = false;
  if (M.goats > prev.goats) goatsDown = false;
  H.labels.forEach(l => { if (kind(H, l.cell) !== 'grass') hisNamesOnGrass = false; });
  M.labels.forEach(l => { if (kind(M, l.cell) !== 'city') myNamesOnCity = false; });
  prev = M;
}
const [ML, HL] = frames[frames.length - 1];
const grassLeft = Object.keys(ML.grid).filter(k => ML.grid[k] === 'grass');
const isl = grassLeft.length === 1 ? grassLeft[0].split(',').map(Number) : null;
const islandAlways = isl && frames.every(([M]) => kind(M, isl) === 'grass');
H0.labels.forEach(l => { if (kind(H0, l.cell) !== 'grass') hisNamesOnGrass = false; });
M0.labels.forEach(l => { if (kind(M0, l.cell) !== 'city') myNamesOnCity = false; });

check(years >= 5, '③ 过了 ' + years + ' 回「很多年」才到头（至少 5 回）');
check(onlyLabels, '② 换眼睛时名字以外的画面逐个调用相同' + (firstBad ? '（' + firstBad + '）' : ''));
check(labelsDiffer, '② 换眼睛时名字确实不同');
check(monotone, '③ 城只长不缩：哪一格成了城就一直是城');
check(shrinking, '③ 草场每次都少');
check(isl !== null, '③ 到头只剩一格草（剩 ' + grassLeft.length + ' 格）');
check(islandAlways, '③ 那一格（交通岛）从头到尾都是草');
check(meInCity, '④ 我每年都站在城格上');
check(meWalks, '④ 从第二次起，我每年走的路只经过城格');
check(notYetCecilia, '④ 两座城连上以前，我在的那座城里没有切奇利雅');
const adj = (a, b) => b && Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1;
check(adj(ML.me, isl) && adj(HL.him, isl), '④ 到头我和牧羊人都挨着交通岛（我 ' + ML.me + '，他 ' + HL.him + '，岛 ' + isl + '）');
check(goatsDown, '⑤ 羊只少不多');
check(ML.goats >= 2 && ML.goats <= 5, '⑤ 到头剩「几只」（' + ML.goats + ' 只）');
check(ML.labels.length === 1 && ML.labels[0].text === BOOK.city, '⑥ 到头我的眼睛只剩一个名字「' + BOOK.city + '」（「' + ML.labels.map(l => l.text).join('、') + '」）');
check(HL.labels.length === 1 && isl && HL.labels[0].cell + '' === isl + '', '⑥ 到头牧羊人的眼睛只剩一个名字，写在交通岛上（「' + HL.labels.map(l => l.text).join('、') + '」）');
check(els.moral.textContent.includes(BOOK.last), '⑥ 到头 moral 是「' + BOOK.last + '」');
check(els.go.disabled === true, '⑥ 到头「又过了很多年」不能再按');
check(hisNamesOnGrass, '⑦ 牧羊人的名字从不落在城格上');
check(myNamesOnCity, '⑦ 我的名字从不落在草格上');

console.log(fail ? fail + ' 条没过' : '全过');
process.exit(fail ? 1 : 0);
// 跑：node tests/cecilia_test.js cities/cecilia.html shared.js
// 变异：for m in 1 2 3 4 5 6 7 8; do MUT=$m node tests/cecilia_test.js cities/cecilia.html shared.js >/dev/null 2>&1 && echo "MUT=$m 没抓到" || echo "MUT=$m 抓到"; done
