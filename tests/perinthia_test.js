// 无头跑 perinthia.html：桩掉 DOM/canvas，算几遍、建城、过一代人，每一步录下一帧的全部绘图调用。
// 往页面里插记号：frame，sign(第几宫)，star(福星)，sum(第几区, 星的 x, 落点 x)，house(第几区, 庙的 x)，
// win(第几区, 阁楼/地窖, 亮没亮)，shut(第几区, 阁楼/地窖)，gate(第几个, 年份)，person(落户/出生, 第几个, 身子 JSON, 站的 y)。
// 看这一页的人应该看见（书里的东西写在这个文件里，不从页面读）：
// ① 每一帧天上都是黄道上十二宫、每宫一颗福星
// ② 再算一遍：偏差减半，十二个区离各自那一宫的距离也跟着减半（量画出来的线，不读变量）
// ③ 建城：十二座房子各在一宫底下；两个城门洞，各框一次月食，年份在一千年以内；落户的人上街
// ④ 过一代人：街上多了在城里出生的人，瘸、矮、驼背、胖、长胡子的女人五样都有；每个人手里都有一件在干的事；落户的人还在
// ⑤ 算得多准都不改变生出来的是谁：算 0 遍和算 8 遍建城，第一代一模一样
// ⑥ 阁楼、地窖：过一代人以后有亮着的窗，每扇窗（亮不亮）都关着百叶；没有一个人画在街以外的地方；字里有「嚎叫」
// ⑦ 两个选择都在字里，页面不替他们选：过一代人以后没有能按的按钮
// ⑧ 按钮：建城前不能过一代人，建城后不能再算
// ⑨ 带 #sums=3&built&gen 打开：第一帧不报错，已有第一代
// 变异（自检用）：MUT=1..9 各弄坏一处，两种动效模式合起来必须都以非 0 退出。
const fs = require('fs');
const html = fs.readFileSync(process.argv[2], 'utf8'), shared = fs.readFileSync(process.argv[3], 'utf8');
let inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n');
const MUT = process.env.MUT || '', REDUCE = !!process.env.REDUCE;
function swap(a, b){ if (inline.split(a).length !== 2) throw new Error('anchor not unique: ' + a); inline = inline.replace(a, () => b); }
if (MUT === '1') swap("sums++; err *= .5;", "sums++; err *= .9;");
if (MUT === '2') swap("+ e * OFF[i] * 46;", "+ OFF[i] * 46;");
if (MUT === '3') swap("born = BORN.map(p => Object.assign({}, p));", "born = BORN.filter((p, i) => i < 10 - Math.round(-Math.log2(builtErr || 1) / 4)).map(p => Object.assign({}, p));");
if (MUT === '4') swap("for (let k = -1; k <= 1; k++){ ctx.moveTo(hx + k * 3, hy + 7);", "for (let k = -1; k <= -2; k++){ ctx.moveTo(hx + k * 3, hy + 7);");
if (MUT === '5') swap("if (p.hump){ ctx.beginPath(); ctx.arc(-5, neck + 9, 10,", "if (p.hump && p.short){ ctx.beginPath(); ctx.arc(-5, neck + 9, 10,");
if (MUT === '6') swap("    shutters(ctx, i, where, x, y, w, h);\n", "    if (!lit) shutters(ctx, i, where, x, y, w, h);\n");
if (MUT === '7') swap("const ECLIPSE = [137 + Math.floor(r() * 400), 520 + Math.floor(r() * 470)];", "const ECLIPSE = [137 + Math.floor(r() * 400), 1520 + Math.floor(r() * 470)];");
if (MUT === '8') swap("$('gen').disabled = !built || gen;", "$('gen').disabled = gen;");
if (MUT === '9') swap("      SETTLERS.forEach((p, i) => person(", "      if (!gen) SETTLERS.forEach((p, i) => person(");
if (MUT === '10') swap("{ fat: 1, act: 'book', x: 1170, v: -10 }", "{ fat: 1, x: 1170, v: -10 }");
swap("  function draw(ctx, t){\n", "  function draw(ctx, t){\n    ctx.__mark('frame');\n");
swap("  function signMark(ctx, i, n){\n", "  function signMark(ctx, i, n){\n    ctx.__mark('sign', i);\n");
swap("  function luckyStar(ctx, i, x, y){\n", "  function luckyStar(ctx, i, x, y){\n    ctx.__mark('star', i);\n");
swap("  function sumLine(ctx, i, x1, y1, x2, y2){\n", "  function sumLine(ctx, i, x1, y1, x2, y2){\n    ctx.__mark('sum', i, x1, x2);\n");
swap("    const x = district(i, e), w = CELL - 14,", "    ctx.__mark('house', i, district(i, e));\n    const x = district(i, e), w = CELL - 14,");
swap("    const lit = gen && LIT.some(q => q[0] === i && q[1] === where);\n", "    const lit = gen && LIT.some(q => q[0] === i && q[1] === where);\n    ctx.__mark('win', i, where, lit);\n");
swap("  function shutters(ctx, i, where, x, y, w, h){", "  function shutters(ctx, i, where, x, y, w, h){ ctx.__mark('shut', i, where);");
swap("  function gate(ctx, k, x, t){", "  function gate(ctx, k, x, t){ ctx.__mark('gate', k, ECLIPSE[k]);");
swap("    ctx.save(); ctx.translate(x, STREET + dip);", "    ctx.__mark('person', kind, idx, JSON.stringify(p), STREET + dip, s);\n    ctx.save(); ctx.translate(x, STREET + dip);");
swap("if (p.fat){ ctx.beginPath(); ctx.ellipse(0, (hip + neck) / 2, 15, 18, 0, 0, 6.29); ctx.stroke(); }", "if (p.fat){ ctx.beginPath(); ctx.ellipse(0, (hip + neck) / 2, 15, 18, 0, 0, 6.29); ctx.stroke(); ctx.__mark('feat', 'fat'); }");
swap("Math.PI * .55, Math.PI * 1.45); ctx.stroke(); }", "Math.PI * .55, Math.PI * 1.45); ctx.stroke(); ctx.__mark('feat', 'hump'); }");
swap("ctx.lineTo(hx + k * 4, hy + 15); } ctx.stroke(); }", "ctx.lineTo(hx + k * 4, hy + 15); ctx.__mark('feat', 'beard'); } ctx.stroke(); }");
swap("if (p.lame){ ctx.beginPath(); ctx.moveTo(-10, neck + 6); ctx.lineTo(-14, 0); ctx.stroke(); }", "if (p.lame){ ctx.beginPath(); ctx.moveTo(-10, neck + 6); ctx.lineTo(-14, 0); ctx.stroke(); ctx.__mark('feat', 'lame'); }");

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
  const pick = (name, f) => m.filter(x => x[0] === name).map(f);
  return {
    signs: pick('sign', x => x[1]), stars: pick('star', x => x[1]),
    sums: pick('sum', x => ({ i: x[1], sx: x[2], dx: x[3] })),
    houses: pick('house', x => ({ i: x[1], x: x[2] })),
    wins: pick('win', x => ({ i: x[1], where: x[2], lit: x[3] })), shuts: pick('shut', x => x[1] + x[2]),
    gates: pick('gate', x => ({ k: x[1], year: x[2] })),
    persons: m.map((x, i) => x[0] !== 'person' ? null : (() => { let j = i + 1, f = []; while (j < m.length && m[j][0] === 'feat'){ f.push(m[j][1]); j++; }
      return { kind: x[1], idx: x[2], p: JSON.parse(x[3]), y: x[4], s: x[5], drawn: f }; })()).filter(Boolean),
    caption: els.caption.textContent, moral: els.moral.textContent,
    refineOff: els.refine.disabled, buildOff: els.build.disabled, genOff: els.gen.disabled
  };
}
const press = id => { const was = els[id].disabled; if (!was) handlers[id](); return !was; };
const now = () => REDUCE ? frame() : (NOW += .5, raf && raf(), frame());
const spread = f => f.sums.map(s => Math.abs(s.dx - s.sx));   // how far each district sits from its sign, as drawn
const sky = (f, msg) => check(f.signs.length === 12 && new Set(f.signs).size === 12 && f.stars.length === 12, '①' + msg + '：天上十二宫、十二颗福星');

