// 多罗泰亚。2026-12-10，用 canvas-spy 从画出来的东西里读：数出来的城、那天早上、后来的路。
// 先列看的人应该看见什么，再测机关：
// ① 数着说：四座铝塔、七道门七座吊桥、四条绿运河、九个区；三样书里点名的货物各占一区，另外六区写省略号；标签都在
// ② 婚嫁的账：每一代九个区都嫁出去、也都娶进来，没有嫁在本区的；同一代推几遍都一样；不同代不一样
// ③ 画出来的那一代：九条线，从哪个区出发、落到哪个区，跟账对得上；线的颜色是出发那区的货物
// ④ 往前推、往后推：说明里写几代以前／以后、三样货物各嫁去第几区；推过的代留一层淡线；回到现在跟一开始一样
// ⑤ 讲那天早上：平面图没了；三个士兵站在高台上，每人一支小号；彩旗、车轮、赶集的人都在；很年轻的他；说明是那段话
// ⑥ 后来：没看过早上之前按不动；看过之后：许多条路从他站的地方出发，只有一条是实线，通到荒漠；点那条说他走了，点别的说没走、说不出通到哪儿
// ⑦ 再数一遍：数还是那些数（塔、门、区一样，推到的那一代还在），说明说那天早上不在任何一个数里
// ⑧ 推一代只在数着说时有用
// ⑨ 正常动效时旗子和车轮在动；减少动效时不动
// 跑法：node tests/dorothea_test.js        减少动效：REDUCE=1 node tests/dorothea_test.js
// 变异：node tests/canvas-spy-mutate.js --env REDUCE=1 -- node tests/dorothea_test.js
const path = require('path');
const { loadPage, where } = require('./canvas-spy');

const REDUCE = process.env.REDUCE === '1';
const W = 1600, H = 1000;

const page = loadPage(path.join(__dirname, '..', 'cities', 'dorothea.html'), {
  reducedMotion: REDUCE,
  viewport: { width: W, height: H },
  expose: { 'st = SC.stage(cv, W, H, draw);': '{ redraw: () => st.redraw() }' },
  mutations: [
    ["      if (p.every((v, i) => v !== i)) return p;", "      return p;"],                                              // 0 有人嫁在本区
    ["    const r = SC.rng(1104 * 31 + g * 977 + 7);", "    const r = Math.random;"],                                    // 1 同一代每次推出来不一样
    ["    const r = SC.rng(1104 * 31 + g * 977 + 7);", "    const r = SC.rng(1104 * 31 + 7);"],                          // 2 每一代都一样
    ["      ctx.strokeStyle = goodColor(from);", "      ctx.strokeStyle = goodColor(to);"],                               // 3 线的颜色用了娶进来那区的
    ["    TOWERS.forEach(([x, y]) => { ctx.fillStyle = ALU;", "    TOWERS.slice(1).forEach(([x, y]) => { ctx.fillStyle = ALU;"], // 4 少一座塔
    ["  const GATES = [['top', 580], ['top', 1020], ['bottom', 580], ['bottom', 800], ['left', 280], ['left', 720], ['right', 500]];",
     "  const GATES = [['top', 580], ['top', 1020], ['bottom', 580], ['bottom', 800], ['left', 280], ['left', 720]];"],       // 5 六道门
    ["    null, null, { name: '紫水晶', color: '#9a6cc4' }", "    null, { name: '琥珀', color: '#c48a3a' }, { name: '紫水晶', color: '#9a6cc4' }"], // 6 编了一样书里没有的货
    ["    ['back', 'fwd'].forEach(id => document.getElementById(id).disabled = mode !== 'count');", "    ['back', 'fwd'].forEach(id => document.getElementById(id).disabled = false);"], // 7 早上推一代的按钮还亮着
    ["    document.getElementById('later').disabled = !seenMorning;", "    document.getElementById('later').disabled = false;"], // 8 没看过早上「后来」就亮着
    ["      if (i === 0){ ctx.strokeStyle = '#4a2f14'; ctx.lineWidth = 10; ctx.setLineDash([]); }", "      if (i < 2){ ctx.strokeStyle = '#4a2f14'; ctx.lineWidth = 10; ctx.setLineDash([]); }"], // 9 两条实线
    ["    lastCap = best === 0 ?", "    lastCap = best >= 0 ?"],                                                           // 10 点哪条都说他走了
    ["    if (m === 'count') lastCap = seenMorning ? 'recount' : 'start';", "    if (m === 'count') lastCap = 'start';"],     // 11 再数一遍不提那天早上
    ["    if (m === 'count') lastCap = seenMorning ? 'recount' : 'start';", "    if (m === 'count'){ lastCap = seenMorning ? 'recount' : 'start'; gen = 0; }"], // 12 再数一遍账清零
    ["      const flap = reduce ? 0 : 8 * Math.sin(t * 3 + i);", "      const flap = 8 * Math.sin(performance.now() / 300 + i);"], // 13 减少动效时旗还在飘
    ["      const flap = reduce ? 0 : 8 * Math.sin(t * 3 + i);", "      const flap = 0;"],                                 // 14 正常动效时旗不动
    ["    SOLDIERS.forEach(([x, y], i) => {\n      SC.figure(ctx, SOLDIER, x, y, 1.2);", "    SOLDIERS.slice(0, 2).forEach(([x, y], i) => {\n      SC.figure(ctx, SOLDIER, x, y, 1.2);"], // 15 两个士兵
  ],
});

