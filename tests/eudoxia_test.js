// 埃乌多西亚。2026-12-08，用 canvas-spy 从画出来的东西里读：城里的街、地毯上的线、牵过去的线、紫色那片、两张标签。
// 先列看的人应该看见什么，再测机关：
// ① 开头：城里弯弯曲曲的街伸出画面上下沿，有棚屋、人群；地毯是直线和螺旋；没有牵线、没有标签；说两样毫不相像
// ② 地毯左右对称：每条线、每个螺旋都有镜像，颜色一样
// ③ 认真看：城里每一处都牵出一根线，落在地毯上对应那一处；城里各处的上下左右顺序跟地毯一致；人群变淡
// ④ 迷路了：你站在城里出发那一处；地毯上目的地是一片紫，被一条彩线环着，那条线的颜色说明里说得出；
//    地毯上这条路的线加粗、别的变淡；城里同一条路亮起来，从你脚下一直通到目的地
// ⑤ 再迷两次路：三次的环线颜色是深红、深蓝、紫红各一次
// ⑥ 问先知：地毯头上挂「上帝赐予的形状」，城头上挂「近似的影像」；说明是先知的话
// ⑦ 再问一次：标签对调，城头上是「宇宙真正的地图」；除了标签和走动的人群，画上一笔都没变
// ⑧ 正常动效时人群在走；减少动效时不动
// 跑法：node tests/eudoxia_test.js        减少动效：REDUCE=1 node tests/eudoxia_test.js
// 变异：node tests/canvas-spy-mutate.js --env REDUCE=1 -- node tests/eudoxia_test.js
const path = require('path');
const { loadPage, where } = require('./canvas-spy');

const REDUCE = process.env.REDUCE === '1';
const W = 1600, H = 1000;

const page = loadPage(path.join(__dirname, '..', 'cities', 'eudoxia.html'), {
  reducedMotion: REDUCE,
  viewport: { width: W, height: H },
  expose: { 'st = SC.stage(cv, W, H, draw);': '{ redraw: () => st.redraw() }' },
  mutations: [
    ["const JIT = NODES.map(() => [(r() - .5) * .06, (r() - .5) * .05]);", "const JIT = NODES.map(() => [(r() - .5) * .5, (r() - .5) * .5]);"],   // 0 城里挪得太远，顺序乱了
    ["NODES.forEach((_, i) => { const p = cityPt(i), q = carpetPt(i);", "NODES.forEach((_, i) => { const p = cityPt(i), q = carpetPt((i + 1) % NODES.length);"],   // 1 牵线牵错了地方
    ["ctx.save(); ctx.globalAlpha = looked ? .3 : .9; ctx.fillStyle = CROWD;", "ctx.save(); ctx.globalAlpha = .9; ctx.fillStyle = CROWD;"],   // 2 认真看以后人群不变淡
    ["const d = carpetPt(TRIPS[trip][1]), k = lastEdge()[2];", "const d = carpetPt(TRIPS[trip][0]), k = lastEdge()[2];"],   // 3 紫色那片画在出发的地方
    ["const d = carpetPt(TRIPS[trip][1]), k = lastEdge()[2];", "const d = carpetPt(TRIPS[trip][1]), k = 'crimson';"],   // 4 环线颜色跟走来的那条线对不上
    ["[...onPath].forEach(e => poly(STREETS[e]));", "[...onPath].slice(1).forEach(e => poly(STREETS[e]));"],   // 5 城里那条路断了一截
    ["2: { carpet: '近似的影像', city: '宇宙真正的地图' }", "2: { carpet: '上帝赐予的形状', city: '近似的影像' }"],   // 6 再问一次标签不对调
    ["function askOracle(){ oracle = oracle === 1 ? 2 : 1; lastCap = 'oracle' + oracle; }", "function askOracle(){ oracle = oracle === 1 ? 2 : 1; lastCap = 'oracle' + oracle; if (oracle === 2) looked = false; }"],   // 7 对调时画面也跟着变
    ["const move = (st && st.reduce) ? 0 : t;", "const move = performance.now() / 1000;"],   // 8 减少动效时人群还在走（绕过舞台的钟）
    ["const move = (st && st.reduce) ? 0 : t;", "const move = 0;"],   // 9 正常动效时人群不动
    ["const px = x + dir * rr * Math.cos(a)", "const px = x + rr * Math.cos(a)"],   // 10 螺旋不镜像，地毯不对称
    ["const OFFTOP = crooked(cityPt(0), [cityPt(0)[0] - 30, -20], 401)", "const OFFTOP = crooked(cityPt(0), [cityPt(0)[0] - 30, 30], 401)"],   // 11 城不往上长出画面
    ["ctx.globalAlpha = onPath.size && !onPath.has(e) ? .35 : 1;", "ctx.globalAlpha = 1;"],   // 12 迷路时地毯上别的线不变淡
    ["const TRIPS = [[8, 5], [2, 10], [3, 0]];", "const TRIPS = [[8, 5], [2, 10], [8, 0]];"],   // 13 三次迷路的环线只剩两种颜色
  ],
});

