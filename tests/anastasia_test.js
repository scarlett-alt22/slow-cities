// 无头跑 anastasia.html：桩掉 DOM/canvas，听人讲、醒来、干活，每一步录下一帧的全部绘图调用。
// 往页面里插记号：draw 开头 frame，kite，seed(谁, 第几个, 深度)，desire(第几个, 长到多大, 石头名或空)，
// stone(第几个, 石头名, 切了几个面)，face(真画出来的一条棱)，gem(第几个, 石头名)，person(角色)，outline(实际画的形状, 有没有棱角)。
// 看这一页的人应该看见（书里的东西写在这个文件里，不从页面读）：
// ① 每一帧天上都是六只风筝
// ② 听人讲一样：你头顶冒出一个点，过一会儿沉到脚下；醒来前点数＝听过的数，画面上没有长出来的欲望；字里有那样东西
// ③ 醒来：所有压下去的在同一帧一起长出来，一个不少；地下的点没了；字里有「没有一个欲望落空」
// ④ 干一天活：台上那块石头的形状就是那天那个欲望的形状；材料是玛瑙、石华、绿玉髓之一
// ⑤ 一小时切一个面，切满八个面才收工；收工后那个欲望画成有棱角的、跟那块石头同一种材料，别的欲望不变
// ⑥ 全切完：城门口铺子摆着同样多的石头、材料对得上；来了一个新旅客，他头顶也冒出一个点、沉下去；字里有「奴隶」「都是你切的」
// ⑦ 按钮：没听不能醒，醒来前不能干活，醒来后不能再听，干活中不能再按干活
// ⑧ 带 #heard=6&wake&cut=3 打开：第一帧不报错，三个已是石头、三个还不是；#heard=2&wake&cut=2 打开：只有两个、已经到头
// 变异（自检用）：MUT=1..11 各弄坏一处，两种模式合起来必须都以非 0 退出。
const fs = require('fs');
const html = fs.readFileSync(process.argv[2], 'utf8'), shared = fs.readFileSync(process.argv[3], 'utf8');
let inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n');
const MUT = process.env.MUT || '', REDUCE = !!process.env.REDUCE;
function swap(a, b){ if (inline.split(a).length !== 2) throw new Error('anchor not unique: ' + a); inline = inline.replace(a, () => b); }
if (MUT === '1') swap("REDUCED ? 1 : clamp((t - heardT[i]) / SINK)", "0");
if (MUT === '2') swap("for (let i = 0; i < heard; i++) desire(ctx, i, g,", "for (let i = 0; i < heard; i++) desire(ctx, i, REDUCED ? 1 : clamp((t - wakeT - i * .3) / GROW),");
if (MUT === '3') swap("for (let i = 0; i < heard; i++) desire(ctx, i, g,", "for (let i = 0; i < heard - 1; i++) desire(ctx, i, g,");
if (MUT === '4') swap("const pts = outline(ctx, BENCH.x, BENCH.y, 52, SHAPE[k], false);", "const pts = outline(ctx, BENCH.x, BENCH.y, 52, SHAPE[(k + 1) % SHAPE.length], false);");
if (MUT === '5') swap("i < cut ? STONES[i % 3] : null", "null");
if (MUT === '6') swap("for (let j = 0; j < faces; j++)", "for (let j = 0; j < HOURS; j++)");
if (MUT === '7') swap("if (working && t - workT0 >= DAY_SECS)", "if (working && t - workT0 >= DAY_SECS / 2)");
if (MUT === '8') swap("for (let i = 0; i < cut; i++) gem(ctx, i, STONES[i % 3]);", "for (let i = 0; i < cut; i++) gem(ctx, i, STONES[(i + 1) % 3]);");
if (MUT === '9') swap("person(ctx, 'new', GATE.x, GATE.y);", "");
if (MUT === '10') swap("$('hear').disabled = woke || heard >= ITEMS.length;", "$('hear').disabled = heard >= ITEMS.length;");
if (MUT === '11') swap("const g = REDUCED ? 1 : clamp((t - wakeT) / GROW);", "const g = st.reduce ? 1 : clamp((t - wakeT) / GROW);");
swap("  function draw(ctx, t){\n", "  function draw(ctx, t){\n    ctx.__mark('frame');\n");
swap("  function kite(ctx, k, t){\n", "  function kite(ctx, k, t){\n    ctx.__mark('kite');\n");
swap("  function seed(ctx, who, i, depth, x, top){", "  function seed(ctx, who, i, depth, x, top){ ctx.__mark('seed', who, i, depth);");
swap("  function desire(ctx, i, grow, material){\n", "  function desire(ctx, i, grow, material){\n    ctx.__mark('desire', i, grow, material ? material.name : '');\n");
swap("  function stone(ctx, k, material, faces){", "  function stone(ctx, k, material, faces){ ctx.__mark('stone', k, material.name, faces);");
swap("  function gem(ctx, i, material){\n", "  function gem(ctx, i, material){\n    ctx.__mark('gem', i, material.name);\n");
swap("ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); }", "ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); ctx.__mark('face'); }");
swap("  function person(ctx, role, x, y){", "  function person(ctx, role, x, y){ ctx.__mark('person', role);");
swap("  function outline(ctx, cx, cy, size, shape, faceted){\n", "  function outline(ctx, cx, cy, size, shape, faceted){\n    ctx.__mark('outline', JSON.stringify(shape), faceted);\n");