let fail = 0; const check = (ok, msg) => { console.log((ok ? '✓ ' : '✗ ') + msg); if (!ok) fail++; };
const P = page.window.__dorothea;
const doc = page.document;
const cv = doc.getElementById('c');
const R = cv.getBoundingClientRect(), sx = R.width / W, sy = R.height / H;

const look = () => page.capture(() => page.exposed.redraw());
const caption = () => page.text('caption'), moral = () => page.text('moral');
const clickAt = (x, y) => page.click('c', x * sx, y * sy);
const texts = ops => where(ops, { op: 'fillText' }).map(o => o.text);
const near = (p, x, y, tol) => Math.abs(p.x - x) < (tol || 1) && Math.abs(p.y - y) < (tol || 1);

// The counted city, read off the drawing.
const towers = ops => where(ops, { op: 'fill', style: P.ALU }).filter(o => o.box && o.box.w > 40 && o.box.w < 60);
const bridges = ops => where(ops, { op: 'fillRect', style: '#7a5a3a' });
const canals = ops => where(ops, { op: 'fillRect', style: P.CANAL });
// Marriage lines: a quadratic from one district centre to another. Thick ones are the current generation.
const lines = (ops, thick) => where(ops, { op: 'stroke' }).filter(o => o.points && o.points.length === 3 && o.lineWidth === (thick ? 4 : 2));
const centreOf = p => { for (let d = 0; d < 9; d++){ const b = P.district(d); if (near(p, b.cx, b.cy)) return d; } return -1; };
const mapOf = ls => { const m = Array(9).fill(-1); ls.forEach(o => { const a = centreOf(o.points[0]), b = centreOf(o.points[2]); if (a >= 0) m[a] = b; }); return m; };

// ① 数着说
page.run(100);
let ops = look();
check(P.mode === 'count', '① 一开始是数着说');
check(towers(ops).length === 4 && P.TOWERS.every(([x, y]) => towers(ops).some(o => near({ x: o.box.x + o.box.w / 2, y: o.box.y + o.box.h / 2 }, x, y, 2))), '① 四座铝塔，在四个角上（画了 ' + towers(ops).length + ' 座）');
check(bridges(ops).length === 7, '① 七道门、七座吊桥（画了 ' + bridges(ops).length + ' 座）');
const springs = where(ops, { op: 'stroke', style: '#e0d2b0' }).length;
check(springs === 7, '① 每座吊桥一根弹簧（' + springs + ' 根）');
check(canals(ops).length === 4 && canals(ops).filter(o => o.box.w < 30).length === 2 && canals(ops).filter(o => o.box.h < 30).length === 2, '① 四条绿运河，两条竖的、两条横的');
const T = texts(ops);
check(['香柠檬', '鲟鱼子', '紫水晶'].every(g => T.filter(t => t === g).length === 1) && T.filter(t => t === '……').length === 6, '① 三样书里点名的货物各占一区，另外六区写省略号');
const named = [0, 4, 8].map(d => P.GOODS[d] && P.GOODS[d].name).join('');
check(named === '香柠檬鲟鱼子紫水晶' && P.GOODS.filter(Boolean).length === 3, '① 账上的货物只有书里那三样');
const want = ['铝质塔楼', '城门和吊桥', '绿色运河', '每区三百所房屋', '七百个烟囱', '多罗泰亚'];
check(want.every(w => T.includes(w)), '① 标签：' + (want.filter(w => !T.includes(w)).map(w => '缺' + w).join(' ') || '都在'));
check(/过去和将来/.test(caption()), '① 说明：「' + caption() + '」');
check(/过去、现在和将来/.test(moral()), '① moral：「' + moral() + '」');

