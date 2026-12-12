// 安德里亚。2026-12-13，用 canvas-spy 从画出来的东西里读：天、倒过来的城、新建的东西、天上的回应。
// 先列看的人应该看见什么，再测机关：
// ① 一开始：天上四颗有名字的亮星，每颗正下方（地平线对称处）一座同色的建筑；每颗小星正下方一盏灯；城里、天上都是 0 处变化
// ② 不点就不变：放着跑十秒，天上一处也不变
// ③ 先掂量：第一次按只出现对自己／对城市／对整个世界三行风险和好处，城里什么也没建；按别的就换成掂量别的，也不建
// ④ 再按才建：城里立刻多一处；这一刻天上还没变（天从不先动）；过一会儿天上正上方出现一处变化，名字照书里那几种
// ⑤ 皮影戏院一样东西变两处：养狗场没了、老检疫所变成养狗场；天上也跟着变两处，那一点由橙转黄、星云变大
// ⑥ 全部建完：任何时刻天上的变化都不多于城里；最后两边一样多；按钮全灰，再按也不会多建
// ⑦ moral：天上第一次变以前是波罗那句「保持不变」，之后是「城市与星空永远不会一成不变」
// ⑧ 正常动效时行星在走、造父变星和它底下的建筑一起明暗；减少动效时都不动
// 跑法：node tests/andria_test.js        减少动效：REDUCE=1 node tests/andria_test.js
// 变异：node tests/canvas-spy-mutate.js -- node tests/andria_test.js   （以及 --env REDUCE=1）
const path = require('path');
const { loadPage, where } = require('./canvas-spy');

const REDUCE = process.env.REDUCE === '1';
const W = 1600, H = 1000;

const page = loadPage(path.join(__dirname, '..', 'cities', 'andria.html'), {
  reducedMotion: REDUCE,
  viewport: { width: W, height: H },
  expose: { 'st = SC.stage(cv, W, H, draw);': '{ redraw: () => st.redraw() }' },
  mutations: [
    ["c.sky = { x: c.x, y: mirror(c.y) };", "c.sky = { x: c.x + 120, y: mirror(c.y) };"],                                       // 0 天上的变化不在正上方
    ["    if (weighing !== i){ weighing = i;", "    if (false){ weighing = i;"],                                                     // 1 不掂量就建
    ["      cityDone.push(k);\n", "      setTimeout(() => cityDone.push(k), SKY_DELAY * 2);\n"],                                     // 2 天先动
    ["{ x: 520, y: 700, what: '皮影戏院' }, { x: 780, y: 700, what: '养狗场搬进老检疫所' }", "{ x: 520, y: 700, what: '皮影戏院' }"], // 3 一样东西只变一处
    ["  const SKY_DELAY = 900;", "  const SKY_DELAY = 900; setInterval(() => { if (!skyDone.includes(0)) skyDone.push(0); }, 3000);"], // 4 天自己变
    ["star(ctx, c.sky.x, c.sky.y, 5, done ? YELLOW : ORANGE);", "star(ctx, c.sky.x, c.sky.y, 5, ORANGE);"],                    // 5 橙不转黄
    ["skyDone.length ? MORAL.after : MORAL.start;", "MORAL.start;"],                                                             // 6 moral 不变
    ["ctx.strokeRect(n.x - 34, y - 24, 68, 48);", "ctx.strokeRect(n.x - 34 + 90, y - 24, 68, 48);"],                          // 7 建筑不在星底下
    ["const a = Math.PI + ((t * o.speed + i * .3) % 1) * Math.PI;", "const a = Math.PI + ((performance.now() / 1000 * o.speed + i * .3) % 1) * Math.PI;"], // 8 减少动效时行星还在走
    ["      b.disabled = built[i];\n", "\n"],                                                                                       // 9 建了还能按（灰不了）
    ["    if (built[i]) return;\n", "    if (built[i] && weighing >= 0) return;\n"],                                              // 10 建过的再按会重新进掂量
    ["  function cepheid(t){ return .55 + .45 * Math.sin(t * 2.2); }", "  function cepheid(t){ return 1; }"],                   // 11 造父变星不变光
    ["STARS.forEach(s => { ctx.fillStyle = LAMP; ctx.fillRect(s.x - s.r, mirror(s.y) - s.r, 2 * s.r, 2 * s.r); });", "STARS.slice(1).forEach(s => { ctx.fillStyle = LAMP; ctx.fillRect(s.x - s.r, mirror(s.y) - s.r, 2 * s.r, 2 * s.r); });"], // 12 少一盏灯
  ],
});