const ITEMS = 6, STONE_NAMES = ['玛瑙', '石华', '绿玉髓'];
const NAMES = ['玛瑙', '石华', '绿玉髓', '玉髓', '野鸡', '水池'];
const els = {}, handlers = {};
let calls = [], NOW = 100, raf = null;
const ctx = new Proxy({ canvas: { width: 1600, height: 1000 } }, { get(t, k){ if (k in t) return t[k];
  return (...a) => { for (const v of a) if (typeof v === 'number' && !isFinite(v)) throw new Error('non-finite arg to ' + String(k)); calls.push([String(k), a]); }; },
  set(t, k, v){ calls.push(['=' + String(k), v]); t[k] = v; return true; } });
function el(id){ return els[id] || (els[id] = { id, textContent: '', disabled: false, setAttribute(){}, addEventListener(ev, f){ handlers[id] = f; },
  getBoundingClientRect(){ return { left: 0, top: 0, width: 800, height: 500 }; }, getContext(){ return ctx; } }); }
global.window = { matchMedia: () => ({ matches: REDUCE }), addEventListener(){}, devicePixelRatio: 1 };
global.document = { getElementById: el, documentElement: {}, fonts: { ready: { then(f){ f(); } } } };
global.getComputedStyle = () => ({ getPropertyValue: n => n });
global.performance = { now: () => NOW * 1000 }; global.requestAnimationFrame = f => { raf = f; };
eval(shared); global.SC = window.SC; eval(inline);

let fail = 0; const check = (ok, msg) => { console.log((ok ? '✓ ' : '✗ ') + msg); if (!ok) fail++; };
function frame(){
  let s = calls.length - 1; while (!(calls[s][0] === '__mark' && calls[s][1][0] === 'frame')) s--;
  const m = calls.slice(s).filter(c => c[0] === '__mark').map(c => c[1]);
  const shapeAfter = i => { const o = m.slice(i + 1).find(x => x[0] === 'outline'); return o ? o[1] : null; };
  const facetedAfter = i => { const o = m.slice(i + 1).find(x => x[0] === 'outline'); return o ? o[2] : null; };
  const pick = (name, f) => m.map((x, i) => x[0] === name ? f(x, i) : null).filter(Boolean);
  return {
    kites: m.filter(x => x[0] === 'kite').length,
    seeds: pick('seed', x => ({ who: x[1], i: x[2], depth: x[3] })),
    desires: pick('desire', (x, i) => ({ i: x[1], grow: x[2], material: x[3], shape: shapeAfter(i), faceted: facetedAfter(i) })),
    stone: pick('stone', (x, i) => ({ k: x[1], material: x[2], faces: m.slice(i + 1).filter(y => y[0] === 'face').length, shape: shapeAfter(i) }))[0],
    gems: pick('gem', x => ({ i: x[1], material: x[2] })),
    persons: pick('person', x => x[1]),
    caption: els.caption.textContent, moral: els.moral.textContent,
    hearOff: els.hear.disabled, wakeOff: els.wake.disabled, workOff: els.work.disabled
  };
}
const press = id => { const was = els[id].disabled; if (!was) handlers[id](); return !was; };
function later(dt){ NOW += dt; if (raf) raf(); return frame(); }
const now = () => REDUCE ? frame() : later(0);
const settle = () => REDUCE ? frame() : later(3);
const shapeOf = {};   // each desire's shape as drawn when it came up, before any work

const f0 = now();
check(f0.kites === 6, '①天上六只风筝');
check(f0.seeds.length === 0 && f0.desires.length === 0, '②还没听：头顶没有点，也没有欲望');
check(f0.wakeOff && f0.workOff && !f0.hearOff, '⑦没听不能醒，醒来前不能干活，可以听');

for (let n = 1; n <= ITEMS; n++){
  press('hear');
  const a = now();
  const mine = a.seeds.filter(s => s.who === 'you');
  if (!REDUCE) check(mine.length === n && mine[n - 1].depth < .1, '②听第 ' + n + ' 样：头顶冒出一个点（深度 ' + mine[n - 1].depth.toFixed(2) + '）');
  const b = settle();
  check(b.seeds.length === n && b.seeds.every(s => s.depth === 1) && b.desires.length === 0, '②听第 ' + n + ' 样：' + n + ' 个点都沉到了脚下，没有长出来的欲望');
  check(a.caption.includes(NAMES[n - 1]), '②字里有「' + NAMES[n - 1] + '」');
}
check(frame().hearOff && !frame().wakeOff && frame().workOff, '⑦听完六样：不能再听，能醒，还不能干活');

