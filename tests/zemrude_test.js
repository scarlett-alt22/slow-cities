// 珍茹德。2026-12-07，用 canvas-spy 从画出来的东西里读：哪一层亮、高处是填色还是只剩轮廓、墙根积了多少、地下有没有出来。
// 先列看的人应该看见什么，再测机关：
// ① 开头：高处和路面都半亮，地下看不见；说明问你怎么走；moral 说没法说哪种更真
// ② 昂头走：窗台、飘动的窗帘、喷泉都亮，路面暗下去
// ③ 低头走：路面、水沟、下水道口的盖子、鱼鳞、废纸都亮；高处只剩虚线轮廓，写着「别人的记忆」，窗帘一块颜色都没有
// ④ 落地以前两种都走得了，moral 不变：没有哪一种更真
// ⑤ 过一天：墙根积起前一天的愁闷，一天比一天高；落地以前过一天不改你的视线
// ⑥ 第三天：视线顺着排水管落到路面（排水管上有一道虚线）；moral 换成「迟早都会」
// ⑦ 落地以后再昂头：上不去，说明说视线又滑回来、高处靠别人的记忆
// ⑧ 第五天：地窖、地基、水井出来了；说明说目光投进地下；moral 说反过来的情形罕见
// ⑨ 正常动效时窗帘在动；减少动效时不动
// 跑法：node tests/zemrude_test.js        减少动效：REDUCE=1 node tests/zemrude_test.js
// 变异：node tests/canvas-spy-mutate.js --env REDUCE=1 -- node tests/zemrude_test.js
const path = require('path');
const { loadPage, where } = require('./canvas-spy');

const REDUCE = process.env.REDUCE === '1';
const W = 1600, H = 1000;

const page = loadPage(path.join(__dirname, '..', 'cities', 'zemrude.html'), {
  reducedMotion: REDUCE,
  viewport: { width: W, height: H },
  expose: { 'st = SC.stage(cv, W, H, draw);': '{ redraw: () => st.redraw() }' },
  mutations: [
    ["const settled = () => day >= SETTLE;", "const settled = () => false;"],                                                          // 0 视线永远不落地
    ["    if (settled()){ gaze = day >= DEEP ? 'below' : 'down'; lastCap = 'slid'; }", "    if (false){}"],                         // 1 落地以后还抬得起头
    ["down:    { high: .45, mem: true,  street: 1,   under: 0 }", "down:    { high: .45, mem: false, street: 1,   under: 0 }"],    // 2 低头时高处照样填色
    ["null:    { high: .55, mem: false, street: .55, under: 0 }", "null:    { high: .55, mem: false, street: .55, under: 1 }"],    // 3 一开头地下就看得见
    ["const hgt = Math.min(70, 12 * day);", "const hgt = 12;"],                                                                     // 4 愁闷不越积越多
    ["up:      { high: 1,   mem: false, street: .2,  under: 0 }", "up:      { high: 1,   mem: false, street: 1,   under: 0 }"],    // 5 昂头时路面照样亮
    ["    if (day >= DEEP){ gaze = 'below'; lastCap = 'deep'; }\n", "    if (false){}\n"],                                           // 6 永远不看进地下
    ["const sway = (st && st.reduce) ? 0 : Math.sin(t * 1.6);", "const sway = Math.sin(performance.now() / 700);"],                // 7 减少动效时还在动（绕过舞台的钟）
    ["const sway = (st && st.reduce) ? 0 : Math.sin(t * 1.6);", "const sway = 0;"],                                               // 8 正常动效时不动
    ["SCALES.forEach(s => {", "[].forEach(s => {"],                                                                                 // 9 路面上没有鱼鳞
    ["    if (settled()){\n      ctx.save(); ctx.strokeStyle = C.lamp;", "    if (false){\n      ctx.save(); ctx.strokeStyle = C.lamp;"], // 10 落地不顺着排水管
    ["'你没法说这一种风貌比那一种更真实。'", "'低着头看到的，才是真的珍茹德。'"],                                                          // 11 说成一种更真
    ["    else lastCap = 'day';", "    else { gaze = 'down'; lastCap = 'day'; }"],                                                  // 12 一过天就落地
  ],
});

let fail = 0; const check = (ok, msg) => { console.log((ok ? '✓ ' : '✗ ') + msg); if (!ok) fail++; };
const P = page.window.__zemrude;
const K = P.colours;

const look = () => page.capture(() => page.exposed.redraw());
const caption = () => page.text('caption'), moral = () => page.text('moral');
const high = o => o.box && o.box.cy < P.STREET;
const onStreet = o => o.box && o.box.cy >= P.STREET && o.box.cy < P.KERB;
const under = o => o.box && o.box.cy >= P.KERB;
const brightest = (ops, style, region) => Math.max(0, ...where(ops, { style }).filter(region).map(o => o.alpha));
const curtainFill = ops => Math.max(0, ...P.CURTAIN.map(c => brightest(where(ops, { op: 'fill' }), c, high)));
const streetThings = ops => [K.DRAIN, K.SCALE, K.PAPER].map(c => brightest(ops, c, onStreet));
const underThings = ops => [K.CELLAR, K.FOUND, K.WELL].map(c => brightest(ops, c, under));
const gloomHeight = ops => Math.max(0, ...where(ops, { op: 'fill', style: K.GLOOM }).map(o => o.box.h));
const pipeTrace = ops => where(ops, { op: 'stroke', dashed: true }).filter(o => o.box && Math.abs(o.box.cx - (P.PIPE_X + 5)) < 2 && o.box.h > 300 && o.alpha > .5);

