// 奥利维亚。2026-12-11，用 canvas-spy 从画出来的东西里读：好话、好话底下的东西、只要好的、描述那个洞。
// 先列看的人应该看见什么，再测机关：
// ① 照实说：三格都在——宫殿（金窗、流苏垫）、白孔雀、喷水嘴；鞍具店、三个编席的妇女、水车；河口、三条独木舟各一盏灯、船上的女人
// ② 暗的那一面一开始就在：煤烟、拖车和被挤的人、齿轮、一排手、梦游的人、「哈」，都画了，但是淡的
// ③ 点一格：那一格的暗面变成实的、标签出来，说明是那一对；别的两格的暗面还是淡的；再点一次收回去
// ④ 只要好的：三格的东西全没了（好的暗的都没了）；一个黑洞、苍蝇；说明是黑洞那句
// ⑤ 描述这个洞：只在「只要好的」之后按得动；洞旁的词正好是书里那四个，不多不少，没有一个好词
// ⑥ 照实说：回到三格，暗面又是淡的；最后一句只在描述了洞之后出现
// ⑦ 正常动效时水车、齿轮、苍蝇在动；减少动效时不动
// 跑法：node tests/olivia_test.js        减少动效：REDUCE=1 node tests/olivia_test.js
// 变异：node tests/canvas-spy-mutate.js --env REDUCE=1 -- node tests/olivia_test.js
const path = require('path');
const { loadPage, where } = require('./canvas-spy');

const REDUCE = process.env.REDUCE === '1';
const W = 1600, H = 1000;

const page = loadPage(path.join(__dirname, '..', 'cities', 'olivia.html'), {
  reducedMotion: REDUCE,
  viewport: { width: W, height: H },
  expose: { 'st = SC.stage(cv, W, H, draw);': '{ redraw: () => st.redraw() }' },
  mutations: [
    ["        ctx.save(); ctx.globalAlpha = focus === i ? 1 : .3; DARK[i](ctx, t); ctx.restore();", "        if (focus === i) DARK[i](ctx, t);"],   // 0 暗面平时不画
    ["        ctx.save(); ctx.globalAlpha = focus === i ? 1 : .3; DARK[i](ctx, t); ctx.restore();", "        DARK[i](ctx, t);"],                    // 1 暗面一直是实的
    ["    for (let i = 0; i < 28; i++){ const a = r() * 6.283, d = Math.sqrt(r());", "    for (let i = 0; i < 0; i++){ const a = r() * 6.283, d = Math.sqrt(r());"], // 2 洞里没苍蝇
    ["  const HOLE_WORDS = ['煤粉', '刺耳的车轮声', '反复的动作', '讥讽'];", "  const HOLE_WORDS = ['煤粉', '刺耳的车轮声', '反复的动作', '孔雀'];"], // 3 拿好词描述洞
    ["  const HOLE_WORDS = ['煤粉', '刺耳的车轮声', '反复的动作', '讥讽'];", "  const HOLE_WORDS = ['煤粉', '刺耳的车轮声', '反复的动作'];"],      // 4 少一个词
    ["    document.getElementById('describe').disabled = mode !== 'only';", "    document.getElementById('describe').disabled = false;"], // 5 照实说时也能描述洞
    ["      hole(ctx, t);", "      hole(ctx, t); BRIGHT.forEach(f => f(ctx, t));"],                                   // 6 洞上还留着好的那一半
    // 没做：只拿掉 setMode 里守门的那一行——按钮灰着点不到它，跟原来等价。
    ["    focus = focus === i ? -1 : i;", "    focus = i;"],                                                               // 7 再点收不回去
    ["  const WEAVERS = [[660, 700], [720, 700], [780, 700]];", "  const WEAVERS = [[660, 700], [720, 700]];"],         // 8 两个编席的妇女
    ["      ctx.fillStyle = LAMP; ctx.beginPath(); ctx.arc(x - 40, y - 30 + bob, 9, 0, 6.283); ctx.fill();", ""],          // 9 船上没灯
    ["    mode = m; focus = -1;", "    mode = m;"],                                                                       // 10 换回照实说还停在刚才那格
    ["    for (let k = 0; k < 6; k++){ const a = t + k * 1.047;", "    for (let k = 0; k < 6; k++){ const a = performance.now() / 500 + k * 1.047;"], // 11 减少动效时水车还在转
    ["ctx.arc(f.x + 10 * Math.sin(t * 5 + f.ph), f.y + 8 * Math.cos(t * 4 + f.ph), 5, 0, 6.283)", "ctx.arc(f.x, f.y, 5, 0, 6.283)"], // 12 正常动效时苍蝇不动
    ["    0: '他讲镶金的宫殿", "    1: '他讲镶金的宫殿"],                                                                 // 13 说明对错了格
  ],
});

let fail = 0; const check = (ok, msg) => { console.log((ok ? '✓ ' : '✗ ') + msg); if (!ok) fail++; };
const P = page.window.__olivia;
const doc = page.document;
const cv = doc.getElementById('c');
const R = cv.getBoundingClientRect(), sx = R.width / W, sy = R.height / H;

