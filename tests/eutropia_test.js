// 埃乌特洛比亚。2026-12-12，用 canvas-spy 从画出来的东西里读：高原上的空城、住着人的那一座、每天的戏、换了的演员。
// 先列看的人应该看见什么，再测机关：
// ① 一开始：高原上七座一样大的城，只有一座亮着，其余是空轮廓；四场戏八个角色，每个角色头上一句台词、脚下一个名字；八张嘴打着一样的哈欠
// ② 搬家：亮的换成邻近的另一座，原来那座空了，还是只亮一座；新城朝向不一样
// ③ 戏没变：角色名、台词、位置一字不差；哈欠还是同一个样子
// ④ 演员变了：每个位置上换了人；夫妻换了；口音（字体）变了
// ⑤ 一辈子不重做：搬七次之内，没有一个人演到自己演过的角色；第八次才轮回去，说明跟着变
// ⑥ moral：搬家之前是「同样的场景换了演员」，搬过以后是「只有埃乌特洛比亚始终不变」
// ⑦ 正常动效时哈欠一张一合、风在晃；减少动效时不动
// 跑法：node tests/eutropia_test.js        减少动效：REDUCE=1 node tests/eutropia_test.js
// 变异：node tests/canvas-spy-mutate.js --env REDUCE=1 -- node tests/eutropia_test.js
const path = require('path');
const { loadPage, where } = require('./canvas-spy');

const REDUCE = process.env.REDUCE === '1';
const W = 1600, H = 1000;

const page = loadPage(path.join(__dirname, '..', 'cities', 'eutropia.html'), {
  reducedMotion: REDUCE,
  viewport: { width: W, height: H },
  expose: { 'st = SC.stage(cv, W, H, draw);': '{ redraw: () => st.redraw() }' },
  mutations: [
    ["    SITES.forEach((s, i) => city(ctx, s, i === lit, t));", "    SITES.forEach((s, i) => city(ctx, s, true, t));"],                 // 0 七座都住着人
    ["  const site = () => moves % SITES.length;", "  const site = () => 0;"],                                                         // 1 搬了家还在原地
    ["  const holder = r => ((r - moves) % ROLES.length + ROLES.length) % ROLES.length;", "  const holder = r => r;"],                // 2 演员不换
    ["ctx.fillText(LINES[r], x, 540);", "ctx.fillText(LINES[(r + moves) % LINES.length], x, 540);"],                                  // 3 台词跟着人走
    ["ctx.font = ACCENTS[p] + '30px ' + C.display;", "ctx.font = ACCENTS[r] + '30px ' + C.display;"],                                 // 4 口音不跟人
    ["ctx.ellipse(SLOT[r].x, YAWN_Y, 16, open, 0, 0, 6.283);", "ctx.ellipse(SLOT[r].x, YAWN_Y, 12 + p, open, 0, 0, 6.283);"],         // 5 哈欠各不一样
    ["ctx.rotate(s.rot); ctx.scale(1, s.tilt);", "ctx.rotate(0); ctx.scale(1, 1);"],                                                   // 6 每座城朝向都一样
    ["  const roleOf = p => (p + moves) % ROLES.length;", "  const roleOf = p => (p + moves * 4) % ROLES.length;"],                    // 7 两次就重做旧活
    ["moves === 0 ? MORAL.start : MORAL.moved;", "MORAL.start;"],                                                                      // 8 moral 不变
    ["  const open = 6 + 8 * (0.5 + 0.5 * Math.sin(t * 1.3));", "  const open = 10;"],                                                 // 9 正常动效时哈欠不动
    ["moves < ROLES.length ? CAP.moved(moves) : CAP.late(moves)", "CAP.moved(moves)"],                                                 // 10 轮回去了说明不变
    ["      SC.figure(ctx, COLORS[p], x, y, 1.6, r % 2 ? -.06 : .06);", "      if (r % 2 === 0) SC.figure(ctx, COLORS[p], x, y, 1.6, r % 2 ? -.06 : .06);"], // 11 一半角色没人演
    ["    ctx.strokeStyle = WATER; ctx.lineWidth = 4; ctx.globalAlpha = lit ? 1 : .5;", "    ctx.strokeStyle = WATER; ctx.lineWidth = 4; ctx.globalAlpha = 1;"],      // 12 空城的河跟住人的一样亮
    ["ctx.rotate(s.wind + .15 * Math.sin(t * 2 + s.x));", "ctx.rotate(s.wind + .15 * Math.sin(performance.now() / 500 + s.x));"],      // 13 减少动效时风还在晃
  ],
});

