// 无头跑 diomira.html：桩掉 DOM/canvas，白天、九月的黄昏、过一年再来，每一步录下一帧的全部绘图调用。
// 往页面里插记号：draw 开头 frame，sky(e)，dome，lamp(i, 颜色)，cry，person(角色, x, y, 抬头)。
// 看这一页的人应该看见（书里的东西写在这个文件里，不从页面读）：
// ① 每一帧都是六十个银顶、一只金鸡、一座水晶剧场
// ② 白天：一盏灯不亮，没有那一声「啊」；字里有「别的城市也见过」和金鸡
// ③ 一按黄昏，七盏灯在同一帧里全亮（天还没暗下来就全亮了，不是一盏接一盏），颜色七种；那一声「啊」也在
// ④ 停下抬头的那几个人，白天跟别人颜色一样、走得一样、不抬头；黄昏时他们站住抬头，别人照走，你不抬头
// ⑤ 黄昏的字里有羡慕和幸福
// ⑥ 过一年：回到白天、灯灭；再到黄昏，你也抬头，你去年站的地方站着一个新来的、不抬头的旅客
// ⑦ 按钮：没到黄昏不能过一年；黄昏时不能再按黄昏
// ⑧ 动效：天是慢慢暗的（半路那一帧颜色在两头之间）；减少动效时一按就全暗
// ⑨ 带 #y=1&dusk 打开（截图就是这么开的）：第一帧不报错，一打开就是第二年的黄昏
// 变异（自检用）：MUT=1..10 各弄坏一处，两种模式合起来必须都以非 0 退出（MUT=8 只在 REDUCE=1 下抓；MUT=2 只在动效模式下抓，减少动效时没有时间可走，一盏接一盏无从发生）。
const fs = require('fs');
const html = fs.readFileSync(process.argv[2], 'utf8'), shared = fs.readFileSync(process.argv[3], 'utf8');
let inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n');
const MUT = process.env.MUT || '', REDUCE = !!process.env.REDUCE;
function swap(a, b){ if (inline.split(a).length !== 2) throw new Error('anchor not unique: ' + a); inline = inline.replace(a, () => b); }
if (MUT === '1') swap("for (let i = 0; i < 60; i++)", "for (let i = 0; i < 59; i++)");
if (MUT === '2') swap("if (dusk){ LAMPS.forEach((c, i) => lamp(ctx, i, c)); cry(ctx); }", "if (dusk){ LAMPS.forEach((c, i) => { if (REDUCED || t - duskT0 > i * .3) lamp(ctx, i, c); }); cry(ctx); }");
if (MUT === '3') swap("const stops = dusk && w.believes,", "const stops = false,");
if (MUT === '4') swap("const stops = dusk && w.believes,", "const stops = dusk,");
if (MUT === '5') swap("if (year === 0) person(ctx, 'you', YOU_X, 830, false);", "if (year === 0) person(ctx, 'you', YOU_X, 830, dusk);");
if (MUT === '6') swap("else { person(ctx, 'new', YOU_X, 830, false); person(ctx, 'you', YOU_LATER, 830, dusk); }", "else { person(ctx, 'you', YOU_LATER, 830, dusk); }");
if (MUT === '7') swap("const color = role === 'you' ? YOU : role === 'new' ? NEW : FOLK;", "const color = role === 'you' ? YOU : role === 'new' ? NEW : role === 'believer' ? '#f5d9a0' : FOLK;");
if (MUT === '8') swap("(REDUCED ? 1 : clamp((t - duskT0) / 2.5))", "clamp((t - duskT0) / 2.5)");
if (MUT === '10') swap("(REDUCED ? 1 : clamp((t - duskT0) / 2.5))", "(st.reduce ? 1 : clamp((t - duskT0) / 2.5))");
if (MUT === '9') swap("LAMPS.forEach((c, i) => lamp(ctx, i, c)); cry(ctx);", "LAMPS.forEach((c, i) => lamp(ctx, i, c));");
// MUT=7 needs the page to tell believers apart by role; the page passes 'walker' for everybody, so give the mutant that chance:
if (MUT === '7') swap("person(ctx, 'walker', x, w.y, stops);", "person(ctx, w.believes ? 'believer' : 'walker', x, w.y, stops);");
swap("  function draw(ctx, t){\n", "  function draw(ctx, t){\n    ctx.__mark('frame');\n");
swap("  function sky(ctx, e){", "  function sky(ctx, e){ ctx.__mark('sky', e);");
swap("  function dome(ctx, x, y, rad){\n", "  function dome(ctx, x, y, rad){\n    ctx.__mark('dome');\n");
swap("  function theater(ctx){", "  function theater(ctx){ ctx.__mark('theater');");
swap("  function cock(ctx, x, y){", "  function cock(ctx, x, y){ ctx.__mark('cock');");
swap("  function lamp(ctx, i, color){", "  function lamp(ctx, i, color){ ctx.__mark('lamp', i, color);");
swap("  function cry(ctx){\n", "  function cry(ctx){\n    ctx.__mark('cry');\n");
swap("  function person(ctx, role, x, y, look){\n", "  function person(ctx, role, x, y, look){\n    ctx.__mark('person', role, x, y, look);\n");

