// 伊萨乌拉。2026-12-04，用 canvas-spy 从画出来的东西里读：地面的绿边、井里的水、岩层下面有没有画湖、居民的目光。
// 先列看的人应该看见什么，再测机关：
// ① 开头：地面上有两段绿，没有一滴水，岩层下面什么都没画
// ② 把地面每一格都挖一遍：绿边底下的井出水，绿边外面的井干；判绿只看画出来的绿，不看页面里的湖
// ③ 挖遍以后岩层下面也只有岩、岩纹、井筒和井里那一线水：湖从来没画出来
// ④ 干井挖得比湿井深，还是干的
// ⑤ 井口立起来的东西照书里的次序：水桶、辘轳、水车的绞盘……风向标
// ⑥ 第一口干井以后 moral 说绿边；十样都见过以后才说象征
// ⑦ 居民：低头的目光停在地面上，抬头的目光落在地面以上；点人听他说神在哪
// ⑧ 同一格再点：不挖第二口
// ⑨ 从头再来：井全没了，moral 回到开头
// ⑩ 「随便挖一口」按到挖满为止，再按就是「已经有一口井了」
// ⑪ 正常动效时水滴往上走；减少动效时画面不动
// 跑法：node tests/isaura_test.js        减少动效：REDUCE=1 node tests/isaura_test.js
// 变异：node tests/canvas-spy-mutate.js -- node tests/isaura_test.js
const path = require('path');
const { loadPage, where } = require('./canvas-spy');

const REDUCE = process.env.REDUCE === '1';
const W = 1600, H = 1000, G = 470;
const GREEN = '#56734a', WATER = '#86b6d2', ROCK = '#1b1d24', STRATA = '#262934', SHAFT = '#0c0d11';
const KINDS = ['水桶', '辘轳', '水车的绞盘', '压水泵', '风车', '钻机的塔架', '高脚水池', '高架渠的拱架', '水管', '风向标'];

const page = loadPage(path.join(__dirname, '..', 'cities', 'isaura.html'), {
  reducedMotion: REDUCE,
  viewport: { width: W, height: H },
  expose: { 'st = SC.stage(cv, W, H, draw);': '{ redraw: () => st.redraw() }' },
  mutations: [
    ["x >= a && x <= b", "x >= a - 80 && x <= b"],                                                                   // 0 绿边外面也出水
    ["ctx.fillStyle = GREEN; LAKE.forEach(([a, b]) => ctx.fillRect(a, G - 4, b - a, 18));",
     "ctx.fillStyle = GREEN; LAKE.forEach(([a, b]) => ctx.fillRect(a, G - 4, b - a, 18)); ctx.fillStyle = WATER; LAKE.forEach(([a, b]) => ctx.fillRect(a, LAKE_Y, b - a, 50));"], // 1 把湖画出来
    ["ctx.fillRect(a, G - 4, b - a, 18)", "ctx.fillRect(a + 80, G - 4, b - a, 18)"],                                 // 2 绿边跟湖岸错开
    ["wetCount % KINDS.length", "(wetCount * 3) % KINDS.length"],                                                    // 3 立起来的东西次序乱了
    ["if (w.wet && grow(w, t) >= 1)", "if (grow(w, t) >= 1)"],                                                       // 4 干井里也画水
    ["const DRY_Y = G + 470;", "const DRY_Y = G + 200;"],                                                            // 5 干井比湿井浅
    ["[p.x + 26, G]", "[p.x + 26, LAKE_Y]"],                                                                         // 6 低头的人看穿了岩层
    ["y0 - span * u - 4", "y1 + span * u - 4"],                                                                       // 7 水滴往下走
    ["((st && st.reduce) ? k / n : ((t * .45", "(false ? k / n : ((performance.now() / 2000"],                         // 8 减少动效时水滴还在动（绕过舞台的钟：减少动效下舞台传进来的 t 恒为 0，只去掉开关是等价变异）
    ["if (wells.some(w => w.x === sx)) { lastCap = 'again'; return null; }", ""],                                    // 9 同一格能挖两口
    ["function reset(){ wells = []; wetCount = 0; seenKinds = new Set();", "function reset(){ wells = []; wetCount = 0;"], // 10 从头再来不忘记见过的
    ["seenKinds.size >= KINDS.length", "seenKinds.size >= 3"],                                                       // 11 没见全就说象征
  ],
});

