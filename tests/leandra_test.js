// 莱安德拉。2026-12-09，用 canvas-spy 从画出来的东西里读：小神在哪儿、画得是不是一样、搬家时谁走谁留。
// 先列看的人应该看见什么，再测机关：
// ① 开头：十二个小神，六个在门口／衣架／伞筒，六个在厨房；九个标签都在
// ② 两种画得一模一样：每个小神的笔画，扣掉位置以后逐点相同
// ③ 排成一行：十二个都站在暖气管道上，两种混着站；散开后各回各处
// ④ 搬三回家：每回门口那六个全换成新的（还是六个），厨房那六个一个不换、一点不挪；衣架上的衣服换了颜色
// ⑤ 点一个：跟着人家的说会把莱安德拉带走，留下的说对方是不速之客；排成一行时点，说的话照样对得上它是哪一种
// ⑥ 夜里听：说明是一段插话；连听五回，五段都不一样；小神照样画着
// ⑦ 拆房子：跟着人家的一个不剩；厨房那六个还是那六个，在杂草和罐头盒那儿
// ⑧ 盖楼：五十个厨房各一个留下的那种，原来那六个都在；每户门口一个
// ⑨ 楼里搬家：只换那一户门口的，留下的那五十个一个不换
// ⑩ 正常动效时小神在动；减少动效时不动
// ⑪ moral 说过话以后是「争辩不休」
// 跑法：node tests/leandra_test.js        减少动效：REDUCE=1 node tests/leandra_test.js
// 变异：node tests/canvas-spy-mutate.js --env REDUCE=1 -- node tests/leandra_test.js
const path = require('path');
const { loadPage, where } = require('./canvas-spy');

const REDUCE = process.env.REDUCE === '1';
const W = 1600, H = 1000;
const GODINK = '#efe3c4';

const page = loadPage(path.join(__dirname, '..', 'cities', 'leandra.html'), {
  reducedMotion: REDUCE,
  viewport: { width: W, height: H },
  expose: { 'st = SC.stage(cv, W, H, draw);': '{ redraw: () => st.redraw() }' },
  mutations: [
    ["      fam++;\n", "      fam++; shouGen++;\n"],                                                                   // 0 厨房那几个也跟着走了
    ["      fam++;\n", "\n"],                                                                                         // 1 门口那几个留下了
    ["    SC.figure(ctx, GODINK, g.x, g.y + dy, S);", "    SC.figure(ctx, GODINK, g.x, g.y + dy, g.kind === 'shou' ? S * 1.15 : S);"], // 2 两种画得不一样
    ["      if (lined) LINE_ORDER.forEach((g, i) => {", "      if (lined) [...Array(12).keys()].forEach((g, i) => {"],      // 3 排队按种类站
    ["      if (lined) LINE_ORDER.forEach((g, i) => { gods[g].x = 380 + i * 72; gods[g].y = PIPE_Y - 8; });", "      if (lined) LINE_ORDER.forEach((g, i) => { gods[g].x = 380 + i * 72; gods[g].y = PIPE_Y - 8 - (gods[g].kind === 'shou' ? 6 : 0); });"], // 4 排队时一种站得高一点
    ["是不速之客。真正的莱安德拉是我们的", "是自家人。真正的莱安德拉是大家的"],                                            // 5 留下的不争
    ["      WEED_SPOTS.forEach(([x, y], k) => gods.push({ id: 's' + shouGen + '-' + k, kind: 'shou', x, y }));", "      WEED_SPOTS.forEach(([x, y], k) => gods.push({ id: 's' + shouGen + '-' + k, kind: 'shou', x, y })); gods.push({ id: 'z' + fam + '-0', kind: 'zhai', fam, x: 1300, y: 820 });"], // 6 拆了还有跟着人家的
    ["(j < 6 ? 's' + shouGen + '-' + j : 'n' + j)", "('n' + j)"],                                                     // 7 原来那六个没进楼
    ["      for (let j = 0; j < 50; j++){\n        const b = flatBox(j);\n        gods.push", "      for (let j = 0; j < 50; j++){\n        const b = flatBox(j);\n        if (j >= 6 && j % 2) continue;\n        gods.push"], // 8 数目没跟着长
    ["      flatFam[j]++;", "      flatFam[j]++; shouGen++;"],                                                         // 9 楼里搬家，厨房的也换了
    ["    const dy = (st && st.reduce) ? 0 : 2 * Math.sin(t * 2 + i * .7);", "    const dy = 2 * Math.sin(performance.now() / 300 + i * .7);"], // 10 减少动效时还在动
    ["    const dy = (st && st.reduce) ? 0 : 2 * Math.sin(t * 2 + i * .7);", "    const dy = 0;"],                    // 11 正常动效时不动
    ["night = true; talked = true; nightN = (nightN + 1) % NIGHT.length;", "night = true; talked = true; nightN = 0;"], // 12 夜里只有一段
    ["      { at: [980, 560], text: '壁炉罩', lx: 980, ly: 470 },\n", ""],                                            // 13 少了一个标签
  ],
});