const look = () => page.capture(() => page.exposed.redraw());
const caption = () => page.text('caption'), moral = () => page.text('moral');
const clickAt = (x, y) => page.click('c', x * sx, y * sy);
const texts = ops => where(ops, { op: 'fillText' }).map(o => o.text);
const by = (ops, style, op) => where(ops, op ? { op, style } : { style });
const inPanel = (o, i) => o.box && o.box.x + o.box.w / 2 >= P.PANELS[i].x0 - 40 && o.box.x + o.box.w / 2 < P.PANELS[i].x1 + 40;
// Everything drawn in one of the panel styles, bright or dark.
const BRIGHT = ['GILD', 'TASSEL', 'FOUNTAIN', 'PEACOCK', 'SADDLE', 'WEAVER', 'MILL', 'CANOE', 'LAMP', 'SINGER'].map(k => P[k]);
const DARK = { 0: [P.SOOT, P.CART, P.SQUEEZED], 1: [P.GEAR, P.HAND], 2: [P.SLEEPER, P.LAUGH] };
const darkOps = (ops, i) => ops.filter(o => DARK[i].includes(o.style) && o.op !== 'save' && o.op !== 'restore');
const figures = (ops, style) => by(ops, style, 'stroke').filter(o => o.box && o.box.h > 22);
const PANEL_CLICK = [[300, 500], [800, 500], [1300, 500]];

// ① 照实说
page.run(100);
let ops = look();
check(P.mode === 'tell' && P.focus === -1, '① 一开始是照实说，哪格都没点');
check(by(ops, P.GILD, 'strokeRect').length === 4 && by(ops, P.TASSEL, 'fillRect').length === 4, '① 宫殿四扇金窗，每扇窗前一块流苏垫');
check(by(ops, P.PEACOCK, 'fill').length >= 1 && by(ops, P.FOUNTAIN, 'stroke').length === 6, '① 白孔雀、转着的喷水嘴');
check(by(ops, P.SADDLE, 'fillRect').length === 1 && figures(ops, P.WEAVER).length === 3, '① 鞍具店、三个编席的妇女（' + figures(ops, P.WEAVER).length + '）');
check(by(ops, P.MILL, 'stroke').length === 7, '① 运河推着的水车（轮一圈＋六根辐）');
check(by(ops, P.CANOE, 'fill').length === 3 && by(ops, P.LAMP, 'fill').length === 3 && figures(ops, P.SINGER).length === 3, '① 三条独木舟、各一盏灯、各一个女人');
const T0 = texts(ops);
const brightWords = ['镶金的宫殿', '开屏的白孔雀', '喷水嘴', '鞍具店', '编席的妇女', '运河推水车', '提灯的独木舟', '唱歌的女人'];
check(brightWords.every(w => T0.includes(w)), '① 好话的标签：' + (brightWords.filter(w => !T0.includes(w)).map(w => '缺' + w).join(' ') || '都在'));
check(/只讲好的/.test(caption()), '① 说明：「' + caption() + '」');
check(/不能用别的话/.test(moral()), '① moral：「' + moral() + '」');

// ② 暗面一开始就在，淡的
for (let i = 0; i < 3; i++){
  const d = darkOps(ops, i);
  check(d.length > 0 && d.every(o => o.alpha > .2 && o.alpha < .4), '② 第 ' + (i + 1) + ' 格的暗面画了，是淡的（' + d.length + ' 笔，alpha ' + [...new Set(d.map(o => o.alpha.toFixed(2)))].join('/') + '）');
}
check(figures(ops, P.SLEEPER).length === P.SLEEPERS.length && T0.filter(t => t === '哈').length === 1, '② 梦游的人 ' + figures(ops, P.SLEEPER).length + ' 个，黑地方一个「哈」');
check(!['煤粉和油烟', '铣床齿轮', '黑暗里的大笑'].some(w => T0.includes(w)), '② 没点之前暗面没有标签');

// ③ 点一格
const pairs = [/宫殿/, /鞍具店/, /提着灯/];
const evoked = [/煤粉和油烟/, /千万只手/, /梦游/];
for (let i = 0; i < 3; i++){
  clickAt(...PANEL_CLICK[i]);
  ops = look();
  const mine = darkOps(ops, i), others = [0, 1, 2].filter(j => j !== i).flatMap(j => darkOps(ops, j));
  check(P.focus === i && mine.length > 0 && mine.every(o => o.alpha === 1), '③ 点第 ' + (i + 1) + ' 格：它的暗面是实的');
  check(others.length > 0 && others.every(o => o.alpha < .4), '③ 　别的两格暗面还是淡的');
  check(pairs[i].test(caption()) && evoked[i].test(caption()), '③ 　说明是这一对：「' + caption().slice(0, 18) + '…」');
}
const T2 = texts(ops);
check(['梦游似的人涌向市郊', '黑暗里的大笑'].every(w => T2.includes(w)) && !T2.includes('煤粉和油烟'), '③ 只有点到的那格出暗面标签');
clickAt(...PANEL_CLICK[2]);
ops = look();
check(P.focus === -1 && darkOps(ops, 2).every(o => o.alpha < .4) && /只讲好的/.test(caption()), '③ 再点一次收回去');
clickAt(800, 60);
check(P.focus === -1, '③ 点三格外面没反应');