let fail = 0; const check = (ok, msg) => { console.log((ok ? '✓ ' : '✗ ') + msg); if (!ok) fail++; };
const V = page.cssVars, LAMP = V['--lamp'], CHALK = V['--chalk'], RULE = V['--rule'];
const I = page.window.__isaura;
const cv = page.document.getElementById('c');
const R = cv.getBoundingClientRect(), sx = R.width / W, sy = R.height / H;

const look = () => page.capture(() => page.exposed.redraw());
const settle = () => page.run(2200, 200);
const greens = ops => where(ops, { op: 'fillRect', style: GREEN, test: o => o.box && Math.abs(o.box.y - (G - 4)) < 3 }).map(o => [o.box.x, o.box.x + o.box.w]);
const onGreen = (gs, x) => gs.some(([a, b]) => x >= a && x <= b);
const shaftWater = (ops, x) => where(ops, { op: 'fillRect', style: WATER, test: o => o.box && o.box.w <= 10 && Math.abs(o.box.cx - x) < 6 && o.box.cy > G + 2 });
const shaftBox = (ops, x) => where(ops, { op: 'fillRect', style: SHAFT, test: o => o.box && Math.abs(o.box.cx - x) < 6 })[0];
const caption = () => page.text('caption'), moral = () => page.text('moral'), meter = () => page.text('meter');
const clickAt = (x, y) => page.click('c', x * sx, y * sy);

// ① 开头
page.run(100);
let ops = look();
const GS = greens(ops);
check(GS.length === 2, '① 地面上有两段绿：' + JSON.stringify(GS.map(g => g.map(Math.round))));
check(where(ops, { style: WATER }).length === 0, '① 一滴水都没有');
check(/点地面/.test(caption()), '① 说明：「' + caption() + '」');

// 岩层下面只许出现这些东西
const BELOW_OK = new Set([ROCK, STRATA, SHAFT, RULE]);
function belowBad(ops){
  return where(ops, { test: o => o.box && o.box.y > G + 20 && !(BELOW_OK.has(o.style) || (o.style === WATER && o.box.w <= 10)) })
    .map(o => o.op + ':' + o.style + '@' + Math.round(o.box.x) + ',' + Math.round(o.box.y) + ' w' + Math.round(o.box.w));
}
check(belowBad(ops).length === 0, '① 岩层下面没画别的：' + belowBad(ops).slice(0, 3).join(' '));

// ② 每一格都挖一遍（从左到右）
const slots = []; for (let x = I.X0; x <= I.X1; x += I.SLOT) slots.push(x);
let wrong = [], caps = [], firstDryMoral = null, sawSymbolEarly = false;
slots.forEach(x => {
  clickAt(x, G + 150); settle();
  const c = caption();
  if (/立起了/.test(c)) caps.push(c.replace(/.*立起了|。$/g, ''));
  if (/象征/.test(moral()) && caps.length < KINDS.length) sawSymbolEarly = true;
  if (/干的/.test(c) && firstDryMoral == null) firstDryMoral = moral();
});
ops = look();
const GS2 = greens(ops);
slots.forEach(x => {
  const wet = shaftWater(ops, x).length > 0, green = onGreen(GS2, x);
  if (wet !== green) wrong.push(x + (wet ? '湿' : '干') + (green ? '在绿里' : '在绿外'));
});
const nWet = slots.filter(x => shaftWater(ops, x).length).length;
check(wrong.length === 0 && nWet > 0 && nWet < slots.length, '② ' + slots.length + ' 口井，绿边底下出水、外面干（出水 ' + nWet + '）' + (wrong.length ? '：' + wrong.slice(0, 5).join(' ') : ''));
check(new RegExp('挖了 ' + slots.length + ' 口').test(meter()), '② 计数：' + meter());

// ③ 湖从来没画出来
check(belowBad(ops).length === 0, '③ 挖遍以后岩层下面也只有岩、井和井里的水：' + belowBad(ops).slice(0, 3).join(' '));
check(where(ops, { style: WATER, test: o => o.box && o.box.cy > G + 2 && o.box.w > 10 }).length === 0, '③ 地下没有一片比井宽的水');