const f0 = now();
sky(f0, '开头');
check(!f0.refineOff && !f0.buildOff && f0.genOff, '⑧开头：能算、能建城，不能过一代人');
check(f0.persons.length === 0 && f0.houses.length === 0, '③建城前：街上没有人、没有房子');
let prev = spread(f0);
check(prev.length === 12 && prev.every(d => d > 5), '②还没重算：十二个区都偏着（' + Math.min(...prev).toFixed(1) + '～' + Math.max(...prev).toFixed(1) + ' 像素）');
for (let k = 1; k <= 3; k++){
  press('refine'); const a = now(), d = spread(a);
  check(d.length === 12 && d.every((v, i) => Math.abs(v - prev[i] / 2) < .01), '②再算第 ' + k + ' 遍：每个区离它那一宫的距离都减半');
  prev = d;
}
check(/偏差：1\.50°/.test(now().caption), '②字里的偏差跟着减半（12°→1.50°）');

press('build');
const b = now();
sky(b, '建城后');
check(b.houses.length === 12 && b.sums.length === 12 && b.houses.every((h, j) => Math.abs(h.x - b.sums[j].dx) < .01), '③十二座房子，各在算好的那一宫底下');
check(b.gates.length === 2 && b.gates.every(g => g.year > 0 && g.year < 1000), '③两个门洞各框一次月食，在一千年以内（' + b.gates.map(g => g.year).join('、') + '）');
check(b.persons.length === 6 && b.persons.every(p => p.kind === 'settler'), '③落户的六个人上了街，还没有在城里出生的');
check(b.wins.length === 24 && b.wins.every(w => !w.lit), '⑥还没有第一代：阁楼地窖一扇都没亮');
check(b.refineOff && b.buildOff && !b.genOff, '⑧建城后不能再算，能过一代人');