let fail = 0; const check = (ok, msg) => { console.log((ok ? '✓ ' : '✗ ') + msg); if (!ok) fail++; };
const P = page.window.__andria;
const look = () => page.capture(() => page.exposed.redraw());
const caption = () => page.text('caption'), moral = () => page.text('moral'), weigh = () => page.text('weigh');
const btn = i => page.document.getElementById('p' + i);
const textAt = (ops, re) => where(ops, { op: 'fillText', text: re });
const near = (o, x, y, d) => o.box && Math.abs(o.box.cx - x) < (d || 12) && Math.abs(o.box.cy - y) < (d || 12);
const counts = ops => {
  const c = textAt(ops, /^城里变了 \d+ 处$/)[0], s = textAt(ops, /^天上变了 \d+ 处$/)[0];
  return { city: c ? +c.text.match(/\d+/)[0] : -1, sky: s ? +s.text.match(/\d+/)[0] : -1 };
};
const newMarks = ops => where(ops, { op: 'fill', style: P.NEW }).filter(o => o.box && o.box.cy > P.HORIZON);
const kindLabels = ops => textAt(ops, new RegExp('^(' + P.KINDS.join('|') + ')$'));
// the sky's answer to change k, read from the picture: its label right above it
const answered = (ops, k) => kindLabels(ops).some(o => o.text === P.KINDS[P.ALL[k].kind] && near(o, P.ALL[k].x, P.mirror(P.ALL[k].y) - 46));
const skyAnswers = ops => P.ALL.filter((_, k) => answered(ops, k)).length;

// ① 一开始
page.run(100);
let ops = look();
check(P.NAMED.every(n => textAt(ops, n.name).length === 1), '① 天上四颗写了名字的亮星：' + P.NAMED.map(n => n.name).join('、'));
check(P.NAMED.every(n => where(ops, { op: 'strokeRect', style: n.color }).some(o => near(o, n.x, P.mirror(n.y), 4))),
  '① 每颗亮星的正下方（地平线对称处）有一座同色的建筑');
const lamps = where(ops, { op: 'fillRect', style: P.LAMP });
check(lamps.length === P.STARS.length && P.STARS.every(s => lamps.some(o => near(o, s.x, P.mirror(s.y), 2))), '① ' + P.STARS.length + ' 颗小星，底下各对着一盏灯（读到 ' + lamps.length + ' 盏）');
check(where(ops, { op: 'stroke', style: P.STREET }).length === P.ORBITS.length, '① 每条行星轨道底下一条弯街');
let n0 = counts(ops);
check(n0.city === 0 && n0.sky === 0 && newMarks(ops).length === 0 && kindLabels(ops).length === 0, '① 城里、天上都还没变');
check(textAt(ops, '养狗场').length === 1 && textAt(ops, '老检疫所（关着）').length === 1, '① 养狗场在，老检疫所关着');
check(/齿轮/.test(caption()), '① 说明：「' + caption().slice(0, 26) + '…」');
check(/保持不变/.test(moral()), '① moral：「' + moral() + '」');

// ② 不点就不变
page.run(10000);
ops = look();
check(counts(ops).sky === 0 && kindLabels(ops).length === 0 && P.skyDone.length === 0, '② 放着十秒，天上一处也没变');

// ③ 先掂量
page.click('p0');
ops = look();
check(P.cityDone.length === 0 && counts(ops).city === 0 && newMarks(ops).length === 0, '③ 第一次按：什么也没建');
check(/对自己/.test(weigh()) && /对城市/.test(weigh()) && /对整个世界/.test(weigh()) && (weigh().match(/风险/g) || []).length === 3 && (weigh().match(/好处/g) || []).length === 3,
  '③ 掂量三行，各有风险和好处');
check(btn(0).textContent === '想好了，建', '③ 按钮变成「想好了，建」');
page.click('p2');
ops = look();
check(P.cityDone.length === 0 && /河运港口/.test(weigh()) && btn(0).textContent === P.PROJECTS[0].name, '③ 改按河运港口：换成掂量港口，悬空街道没建');

// ④ 再按才建
page.click('p0'); page.click('p0');
ops = look();
let n1 = counts(ops);
check(n1.city === 1 && newMarks(ops).length === 1 && near(newMarks(ops)[0], P.ALL[0].x, P.ALL[0].y, 4), '④ 第二次按：城里多了一处（悬空街道，在竹林上）');
check(n1.sky === 0 && skyAnswers(ops) === 0, '④ 这一刻天上还没变');
check(textAt(ops, '悬空街道').length === 1, '④ 新建的东西写着名字');
let minGap = Infinity;
for (let k = 0; k < 6; k++){ page.run(200); const o = look(), c = counts(o); minGap = Math.min(minGap, c.city - c.sky); }
ops = look();
check(minGap >= 0, '④ 等的时候天上没多过城里');
check(counts(ops).sky === 1 && answered(ops, 0), '④ 过一会儿，正上方的天上：' + P.KINDS[P.ALL[0].kind]);
check(/正上方/.test(caption()), '④ 说明：「' + caption() + '」');

// ⑦ moral
check(/一成不变/.test(moral()), '⑦ 天上变过以后 moral：「' + moral() + '」');