const LAMP_COLORS = 7, DOMES = 60, BELIEVERS = 4;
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
  const f = calls.slice(s), m = f.filter(c => c[0] === '__mark').map(c => c[1]);
  const persons = [], lamps = [];
  f.forEach((c, i) => {
    if (c[0] !== '__mark') return;
    if (c[1][0] === 'person'){ const col = f.slice(i + 1).find(x => x[0] === '=strokeStyle'); persons.push({ role: c[1][1], x: c[1][2], y: c[1][3], look: c[1][4], color: col && col[1] }); }
    if (c[1][0] === 'lamp') lamps.push({ i: c[1][1], color: c[1][2] });
  });
  return { all: JSON.stringify(f), sky: m.find(x => x[0] === 'sky')[1], domes: m.filter(x => x[0] === 'dome').length,
    cock: m.filter(x => x[0] === 'cock').length, theater: m.filter(x => x[0] === 'theater').length,
    cry: m.some(x => x[0] === 'cry'), lamps, persons, caption: els.caption.textContent, moral: els.moral.textContent,
    duskOff: els.dusk.disabled, yearOff: els.year.disabled };
}
const press = id => { if (!els[id].disabled) handlers[id](); };
function later(dt){ NOW += dt; if (raf) raf(); return frame(); }   // in REDUCE mode there is no loop: the press itself redrew
const now = () => REDUCE ? frame() : later(0);
const walkers = f => f.persons.filter(p => p.role !== 'you' && p.role !== 'new');
const you = f => f.persons.find(p => p.role === 'you');

const day1 = now(), day2 = REDUCE ? frame() : later(1);
check(day1.domes === DOMES && day1.cock === 1 && day1.theater === 1, '①白天：六十个银顶、一只金鸡、一座水晶剧场');
check(day1.lamps.length === 0 && !day1.cry, '②白天一盏灯不亮，没有那一声「啊」');
check(/别的城市也见过/.test(day1.caption) && /金鸡/.test(day1.caption), '②字里有「别的城市也见过」和金鸡');
check(day1.yearOff === true && day1.duskOff === false, '⑦没到黄昏不能过一年');
const sameColor = new Set(walkers(day1).map(p => p.color)).size === 1 && walkers(day1).length === 12;
check(sameColor && walkers(day1).every(p => !p.look), '④白天街上十二个人颜色一样、没人抬头');
if (!REDUCE) check(walkers(day1).every((p, i) => p.x !== walkers(day2)[i].x), '④白天十二个人都在走');

press('dusk');
const d0 = REDUCE ? frame() : later(.01);
check(d0.lamps.length === LAMP_COLORS && new Set(d0.lamps.map(l => l.color)).size === LAMP_COLORS, '③一按黄昏，同一帧里七盏灯全亮、七种颜色');
if (!REDUCE) check(d0.sky < .05, '③那一帧天还几乎没暗：灯是同时亮的，不等天黑');
check(d0.cry, '③凉台上那一声「啊」');
check(d0.domes === DOMES && d0.cock === 1, '①黄昏也是六十个银顶、一只金鸡');
const d1 = REDUCE ? frame() : later(1.2), d2 = REDUCE ? frame() : later(1.5);
const stopped = walkers(d1).filter(p => p.look);
check(stopped.length === BELIEVERS, '④黄昏有 ' + BELIEVERS + ' 个人抬头（实际 ' + stopped.length + '）');
if (!REDUCE){
  const moved = walkers(d1).map((p, i) => p.x !== walkers(d2)[i].x);
  check(walkers(d1).every((p, i) => p.look ? !moved[i] : moved[i]), '④抬头的那几个站住了，别人照走');
}
check(!you(d1).look, '④第一年你不抬头');
check(/羡慕/.test(d1.caption) && /幸福/.test(d1.caption), '⑤黄昏的字里有羡慕和幸福');
check(d1.duskOff === true && d1.yearOff === false, '⑦黄昏时不能再按黄昏，可以过一年');
if (!REDUCE){ check(d0.sky < d1.sky && d1.sky < 1 && d2.sky === 1, '⑧天是慢慢暗下来的：' + [d0.sky, d1.sky, d2.sky].map(v => v.toFixed(2)).join(' → ')); }
else check(d0.sky === 1, '⑧减少动效：一按天就全暗');

press('year');
const y0 = now();
check(y0.lamps.length === 0 && !y0.cry && y0.sky === 0, '⑥过一年：回到白天，灯灭了');
press('dusk');
const y1 = REDUCE ? frame() : later(1.2);
const newcomer = y1.persons.find(p => p.role === 'new');
check(you(y1).look, '⑥第二年黄昏，你也抬头了');
check(!!newcomer && newcomer.x === you(day1).x && !newcomer.look, '⑥你去年站的地方站着一个新来的旅客，他不抬头');
check(y1.lamps.length === LAMP_COLORS && y1.domes === DOMES, '⑥第二年还是七盏灯、六十个顶');

// ⑨ open again with a hash: the stage draws its first frame before `st` exists, so nothing in draw may lean on st
global.location = { hash: '#y=1&dusk' }; let thrown = null;
try { eval(inline); } catch (e) { thrown = e.message; }
check(!thrown && /第 2 年 · 黄昏/.test(els.meter.textContent) && frame().lamps.length === LAMP_COLORS, '⑨带 #y=1&dusk 打开：第一帧不报错，是第二年的黄昏' + (thrown ? '（' + thrown + '）' : ''));

console.log(fail ? fail + ' 条没过' : '全过');
process.exit(fail ? 1 : 0);