// ② 婚嫁的账
const gens = [-3, -2, -1, 0, 1, 2, 3];
const perms = gens.map(g => P.brides(g));
check(perms.every(p => p.slice().sort().join() === '0,1,2,3,4,5,6,7,8'), '② 每一代九个区都嫁出去、也都娶进来');
check(perms.every(p => p.every((v, i) => v !== i)), '② 没有嫁在本区的');
check(gens.every((g, k) => P.brides(g).join() === perms[k].join()), '② 同一代推几遍都一样');
check(new Set(perms.map(p => p.join())).size === gens.length, '② 七代各不一样（' + new Set(perms.map(p => p.join())).size + ' 种）');

// ③ 画出来的那一代
let cur = lines(ops, true);
check(cur.length === 9, '③ 现在这一代画了九条线（' + cur.length + '）');
check(mapOf(cur).join() === P.brides(0).join(), '③ 线从哪区出发、落到哪区，跟账对得上');
check(cur.every(o => o.style === P.goodColor(centreOf(o.points[0]))), '③ 线的颜色是出发那区的货物');

// ④ 往前推、往后推
page.click('fwd'); page.click('fwd');
ops = look(); cur = lines(ops, true);
check(P.gen === 2 && mapOf(cur).join() === P.brides(2).join(), '④ 往后推两代：画的是 2 代以后那一代');
const p2 = P.brides(2);
check(/2 代以后/.test(caption()) && caption().includes('香柠檬那一区的姑娘嫁去第 ' + (p2[0] + 1) + ' 区') && caption().includes('紫水晶那一区的姑娘嫁去第 ' + (p2[8] + 1) + ' 区'), '④ 说明：「' + caption() + '」');
check(lines(ops, false).length === 18 && lines(ops, false).every(o => o.alpha < .3), '④ 推过的现在和 1 代以后，留成淡线（' + lines(ops, false).length + ' 条）');
page.click('back'); page.click('back'); page.click('back');
ops = look();
check(P.gen === -1 && /1 代以前/.test(caption()) && mapOf(lines(ops, true)).join() === P.brides(-1).join(), '④ 往前推到 1 代以前：「' + caption().slice(0, 12) + '…」');
page.click('fwd');
ops = look();
check(P.gen === 0 && mapOf(lines(ops, true)).join() === P.brides(0).join() && /现在这一代/.test(caption()), '④ 回到现在，跟一开始那一代一样');
page.click('fwd');
const genBefore = P.gen;

// ⑥（一）没看过早上
check(doc.getElementById('later').disabled, '⑥ 没看过那天早上，「后来」按不动');
page.click('later');
check(P.mode === 'count', '⑥ 硬点也还在数着说');

// ⑤ 那天早上
page.click('morning');
ops = look();
check(P.mode === 'morning' && canals(ops).length === 0 && towers(ops).length === 0 && !texts(ops).includes('……'), '⑤ 平面图没了');
const soldiers = where(ops, { op: 'stroke', style: '#7a2e2e' }).filter(o => o.box && o.box.h > 22);
check(soldiers.length === 3 && soldiers.every(o => Math.abs(o.box.y + o.box.h - P.PLATFORM.y) < 2 && o.box.x > P.PLATFORM.x0 && o.box.x + o.box.w < P.PLATFORM.x1), '⑤ 三个士兵站在高台上（' + soldiers.length + ' 个）');
const horns = where(ops, { op: 'stroke', style: P.BRASS });
check(horns.length === 6, '⑤ 每人一支小号（' + horns.length / 2 + ' 支）');
const flags = where(ops, { op: 'fill' }).filter(o => o.points && o.points.length === 3 && o.box && o.box.y > 200 && o.box.y < 260);
check(flags.length === P.FLAGS.length, '⑤ 彩旗 ' + flags.length + ' 面');
const wheels = where(ops, { op: 'stroke', style: '#3a2a1a' }).filter(o => o.lineWidth === 4);
check(wheels.length === 2 * P.CARTS.length, '⑤ 车轮 ' + wheels.length + ' 个');
const people = where(ops, { op: 'stroke' }).filter(o => o.box && o.box.h > 22 && P.CROWD.some(c => c.c === o.style));
check(people.length === P.CROWD.length, '⑤ 赶集的人 ' + people.length + ' 个');
const me = where(ops, { op: 'stroke', style: '#2a2a2a' }).filter(o => o.box && o.box.h > 22);
check(me.length === 1 && near({ x: me[0].box.x + me[0].box.w / 2, y: me[0].box.y + me[0].box.h }, P.ME[0], P.ME[1], 2), '⑤ 很年轻的他，站在路边');
check(['三个士兵吹小号', '彩旗', '车轮', '赶集的人', '很年轻的他'].every(w => texts(ops).includes(w)), '⑤ 标签都在');
check(/很年轻/.test(caption()) && /彩旗/.test(caption()) && /荒漠和商队车路/.test(caption()), '⑤ 说明是那段话');
check(/没有比这更好/.test(moral()), '⑤ moral：「' + moral() + '」');
check(doc.getElementById('fwd').disabled && doc.getElementById('back').disabled, '⑧ 早上推一代的两个按钮按不动');
page.click('fwd');
check(P.gen === genBefore && P.mode === 'morning', '⑧ 早上推一代没反应');

