// 皮拉。2026-12-05，用 canvas-spy 从画出来的东西里读：名字写在哪、想出来的城去了哪、真城里有什么没什么。
// 先列看的人应该看见什么，再测机关：
// ① 开头：「皮拉」写在下面那块上；下面画的是想出来的城（海湾、井一样深的广场、井），没有真城的东西；上面一排是四个名字，照书里第一回的先后
// ② 点上面一个名字：只说没去过，什么都不变
// ③ 到皮拉去：真城出来——沙丘、笔直的长街、不高的房子、木料、抽水泵的叶轮、黄尘；下面那块里不画海
// ④ 「皮拉」只写一次，写在真城上面；上面那一排里没有「皮拉」
// ⑤ 想出来的城还在：缩进上面一排第五格，井还在，名字那里空着（只有一道虚线）
// ⑥ 四个名字换成书里第二回的先后
// ⑦ 到了就回不去：按钮灰了，再按也不变
// ⑧ 点第五格：叫不出她的名字；点真城：光、嗡嗡声、黄尘
// ⑨ moral 到达前后各一句
// ⑩ 正常动效时叶轮在转；减少动效时不动
// 跑法：node tests/pyrrha_test.js        减少动效：REDUCE=1 node tests/pyrrha_test.js
// 变异：node tests/canvas-spy-mutate.js -- node tests/pyrrha_test.js
const path = require('path');
const { loadPage, where } = require('./canvas-spy');

const REDUCE = process.env.REDUCE === '1';
const W = 1600, H = 1000;
const SEA = '#35607e', PIT = '#0c0d11', WELL = '#86b6d2';
const DUNE = '#8a7650', STREET = '#7d6e55', HOUSE = '#5c5f73', TIMBER = '#9a6a3a', VANE = '#d8c9a0', DUST = '#c8ad6a';
const BEFORE = ['埃乌伏拉西亚', '奥迪莱', '马尔加拉', '杰图利亚'];
const AFTER  = ['杰图利亚', '奥迪莱', '埃乌伏拉西亚', '马尔加拉'];

const page = loadPage(path.join(__dirname, '..', 'cities', 'pyrrha.html'), {
  reducedMotion: REDUCE,
  viewport: { width: W, height: H },
  expose: { 'st = SC.stage(cv, W, H, draw);': '{ redraw: () => st.redraw() }' },
  mutations: [
    ["for (let x = 0; x <= W; x += 40) ctx.lineTo(x, HY", "ctx.fillStyle = SEA; ctx.fillRect(0, HY - 70, W, 30); ctx.fillStyle = DUNE; for (let x = 0; x <= W; x += 40) ctx.lineTo(x, HY"], // 0 真城里看得见海
    ["    imagined(ctx);\n    ctx.restore();\n    label(ctx);", "    imagined(ctx); label(ctx);\n    ctx.restore();"],                // 1 名字跟着想出来的城走了
    ["ctx.beginPath(); ctx.moveTo(slotX(4) + 90, NAME_Y + 10);", "ctx.fillText('皮拉', slotX(4) + 145, NAME_Y); ctx.beginPath(); ctx.moveTo(slotX(4) + 90, NAME_Y + 10);"], // 2 第五格写上了名字
    ["const order = e >= .5 ? AFTER : BEFORE;", "const order = BEFORE;"],                                              // 3 先后没换
    ["    imagined(ctx);\n    ctx.restore();", "    if (e < 1) imagined(ctx);\n    ctx.restore();"],                         // 4 想出来的城到了就没了
    ["h: 38 + r() * 40", "h: 38 + r() * 140"],                                                                          // 5 有高房子
    ["ctx.moveTo(40, y); ctx.lineTo(W - 40, y);", "ctx.moveTo(40, y); ctx.quadraticCurveTo(W / 2, y - 60, W - 40, y);"],   // 6 街是弯的
    ["if (arrived) return;\n    arrived = true;", "if (arrived){ arrived = false; lastCap = 'start'; return; }\n    arrived = true;"],   // 7 再按就回去了
    ["document.getElementById('go').disabled = arrived;", ""],                                                         // 8 按钮不灰
    ["const a0 = (st && st.reduce) ? .2 : t * 1.3 + k;", "const a0 = performance.now() / 700 + k;"],                   // 9 减少动效时叶轮还在转（绕过舞台的钟）
    ["const a0 = (st && st.reduce) ? .2 : t * 1.3 + k;", "const a0 = .2 + k;"],                                         // 10 正常动效时叶轮不转
    ["if (e > 0){ ctx.save(); ctx.globalAlpha = e; real(ctx, t);", "{ ctx.save(); ctx.globalAlpha = Math.max(e, .3); real(ctx, t);"],  // 11 没到就看见了真城
    ["可我怎么也叫不出她的名字", "她叫皮拉"],                                                                               // 12 第五格说出了名字
  ],
});

