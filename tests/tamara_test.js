// 塔马拉。2026-11-30，用 canvas-spy 从画出来的东西里读：亮起来的东西、画在画面上的名字、门、云。
// 先列看的人应该看见什么，再测机关：
// ① 进城前的路：树、石头、足迹、沼泽、木芙蓉、天上的云都画着，什么都没亮，计数「停下 0 处」
// ② 点树、点石头、点云：什么都不亮，画面上不出现任何名字，说明里写「树木只是树木」
// ③ 点足迹、沼泽、木芙蓉：那一样亮起来，旁边画出它说的事（老虎来过、底下有水、冬天要完了）；三样点完计数是 3
// ④ 进城：每样东西点下去，画面上出现它的名字（只画最后点的那一个），它亮着；名字记进本子，同一样点两次不重记；26 样全点完本子 26 条
// ⑤ 门：点了那么多，五扇门画得跟一开始一模一样，计数「推开的门 0」
// ⑥ 出城：本子还在；点云，云说话了，头三朵依次是帆船、手、大象，第四朵起是「……」；同一朵再点名字不变；「她的真面目 0」；往前走的按钮按不动
// ⑦ 再走一遍：回到路上，本子清空
// ⑧ 减少动效时云不动；正常时云在飘
// 跑法：node tests/tamara_test.js        减少动效：REDUCE=1 node tests/tamara_test.js
// 变异：node tests/canvas-spy-mutate.js -- node tests/tamara_test.js
const path = require('path');
const { loadPage, where } = require('./canvas-spy');

const REDUCE = process.env.REDUCE === '1';
const W = 1600, H = 1000;

const page = loadPage(path.join(__dirname, '..', 'cities', 'tamara.html'), {
  reducedMotion: REDUCE,
  viewport: { width: W, height: H },
  expose: { 'const st = SC.stage(canvas, W, H, draw);': '{ redraw: () => st.redraw(), at: (id, t) => at(SCENES[scene].find(x => x.id === id), t) }' },
  mutations: [
    ["if (it.name){ if (!looked.has(id)) stopped += 1; looked.add(id); said.set(id, it.name);", "{ if (!looked.has(id)) stopped += 1; looked.add(id); said.set(id, it.name || it.label);"], // 0 树和石头也说话
    ["ROAD.push({ id: 'rcloud' + i, label: '天上的云', mute:", "ROAD.push({ id: 'rcloud' + i, label: '天上的云', name: '一艘帆船', mute:"],                    // 1 进城前的云就说话
    ["if (!notes.includes(it.name + '（' + it.label + '）')) notes.push", "notes.push"],                                              // 2 同一样重复记
    ["looked.add(id); said.set(id, it.name);\n      if (!notes", "looked.add(id);\n      if (!notes"],                                               // 3 城里点了画面上不出名字
    ["ctx.fillStyle = C.sky; ctx.globalAlpha = .9; ctx.fillRect(it.door[0]", "ctx.fillStyle = looked.has(it.id) ? C.lamp : C.sky; ctx.globalAlpha = .9; ctx.fillRect(it.door[0]"], // 4 点了门就亮（里面露出来）
    ["cloudNames.size < CLOUD_NAMES.length ? CLOUD_NAMES[cloudNames.size] : '……'", "CLOUD_NAMES[cloudNames.size % 3]"],                          // 5 云的名字转圈，不到「……」
    ["if (!cloudNames.has(id)) cloudNames.set", "cloudNames.delete(id); cloudNames.set"],                                                       // 6 同一朵再点换名字
    ["go.disabled = scene === 'out';", "go.disabled = false;"],                                                                                  // 7 出了城还能往前
    ["const posT = t => reduce ? 0 : t;", "const posT = t => t;"],                                                                               // 8 减少动效时云还在飘
    ["scene = 'out'; looked = new Set(); said = new Map(); last = null;", "scene = 'out'; looked = new Set(); said = new Map(); notes = []; last = null;"], // 9 出城本子就没了
    ["labels(ctx, CITY, 0, last);", "labels(ctx, CITY, 0);"],                                                                                    // 10 城里所有名字一起画（挤成一团）
    ["ctx.strokeStyle = lit ? C.lamp : (it.name ? C.chalk : C.dim);", "ctx.strokeStyle = it.name ? C.lamp : C.dim;"],                          // 11 路上的符号一开始就亮
  ],
});

let fail = 0; const check = (ok, msg) => { console.log((ok ? '✓ ' : '✗ ') + msg); if (!ok) fail++; };
const V = page.cssVars, LAMP = V['--lamp'], INK = V['--ink'];

const t = () => page.clock.now / 1000;
function look(){
  const ops = page.capture(() => page.exposed.redraw());
  return {
    ops,
    names: where(ops, { op: 'fillText', style: LAMP }).map(o => o.text),
    lit: where(ops, { op: 'stroke', style: LAMP }).map(o => o.box),
    doors: where(ops, { op: 'fillRect', test: o => o.box.w === 44 && o.box.h === 70 }).map(o => [o.style, o.alpha, o.box.x, o.box.y].join(',')),
  };
}
const near = (boxes, x, y, r) => boxes.some(b => b && Math.abs(b.cx - x) < r && Math.abs(b.cy - y) < r);
const tap = (x, y) => page.click('c', x, y);
const meter = () => page.text('meter');

// ① 路
page.run(100);
let v = look();
check(where(v.ops, { op: 'fillRect', test: o => o.box.y === 520 && o.box.w === W }).length === 1 && v.lit.length === 0 && v.names.length === 0, '① 路：地面画着，什么都没亮，画面上没有名字');
check(/停下 0 处/.test(meter()) && !page.el('go').disabled, '① 计数「停下 0 处」，能往前走：' + meter());

