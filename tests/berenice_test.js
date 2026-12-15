// 无头跑 berenice.html：桩掉 DOM/canvas，往里看、往外退、过些年，每一步录下最后一帧的全部绘图调用。
// 往页面里插两个记号：draw 开头 frame，level 开头 level(k, x, y, px)。
// 检查（书里的东西写在这个文件里，不从页面读）：
// ① 往里看到第 40 层，每一帧里眼前这一层下面至少还画着三粒种子：永远还有下一层
// ② 一层公正、一层不公正，交替；每一帧里两种颜色都在（没有一帧只有一种）
// ③ 每一粒种子是外面那一层的 0.3，整个在外面那一层里面；眼前这一层的半径是 520
// ④ 过些年：画面一笔不动，只有计年和那句「此刻已经在了」变
// ⑤ 往里再往外，回到同一层，画面跟来时一样
// ⑥ 字：前五层是书里的五句（各有书里的一个词），第六层起只说省略号
// ⑦ 按钮：第一层不能往外退，往里看永远能按
// ⑧ 动画：半路的一帧两头都不像；减少动效时一按就到
// 变异（自检用）：MUT=1..8 各弄坏一处，这个文件必须以非 0 退出（MUT=7 要配 REDUCE=1）。
const fs = require('fs');
const html = fs.readFileSync(process.argv[2], 'utf8'), shared = fs.readFileSync(process.argv[3], 'utf8');
let inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n');
const MUT = process.env.MUT || '', REDUCE = !!process.env.REDUCE;
function swap(a, b){ if (inline.split(a).length !== 2) throw new Error('anchor not unique: ' + a); inline = inline.replace(a, () => b); }
if (MUT === '1') swap("const kind = k => k % 2 ? JUST : UNJUST;", "const kind = k => k % 2 || k > 5 ? JUST : UNJUST;");
if (MUT === '2') swap("if (s[2] < 1.5) break;", "if (s[2] < 1.5 || k > 6) break;");
if (MUT === '3') swap("const a = 1.1 + k * 2.39;", "const a = 1.1 + k * 2.39 + years * .3;");
if (MUT === '4') swap("CAPTIONS[depth] : BEYOND", "CAPTIONS[Math.max(0, depth - 1)] : BEYOND");
if (MUT === '5') swap("$('out').disabled = depth === 0;", "$('out').disabled = false;");
if (MUT === '6') swap("p = [p[0] + ok[0] * r, p[1] + ok[1] * r]; r *= Q;", "p = [p[0] + ok[0] * r, p[1] + ok[1] * r]; r *= k % 3 ? Q : Q * 1.1;");
if (MUT === '7') swap("anim = st.reduce ? null : { from,", "anim = { from,");
if (MUT === '8') swap("return [Math.cos(a) * .44, Math.sin(a) * .44];", "return [Math.cos(a) * .8, Math.sin(a) * .8];");
swap("  function draw(ctx, t){\n", "  function draw(ctx, t){\n    ctx.__mark('frame');\n");
swap("  function level(ctx, k, x, y, px, whole){\n", "  function level(ctx, k, x, y, px, whole){\n    ctx.__mark('level', k, x, y, px);\n");

const UNJUST = '#5e2a27', JUST = '#1f3a3c', Q = .3, RS = 520;
const WORDS = ['绞肉机', '引号', '更公正', '窗', '强制'];
const BEYOND = '书写到这里是一个省略号。往里还有，没有字了。';

const els = {}, handlers = {};
let calls = [], NOW = 100, raf = null;
const ctx = new Proxy({ canvas: { width: 1600, height: 1000 } }, { get(t, k){ if (k in t) return t[k];
  return (...a) => { for (const v of a) if (typeof v === 'number' && !isFinite(v)) throw new Error('non-finite arg to ' + String(k)); calls.push([String(k), a]); }; },
  set(t, k, v){ calls.push(['=' + String(k), v]); t[k] = v; return true; } });
function el(id){ return els[id] || (els[id] = { id, textContent: '', disabled: false, setAttribute(){}, addEventListener(ev, f){ handlers[id] = f; },
  getBoundingClientRect(){ return { left: 0, top: 0, width: 800, height: 500 }; }, getContext(){ return ctx; } }); }
global.window = { matchMedia: () => ({ matches: REDUCE }), addEventListener(){}, devicePixelRatio: 1 };
global.document = { getElementById: el, documentElement: {}, fonts: { ready: { then(f){ f(); } } } };   // fonts.ready draws the first frame, also with reduced motion
global.getComputedStyle = () => ({ getPropertyValue: n => n });
global.performance = { now: () => NOW * 1000 }; global.requestAnimationFrame = f => { raf = f; };
eval(shared); global.SC = window.SC; eval(inline);

