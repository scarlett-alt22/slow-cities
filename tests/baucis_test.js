// 宝琪。2026-12-01，用 canvas-spy 从画出来的东西里读：支架、影子、望远镜里的东西。
// 先列看的人应该看见什么，再测机关：
// ① 头六天：林子一天换一片，没有支架、没有影子，「看见的城 0」
// ② 第七天：三根黄支架从地上一直穿出画面顶上；晴天两丛矮树上有带孔的多角形影子；阴天影子没了、支架还在；计数「已经到了」
// ③ 点支架、点影子各有一句话
// ④ 登上云梯：城在云上，支架只画到云顶为止；六个居民，望远镜都朝下
// ⑤ 点一个居民：只出一个镜头，镜头里只有那样东西（树叶／石子／蚂蚁），没有支架、没有影子；两人各看一样，再点不重数；「望远镜里的宝琪 0」
// ⑥ 三种假设：按哪一个画面都一笔不变，只换下面那句话
// ⑦ 回到林子里还是第七天；再走一遍回到第一天
// ⑧ 减少动效时镜头里的蚂蚁不动；正常时在爬
// 跑法：node tests/baucis_test.js        减少动效：REDUCE=1 node tests/baucis_test.js
// 变异：node tests/canvas-spy-mutate.js -- node tests/baucis_test.js
const path = require('path');
const { loadPage, where } = require('./canvas-spy');

const REDUCE = process.env.REDUCE === '1';
const W = 1600, H = 1000;

const page = loadPage(path.join(__dirname, '..', 'cities', 'baucis.html'), {
  reducedMotion: REDUCE,
  viewport: { width: W, height: H },
  expose: { 'const st = SC.stage(canvas, W, H, draw);': '{ redraw: () => st.redraw() }' },
  mutations: [
    ["const stiltsHere = () => day === 7;", "const stiltsHere = () => day >= 1;"],                                   // 0 第一天就看得见支架
    ["const shadowsHere = () => day === 7 && sunny;", "const shadowsHere = () => day === 7;"],                       // 1 阴天也有影子
    ["const shadowsHere = () => day === 7 && sunny;", "const shadowsHere = () => sunny;"],                           // 2 头六天也有影子
    ["ctx.moveTo(x, GROUND + 4); ctx.lineTo(x, -10);", "ctx.moveTo(x, GROUND + 4); ctx.lineTo(x, 300);"],            // 3 支架没穿进云
    ["for (let h = 0; h < 4; h++){", "for (let h = 0; h < 0; h++){"],                                                // 4 影子没有孔
    ["thing(ctx, p.thing, cx, cy, p.seed, t);", "thing(ctx, p.thing, cx, cy, p.seed, t); ctx.strokeStyle = C.lamp; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R); ctx.stroke();"], // 5 镜头里看得见支架
    ["ctx.lineTo(x, CLOUDTOP + 20); ctx.stroke(); }", "ctx.lineTo(x, H); ctx.stroke(); }"],                          // 6 城里的支架一直画到底（云下面也看得见）
    ["ctx.lineTo(p.x + 70, DECK - 6); ctx.stroke();\n    }", "ctx.lineTo(p.x + 70, DECK - 6 - (hyp === 'hate' ? 90 : 0)); ctx.stroke();\n    }"], // 7 信「憎恨」时望远镜转开
    ["if (!seen.has(id)) seen.set(id, p.thing);", "seen.set(id + seen.size, p.thing);"],                              // 8 同一个人再点重数
    ["const ax = x + Math.sin(posT(t) * .6 + seed) * 40", "const ax = x + Math.sin(performance.now() / 1000 * .6 + seed) * 40"], // 9 蚂蚁绕过舞台的钟自己取时间，减少动效时还在爬（原来那条改 posT 的是等价变异：减少动效下舞台传进来的 t 恒为 0）
    ["scene = 'forest'; caption('回到林子里。", "scene = 'forest'; day = 1; caption('回到林子里。"],                 // 10 回林子就退回第一天
    ["const r = SC.rng(100 + day), out = [];", "const r = SC.rng(100), out = [];"],                                   // 11 林子每天一样
    ["if (last){ const p = PEOPLE.find(q => q.id === last); lens(ctx, p, t); }", "for (const id of seen.keys()){ const p = PEOPLE.find(q => q.id === id); if (p) lens(ctx, p, t); }"], // 12 看过的镜头全摆出来
  ],
});

let fail = 0; const check = (ok, msg) => { console.log((ok ? '✓ ' : '✗ ') + msg); if (!ok) fail++; };
const V = page.cssVars, LAMP = V['--lamp'], INK = V['--ink'], SKY = V['--sky'];

function look(){
  const ops = page.capture(() => page.exposed.redraw());
  return {
    ops,
    stilts: where(ops, { op: 'stroke', style: LAMP, test: o => o.lineWidth === 7 }).map(o => o.box),
    shadows: where(ops, { op: 'fill', style: SKY, test: o => Math.abs(o.alpha - .75) < 1e-9 }),
    trunks: where(ops, { op: 'stroke', test: o => o.lineWidth === 10 }).map(o => Math.round(o.box.cx)).join(),
    lenses: where(ops, { op: 'stroke', style: LAMP, test: o => o.lineWidth === 5 }).map(o => o.box),
  };
}
const meter = () => page.text('meter');
const cap = () => page.text('caption');

