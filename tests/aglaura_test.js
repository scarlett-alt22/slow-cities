// 阿格劳拉。2026-12-06，用 canvas-spy 从画出来的东西里读：城有没有颜色、那件东西在哪儿、讲出去的话落在哪儿。
// 先列看的人应该看见什么，再测机关：
// ① 开头：看到的城只有灰——没有那件东西的颜色；「阿格劳拉」写在城上；上面两格记忆，右边那格只有虚线和名字
// ② 那件东西只在第四条街、傍晚六点那一个钟头出现：五条街 × 二十四个钟头里只有这一格有颜色
// ③ 点一个居民：说的是四句里的一句，说明是哪一类
// ④ 讲给可汗听：只有四个选项，就是居民口头常说的那四句，没有输入框
// ⑤ 平常时候讲：那句落进「建在名字上的」那格，说明说的是口头常说的话
// ⑥ 看着那件东西讲：说明说讲不出自己的话；那句照样落进左格；右格还是空的，一个字都没有、没有颜色
// ⑦ 讲完了眼前的东西还在：看见的不因为讲了就没了
// ⑧ 点右格：她早已消逝，无法用言语表述
// ⑨ moral 看见那件东西前后各一句
// ⑩ 正常动效时布在晃；减少动效时不动
// 跑法：node tests/aglaura_test.js        减少动效：REDUCE=1 node tests/aglaura_test.js
// 变异：node tests/canvas-spy-mutate.js --env REDUCE=1 -- node tests/aglaura_test.js
const path = require('path');
const { loadPage, where } = require('./canvas-spy');

const REDUCE = process.env.REDUCE === '1';
const W = 1600, H = 1000;
const AWNING = ['#c0533c', '#d9a441', '#3f8f8a', '#b8577e'], LIGHT = '#ffd98a';
const GREYS = ['#5d5e62', '#68696d', '#727377', '#7c7d80'];

const page = loadPage(path.join(__dirname, '..', 'cities', 'aglaura.html'), {
  reducedMotion: REDUCE,
  viewport: { width: W, height: H },
  expose: { 'st = SC.stage(cv, W, H, draw);': '{ redraw: () => st.redraw() }' },
  mutations: [
    ["const rareNow = () => street === RARE.street && hour === RARE.hour;", "const rareNow = () => street === RARE.street;"],     // 0 那条街上整天都有
    ["const rareNow = () => street === RARE.street && hour === RARE.hour;", "const rareNow = () => hour === RARE.hour;"],          // 1 傍晚六点哪条街都有
    ["lots.push({ x, y, w, h, g: GREYS[Math.floor(r() * GREYS.length)] });", "lots.push({ x, y, w, h, g: r() < .1 ? '#c0533c' : GREYS[Math.floor(r() * GREYS.length)] });"], // 2 平常房子有颜色
    ["document.getElementById('tell').disabled = saysOpen;", "document.getElementById('tell').disabled = saysOpen; if (saysOpen && !document.getElementById('own')){ const f = document.createElement('input'); f.id = 'own'; document.getElementById('say').appendChild(f); }"], // 3 有地方写自己的话
    ["told.push(SAYINGS[i].text);", "told.push(rareNow() ? '一排窗子同时打开，挂出布和灯' : SAYINGS[i].text);"],             // 4 讲得出自己的话
    ["ctx.font = '400 40px ' + C.display; ctx.fillStyle = C.dim; ctx.fillText('长在土地上的阿格劳拉', b.x + 20, b.y + 16);", "ctx.font = '400 40px ' + C.display; ctx.fillStyle = C.dim; ctx.fillText('长在土地上的阿格劳拉', b.x + 20, b.y + 16); if (seenRare) { ctx.fillStyle = '#d9a441'; ctx.fillRect(b.x + 40, b.y + 70, 120, 40); }"], // 5 右格里放进了看见的东西
    ["lastCap = rareNow() ? 'sealed' : 'plain';", "lastCap = 'plain';"],                                                   // 6 看着它讲也不说讲不出
    ["told.push(SAYINGS[i].text);", "if (!rareNow()) told.push(SAYINGS[i].text);"],                                       // 7 讲那件东西的话没落进左格
    ["    if (rareNow()) rare(ctx, t);", "    if (rareNow() && !told.length) rare(ctx, t);"],                              // 8 讲了就看不见了
    ["const sway = (st && st.reduce) ? 0 : Math.sin(t * 1.4);", "const sway = Math.sin(performance.now() / 700);"],      // 9 减少动效时还在晃（绕过舞台的钟）
    ["const sway = (st && st.reduce) ? 0 : Math.sin(t * 1.4);", "const sway = 0;"],                                     // 10 正常动效时不晃
    ["她早已消逝了", "她就在第四条街上"],                                                                                     // 11 右格讲得出来
    ["{ kind: '奇谈怪论', text: '阿格劳拉的钟走得慢，所以这里的人活得长。' },\n", ""],                                    // 12 少了一类
  ],
});