let fail = 0; const check = (ok, msg) => { console.log((ok ? '✓ ' : '✗ ') + msg); if (!ok) fail++; };
const P = page.window.__eutropia;
const look = () => page.capture(() => page.exposed.redraw());
const caption = () => page.text('caption'), moral = () => page.text('moral');
const by = (ops, style, op) => where(ops, op ? { op, style } : { style });
const textOps = ops => where(ops, { op: 'fillText' });
const near = (o, x, y, d) => o.box && Math.abs(o.box.cx - x) < (d || 40) && Math.abs(o.box.cy - y) < (d || 40);

const litBlocks = ops => by(ops, P.LIT, 'fillRect');
const emptyBlocks = ops => by(ops, P.EMPTY, 'strokeRect');
const litCenter = ops => { const b = litBlocks(ops); return { x: b.reduce((s, o) => s + o.box.cx, 0) / b.length, w: Math.max(...b.map(o => o.box.x + o.box.w)) - Math.min(...b.map(o => o.box.x)) }; };
const nearestSite = x => P.SITES.reduce((bi, s, i) => Math.abs(s.x - x) < Math.abs(P.SITES[bi].x - x) ? i : bi, 0);
// what each slot says / who says it / how
const slotLine = (ops, r) => textOps(ops).find(o => o.text === P.LINES[r] && near(o, P.SLOT[r].x, 540));
const slotRole = (ops, r) => textOps(ops).find(o => o.text === P.ROLES[r] && near(o, P.SLOT[r].x, 470));
const slotName = (ops, r) => textOps(ops).find(o => P.PEOPLE.includes(o.text) && near(o, P.SLOT[r].x, 720));
const figuresAt = (ops, r) => ops.filter(o => o.op === 'stroke' && P.COLORS.includes(o.style) && o.box && o.box.h > 40 && near(o, P.SLOT[r].x, 650, 60));
const yawns = ops => ops.filter(o => o.op === 'fill' && P.COLORS.includes(o.style) && o.box && Math.abs(o.box.cy - P.YAWN_Y) < 20);
const scriptOf = ops => P.ROLES.map((_, r) => { const a = slotRole(ops, r), b = slotLine(ops, r); return a && b ? a.text + '|' + b.text + '|' + Math.round(b.box.cx) : 'missing'; }).join(';');
const castOf = ops => P.ROLES.map((_, r) => { const n = slotName(ops, r); return n ? n.text : '?'; });

// ① 一开始
page.run(100);
let ops = look();
check(P.moves === 0, '① 一开始还没搬过家');
check(litBlocks(ops).length === 9 && emptyBlocks(ops).length === 6 * 9, '① 七座城，一座亮着（' + litBlocks(ops).length / 9 + '），六座空着（' + emptyBlocks(ops).length / 9 + '）');
const site0 = nearestSite(litCenter(ops).x);
check(site0 === P.site, '① 亮的那一座就在第 ' + (site0 + 1) + ' 个位置');
const water = by(ops, P.WATER, 'stroke');
check(water.length === 7 && water.filter(o => o.alpha === 1).length === 1, '① 七座城各有一条河，只有住人那座的河是亮的');
check(P.ROLES.every((_, r) => slotRole(ops, r) && slotLine(ops, r)), '① 八个角色，每个头上一句台词');
const cast0 = castOf(ops);
check(new Set(cast0).size === 8 && !cast0.includes('?'), '① 八个人各演一个：' + cast0.join(' '));
check(P.ROLES.every((_, r) => figuresAt(ops, r).length >= 1), '① 每个角色位置上都站着一个人');
const y0 = yawns(ops);
check(y0.length === 8 && new Set(y0.map(o => o.style)).size === 8, '① 八张嘴，八个颜色');
check(new Set(y0.map(o => o.box.w.toFixed(1) + 'x' + o.box.h.toFixed(1))).size === 1, '① 打的是同一个哈欠（大小一样）');
check(/每次只住一座/.test(caption()), '① 说明：「' + caption().slice(0, 24) + '…」');
check(/同样的场景/.test(moral()) && /口音/.test(moral()), '① moral：「' + moral() + '」');

const script0 = scriptOf(ops);
const fonts0 = P.ROLES.map((_, r) => slotLine(ops, r).font);
const yawnShape0 = y0[0].box.w.toFixed(1) + 'x' + y0[0].box.h.toFixed(1);
const litW0 = litCenter(ops).w;