// ① 头六天
page.run(100);
let v = look(), ok1 = true, msg1 = '';
const trunkDays = [v.trunks];
for (let d = 1; d <= 6; d++){
  if (d > 1){ page.click('go'); v = look(); trunkDays.push(v.trunks); }
  if (v.stilts.length || v.shadows.length || !new RegExp('第 ' + d + ' 天.*支架 0 根.*影子 0 片.*看见的城 0').test(meter())){ ok1 = false; msg1 += d + ':' + meter() + ' '; }
}
check(ok1, '① 头六天：没有支架、没有影子，看见的城 0' + (msg1 ? '：' + msg1 : ''));
check(new Set(trunkDays).size === 6, '① 林子一天换一片（6 天里不同的树排布 ' + new Set(trunkDays).size + ' 种）');
check(page.el('go').textContent === '再走一天', '① 按钮是「再走一天」');

// ② 第七天
page.click('go'); v = look();
check(v.stilts.length === 3 && v.stilts.every(b => b.y <= 0 && b.y + b.h >= 840), '② 第七天：三根支架从地上一直穿出画面顶上（' + v.stilts.map(b => Math.round(b.y) + '→' + Math.round(b.y + b.h)).join(' ') + '）');
check(v.shadows.length === 2 && v.shadows.every(o => o.box.cy > 700 && o.points.length > 7), '② 晴天两片影子落在矮树上，影子有孔（点数 ' + v.shadows.map(o => o.points.length).join('/') + '）');
check(/已经到了/.test(cap()) && /第 7 天.*支架 3 根.*影子 2 片.*看见的城 0/.test(meter()) && page.el('go').textContent === '登上云梯', '② ' + cap() + ' ' + meter());
page.click('weather'); v = look();
check(v.shadows.length === 0 && v.stilts.length === 3 && /影子 0 片/.test(meter()), '② 阴天：影子没了，支架还在');
page.click('weather'); v = look();
check(v.shadows.length === 2, '② 换回晴天，影子回来');

// ③ 点支架、点影子
page.click('c', 380, 500);
check(/黄脚绿鸠/.test(cap()), '③ 点支架：' + cap());
page.click('c', 640, 770);
check(/有孔、多角/.test(cap()), '③ 点影子：' + cap());

// ④ 登上云梯
page.click('go'); v = look();
check(v.stilts.length === 3 && v.stilts.every(b => b.y + b.h <= 600), '④ 城里的支架只画到云顶（最低 ' + Math.max(...v.stilts.map(b => b.y + b.h)) + '）');
check(page.$$('#look button').length === 6 && /居民 6 · 下到地面的 0/.test(meter()) && v.lenses.length === 0, '④ 六个居民，还没有镜头：' + meter());
const scopes = where(v.ops, { op: 'stroke', test: o => o.lineWidth === 6 });
check(scopes.length === 6 && scopes.every(o => o.points[1].y > o.points[0].y), '④ 六架望远镜都朝下');
const city0 = JSON.stringify(v.ops.map(o => [o.op, o.style, Math.round(o.box ? o.box.cx : 0), Math.round(o.box ? o.box.cy : 0)]));

// ⑥ 三种假设（先测：这时候还没点镜头）
let same = true, morals = new Set();
for (const k of ['hate', 'awe', 'love']){
  page.click('hyp-' + k); v = look();
  const now = JSON.stringify(v.ops.map(o => [o.op, o.style, Math.round(o.box ? o.box.cx : 0), Math.round(o.box ? o.box.cy : 0)]));
  if (now !== city0) same = false;
  morals.add(page.text('moral'));
}
check(same, '⑥ 三种假设各按一次，画面一笔不变');
check(morals.size === 3 && [...morals].every(m => /往下看/.test(m)), '⑥ 下面那句话换了三次，都落在「往下看」');

// ⑤ 镜头
let lensOk = true, lensMsg = '';
for (let i = 0; i < 6; i++){
  page.click('look-p' + i); v = look();
  const L = v.lenses;
  if (L.length !== 1){ lensOk = false; lensMsg += 'p' + i + ' 镜头 ' + L.length + ' 个；'; continue; }
  const inLens = b => b && b.cy > L[0].y && b.cy < L[0].y + L[0].h && Math.abs(b.cx - L[0].cx) < L[0].w / 2;
  if (v.stilts.some(inLens) || v.shadows.length){ lensOk = false; lensMsg += 'p' + i + ' 镜头里有支架或影子；'; }
  const want = ['树叶', '石子', '蚂蚁'][i % 3];
  if (!cap().includes(want)){ lensOk = false; lensMsg += 'p' + i + ' ' + cap(); }
}
check(lensOk, '⑤ 每次只一个镜头，镜头里只有那样东西，没有支架和影子' + (lensMsg ? '：' + lensMsg : ''));
page.click('look-p0');
check(/树叶 2 · 石子 2 · 蚂蚁 2 · 望远镜里的宝琪 0/.test(meter()), '⑤ 六个人看过、第一个再点一次：' + meter());

// ⑦ 回林子、再走一遍
page.click('go'); v = look();
check(/第 7 天/.test(meter()) && v.stilts.length === 3, '⑦ 回到林子里还是第七天：' + meter());
page.click('again'); v = look();
check(/第 1 天/.test(meter()) && v.stilts.length === 0, '⑦ 再走一遍：第一天，没有支架');

// ⑧ 蚂蚁
for (let d = 1; d < 7; d++) page.click('go');
page.click('go'); page.click('look-p2');
const antX = () => where(look().ops, { op: 'fill', style: INK, test: o => Math.abs(o.alpha - 1) < 1e-9 && o.box && o.box.cy > 800 }).map(o => Math.round(o.box.cx)).join();
const a0 = antX(); page.run(2000); const a1 = antX();
if (REDUCE) check(a0 && a0 === a1, '⑧ 减少动效：蚂蚁不动（' + a0 + '）');
else check(a0 && a0 !== a1, '⑧ 正常动效：蚂蚁在爬（' + a0 + ' → ' + a1 + '）');

console.log(fail ? fail + ' 条没过' : '全过');
process.exit(fail ? 1 : 0);