// ② 树、石头、云不说话
tap(150, 580); v = look();
check(v.lit.length === 0 && v.names.length === 0 && /树木只是树木/.test(page.text('caption')), '② 点树：什么都不亮、不出名字，说明写「' + page.text('caption') + '」');
tap(560, 820); v = look();
check(v.lit.length === 0 && v.names.length === 0 && /石头只是石头/.test(page.text('caption')), '② 点石头：同样不说话');
const rc = page.exposed.at('rcloud0', t()); tap(rc[0], rc[1]); v = look();
check(v.lit.length === 0 && v.names.length === 0 && /什么也不说/.test(page.text('caption')), '② 点进城前的云：也不说话');
check(/停下 0 处/.test(meter()), '② 点了三样，眼睛还是停下 0 处');

// ③ 三样符号
const SIGNS = [['tracks', 840, 800, '曾有老虎经过'], ['marsh', 1240, 640, '底下有一脉水流相通'], ['hibiscus', 330, 690, '冬季要结束了']];
let signOk = true, signMsg = '';
for (const [id, x, y, name] of SIGNS){
  tap(x, y); v = look();
  if (!v.names.includes(name) || !near(v.lit, x, y, 160)){ signOk = false; signMsg += id + ' 名字 ' + JSON.stringify(v.names) + '；'; }
}
check(signOk, '③ 足迹、沼泽、木芙蓉点了就亮，旁边画出它说的事' + (signMsg ? '：' + signMsg : ''));
check(v.names.length === 3 && /停下 3 处/.test(meter()), '③ 三样都在说，计数「停下 3 处」：' + meter());

// ④ 进城
page.click('go'); page.run(50); v = look();
const doors0 = v.doors;
check(v.lit.length === 0 && v.names.length === 0 && doors0.length === 5, '④ 进城：街上什么都没亮、没名字，五扇门画着');
const items = [...page.$$('#look button')].map(b => b.id.replace('look-', ''));
check(items.length === 26, '④ 这一段能看的有 26 样（按钮 ' + items.length + '）');
let cityOk = true, cityMsg = '', crowd = 0;
for (const id of items){
  const p = page.exposed.at(id, 0);
  tap(p[0], p[1]); v = look();
  crowd = Math.max(crowd, v.names.length);
  const want = page.text('caption').split('：')[1].replace(/。.*$/, '');
  if (v.names.length !== 1 || v.names[0] !== want){ cityOk = false; cityMsg += id + '→' + JSON.stringify(v.names) + ' '; }
}
check(cityOk, '④ 每样点下去，画面上只出现它自己的名字' + (cityMsg ? '：' + cityMsg.slice(0, 200) : ''));
check(crowd === 1, '④ 画面上同时最多一个名字（最多时 ' + crowd + ' 个）');
check(v.lit.length >= 26, '④ 点过的都亮着（亮的描边 ' + v.lit.length + ' 笔）');
check(page.$$('#names li').length === 26 && /26 \/ 26/.test(meter()), '④ 本子上 26 条：' + meter());
const p0 = page.exposed.at('pliers', 0); tap(p0[0], p0[1]);
check(page.$$('#names li').length === 26, '④ 牙钳再点一次，本子不重记');

// ⑤ 门
v = look();
check(JSON.stringify(v.doors) === JSON.stringify(doors0) && /推开的门 0/.test(meter()), '⑤ 点了 27 下，五扇门跟一开始画得一模一样；「推开的门 0」');

// ⑥ 出城
page.click('go'); page.run(50);
check(page.$$('#names li').length === 26 && page.el('go').disabled, '⑥ 出城：本子还是 26 条，往前走按不动');
v = look();
check(v.lit.length === 0 && v.names.length === 0, '⑥ 城外的云一开始都没说话');
const said = [];
for (let i = 0; i < 5; i++){ page.click('look-cloud' + i); said.push(page.text('caption').replace(/^一朵云：|。$/g, '')); }
check(JSON.stringify(said) === JSON.stringify(['一艘帆船', '一只手', '一头大象', '……', '……']), '⑥ 云说话了，依次：' + said.join('、'));
page.click('look-cloud1');
check(page.text('caption') === '一朵云：一只手。', '⑥ 第二朵再点，还是' + page.text('caption'));
v = look();
check(v.names.filter(n => n === '一艘帆船' || n === '一只手' || n === '一头大象').length === 3, '⑥ 画面上三朵云旁边写着它们像什么');
check(/她的真面目 0/.test(meter()) && /认出的云 5/.test(meter()), '⑥ ' + meter());

// ⑦ 再走一遍
page.click('again'); v = look();
check(page.$$('#names li').length === 0 && /停下 0 处/.test(meter()) && v.names.length === 0, '⑦ 再走一遍：回到路上，本子空了');

// ⑧ 云动不动
const c0 = page.exposed.at('rcloud1', t()); page.run(2000); const c1 = page.exposed.at('rcloud1', t());
const a = look().ops.filter(o => o.op === 'stroke' && o.box && o.box.cy < 320).map(o => Math.round(o.box.cx)).join();
page.run(2000);
const b = look().ops.filter(o => o.op === 'stroke' && o.box && o.box.cy < 320).map(o => Math.round(o.box.cx)).join();
if (REDUCE) check(c0[0] === c1[0] && a === b, '⑧ 减少动效：云不动');
else check(c0[0] !== c1[0] && a !== b, '⑧ 正常动效：云在飘');

console.log(fail ? fail + ' 条没过' : '全过');
process.exit(fail ? 1 : 0);