let fail = 0; const check = (ok, msg) => { console.log((ok ? '✓ ' : '✗ ') + msg); if (!ok) fail++; };
const P = page.window.__eudoxia;
const K = P.colours;
const LINES = Object.values(P.LINE);
const near = (a, b, d = 1.5) => Math.abs(a - b) <= d;

const look = () => page.capture(() => page.exposed.redraw());
const caption = () => page.text('caption'), moral = () => page.text('moral');
const inCarpet = o => o.box && o.box.cx > P.CARPET.x - P.BAND - 2 && o.box.cx < P.CARPET.x + P.CARPET.w + P.BAND + 2 && o.box.cy > P.CARPET.y - P.BAND - 2 && o.box.cy < P.CARPET.y + P.CARPET.h + P.BAND + 2;
const inCity = o => o.box && o.box.cx < P.CITY.x + P.CITY.w + 60;
const carpetLines = ops => where(ops, { op: 'stroke', style: LINES }).filter(o => inCarpet(o) && o.points.length === 2);
const crowd = ops => where(ops, { op: 'fill', style: P.CROWD });
const threads = ops => where(ops, { op: 'stroke', style: K.lamp, dashed: true }).filter(o => o.lineWidth < 2);
const cityWay = ops => where(ops, { op: 'stroke', style: K.lamp, dashed: true }).filter(o => o.lineWidth >= 4);
const labelTexts = ops => where(ops, { op: 'fillText' }).filter(o => /上帝|近似|真正的地图/.test(o.text));
const axis = P.CARPET.x + P.CARPET.w / 2;

// ① 开头
page.run(100);
let ops = look();
const streets = where(ops, { op: 'stroke', style: P.STREET });
check(streets.length >= P.EDGES.length, '① 城里的街 ' + streets.length + ' 条');
check(streets.some(o => o.points.some(p => p.y < 0)) && streets.some(o => o.points.some(p => p.y > H)), '① 街伸出画面的上沿和下沿');
check(where(ops, { op: 'fillRect', style: P.SHACK }).length >= 20, '① 棚屋 ' + where(ops, { op: 'fillRect', style: P.SHACK }).length + ' 间');
check(crowd(ops).length >= 60 && crowd(ops).every(o => o.alpha > .8), '① 人群 ' + crowd(ops).length + ' 个，亮的');
check(carpetLines(ops).length === P.EDGES.length, '① 地毯上的直线 ' + carpetLines(ops).length + ' 条');
check(threads(ops).length === 0 && labelTexts(ops).length === 0, '① 没有牵线、没有标签');
check(/毫不相像/.test(caption()) && /毫不相像/.test(moral()), '① 说明：「' + caption().slice(-12) + '」');