let fail = 0; const check = (ok, msg) => { console.log((ok ? '✓ ' : '✗ ') + msg); if (!ok) fail++; };
const P = page.window.__leandra;
const doc = page.document;
const cv = doc.getElementById('c');
const R = cv.getBoundingClientRect(), sx = R.width / W, sy = R.height / H;
const TOL = REDUCE ? 0.5 : 3;

const look = () => page.capture(() => page.exposed.redraw());
const caption = () => page.text('caption'), moral = () => page.text('moral');
const clickAt = (x, y) => page.click('c', x * sx, y * sy);
// A god's body is the stroke with the long vertical; its feet are the bottom of that box.
const bodies = ops => where(ops, { op: 'stroke', style: GODINK }).filter(o => o.box && o.box.h > 14);
const heads = ops => where(ops, { op: 'stroke', style: GODINK }).filter(o => o.box && o.box.h <= 14);
const feet = o => ({ x: o.box.x + o.box.w / 2, y: o.box.y + o.box.h });
// Does every god in the layout have a body drawn at its place, and nothing else drawn?
const drawnAt = (ops, gods) => {
  const b = bodies(ops).map(feet);
  if (b.length !== gods.length) return false;
  return gods.every(g => b.some(f => Math.abs(f.x - g.x) < 1 && Math.abs(f.y - g.y) < TOL + .5));
};
const shape = o => { const f = feet(o); return o.points.map(p => (p.x - f.x).toFixed(2) + ',' + (p.y - f.y).toFixed(2)).join(' '); };
const ids = (gods, kind) => gods.filter(g => g.kind === kind).map(g => g.id).sort();
const near = (g, [x, y]) => Math.abs(g.x - x) < .01 && Math.abs(g.y - y) < .01;

// ① 开头
page.run(100);
let ops = look(), gods = P.layout();
check(gods.length === 12 && ids(gods, 'zhai').length === 6 && ids(gods, 'shou').length === 6, '① 十二个：跟着人家的六个、留下的六个');
check(gods.filter(g => g.kind === 'zhai').every((g, k) => near(g, P.ZHAI_SPOTS[k])) && gods.filter(g => g.kind === 'shou').every((g, k) => near(g, P.SHOU_SPOTS[k])), '① 一种在门口衣架伞筒，一种在厨房');
check(drawnAt(ops, gods), '① 画出来的十二个都在各自的位置（画了 ' + bodies(ops).length + ' 个）');
const want = ['飞檐', '暖气管道', '门口', '衣架', '伞筒', '炊具', '壁炉罩', '储藏间', '杂草和罐头盒'];
const texts = where(ops, { op: 'fillText' }).map(o => o.text);
check(want.every(w => texts.includes(w)), '① 标签：' + (want.filter(w => !texts.includes(w)).map(w => '缺' + w).join(' ') || '九个都在'));