// ⑥ 后来
check(!doc.getElementById('later').disabled, '⑥ 看过早上，「后来」能按了');
page.click('later');
ops = look();
const roadOps = where(ops, { op: 'stroke' }).filter(o => o.points && o.points.length === 2 && near(o.points[0], P.ME[0], P.ME[1] - 30));
const solid = roadOps.filter(o => !o.lineDash.length), dashed = roadOps.filter(o => o.lineDash.length);
check(roadOps.length === P.ROADS.length && roadOps.length >= 5, '⑥ 从他站的地方出发 ' + roadOps.length + ' 条路');
check(solid.length === 1 && near(solid[0].points[1], P.ROADS[0][0], P.ROADS[0][1]) && texts(ops).includes('荒漠和商队车路'), '⑥ 只有一条实线，通到荒漠和商队车路');
check(dashed.length === P.ROADS.length - 1, '⑥ 其余 ' + dashed.length + ' 条是虚线');
check(/许多条路里的一条/.test(caption()), '⑥ 说明：「' + caption() + '」');
const along = (end, f) => [P.ME[0] + (end[0] - P.ME[0]) * f, P.ME[1] - 30 + (end[1] - P.ME[1] + 30) * f];
clickAt(...along(P.ROADS[0], .5));
check(/他走了/.test(caption()) && /荒漠/.test(caption()), '⑥ 点他那条：「' + caption() + '」');
clickAt(...along(P.ROADS[4], .5));
check(/没走/.test(caption()) && /说不出/.test(caption()), '⑥ 点别的：「' + caption() + '」');
clickAt(...along(P.ROADS[7], .7));
check(/没走/.test(caption()), '⑥ 再点一条别的，也是没走');
check(/其中一条/.test(moral()), '⑥ moral：「' + moral() + '」');

// ⑦ 再数一遍
page.click('count');
ops = look();
check(towers(ops).length === 4 && bridges(ops).length === 7 && canals(ops).length === 4, '⑦ 数还是那些数');
check(P.gen === genBefore && mapOf(lines(ops, true)).join() === P.brides(genBefore).join(), '⑦ 推到的那一代还在');
check(/不在任何一个数里/.test(caption()), '⑦ 说明：「' + caption() + '」');

// ⑨ 动效
page.click('morning');
const flagSnap = o => where(o, { op: 'fill' }).filter(q => q.points && q.points.length === 3 && q.box && q.box.y > 200 && q.box.y < 260).map(q => q.points[1].y.toFixed(2)).join(',');
const wheelSnap = o => where(o, { op: 'stroke', style: '#3a2a1a' }).filter(q => q.lineWidth === 2).map(q => q.points[0].x.toFixed(2)).join(',');
const o0 = look(); page.run(400); const o1 = look();
if (REDUCE){ check(flagSnap(o0) === flagSnap(o1), '⑨ 减少动效：旗子不动'); check(wheelSnap(o0) === wheelSnap(o1), '⑨ 减少动效：车轮不动'); }
else { check(flagSnap(o0) !== flagSnap(o1), '⑨ 正常动效：旗子在飘'); check(wheelSnap(o0) !== wheelSnap(o1), '⑨ 正常动效：车轮在转'); }

console.log(fail ? fail + ' 条没过' : '全过');
process.exit(fail ? 1 : 0);