let fail = 0; const check = (ok, msg) => { console.log((ok ? '✓ ' : '✗ ') + msg); if (!ok) fail++; };
const P = page.window.__pyrrha;
const cv = page.document.getElementById('c');
const R = cv.getBoundingClientRect(), sx = R.width / W, sy = R.height / H;
const BAND = P.BAND;

const look = () => page.capture(() => page.exposed.redraw());
const settle = () => page.run(2400, 200);
const caption = () => page.text('caption'), moral = () => page.text('moral');
const clickAt = (x, y) => page.click('c', x * sx, y * sy);
const visible = o => o.alpha > .05;
const inMain = o => o.box && o.box.cy > BAND + 4;
const inBand = o => o.box && o.box.cy < BAND;
const texts = (ops, re) => where(ops, { op: 'fillText', text: re }).filter(visible);
const bandNames = ops => where(ops, { op: 'fillText', test: o => inBand(o) && visible(o) }).sort((a, b) => a.box.cx - b.box.cx).map(o => o.text);
const realThings = ops => [DUNE, STREET, HOUSE, TIMBER, VANE, DUST].filter(c => where(ops, { style: c }).some(o => inMain(o) && visible(o)));
const slot5 = o => o.box && o.box.x >= P.slotX(4) - 2 && o.box.x + o.box.w <= P.slotX(4) + P.SLOT_W + 2 && o.box.y + o.box.h <= BAND;

// ① 开头
page.run(100);
let ops = look();
let names = texts(ops, /^皮拉$/);
check(names.length === 1 && inMain(names[0]), '① 「皮拉」写在下面那块上：' + names.map(o => Math.round(o.box.cx) + ',' + Math.round(o.box.cy)).join(' '));
check(['SEA', 'PIT', 'WELL'].every(k => where(ops, { style: { SEA, PIT, WELL }[k] }).some(o => inMain(o) && visible(o))), '① 下面画的是海湾、井一样深的广场和井');
check(realThings(ops).length === 0, '① 还没有真城的东西：' + realThings(ops).join(' '));
check(bandNames(ops).join() === BEFORE.join(), '① 上面一排照书里第一回的先后：' + bandNames(ops).join('、'));
check(/凭名字/.test(caption()), '① 说明：「' + caption() + '」');

// ② 点一个名字
clickAt(P.slotX(1) + 140, 120);
check(/奥迪莱.*没去过/.test(caption()) && !P.arrived, '② 点奥迪莱：「' + caption() + '」');
clickAt(P.slotX(4) + 140, 120);
check(/奥迪莱/.test(caption()), '② 第五格到之前是空的，点了不说话');
const m0 = moral();