// ② 画得一模一样
const shapes = new Set(bodies(ops).map(shape)), hshapes = new Set(heads(ops).map(o => o.points.map(p => (p.x - o.box.x).toFixed(2) + ',' + (p.y - o.box.y).toFixed(2)).join(' ')));
check(shapes.size === 1 && hshapes.size === 1 && heads(ops).length === 12, '② 十二个的身子和头，扣掉位置后逐点相同（身子 ' + shapes.size + ' 种、头 ' + hshapes.size + ' 种）');

// ③ 排成一行
page.click('line');
ops = look(); gods = P.layout();
check(gods.every(g => Math.abs(g.y - (P.PIPE_Y - 8)) < .01) && drawnAt(ops, gods), '③ 十二个都站在暖气管道上');
const row = gods.slice().sort((a, b) => a.x - b.x).map(g => g.kind);
const runs = row.reduce((n, k, i) => n + (i && k !== row[i - 1] ? 1 : 0), 0);
check(runs >= 4, '③ 两种混着站（换了 ' + runs + ' 回）：' + row.map(k => k === 'zhai' ? '走' : '留').join(''));
check(new Set(bodies(ops).map(shape)).size === 1, '③ 排成一行时也画得一样');
check(/分不出/.test(caption()), '③ 说明：「' + caption() + '」');
// ⑤（排成一行时点）
const lz = gods.find(g => g.kind === 'zhai'), ls = gods.find(g => g.kind === 'shou');
clickAt(lz.x, lz.y - 12); const capZ = caption();
clickAt(ls.x, ls.y - 12); const capS = caption();
check(/带走/.test(capZ) && !/不速之客/.test(capZ), '⑤ 排成一行时点跟着人家的：「' + capZ + '」');
check(/不速之客/.test(capS) && /我们还在/.test(capS) && !/带走/.test(capS), '⑤ 排成一行时点留下的：「' + capS + '」');
page.click('line');
gods = P.layout();
check(gods.filter(g => g.kind === 'shou').every((g, k) => near(g, P.SHOU_SPOTS[k])) && !P.lined, '③ 散开以后各回各处');

// ④ 搬三回家
const shou0 = ids(P.layout(), 'shou'), shouPos0 = P.layout().filter(g => g.kind === 'shou').map(g => g.x + ',' + g.y).join(' ');
const coat = ops => (where(ops, { op: 'fillRect' }).find(o => o.box && Math.abs(o.box.x - 436) < .5 && Math.abs(o.box.y - 630) < .5) || {}).style;
let lastZhai = ids(P.layout(), 'zhai'), lastCoat = coat(look()), moves = [];
for (let m = 0; m < 3; m++){
  page.click('move');
  ops = look(); gods = P.layout();
  const z = ids(gods, 'zhai'), c = coat(ops);
  moves.push({
    allNew: z.length === 6 && z.every(id => !lastZhai.includes(id)),
    shouSame: ids(gods, 'shou').join() === shou0.join() && gods.filter(g => g.kind === 'shou').map(g => g.x + ',' + g.y).join(' ') === shouPos0,
    drawn: drawnAt(ops, gods), coat: c && c !== lastCoat
  });
  lastZhai = z; lastCoat = c;
}
check(moves.every(m => m.allNew), '④ 三回搬家，门口那六个每回全换成新的');
check(moves.every(m => m.shouSame), '④ 厨房那六个一个不换、一点不挪');
check(moves.every(m => m.drawn), '④ 每回画出来的都对得上');
check(moves.every(m => m.coat), '④ 衣架上的衣服每回换颜色');
check(/穿墙/.test(caption()) && /交出钥匙/.test(caption()), '④ 说明：「' + caption() + '」');

