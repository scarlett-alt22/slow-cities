// 潘特熙莱雅。2026-12-03，用 canvas-spy 从画出来的东西里读：路上的地名、地平线上的阴影和尖顶、路人的手、窗口的灯。
// 先列看的人应该看见什么，再测机关：
// ① 开头：木板钉的围墙和铁皮小屋，路人在，天没黑，一扇亮着的窗也没有
// ② 往前走十段：照书里的次序把那几种地方走一遍
// ③ 再走三百段：每段都是书里那几种之一，没有连着两段一样，巷子尽头一定是荒野；画布上从来没有「城墙」「城门」「市中心」
// ④ 地平线上的阴影和身后的尖顶：走到哪、走一半、天黑以后，位置大小一笔不变
// ⑤ 问路：六问六答照书里的次序；指地平线时手朝前，指尖顶时手朝后，说话时手不动
// ⑥ 该离开了：入夜，窗口亮起来，一段密一段疏；再问路只有那个说不清的手势；往城外走多远都还是那几种地方
// ⑦ 从头再来：回到开头，天又亮了
// ⑧ 减少动效时画面不动；正常时游艺场的摩天轮在转
// 跑法：node tests/penthesilea_test.js        减少动效：REDUCE=1 node tests/penthesilea_test.js
// 变异：node tests/canvas-spy-mutate.js -- node tests/penthesilea_test.js
const path = require('path');
const { loadPage, where } = require('./canvas-spy');

const REDUCE = process.env.REDUCE === '1';
const W = 1600, H = 1000, G = 760, HZ = 560;
const NAMES = ['木板钉的围墙和铁皮小屋', '背靠背的暗色房子', '高高低低的门面', '说不清的地方', '工场和仓库', '墓地', '有摩天轮的游艺场', '屠宰场', '挤满小铺子的巷子', '荒野'];
const FORBID = /城墙|城门|市中心|城里|城外|城中/;

const page = loadPage(path.join(__dirname, '..', 'cities', 'penthesilea.html'), {
  reducedMotion: REDUCE,
  viewport: { width: W, height: H },
  expose: { 'st = SC.stage(document.getElementById(\'c\'), W, H, draw);': '{ redraw: () => st.redraw() }' },
  mutations: [
    ["if (prev === LANE) kk = WASTE;\n    else {", "{"],                                                             // 0 巷子尽头不一定是荒野
    ["while (kk === prev)", "while (false)"],                                                                        // 1 可以连着两段一样
    ["ctx.ellipse(SHADOW.x, HZ", "ctx.ellipse(SHADOW.x - seg * 40, HZ"],                                             // 2 阴影越走越近
    ["if (i < KINDS.length) return i;", "if (i < 1) return i;"],                                                      // 3 开头不照书里的次序
    ["ctx.fillStyle = C.dim; ctx.fillText(KINDS[kk].name, W / 2, G + 14);", "ctx.fillStyle = C.dim; ctx.fillText(KINDS[kk].name, W / 2, G + 14); if (i > 150) ctx.fillText('市中心', 200, 200);"], // 4 走远了出现市中心
    ["const night = () => leaving;", "const night = () => true;"],                                                   // 5 一开始就是夜里
    ["p = dense(i) ? .85 : .12", "p = .5"],                                                                          // 6 灯不分疏密
    ["ASKS[asks % ASKS.length]", "ASKS[(asks * 2) % ASKS.length]"],                                                   // 7 问答次序乱了
    ["if (arm === 'behind') ctx.lineTo(sx - 70", "if (arm === 'behind') ctx.lineTo(sx + 70"],                         // 8 指尖顶时手朝前
    ["lastAsk = leaving ? LEAVING_ASK :", "lastAsk = false ? LEAVING_ASK :"],                                         // 9 离开时还照原来那几句答
    ["a0 = (st && st.reduce) ? 0 : t * .25", "a0 = performance.now() / 4000"],                                        // 10 减少动效时摩天轮还在转
    ["reset(); ui(); st.redraw();", "seg = 0; from = 0; moveAt = -1; asks = 0; lastAsk = null; ui(); st.redraw();"],   // 11 从头再来天不亮
  ],
});