// ② 搬家
page.click('move');
ops = look();
check(P.moves === 1, '② 搬了一次');
check(litBlocks(ops).length === 9 && emptyBlocks(ops).length === 54, '② 还是只亮一座');
const site1 = nearestSite(litCenter(ops).x);
check(site1 !== site0, '② 亮的换了一座（第 ' + (site0 + 1) + ' → 第 ' + (site1 + 1) + ' 个）');
check(Math.abs(litCenter(ops).w - litW0) > 10, '② 新城的朝向不一样（占地宽 ' + litW0.toFixed(0) + ' → ' + litCenter(ops).w.toFixed(0) + '）');

// ③ 戏没变
check(scriptOf(ops) === script0, '③ 角色、台词、位置一字不差');
const y1 = yawns(ops);
check(y1.length === 8 && y1.every(o => o.box.w.toFixed(1) + 'x' + o.box.h.toFixed(1) === yawnShape0), '③ 还是同一个哈欠');

// ④ 演员变了
const cast1 = castOf(ops);
check(cast1.every((n, r) => n !== cast0[r]), '④ 每个位置都换了人：' + cast1.join(' '));
const couple = c => [c[6], c[7]].sort().join('+');
check(couple(cast1) !== couple(cast0), '④ 一家人换了搭配（' + couple(cast0) + ' → ' + couple(cast1) + '）');
const fonts1 = P.ROLES.map((_, r) => slotLine(ops, r).font);
check(fonts1.every((f, r) => f !== fonts0[r]), '④ 同一句台词，口音换了（每个位置的字体都变了）');
check(P.ROLES.every((_, r) => figuresAt(ops, r).length >= 1 && figuresAt(ops, r)[0].style === P.COLORS[P.PEOPLE.indexOf(cast1[r])]), '④ 站着的人跟脚下的名字对得上');
check(/第 1 次搬家/.test(caption()) && /换了职业/.test(caption()) && /换了妻子/.test(caption()), '④ 说明：「' + caption().slice(0, 30) + '…」');

// ⑥ moral
check(/只有埃乌特洛比亚始终不变/.test(moral()), '⑥ 搬过以后 moral：「' + moral() + '」');

// ⑤ 一辈子不重做
const sites = [site0, site1];
for (let k = 2; k <= 7; k++){ page.click('move'); ops = look(); sites.push(nearestSite(litCenter(ops).x)); }
check(P.history.every(h => h.length === 8 && new Set(h).size === 8), '⑤ 搬七次：每个人演过八个不同的角色，没人重做');
check(scriptOf(ops) === script0, '⑤ 七次以后戏还是那出');
check(sites.every((s, i) => i === 0 || s !== sites[i - 1]), '⑤ 每次都搬到另一座：' + sites.map(s => s + 1).join('→'));
check(!/轮回/.test(caption()), '⑤ 七次之内说明不提轮回');
page.click('move'); ops = look();
check(P.history.every(h => h.length === 9 && h[8] === h[0]), '⑤ 第八次才回到第一份活儿');
check(/第 8 次搬家/.test(caption()) && /轮回/.test(caption()) && /极少有人/.test(caption()), '⑤ 说明跟着变：「' + caption().slice(0, 30) + '…」');
check(scriptOf(ops) === script0 && litBlocks(ops).length === 9, '⑤ 戏还是那出，城还是只亮一座');

// ⑦ 动效
const yawnSnap = o => yawns(o).map(q => q.box.h.toFixed(2)).join(',');
const windSnap = o => by(o, P.WIND, 'stroke').map(q => q.points.map(p => p.x.toFixed(2)).join('/')).join(',');
let a0 = look(); page.run(700); let a1 = look();
check(yawnSnap(a0).length > 0 && windSnap(a0).length > 0, '⑦ 读到了哈欠和风');
if (REDUCE){ check(yawnSnap(a0) === yawnSnap(a1), '⑦ 减少动效：哈欠不动'); check(windSnap(a0) === windSnap(a1), '⑦ 减少动效：风不晃'); }
else { check(yawnSnap(a0) !== yawnSnap(a1), '⑦ 正常动效：哈欠一张一合'); check(windSnap(a0) !== windSnap(a1), '⑦ 正常动效：风在晃'); }

console.log(fail ? fail + ' 条没过' : '全过');
process.exit(fail ? 1 : 0);