// ① 开头
page.run(100);
let ops = look();
check(P.gaze === null && /怎么走/.test(caption()), '① 说明：「' + caption() + '」');
check(underThings(ops).every(a => a <= .05), '① 地下看不见：' + underThings(ops).join(','));
check(curtainFill(ops) > .4 && streetThings(ops).every(a => a > .4), '① 高处和路面都半亮');
check(/没法说/.test(moral()) && /更真实/.test(moral()), '① moral：「' + moral() + '」');

// ② 昂头走
page.click('up'); ops = look();
check(curtainFill(ops) > .95, '② 窗帘亮：' + curtainFill(ops));
check(brightest(ops, P.SILL, high) > .95, '② 窗台亮');
check(where(ops, { op: 'stroke', style: P.WATER }).filter(o => high(o) && o.alpha > .95).length === 3, '② 喷泉三股水');
check(streetThings(ops).every(a => a < .3), '② 路面暗下去：' + streetThings(ops).join(','));
check(/窗台/.test(caption()) && /窗帘/.test(caption()) && /喷泉/.test(caption()), '② 说明：「' + caption() + '」');
const m2 = moral();

// ⑨ 窗帘（昂头时看）
const curtains = () => where(look(), { op: 'fill', style: P.CURTAIN[0] }).filter(high).map(o => o.points.map(q => q.x.toFixed(2)).join(',')).join('|');
const c0 = curtains(); page.run(500); const c1 = curtains();
if (REDUCE) check(c0.length > 0 && c0 === c1, '⑨ 减少动效：窗帘不动');
else check(c0.length > 0 && c0 !== c1, '⑨ 正常动效：窗帘在动');

// ③ 低头走
page.click('down'); ops = look();
check(streetThings(ops).every(a => a > .95), '③ 下水道口的盖子、鱼鳞、废纸都亮：' + streetThings(ops).join(','));
check(where(ops, { op: 'fill', style: K.SCALE }).filter(onStreet).length >= 10, '③ 鱼鳞 ' + where(ops, { op: 'fill', style: K.SCALE }).filter(onStreet).length + ' 片');
check(curtainFill(ops) === 0 && brightest(ops, P.SILL, high) === 0, '③ 高处没有一块窗帘、窗台的颜色');
check(where(ops, { op: 'strokeRect', dashed: true }).filter(high).length >= 30, '③ 高处只剩虚线轮廓');
check(where(ops, { op: 'fillText', text: /别人的记忆/ }).some(o => high(o) && o.alpha > .3), '③ 写着「别人的记忆」');
check(/水沟/.test(caption()) && /鱼鳞/.test(caption()) && /别人的记忆/.test(caption()), '③ 说明：「' + caption() + '」');

// ④ 两种都走得了，没有哪种更真
check(moral() === m2 && /没法说/.test(moral()), '④ 昂头、低头 moral 一样：「' + moral() + '」');

// ⑤ 过一天
page.click('up'); page.click('day'); ops = look();
const g1 = gloomHeight(ops);
check(g1 > 0 && /愁闷/.test(caption()), '⑤ 第一天墙根积了 ' + g1.toFixed(0) + '：「' + caption() + '」');
check(P.gaze === 'up' && curtainFill(ops) > .95, '⑤ 落地以前，过一天你还昂着头');
page.click('day'); ops = look();
const g2 = gloomHeight(ops);
check(g2 > g1, '⑤ 第二天更高：' + g1.toFixed(0) + ' → ' + g2.toFixed(0));
check(pipeTrace(ops).length === 0, '⑤ 排水管上还没有视线');

// ⑥ 第三天落地
page.click('day'); ops = look();
check(P.day === P.SETTLE && P.gaze === 'down', '⑥ 第 ' + P.day + ' 天视线落到路面');
check(pipeTrace(ops).length === 1, '⑥ 顺着排水管下来的那一道');
check(/排水管/.test(caption()) && /石子/.test(caption()), '⑥ 说明：「' + caption() + '」');
check(/迟早/.test(moral()), '⑥ moral：「' + moral() + '」');

// ⑦ 落地以后再昂头
page.click('up'); ops = look();
check(P.gaze === 'down' && curtainFill(ops) === 0, '⑦ 抬不上去，高处还是只剩轮廓');
check(/滑回/.test(caption()) && /别人的记忆/.test(caption()), '⑦ 说明：「' + caption() + '」');

// ⑧ 第五天
check(underThings(look()).every(a => a <= .05), '⑧ 第五天以前地下还看不见');
page.click('day'); page.click('day'); ops = look();
check(P.day === P.DEEP && P.gaze === 'below', '⑧ 第 ' + P.day + ' 天');
check(underThings(ops).every(a => a > .95), '⑧ 地窖、地基、水井都出来了：' + underThings(ops).join(','));
check(where(ops, { op: 'fillRect', style: K.CELLAR }).filter(under).length === P.CELLARS.length, '⑧ 地窖 ' + P.CELLARS.length + ' 间');
check(/地窖/.test(caption()) && /地基/.test(caption()) && /水井/.test(caption()), '⑧ 说明：「' + caption() + '」');
check(/罕见/.test(moral()), '⑧ moral：「' + moral() + '」');
page.click('up');
check(P.gaze === 'below' && /滑回/.test(caption()), '⑧ 这时再昂头也上不去');

console.log(fail ? fail + ' 条没过' : '全过');
process.exit(fail ? 1 : 0);