let fail = 0; const check = (ok, msg) => { console.log((ok ? '✓ ' : '✗ ') + msg); if (!ok) fail++; };
const J = JSON.stringify;
function tick(){ if (raf) raf(); }                       // one more animation frame (in REDUCE mode there is no loop)
function frame(){
  let s = calls.length - 1; while (!(calls[s][0] === '__mark' && calls[s][1][0] === 'frame')) s--;
  const f = calls.slice(s), levels = [];
  f.forEach((c, i) => { if (c[0] === '__mark' && c[1][0] === 'level'){
    const fill = f.slice(i + 1).find(x => x[0] === '=fillStyle');
    levels.push({ k: c[1][1], x: c[1][2], y: c[1][3], px: c[1][4], fill: fill && fill[1] }); } });
  return { all: J(f), levels, caption: els.caption.textContent, meter: els.meter.textContent, moral: els.moral.textContent,
    out: els.out.disabled, in: els.in.disabled };
}
const press = id => { handlers[id](); };
function at(){ NOW += 5; tick(); return frame(); }   // let the camera arrive

// walk in to the 41st layer
const F = [frame()];
for (let d = 1; d <= 40; d++){ press('in'); F.push(REDUCE ? frame() : at()); }

// ① seeds below, always
check(F.every((f, d) => [1, 2, 3].every(j => f.levels.some(l => l.k === d + j))), '①往里看到第 41 层，每一帧眼前这一层下面都还画着三粒种子');
check(F.every((f, d) => f.levels.some(l => l.k === d)), '①每一帧都画着眼前这一层');
// ② alternate, both colours in every frame
check(F.every(f => f.levels.every(l => l.fill === (l.k % 2 ? JUST : UNJUST))), '②单数层公正、双数层不公正，一层一层交替（41 帧里每一层的颜色）');
check(F.every(f => new Set(f.levels.map(l => l.fill)).size === 2), '②没有一帧只有一种颜色');
// ③ geometry
const geo = F.every((f, d) => {
  const me = f.levels.find(l => l.k === d); if (!me || Math.abs(me.px - RS) > 1e-6) return false;
  return f.levels.every(l => { const p = f.levels.find(m => m.k === l.k - 1); if (!p || l.k === 0) return true;
    const ratio = l.px / p.px, dist = Math.hypot(l.x - p.x, l.y - p.y);
    return Math.abs(ratio - Q) < 1e-9 && dist + l.px * 1.07 <= p.px + 1e-6; });
});
check(geo, '③眼前这一层半径 520；每粒种子是外面那层的 0.3，连两层叶鞘都在外面那层里面');
// ⑥ words
check(WORDS.every((w, d) => F[d].caption.includes(w)) && new Set(F.slice(0, 5).map(f => f.caption)).size === 5, '⑥前五层五句话，各有书里的词：' + WORDS.join('／'));
check(F.slice(5).every(f => f.caption === BEYOND), '⑥第六层起只说省略号');
// ⑦ buttons
check(F[0].out === true && F.slice(1).every(f => f.out === false), '⑦第一层不能往外退，往里以后能');
check(F.every(f => f.in === false), '⑦往里看从头到尾都能按');

// ⑤ back out to layer 3: same picture as on the way in
for (let d = 39; d >= 3; d--){ press('out'); if (!REDUCE) at(); }
const back = REDUCE ? frame() : at();
check(back.all === F[3].all && back.caption === F[3].caption, '⑤从第 41 层退回第 4 层，画面和字跟来时逐个调用相同');

// ④ years
const before = REDUCE ? frame() : at();
press('year'); const y1 = REDUCE ? frame() : at();
press('year'); press('year'); const y3 = REDUCE ? frame() : at();
check(y1.all === before.all && y3.all === before.all, '④过些年按三次，画面逐个调用一笔不动');
check(/过了 10 年/.test(y1.meter) && /过了 30 年/.test(y3.meter) && !/年/.test(before.meter), '④计年在走：10 年、30 年');
check(y1.moral.includes('此刻已经在了') && !before.moral.includes('此刻'), '④按过以后才说「此刻已经在了」');

// ⑧ motion
if (!REDUCE){
  const a = at(); press('in'); NOW += .55; tick(); const mid = frame(); const b = at();
  const r = f => (f.levels.find(l => l.k === 4) || {}).px;
  check(mid.all !== a.all && mid.all !== b.all && r(mid) > r(a) && r(mid) < r(b), '⑧半路那一帧两头都不像，第 5 层正在变大');
} else {
  press('in'); const now = frame();
  check(now.levels.some(l => l.k === 4 && Math.abs(l.px - RS) < 1e-6), '⑧减少动效：一按就到下一层，不走半路');
}

console.log(fail ? fail + ' 条没过' : '全过');
process.exit(fail ? 1 : 0);