// ③ 到皮拉去
page.click('go'); settle(); ops = look();
const got = realThings(ops);
check(got.length === 6, '③ 真城出来了：' + got.join(' '));
const seaMain = where(ops, { style: SEA }).filter(o => inMain(o) && visible(o));
check(seaMain.length === 0, '③ 下面那块里不画海（' + seaMain.length + ' 处）');
const streets = where(ops, { op: 'stroke', style: STREET }).filter(visible);
check(streets.length >= 3 && streets.every(o => o.points.length === 2 && Math.abs(o.points[0].y - o.points[1].y) < 1 && o.box.w > 1200), '③ 街又直又长：' + streets.map(o => o.points.length + '点 ' + Math.round(o.box.w)).join(' / '));
const houses = where(ops, { op: 'fillRect', style: HOUSE }).filter(visible);
const tallest = Math.max(...houses.map(o => o.box.h));
check(houses.length > 20 && tallest < 90, '③ 房子 ' + houses.length + ' 座，最高 ' + Math.round(tallest) + '：都不高');
// 隔着空聚在一起：同一条街上相邻两座之间，有窄的空，也有放木料、木工厂的宽空
const gaps = []; P.STREETS.forEach(y => {
  const row = houses.filter(o => Math.abs(o.box.y + o.box.h + 3 - y) < 2).sort((a, b) => a.box.x - b.box.x);
  for (let k = 1; k < row.length; k++) gaps.push(row[k].box.x - (row[k - 1].box.x + row[k - 1].box.w));
});
check(gaps.every(g => g > 4) && gaps.some(g => g < 20) && gaps.some(g => g > 100), '③ 房子之间都有空，有窄有宽：' + gaps.filter(g => g > 100).length + ' 个宽空 / ' + gaps.length);

// ④ 名字
names = texts(ops, /皮拉/);
check(names.length === 1 && inMain(names[0]), '④ 「皮拉」只写一次，写在真城上面：' + names.map(o => Math.round(o.box.cx) + ',' + Math.round(o.box.cy)).join(' '));

// ⑤ 想出来的城还在第五格
const in5 = c => where(ops, { style: c }).filter(o => slot5(o) && visible(o)).length;
check(in5(WELL) > 0 && in5(PIT) > 0 && in5(SEA) > 0, '⑤ 想出来的城缩进第五格，海湾、广场、井都在（井 ' + in5(WELL) + '）');
check(where(ops, { op: 'fillText' }).filter(o => slot5(o) && visible(o)).length === 0, '⑤ 第五格没有字');
check(where(ops, { op: 'stroke' }).some(o => slot5(o) && o.lineDash.length && Math.abs(o.box.cy - P.NAME_Y - 10) < 3), '⑤ 名字那里只有一道虚线');

// ⑥ 先后
check(bandNames(ops).join() === AFTER.join(), '⑥ 上面一排换成书里第二回的先后：' + bandNames(ops).join('、'));

// ⑦ 回不去
const goBtn = page.document.getElementById('go');
check(goBtn.disabled, '⑦ 按钮灰了');
goBtn.disabled = false; goBtn.click(); settle(); goBtn.disabled = true;     // 就算按得下去
ops = look();
check(P.arrived && realThings(ops).length === 6 && bandNames(ops).join() === AFTER.join(), '⑦ 再按一次也还在真皮拉');

// ⑧ 点
clickAt(P.slotX(4) + 140, 90);
check(/叫不出/.test(caption()) && !/皮拉/.test(caption()), '⑧ 点第五格：「' + caption() + '」');
clickAt(800, 700);
check(/嗡嗡/.test(caption()) && /黄尘/.test(caption()), '⑧ 点真城：「' + caption() + '」');
clickAt(P.slotX(0) + 140, 120);
check(/杰图利亚.*没去过/.test(caption()), '⑧ 到了以后第一格是杰图利亚：「' + caption() + '」');

// ⑨ moral
check(/凭名字/.test(m0) && /不可能有别的意思/.test(moral()) && m0 !== moral(), '⑨ moral 前「' + m0 + '」后「' + moral() + '」');

// ⑩ 叶轮
const vanes = ops => where(ops, { op: 'stroke', style: VANE }).filter(visible).map(o => o.points[1].x.toFixed(2) + ',' + o.points[1].y.toFixed(2)).join('|');
const v0 = vanes(look()); page.run(300); const v1 = vanes(look());
if (REDUCE) check(v0.length > 0 && v0 === v1, '⑩ 减少动效：叶轮不动');
else check(v0.length > 0 && v0 !== v1, '⑩ 正常动效：叶轮在转');

console.log(fail ? fail + ' 条没过' : '全过');
process.exit(fail ? 1 : 0);