// ⑤（一）描述只在「只要好的」之后
check(doc.getElementById('describe').disabled, '⑤ 照实说时「描述这个洞」按不动');
page.click('describe');
check(P.mode === 'tell', '⑤ 硬点也还在照实说');

// ④ 只要好的
clickAt(...PANEL_CLICK[0]);
page.click('only');
ops = look();
check(P.mode === 'only' && P.focus === -1, '④ 换到只要好的');
const leftovers = ops.filter(o => BRIGHT.includes(o.style) || [0, 1, 2].some(i => DARK[i].includes(o.style)));
check(leftovers.length === 0, '④ 三格的东西全没了，好的暗的都没了（剩 ' + leftovers.length + ' 笔）');
const holes = by(ops, P.HOLE, 'fill');
check(holes.length === 1 && holes[0].box.w > 600 && holes[0].box.h > 400, '④ 一个黑洞');
const flies = by(ops, P.FLY, 'fill');
check(flies.length === P.FLIES.length && flies.length >= 20 && flies.every(o => o.box.x > holes[0].box.x && o.box.x + o.box.w < holes[0].box.x + holes[0].box.w), '④ 苍蝇 ' + flies.length + ' 只，都在洞上');
check(/爬满苍蝇/.test(caption()) && /黑洞/.test(caption()), '④ 说明：「' + caption() + '」');
check(!doc.getElementById('describe').disabled, '④ 这时「描述这个洞」能按了');
check(!/虚假/.test(moral()), '④ 最后一句还没出来');
clickAt(...PANEL_CLICK[1]);
check(P.focus === -1 && P.mode === 'only', '④ 洞上点哪格都没反应');

// ⑤ 描述这个洞
page.click('describe');
ops = look();
const T3 = texts(ops).filter(t => t !== '奥利维亚');
check(P.mode === 'described', '⑤ 描述了这个洞');
check(T3.slice().sort().join() === ['煤粉', '刺耳的车轮声', '反复的动作', '讥讽'].sort().join(), '⑤ 洞旁的词正好是书里那四个：' + T3.join('、'));
check(!T3.some(t => brightWords.includes(t) || /孔雀|宫殿|独木舟|鞍具|编席/.test(t)), '⑤ 没有一个好词');
check(by(ops, P.HOLE, 'fill').length === 1 && by(ops, P.FLY, 'fill').length === P.FLIES.length, '⑤ 洞和苍蝇还在');
check(/借煤粉/.test(caption()), '⑤ 说明：「' + caption() + '」');
check(/虚假永远不在于词语，而在于事物自身/.test(moral()), '⑤ moral：「' + moral() + '」');

// ⑥ 照实说
page.click('tell');
ops = look();
check(P.mode === 'tell' && P.focus === -1, '⑥ 回到照实说，哪格都没点');
check(by(ops, P.HOLE, 'fill').length === 0 && by(ops, P.GILD, 'strokeRect').length === 4 && figures(ops, P.WEAVER).length === 3 && by(ops, P.LAMP, 'fill').length === 3, '⑥ 洞没了，三格回来了');
check([0, 1, 2].every(i => darkOps(ops, i).length > 0 && darkOps(ops, i).every(o => o.alpha < .4)), '⑥ 暗面又是淡的，还在');
check(!/虚假/.test(moral()) && doc.getElementById('describe').disabled, '⑥ 最后一句收起来，「描述」又按不动');

// ⑦ 动效
const millSnap = o => by(o, P.MILL, 'stroke').filter(q => q.points && q.points.length === 2).map(q => q.points[1].x.toFixed(2)).join(',');
const gearSnap = o => by(o, P.GEAR, 'stroke').filter(q => q.points && q.points.length === 2).map(q => q.points[1].x.toFixed(2)).join(',');
let a0 = look(); page.run(400); let a1 = look();
const m0 = millSnap(a0), m1 = millSnap(a1), g0 = gearSnap(a0), g1 = gearSnap(a1);
page.click('only');
const f0 = by(look(), P.FLY, 'fill').map(q => q.box.x.toFixed(2)).join(','); page.run(400);
const f1 = by(look(), P.FLY, 'fill').map(q => q.box.x.toFixed(2)).join(',');
check(m0.length > 0 && g0.length > 0 && f0.length > 0, '⑦ 读到了水车、齿轮、苍蝇');
if (REDUCE){ check(m0 === m1, '⑦ 减少动效：水车不转'); check(g0 === g1, '⑦ 减少动效：齿轮不转'); check(f0 === f1, '⑦ 减少动效：苍蝇不动'); }
else { check(m0 !== m1, '⑦ 正常动效：水车在转'); check(g0 !== g1, '⑦ 正常动效：齿轮在转'); check(f0 !== f1, '⑦ 正常动效：苍蝇在飞'); }

console.log(fail ? fail + ' 条没过' : '全过');
process.exit(fail ? 1 : 0);