// ② 地毯左右对称
const key = (o, mirror) => o.style + ':' + o.points.map(p => [mirror ? 2 * axis - p.x : p.x, p.y].map(v => Math.round(v / 2))).sort((a, b) => a[0] - b[0] || a[1] - b[1]).join(';');
const lineKeys = new Set(carpetLines(ops).map(o => key(o)));
check(carpetLines(ops).every(o => lineKeys.has(key(o, true))), '② 每条线都有颜色一样的镜像');
const spirals = where(ops, { op: 'stroke', style: P.SPIRAL }).filter(inCarpet);
const spiralKeys = new Set(spirals.map(o => key(o)));
check(spirals.length >= P.NODES.length + 4 && spirals.every(o => spiralKeys.has(key(o, true))), '② 螺旋 ' + spirals.length + ' 个，都有镜像（转向也镜过来）');

// ③ 认真看
page.click('look'); ops = look();
const th = threads(ops);
check(th.length === P.NODES.length, '③ 牵线 ' + th.length + ' 根');
const ends = th.map(o => { const [a, b] = o.points; return a.x < b.x ? [a, b] : [b, a]; });
check(ends.every(([c, k], i) => near(k.x, P.carpetPt(i)[0]) && near(k.y, P.carpetPt(i)[1]) && near(c.x, P.cityPt(i)[0]) && near(c.y, P.cityPt(i)[1])), '③ 每根线从城里那一处落到地毯上同一处');
let orderOK = true;
for (let i = 0; i < ends.length; i++) for (let j = 0; j < ends.length; j++){
  const [ci, ki] = ends[i], [cj, kj] = ends[j];
  if (Math.abs(ki.x - kj.x) > 1 && Math.sign(ki.x - kj.x) !== Math.sign(ci.x - cj.x)) orderOK = false;
  if (Math.abs(ki.y - kj.y) > 1 && Math.sign(ki.y - kj.y) !== Math.sign(ci.y - cj.y)) orderOK = false;
}
check(orderOK, '③ 城里各处的左右、上下顺序跟地毯一样');
check(crowd(ops).every(o => o.alpha < .4), '③ 人群变淡');
check(/比例/.test(caption()) && /人群/.test(caption()), '③ 说明：「' + caption().slice(0, 16) + '…」');

// ④ 迷路了
const NAME = { [P.LINE.crimson]: '深红色', [P.LINE.indigo]: '深蓝色', [P.LINE.purplered]: '紫红色' };
const rings = [];
function lost(n){
  page.click('lost'); ops = look();
  const [a, b] = P.TRIPS[P.trip], route = P.route(a, b);
  const patch = where(ops, { op: 'fill', style: P.PATCH });
  check(patch.length === 1 && near(patch[0].box.cx, P.carpetPt(b)[0], 2) && near(patch[0].box.cy, P.carpetPt(b)[1], 2), '④' + n + ' 紫色那片在地毯上目的地那一处');
  const ring = where(ops, { op: 'stroke', style: LINES }).filter(o => o.box && near(o.box.cx, P.carpetPt(b)[0], 2) && near(o.box.cy, P.carpetPt(b)[1], 2) && o.box.w > 60);
  const last = P.EDGES[route[route.length - 1]];
  check(ring.length === 1 && ring[0].style.toLowerCase() === P.LINE[last[2]].toLowerCase(), '④' + n + ' 环着它的线跟走来的那条线一个颜色：' + (ring[0] && NAME[ring[0].style]));
  rings.push(ring[0] && ring[0].style);
  check(caption().includes(NAME[P.LINE[last[2]]]) && /紫/.test(caption()), '④' + n + ' 说明里说得出那条线的颜色');
  const bold = carpetLines(ops).filter(o => o.lineWidth > 6), faint = carpetLines(ops).filter(o => o.alpha < .5);
  check(bold.length === route.length && faint.length === P.EDGES.length - route.length, '④' + n + ' 地毯上这条路 ' + bold.length + ' 段加粗，别的 ' + faint.length + ' 段变淡');
  const way = cityWay(ops);
  // walk the lit streets from where you stand: they must chain all the way to where you are going
  let at = P.cityPt(a), left = way.map(o => o.points), steps = 0;
  while (left.length){
    const k = left.findIndex(ps => near(ps[0].x, at[0]) && near(ps[0].y, at[1]) || near(ps[ps.length - 1].x, at[0]) && near(ps[ps.length - 1].y, at[1]));
    if (k < 0) break;
    const ps = left.splice(k, 1)[0], end = near(ps[0].x, at[0]) && near(ps[0].y, at[1]) ? ps[ps.length - 1] : ps[0];
    at = [end.x, end.y]; steps++;
  }
  check(way.length === route.length && steps === route.length && near(at[0], P.cityPt(b)[0]) && near(at[1], P.cityPt(b)[1]), '④' + n + ' 城里亮起的路从你脚下连到目的地（' + steps + '/' + route.length + ' 段）');
  const you = where(ops, { op: 'stroke', style: K.ink }).filter(o => o.box && near(o.box.cx, P.cityPt(a)[0], 14) && o.box.cy < P.cityPt(a)[1] && o.box.cy > P.cityPt(a)[1] - 80);
  check(you.length > 0, '④' + n + ' 你站在出发那一处');
}
lost(1);
check(/居民/.test(moral()) && /命运/.test(moral()), '④ moral：「' + moral().slice(0, 14) + '…」');