// ④ 干井更深
const wetX = slots.find(x => shaftWater(ops, x).length), dryX = slots.find(x => !shaftWater(ops, x).length);
const bw = shaftBox(ops, wetX), bd = shaftBox(ops, dryX);
check(bw && bd && bd.box.y + bd.box.h > bw.box.y + bw.box.h + 40, '④ 干井挖到 ' + (bd && Math.round(bd.box.y + bd.box.h)) + '，比湿井 ' + (bw && Math.round(bw.box.y + bw.box.h)) + ' 还深');

// ⑤ 次序
const want = caps.map((_, k) => KINDS[k % KINDS.length]);
check(caps.length >= KINDS.length && caps.join() === want.join(), '⑤ 井口立起来的东西照书里的次序：' + caps.join('、'));

// ⑥ moral
check(firstDryMoral && /绿边/.test(firstDryMoral) && !/象征/.test(firstDryMoral), '⑥ 第一口干井以后：「' + firstDryMoral + '」');
check(!sawSymbolEarly && /象征/.test(moral()), '⑥ 十样都见过以后才说象征：「' + moral() + '」');

// ⑦ 目光
const gazes = where(ops, { op: 'stroke', test: o => o.lineWidth === 2 && (o.style === CHALK || o.style === LAMP) && o.points && o.points.length === 2 });
const down = gazes.filter(o => o.style === CHALK), up = gazes.filter(o => o.style === LAMP);
check(down.length === 3 && down.every(o => Math.abs(o.points[1].y - G) < 2), '⑦ 低头的三个人，目光停在地面上：' + down.map(o => Math.round(o.points[1].y)).join(','));
check(up.length === 3 && up.every(o => o.points[1].y < G - 40), '⑦ 抬头的三个人，目光落在地面以上：' + up.map(o => Math.round(o.points[1].y)).join(','));
clickAt(I.PEOPLE[0].x, G - 40);
check(/湖底/.test(caption()), '⑦ 点第一个人：「' + caption() + '」');
clickAt(I.PEOPLE[1].x, G - 40);
check(/升上来/.test(caption()) && !/湖底/.test(caption()), '⑦ 点第二个人：「' + caption() + '」');

// ⑧ 同一格再点
const m8 = meter();
clickAt(wetX, G + 150); settle();
check(/已经有一口井/.test(caption()) && meter() === m8 && I.wells.length === slots.length, '⑧ 同一格再点：「' + caption() + '」' + meter());

// ⑨ 从头再来
page.click('again'); settle(); ops = look();
check(I.wells.length === 0 && where(ops, { style: WATER }).length === 0 && meter() === '', '⑨ 从头再来：井全没了');
check(!/象征|绿边外面/.test(moral()), '⑨ moral 回到开头：「' + moral() + '」');

// ⑩ 随便挖一口
let pressed = 0;
while (I.wells.length < slots.length && pressed < 100){ page.click('dig'); pressed++; }
settle();
const n10 = I.wells.length;
page.click('dig');
check(n10 === slots.length && pressed === slots.length && /已经有一口井/.test(caption()), '⑩ 按 ' + pressed + ' 下挖满 ' + n10 + ' 口，再按：「' + caption() + '」');
ops = look();
const wrong10 = slots.filter(x => (shaftWater(ops, x).length > 0) !== onGreen(greens(ops), x));
check(wrong10.length === 0, '⑩ 按钮挖的也是绿边底下出水、外面干');

// ⑪ 水滴
const dropsOf = ops => where(ops, { op: 'fillRect', style: WATER, test: o => o.box && o.box.w === 6 && o.box.h === 8 && o.box.cy < G });
const d0 = dropsOf(look()).map(o => o.box.cy);
page.run(150);
const d1 = dropsOf(look()).map(o => o.box.cy);
if (REDUCE) check(d0.length > 0 && JSON.stringify(d0) === JSON.stringify(d1), '⑪ 减少动效：水滴不动（' + d0.length + ' 滴）');
else {
  // 一滴走到顶会跳回井口重来，那一下往下跳一大截不算「往下走」；往下挪了一点点才算
  const upN = d0.filter((y, k) => d1[k] < y).length, downN = d0.filter((y, k) => d1[k] > y && d1[k] - y < 30).length;
  check(d0.length > 0 && upN > d0.length * .8 && downN === 0, '⑪ 正常动效：水滴往上走（' + upN + '/' + d0.length + ' 往上，' + downN + ' 往下）');
}

console.log(fail ? fail + ' 条没过' : '全过');
process.exit(fail ? 1 : 0);