// ⑤ 平时点
gods = P.layout();
const gz = gods.find(g => g.kind === 'zhai'), gs = gods.find(g => g.kind === 'shou');
clickAt(gz.x, gz.y - 12);
check(/带走/.test(caption()) && /太公|曾祖母|曾叔公/.test(caption()), '⑤ 跟着人家的：「' + caption() + '」');
clickAt(gs.x, gs.y - 12);
check(/不速之客/.test(caption()) && /从前|那时候|原先/.test(caption()), '⑤ 留下的：「' + caption() + '」');
clickAt(1500, 150);
check(/不速之客/.test(caption()), '⑤ 点空处不换说明');

// ⑪
check(/争辩不休/.test(moral()), '⑪ 说过话以后：「' + moral() + '」');

// ⑥ 夜里
const heard = [];
for (let i = 0; i < 5; i++){ page.click('night'); heard.push(caption()); }
check(new Set(heard).size === 5 && heard.every(h => /插话/.test(h) && /「/.test(h)), '⑥ 连听五回，五段都不一样');
ops = look();
check(P.night && drawnAt(ops, P.layout()), '⑥ 夜里小神照样画着');
check(where(ops, { op: 'fillRect' }).some(o => o.alpha > .3 && o.alpha < .6 && o.box && o.box.w >= W - 1), '⑥ 天黑了（盖了一层）');

// ⑦ 拆房子
page.click('rebuild');
ops = look(); gods = P.layout();
check(P.mode === 'ruin' && ids(gods, 'zhai').length === 0, '⑦ 跟着人家的一个不剩');
check(ids(gods, 'shou').join() === shou0.join() && gods.every((g, k) => near(g, P.WEED_SPOTS[k])), '⑦ 厨房那六个还是那六个，在杂草和罐头盒那儿');
check(drawnAt(ops, gods) && !where(ops, { op: 'fillText' }).some(o => o.text === '衣架'), '⑦ 画出来六个，房子没了');
check(/杂草/.test(caption()) && /罐头盒/.test(caption()), '⑦ 说明：「' + caption() + '」');
page.click('move');
check(ids(P.layout(), 'shou').join() === shou0.join(), '⑦ 没有人家时搬家什么都不动');

// ⑧ 盖楼
page.click('rebuild');
ops = look(); gods = P.layout();
const shouF = gods.filter(g => g.kind === 'shou'), zhaiF = gods.filter(g => g.kind === 'zhai');
check(P.mode === 'flats' && shouF.length === 50 && zhaiF.length === 50, '⑧ 留下的那种五十个、门口的五十个（' + shouF.length + '／' + zhaiF.length + '）');
const inFlat = (g, j) => { const b = P.flatBox(j); return g.x > b.x && g.x < b.x + b.w && g.y > b.y && g.y <= b.y + b.h; };
check([...Array(50).keys()].every(j => shouF.filter(g => inFlat(g, j)).length === 1), '⑧ 五十个厨房各一个');
check(shou0.every(id => shouF.some(g => g.id === id)), '⑧ 原来那六个都在楼里');
check(drawnAt(ops, gods), '⑧ 画出来一百个，都在各自的位置（画了 ' + bodies(ops).length + ' 个）');
check(/五十/.test(caption()), '⑧ 说明：「' + caption() + '」');
check(doc.getElementById('rebuild').disabled && doc.getElementById('line').disabled, '⑧ 盖好了就不能再拆、不能排队');

// ⑨ 楼里搬家
const before = P.layout();
page.click('move');
const after = P.layout();
const changed = before.filter((g, i) => g.id !== after[i].id);
check(changed.length === 1 && changed[0].kind === 'zhai', '⑨ 只换了一户门口的那一个（换了 ' + changed.length + ' 个）');
check(ids(after, 'shou').join() === ids(before, 'shou').join(), '⑨ 留下的五十个一个不换');

// ⑩ 动效
const pos = () => bodies(look()).map(o => feet(o).y.toFixed(2)).join(',');
const p0 = pos(); page.run(400); const p1 = pos();
if (REDUCE) check(p0 === p1, '⑩ 减少动效：小神不动');
else check(p0 !== p1, '⑩ 正常动效：小神在动');

console.log(fail ? fail + ' 条没过' : '全过');
process.exit(fail ? 1 : 0);