let fail = 0; const check = (ok, msg) => { console.log((ok ? '✓ ' : '✗ ') + msg); if (!ok) fail++; };
const V = page.cssVars, LAMP = V['--lamp'], INK = V['--ink'], DIM = V['--dim'];
const P = page.window.__pen;

function look(){
  const ops = page.capture(() => page.exposed.redraw());
  const texts = where(ops, { op: 'fillText' }).map(o => o.text);
  // the label of the stretch you are standing in: drawn at the middle of the screen
  const here = where(ops, { op: 'fillText', test: o => NAMES.includes(o.text) && o.box && Math.abs(o.box.cx - W / 2) < 40 }).map(o => o.text);
  const far = where(ops, { test: o => o.box && o.style === DIM && o.alpha < .9 && o.box.y + o.box.h <= HZ + 1 && o.box.cy < HZ });
  const windows = where(ops, { op: 'fillRect', style: LAMP });
  const arm = where(ops, { op: 'stroke', style: LAMP, test: o => o.lineWidth === 4 });
  return { ops, texts, here, far, windows, arm };
}
const settle = () => page.run(1600, 400);   // 走一段要 1.1 秒；大步跑几帧就够，一帧一帧跑三百段会把内存撑爆
const farSig = v => JSON.stringify(v.far.map(o => [o.op, Math.round(o.box.x), Math.round(o.box.y), Math.round(o.box.w), Math.round(o.box.h)]));
const caption = () => page.text('caption');

// ① 开头
page.run(100);
let v = look();
check(v.here.join() === NAMES[0], '① 开头是「' + v.here.join() + '」');
check(v.windows.length === 0, '① 天没黑，亮着的窗 ' + v.windows.length);
check(!v.texts.some(t => FORBID.test(t)), '① 画布上没有城墙城门市中心');
const far0 = farSig(v);
check(v.far.length >= 4, '① 地平线上看得见阴影和尖顶（' + v.far.length + ' 处）');

// ② 照书里的次序
let seen = [], okFar = true, forbidden = [];
for (let i = 1; i < 10; i++){
  page.click('walk');
  page.run(500, 250); if (farSig(look()) !== far0) okFar = false;       // 走到一半也看一眼
  settle(); v = look();
  seen.push(v.here.join());
  if (farSig(v) !== far0) okFar = false;
}
check(seen.join() === NAMES.slice(1).join(), '② 前十段照书里的次序：' + seen.join('、'));

// ③ 三百段
let okKinds = true, okRepeat = true, okLane = true, prev = NAMES[9], msg3 = '';
for (let i = 0; i < 300; i++){
  page.click('walk'); settle(); v = look();
  const n = v.here.join();
  if (!NAMES.includes(n)){ okKinds = false; msg3 += (P.seg) + ':' + n + '；'; }
  if (n === prev){ okRepeat = false; msg3 += P.seg + '连着两段' + n + '；'; }
  if (prev === NAMES[8] && n !== NAMES[9]){ okLane = false; msg3 += P.seg + '巷子后面是' + n + '；'; }
  v.texts.filter(t => FORBID.test(t)).forEach(t => forbidden.push(P.seg + ':' + t));
  if (farSig(v) !== far0) okFar = false;
  prev = n;
}
check(okKinds && okRepeat && okLane, '③ 三百段都是书里那几种、没有连着两段一样、巷子尽头是荒野' + (msg3 ? '：' + msg3.slice(0, 200) : ''));
check(forbidden.length === 0, '③ 画布上从来没有城墙、城门、市中心（' + forbidden.slice(0, 3).join(' ') + '）');