let fail = 0; const check = (ok, msg) => { console.log((ok ? '✓ ' : '✗ ') + msg); if (!ok) fail++; };
const P = page.window.__aglaura;
const doc = page.document;
const cv = doc.getElementById('c');
const R = cv.getBoundingClientRect(), sx = R.width / W, sy = R.height / H;
const BAND = P.BAND;

const look = () => page.capture(() => page.exposed.redraw());
const caption = () => page.text('caption'), moral = () => page.text('moral');
const clickAt = (x, y) => page.click('c', x * sx, y * sy);
const visible = o => o.alpha > .05;
const inCity = o => o.box && o.box.cy > BAND + 4;
const inSlot = (o, k) => { const s = P.SLOT[k]; return o.box && o.box.cx > s.x && o.box.cx < s.x + s.w && o.box.cy > s.y && o.box.cy < s.y + s.h; };
const colourIn = (ops, test) => [...AWNING, LIGHT].filter(c => where(ops, { style: c }).some(o => test(o) && visible(o)));
const goTo = (s, h) => { while (P.street !== s) page.click('street'); while (P.hour !== h) page.click('hour'); };

// ① 开头
page.run(100);
let ops = look();
check(colourIn(ops, inCity).length === 0, '① 看到的城没有那件东西的颜色');
const houses = where(ops, { op: 'fillRect', test: o => inCity(o) && visible(o) && GREYS.includes(o.style) });
check(houses.length > 40, '① 灰房子 ' + houses.length + ' 座');
const nonGrey = where(ops, { op: 'fillRect', test: o => inCity(o) && visible(o) && o.box.h < 100 && o.box.w < 200 && !GREYS.includes(o.style) && !['#9a9a9d'].includes(o.style) });
check(nonGrey.length === 0, '① 房子只有灰（别的颜色的小块 ' + nonGrey.length + '）');
const label = where(ops, { op: 'fillText', text: /^阿格劳拉$/ }).filter(visible);
check(label.length === 1 && inCity(label[0]), '① 「阿格劳拉」写在看到的城上');
const right = where(ops, { op: 'fillText' }).filter(o => inSlot(o, 1) && visible(o)).map(o => o.text);
check(right.join() === '长在土地上的阿格劳拉', '① 右格只有名字：' + right.join('|'));
check(where(ops, { op: 'strokeRect' }).some(o => o.box && Math.abs(o.box.x - P.SLOT[1].x) < 2 && o.lineDash.length), '① 右格是一圈虚线');
const m0 = moral();
check(/毫无色彩/.test(m0) && /也不真/.test(m0), '⑨ 看见以前：「' + m0 + '」');