press('gen');
const g = now();
const born = g.persons.filter(p => p.kind === 'born');
check(born.length === 10, '④第一代上了街：10 个人');
check(g.persons.filter(p => p.kind === 'settler').length === 6, '④落户的人还在');
const kinds = { lame: '瘸', short: '矮', hump: '驼背', fat: '胖', beard: '长胡子的女人' };
Object.keys(kinds).forEach(k => check(born.some(p => p.p[k]), '④第一代里有' + kinds[k]));
const ACTS = ['lute', 'basket', 'broom', 'bread', 'flowers', 'yoke', 'lantern', 'book', 'dog', 'spindle'];
check(born.every(p => ACTS.includes(p.p.act)), '④每个人手里都有一件在干的事');
const want = p => ['fat', 'hump', 'lame'].filter(k => p.p[k]).concat(p.p.beard ? ['beard', 'beard', 'beard'] : []).sort().join();
check(born.every(p => p.drawn.slice().sort().join() === want(p) && (p.p.short ? p.s < 1.2 : p.s > 1.3)), '④画出来的身子跟生下来的一样（驼背画了驼、胡子画了三根、矮的画矮）');
const settlersPlain = g.persons.filter(p => p.kind === 'settler').every(p => p.drawn.length === 0);
check(settlersPlain, '④落户的人身上没画这些');
check(['瘸子', '矮子', '驼背', '胖子', '长胡子的女子', '琉特琴'].every(w => g.caption.includes(w)), '④字里有书上那五样，还有琉特琴');
const lit = g.wins.filter(w => w.lit);
check(lit.length > 0 && lit.every(w => w.where === 'loft' || w.where === 'cellar'), '⑥阁楼地窖有 ' + lit.length + ' 扇亮着的窗');
check(g.wins.length === 24 && g.wins.every(w => g.shuts.includes(w.i + w.where)), '⑥每扇窗都关着百叶，亮着的也关着');
check(g.persons.every(p => p.y >= 700 && p.y <= 706), '⑥每个人都画在街上，没有一个在阁楼、地窖里');
check(/嚎叫/.test(g.caption), '⑥字里有「嚎叫」');
check(/计算都是错的/.test(g.moral) && /天国的秩序/.test(g.moral), '⑦两个选择都在字里');
check(g.refineOff && g.buildOff && g.genOff, '⑦过一代人以后没有能按的按钮，页面不替他们选');

// ⑤ build after 0 sums and after 8 sums: the same people are born
function reopen(hash){ global.location = { hash }; let thrown = null; try { eval(inline); } catch (e) { thrown = e.message; } return thrown; }
const bornOf = f => JSON.stringify(f.persons.filter(p => p.kind === 'born').map(p => p.p));
let t0 = reopen('#sums=0&built'); handlers.gen(); const z = now();
let t8 = reopen('#sums=8&built'); handlers.gen(); const e8 = now();
const sp = f => Math.max(...spread(f));
check(!t0 && !t8 && sp(z) > 40 * sp(e8) && bornOf(z) === bornOf(e8) && bornOf(z) === bornOf(g), '⑤算 0 遍和算 8 遍建城（偏差 ' + sp(z).toFixed(1) + ' 对 ' + sp(e8).toFixed(2) + ' 像素）：生出来的一模一样');

let thrown = reopen('#sums=3&built&gen'); const h = frame();
check(!thrown && h.persons.filter(p => p.kind === 'born').length === 10 && h.genOff, '⑨带 #sums=3&built&gen 打开：第一帧不报错，已有第一代' + (thrown ? '（' + thrown + '）' : ''));

console.log(fail ? fail + ' 条没过' : '全过');
process.exit(fail ? 1 : 0);