// ⑤ 问路（先回到开头，在第一段问）
page.click('again'); settle();
const WANT = [['去潘特熙莱雅怎么走', 'vague'], ['城市在哪里', 'none'], ['城市在哪里', 'none'], ['可是城市在哪里', 'ahead'], ['可是城市在哪里', 'behind'], ['走过了城市', 'ahead']];
const SAY = ['就在这里', '每天早上来这里工作', '每天回这里睡觉', '地平线上的一丛阴影', '身后的几个尖顶', '再往前走走看'];
let ok5 = true, msg5 = '';
WANT.forEach(([q, arm], k) => {
  page.click('ask'); v = look();
  const c = caption();
  if (!c.includes(q) || !c.includes(SAY[k])){ ok5 = false; msg5 += k + ':「' + c + '」；'; }
  const a = v.arm[0];
  const dir = !a ? 'none' : (a.points[1].x - a.points[0].x > 20 ? 'ahead' : a.points[1].x - a.points[0].x < -20 ? 'behind' : 'vague');
  // 那个手势本身就说不清朝哪，只要求伸了手；指方向的要朝对；说话时不伸手
  const ok = arm === 'vague' ? !!a : arm === 'none' ? !a : dir === arm;
  if (!ok){ ok5 = false; msg5 += k + ':手 ' + dir + '；'; }
});
check(ok5, '⑤ 六问六答照书里的次序，手朝对的方向' + (msg5 ? '：' + msg5 : ''));

// ⑥ 该离开了
page.click('walk'); settle(); page.click('walk'); settle();
page.click('leave'); v = look();
check(/打听出城的路/.test(caption()) && /入夜/.test(caption()), '⑥ 离开：「' + caption() + '」');
check(farSig(v) === far0, '④ 天黑以后阴影和尖顶还在原处');
page.click('ask');
const c6 = caption();
page.click('ask');
check(/出城/.test(c6) && /那边|这里|相反/.test(c6) && caption() === c6, '⑥ 离开后问路只有那个手势：「' + c6 + '」');
let fracs = [], okKinds6 = true;
for (let i = 0; i < 24; i++){
  page.click('walk'); settle(); v = look();
  if (!NAMES.includes(v.here.join())) okKinds6 = false;
  if (farSig(v) !== far0) okFar = false;
  // windows of the stretch you stand in: lamp rects with their centre on screen
  const all = where(v.ops, { op: 'fillRect', test: o => o.box && o.box.cx > 0 && o.box.cx < W && o.box.cy < G && o.box.cy > HZ - 400 && o.box.w <= 40 && o.box.h <= 40 && (o.style === LAMP || o.style === V['--sky']) });
  const lit = all.filter(o => o.style === LAMP).length;
  if (all.length >= 6) fracs.push(lit / all.length);
}
check(okKinds6 && /往城外走了 24 段/.test(page.text('meter')), '⑥ 往城外走了 24 段，还是那几种地方（' + page.text('meter') + '）');
check(fracs.some(f => f > .6) && fracs.some(f => f < .3), '⑥ 窗口的灯一段密一段疏：' + fracs.map(f => f.toFixed(2)).join(' '));
check(/外面，还有外面吗/.test(page.text('moral')), '⑥ 最后问的是：「' + page.text('moral') + '」');
check(okFar, '④ 走了三百多段、走到一半、天黑，阴影和尖顶一笔没动');

// ⑦ 从头再来
page.click('again'); settle(); v = look();
check(v.here.join() === NAMES[0] && v.windows.length === 0 && !P.leaving && page.text('ask') === '问路', '⑦ 从头再来：回到木板围墙，天亮了');

// ⑧ 动不动（走到游艺场）
for (let i = 0; i < 6; i++){ page.click('walk'); settle(); }
const sig = () => JSON.stringify(look().ops.map(o => [o.op, o.style, o.box ? Math.round(o.box.cx) : 0, o.box ? Math.round(o.box.cy) : 0]));
const s0 = sig(); page.run(2000); const s1 = sig();
if (REDUCE) check(s0 === s1, '⑧ 减少动效：游艺场的摩天轮不动');
else check(s0 !== s1, '⑧ 正常动效：游艺场的摩天轮在转');

console.log(fail ? fail + ' 条没过' : '全过');
process.exit(fail ? 1 : 0);