// ② 那件东西只在一格出现
const hits = [];
for (let s = 0; s < 5; s++) for (let h = 0; h < 24; h++){
  goTo(s, h);
  if (colourIn(look(), inCity).length) hits.push(s + '/' + h);
}
check(hits.join() === P.RARE.street + '/' + P.RARE.hour, '② 五条街 × 二十四个钟头里有颜色的格：' + hits.join(' '));
goTo(P.RARE.street, P.RARE.hour); ops = look();
check(colourIn(ops, inCity).length === 5, '② 第四条街傍晚六点：布四种颜色和灯光都在');
check(/一排窗子/.test(caption()), '② 说明：「' + caption() + '」');
goTo(0, 9);

// ③ 居民
const p = P.PEOPLE[0];
clickAt(p.x, p.y - 30);
check(P.SAYINGS.some(s => caption().includes(s.text) && caption().includes(s.kind)), '③ 点居民：「' + caption() + '」');

// ④ 讲给可汗听
page.click('tell');
const btns = [0, 1, 2, 3].map(i => doc.getElementById('say' + i));
check(btns.every(b => !b.hidden) && btns.map(b => b.textContent).join() === P.SAYINGS.map(s => s.text).join(), '④ 四个选项就是口头常说的四句');
check(P.SAYINGS.length === 4 && new Set(P.SAYINGS.map(s => s.kind)).size === 4, '④ 四类：' + P.SAYINGS.map(s => s.kind).join('、'));
check(doc.querySelectorAll('input, textarea').length === 0, '④ 没有地方写自己的话');

// ⑤ 平常时候讲
page.click('say1');
ops = look();
check(/口头常说/.test(caption()) && !/讲不出/.test(caption()), '⑤ 说明：「' + caption() + '」');
const left = () => where(look(), { op: 'fillText' }).filter(o => inSlot(o, 0) && visible(o)).map(o => o.text);
check(left().some(t => t.includes(P.SAYINGS[1].text)), '⑤ 那句落进建在名字上的那格');

// ⑥ 看着那件东西讲
goTo(P.RARE.street, P.RARE.hour);
page.click('tell'); page.click('say2');
check(/讲不出自己的话/.test(caption()), '⑥ 说明：「' + caption() + '」');
check(left().some(t => t.includes(P.SAYINGS[2].text)) && P.told.every(t => P.SAYINGS.some(s => s.text === t)), '⑥ 落进左格的还是传说里的那句：' + P.told.join(' / '));
ops = look();
const rightNow = where(ops, { test: o => inSlot(o, 1) && visible(o) && /fill/.test(o.op) && o.op !== 'fillText' });
check(rightNow.length === 0 && where(ops, { op: 'fillText' }).filter(o => inSlot(o, 1) && visible(o)).length === 1, '⑥ 右格还是空的（填色 ' + rightNow.length + '）');

// ⑦ 讲了也还看得见
check(colourIn(ops, inCity).length === 5, '⑦ 讲完了，第四条街那一排窗子还在');

// ⑧ 右格
clickAt(P.SLOT[1].x + 300, 100);
check(/无法用言语|没法用言语/.test(caption()) && /消逝/.test(caption()), '⑧ 点右格：「' + caption() + '」');
clickAt(P.SLOT[0].x + 300, 100);
check(/唯一能讲/.test(caption()), '⑧ 点左格：「' + caption() + '」');

// ⑨ moral（这时已经看见过那件东西）
check(/发现不了/.test(moral()) && /较少存在/.test(moral()), '⑨ 看见以后：「' + moral() + '」');

// ⑩ 布
const cloth = ops => where(ops, { op: 'fill', style: AWNING[0] }).filter(visible).map(o => o.points.map(q => q.x.toFixed(2)).join(',')).join('|');
const c0 = cloth(look()); page.run(500); const c1 = cloth(look());
if (REDUCE) check(c0.length > 0 && c0 === c1, '⑩ 减少动效：布不动');
else check(c0.length > 0 && c0 !== c1, '⑩ 正常动效：布在晃');

console.log(fail ? fail + ' 条没过' : '全过');
process.exit(fail ? 1 : 0);