// ⑤ 再迷两次
lost(2); lost(3);
check(new Set(rings.map(s => (s || '').toLowerCase())).size === 3, '⑤ 三次的环线：' + rings.map(s => NAME[s]).join('、'));

// ⑥ 问先知
const settle = () => { if (!REDUCE) page.run(0); };
page.click('oracle'); ops = look();
const tagAt = (ops, re) => labelTexts(ops).filter(o => re.test(o.text))[0];
let god = tagAt(ops, /上帝/), copy = tagAt(ops, /近似/);
check(god && near(god.box.cx, axis, 40) && god.box.cy < P.CARPET.y - P.BAND, '⑥ 地毯头上：「上帝赐予的形状」');
check(copy && copy.box.cx < P.CITY.x + P.CITY.w, '⑥ 城头上：「近似的影像」');
check(/先知/.test(caption()) && /星空/.test(caption()), '⑥ 说明是先知的话');
check(/没说是哪一个/.test(moral()), '⑥ moral：「' + moral().slice(0, 20) + '…」');
const still = ops => ops.filter(o => o.op !== 'fillText' && o.op !== 'strokeRect' && !(o.op === 'fillRect' && o.alpha < .95 && o.alpha > .8) && !where([o], { style: P.CROWD }).length)
  .map(o => [o.op, o.style, o.alpha, o.lineWidth, o.lineDash.join(','), o.points.map(p => p.x.toFixed(1) + ',' + p.y.toFixed(1)).join(' ')].join('|')).join('\n');
const before = still(ops);

// ⑦ 再问一次
page.click('oracle'); ops = look();
const truth = tagAt(ops, /真正的地图/); copy = tagAt(ops, /近似/);
check(truth && truth.box.cx < P.CITY.x + P.CITY.w, '⑦ 城头上换成「宇宙真正的地图」');
check(copy && near(copy.box.cx, axis, 40), '⑦ 地毯头上换成「近似的影像」');
check(!tagAt(ops, /上帝/), '⑦ 「上帝赐予的形状」不见了');
check(/相反/.test(caption()) && /污斑/.test(caption()), '⑦ 说明：「' + caption().slice(0, 18) + '…」');
check(before.length > 1000 && still(ops) === before, '⑦ 除了标签和走动的人，画上一笔都没变');
page.click('oracle');
check(P.oracle === 1 && tagAt(look(), /上帝/), '⑦ 第三次又换回来');

// ⑧ 人群
const crowdAt = () => crowd(look()).map(o => o.box.cx.toFixed(2)).join(',');
const k0 = crowdAt(); page.run(800); const k1 = crowdAt();
if (REDUCE) check(k0.length > 0 && k0 === k1, '⑧ 减少动效：人群不动');
else check(k0.length > 0 && k0 !== k1, '⑧ 正常动效：人群在走');

console.log(fail ? fail + ' 条没过' : '全过');
process.exit(fail ? 1 : 0);