// ⑤ 皮影戏院
const orangeAt = (o, k) => where(o, { op: 'fill', style: P.ORANGE }).some(q => near(q, P.ALL[k].sky.x, P.ALL[k].sky.y, 3));
const yellowAt = (o, k) => where(o, { op: 'fill', style: P.YELLOW }).some(q => near(q, P.ALL[k].sky.x, P.ALL[k].sky.y, 3));
const nebulaW = (o, k) => { const q = where(o, { op: 'fill', style: P.NEBULA }).find(q => near(q, P.ALL[k].sky.x, P.ALL[k].sky.y, 6)); return q ? q.box.w : 0; };
const kT = P.ALL.findIndex(c => c.what === '皮影戏院'), kK = P.ALL.findIndex(c => c.what === '养狗场搬进老检疫所');
check(kT >= 0 && kK >= 0, '⑤ 皮影戏院这一样东西有两处变化');
const kO = kT >= 0 && P.ALL[kT].kind === 1 ? kT : P.ALL.findIndex(c => c.kind === 1 && c.project === 1);
const kN = P.ALL.findIndex(c => c.kind === 2 && c.project === 1);
ops = look();
const w0 = nebulaW(ops, kN);
check(kO >= 0 && orangeAt(ops, kO) && !yellowAt(ops, kO), '⑤ 建之前：戏院正上方那一点是橙的');
page.click('p1'); page.click('p1');
ops = look();
check(counts(ops).city === 3 && counts(ops).sky === 1, '⑤ 一按城里多两处（' + counts(ops).city + '），天上还没跟上（' + counts(ops).sky + '）');
check(textAt(ops, '养狗场').length === 0 && textAt(ops, '养狗场（原老检疫所）').length === 1 && textAt(ops, '皮影戏院').length === 1, '⑤ 养狗场的旧址上是戏院，养狗场搬进了老检疫所');
page.run(1200); ops = look();
check(counts(ops).sky === 3 && answered(ops, kT) && answered(ops, kK), '⑤ 天上也变了两处');
check(yellowAt(ops, kO) && !orangeAt(ops, kO), '⑤ 那一点由橙转黄');
check(kN >= 0 && nebulaW(ops, kN) > w0 * 2, '⑤ 星云扩大（宽 ' + w0.toFixed(0) + ' → ' + nebulaW(ops, kN).toFixed(0) + '）');

// ⑥ 全部建完
let worst = Infinity;
[2, 3, 4].forEach(i => {
  page.click('p' + i); let c = counts(look()); worst = Math.min(worst, c.city - c.sky);
  page.click('p' + i); c = counts(look()); worst = Math.min(worst, c.city - c.sky);
  for (let k = 0; k < 4; k++){ page.run(150); c = counts(look()); worst = Math.min(worst, c.city - c.sky); }
});
page.run(2000); ops = look();
const nEnd = counts(ops);
check(worst >= 0, '⑥ 一路上天上的变化从没多过城里');
check(nEnd.city === P.ALL.length && nEnd.sky === P.ALL.length && skyAnswers(ops) === P.ALL.length, '⑥ 最后两边一样多：城里 ' + nEnd.city + '，天上 ' + nEnd.sky);
check(P.ALL.every((c, k) => answered(ops, k)), '⑥ 每一处天上的变化都在它那处新建筑的正上方');
check(P.PROJECTS.every((_, i) => btn(i).disabled), '⑥ 五个按钮都灰了');
[0, 1, 2].forEach(i => { btn(i).disabled = false; page.click('p' + i); page.click('p' + i); btn(i).disabled = true; });
page.run(2000); ops = look();
check(counts(ops).city === P.ALL.length && P.cityDone.length === P.ALL.length, '⑥ 就算按得到，建过的也不会再建一回');
check(/五样都建了/.test(caption()), '⑥ 说明：「' + caption() + '」');

// ⑧ 动效
const planets = o => where(o, { op: 'fill', style: '#d8c7a0' }).map(q => q.box.cx.toFixed(1) + ',' + q.box.cy.toFixed(1)).join(' ');
const cep = P.NAMED.find(n => n.variable);
const cepStar = o => { const q = where(o, { op: 'fill', style: cep.color }).find(q => near(q, cep.x, cep.y, 4)); return q ? q.alpha : NaN; };
const cepHouse = o => { const q = where(o, { op: 'strokeRect', style: cep.color }).find(q => near(q, cep.x, P.mirror(cep.y), 4)); return q ? q.alpha : NaN; };
let a0 = look(); page.run(700); let a1 = look();
check(planets(a0).length > 0 && !isNaN(cepStar(a0)) && !isNaN(cepHouse(a0)), '⑧ 读到了行星和造父变星');
check(cepStar(a0) === cepHouse(a0) && cepStar(a1) === cepHouse(a1), '⑧ 造父变星和底下那座建筑一样亮');
if (REDUCE){
  check(planets(a0) === planets(a1), '⑧ 减少动效：行星不动');
  check(cepStar(a0) === cepStar(a1), '⑧ 减少动效：造父变星不变光');
} else {
  check(planets(a0) !== planets(a1), '⑧ 正常动效：行星在走');
  check(cepStar(a0) !== cepStar(a1), '⑧ 正常动效：造父变星一明一暗');
}

console.log(fail ? fail + ' 条没过' : '全过');
process.exit(fail ? 1 : 0);