press('wake');
const w0 = now(), w1 = REDUCE ? frame() : later(.6), w2 = settle();
check(w0.seeds.length === 0, '③醒来：地下的点没了');
check(w0.desires.length === ITEMS && w0.desires.every(d => d.grow === w0.desires[0].grow), '③醒来那一帧六个欲望全在，长得一样大（一起冒出来）');
if (!REDUCE) check(w1.desires.every(d => d.grow === w1.desires[0].grow) && w1.desires[0].grow > 0 && w1.desires[0].grow < 1, '③半路上六个还是一样大（' + w1.desires[0].grow.toFixed(2) + '）');
check(w2.desires.length === ITEMS && w2.desires.every(d => d.grow === 1 && !d.material && !d.faceted), '③长足了：六个，一个不少，还都是软的、不是石头');
check(/没有一个欲望落空/.test(w2.caption), '③字里有「没有一个欲望落空」');
check(w2.hearOff && !w2.workOff, '⑦醒来后不能再听，可以干活');
w2.desires.forEach(d => { shapeOf[d.i] = d.shape; });

for (let k = 0; k < ITEMS; k++){
  press('work');
  if (!REDUCE){
    const a = later(.01), b = later(DAY_HALF()), c = later(1.4);
    check(!!a.stone && a.stone.k === k && a.stone.shape === shapeOf[k], '④第 ' + (k + 1) + ' 天：台上那块石头是第 ' + (k + 1) + ' 个欲望的形状');
    check(!!a.stone && STONE_NAMES.includes(a.stone.material), '④石头是' + (a.stone && a.stone.material));
    const fc = f => f.stone ? f.stone.faces : -1;
    check(fc(a) >= 0 && fc(a) < fc(b) && fc(b) < fc(c) && fc(c) < 8, '⑤一小时一个面：' + [a, b, c].map(fc).join(' → '));
    check(c.workOff && c.desires.filter(d => d.material).length === k, '⑤没切满八个面不收工，干活中不能再按');
    const d = later(1.2);
    check(!d.stone && d.desires.filter(x => x.material).length === k + 1, '⑤切满八个面才收工');
    var stoneMat = a.stone && a.stone.material;
  } else {
    var stoneMat = null;
  }
  const e = frame(), done = e.desires.find(x => x.i === k);
  check(done.faceted === true && done.shape === shapeOf[k] && (REDUCE ? STONE_NAMES.includes(done.material) : done.material === stoneMat),
    '⑤第 ' + (k + 1) + ' 个欲望成了石头：形状不变、有了棱角、材料是' + done.material);
  check(e.desires.filter(x => x.i > k).every(x => !x.material && !x.faceted), '⑤还没轮到的欲望没变');
}
function DAY_HALF(){ return 2; }

const end = settle();
check(end.gems.length === ITEMS && end.gems.every(g => g.material === end.desires.find(d => d.i === g.i).material), '⑥城门口铺子摆着六块石头，材料跟切成的欲望对得上');
check(end.persons.includes('new'), '⑥城门口来了一个新旅客');
const ns = end.seeds.filter(s => s.who === 'new');
check(ns.length === 1 && ns[0].depth === 1, '⑥他头顶冒出的那个点也沉下去了');
check(/奴隶/.test(end.caption) && /都是你切的/.test(end.moral), '⑥字里有「奴隶」「都是你切的」');
check(end.workOff && end.hearOff && end.wakeOff, '⑦到头了：三个按钮都按不了');

// ⑧ open again with a hash: the stage draws its first frame before `st` exists
function reopen(hash){ global.location = { hash }; let thrown = null; try { eval(inline); } catch (e) { thrown = e.message; } return thrown; }
let thrown = reopen('#heard=6&wake&cut=3'), h1 = frame();
check(!thrown && h1.desires.length === 6 && h1.desires.filter(d => d.material).length === 3, '⑧带 #heard=6&wake&cut=3 打开：三个已是石头、三个还不是' + (thrown ? '（' + thrown + '）' : ''));
thrown = reopen('#heard=2&wake&cut=2'); const h2 = frame();
check(!thrown && h2.desires.length === 2 && h2.gems.length === 2 && h2.persons.includes('new'), '⑧只听两样就醒：两个欲望、切完两块就到头' + (thrown ? '（' + thrown + '）' : ''));

thrown = reopen('#heard=2&wake'); const h3 = frame();
check(!thrown && h3.hearOff && !h3.workOff && h3.desires.length === 2, '⑦只听两样就醒：醒来后不能再听，可以干活');

console.log(fail ? fail + ' 条没过' : '全过');
process.exit(fail ? 1 : 0);
