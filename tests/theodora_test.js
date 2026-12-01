// 特奥朵拉。2026-12-02，用 canvas-spy 从画出来的东西里读：清单、眼前的敌人、书架、书库里出来的东西。
// 先列看的人应该看见什么，再测机关：
// ① 开头：清单七种照书里的次序，一种没划；眼前是秃鹰，在天上；书架那格不亮，书库里什么也没有，「又过了一年」藏着
// ② 赶走六种：每按一下正好划掉一种，下一种出来，数一次比一次多；敌人画在各自的地方（蛇在地面、老鼠在阴沟）
// ③ 老鼠：赶三次都赶不绝，清单不划，数一次比一次多；第三次以后按钮才变成「一场极端的大屠杀」
// ④ 大屠杀以后：清单全划掉，画面上再没有敌人；书架那格亮，上面是布封和林内
// ⑤ 「赶走」还能按，但画面一笔不变，书库里出来的一只也少不了
// ⑥ 每过一年出来一只，照书里的次序，没有一只在清单上；出来那年在书库里，第二年在床头；出满九只以后不再多
// ⑦ 大屠杀之前，书库里的东西一只也不画
// ⑧ 从头再来：回到秃鹰
// ⑨ 减少动效时书库里的东西不动；正常时在动
// 跑法：node tests/theodora_test.js        减少动效：REDUCE=1 node tests/theodora_test.js
// 变异：node tests/canvas-spy-mutate.js -- node tests/theodora_test.js
const path = require('path');
const { loadPage, where } = require('./canvas-spy');

const REDUCE = process.env.REDUCE === '1';
const W = 1600, H = 1000;
const LISTN = ['秃鹰', '群蛇', '蜘蛛', '苍蝇', '白蚁', '木蛀虫', '老鼠'];
const BEASTS = ['人面狮', '狮身鹰', '羊身蛇尾狮', '龙', '鹿羊', '鸟身女妖', '九头蛇', '马身独角兽', '以眼杀人的怪蛇'];
const GROUND = 560, VAULT = 690;

const page = loadPage(path.join(__dirname, '..', 'cities', 'theodora.html'), {
  reducedMotion: REDUCE,
  viewport: { width: W, height: H },
  expose: { 'const st = SC.stage(canvas, W, H, draw);': '{ redraw: () => st.redraw() }' },
  mutations: [
    ["crossed.push(e.k); cur += 1;", "cur += 1;"],                                                                  // 0 赶走了不划
    ["{ k: 'spider', name: '蜘蛛', n: 16, zone: 'walls' },", "{ k: 'spider', name: '蜘蛛', n: 8, zone: 'walls' },"],   // 1 下一种比上一种少
    ["if (e.k === 'rat' && ratTries < RAT_TRIES){", "if (e.k === 'rat' && ratTries < 1){"],                            // 2 老鼠赶一次就能大屠杀
    ["count = Math.round(count * RAT_GROWTH);", "count = Math.round(count * .5);"],                                     // 3 老鼠越赶越少
    ["const lit = done;", "const lit = true;"],                                                                          // 4 书架一开始就亮
    ["const beastsOut = () => Math.min(years, BEASTS.length);", "const beastsOut = () => years;"],                      // 5 出满九只还在多（会读到 undefined）
    ["if (done){ caption('清单上的都赶完了。书库里那些不在清单上。'); ui(); return; }", "if (done){ years = Math.max(0, years - 1); caption('赶走了一只。'); ui(); st.redraw(); return; }"], // 6 赶得走书库里的
    ["const BEASTS = ['人面狮',", "const BEASTS = ['老鼠',"],                                                            // 7 出来的里面有清单上的（替掉第一只）
    ["const atBed = i < years - 1;", "const atBed = i < years;"],                                                        // 8 出来那年就在床头
    ["const e = enemy(); if (e) drawEnemy(ctx, e, count, t);", "drawEnemy(ctx, LIST[Math.min(cur, LIST.length - 1)], count || 5, t);"], // 9 大屠杀以后老鼠还画着
    ["const bob = reduce ? 0 : Math.sin(posT(t) * 2 + i) * 3;", "const bob = Math.sin(performance.now() / 1000 * 2 + i) * 3;"], // 10 减少动效时还在动
    ["case 'sewer': return [40 + r() * (W - 80) + Math.sin(T * 2 + i) * 10, SEWER + (r() - .5) * 30];", "case 'sewer': return [40 + r() * (W - 80), GROUND - 10];"], // 11 老鼠跑到地面上
    ["const out = beastsOut();\n    ctx.save();", "const out = done ? beastsOut() : 2;\n    ctx.save();"],                 // 12 大屠杀之前书库里就出东西
  ],
});

let fail = 0; const check = (ok, msg) => { console.log((ok ? '✓ ' : '✗ ') + msg); if (!ok) fail++; };
const V = page.cssVars, LAMP = V['--lamp'], INK = V['--ink'], DIM = V['--dim'];

function look(){
  const ops = page.capture(() => page.exposed.redraw());
  return {
    ops,
    list: where(ops, { op: 'fillText', test: o => LISTN.includes(o.text) }).map(o => o.text),
    strikes: where(ops, { op: 'stroke', style: DIM, test: o => o.lineWidth === 2 && o.box && o.box.cy < 300 && o.box.cx < 300 && o.box.h < 1 }),
    enemy: where(ops, { op: 'stroke', style: INK, test: o => o.lineWidth === 2 }),
    books: where(ops, { op: 'fillText', style: LAMP, test: o => o.text === '布封' || o.text === '林内' }).map(o => o.text),
    beasts: where(ops, { op: 'fillText', test: o => BEASTS.includes(o.text) || (o.style === LAMP && !['布封', '林内'].includes(o.text) && !LISTN.includes(o.text)) }),
  };
}
const meter = () => page.text('meter');
const num = () => { const m = meter().match(/眼前的\S+ (\d+)/); return m ? +m[1] : -1; };
const sig = ops => JSON.stringify(ops.map(o => [o.op, o.style, o.text || '', Math.round(o.box ? o.box.cx : 0), Math.round(o.box ? o.box.cy : 0)]));

// ① 开头
page.run(100);
let v = look();
check(v.list.join() === LISTN.join() && v.strikes.length === 0, '① 清单七种照书里的次序，一种没划：' + v.list.join('、'));
check(v.enemy.length === 1 && v.enemy[0].box.cy < 400 && /眼前的秃鹰 6/.test(meter()), '① 眼前是秃鹰，在天上：' + meter());
check(v.books.length === 0 && v.beasts.length === 0 && page.el('year').hidden, '① 书架那格不亮，书库里没有东西，「又过了一年」藏着');
check(page.el('go').textContent === '赶走秃鹰', '① 按钮是「赶走秃鹰」');

// ② 赶走六种  ⑦ 一路上书库里一只也不画（顺手在每一步试按「又过了一年」）
let prev = num(), ok2 = true, msg2 = '', beastsEarly = 0;
for (let i = 1; i <= 6; i++){
  page.click('year');
  page.click('go'); v = look();
  const n = num();
  if (v.strikes.length !== i || !(n > prev) || !meter().includes('眼前的' + LISTN[i])){ ok2 = false; msg2 += i + ':划' + v.strikes.length + ' ' + meter() + '；'; }
  if (LISTN[i] === '群蛇' && !(v.enemy[0] && Math.abs(v.enemy[0].box.cy - GROUND) < 30)){ ok2 = false; msg2 += '蛇不在地面 ' + (v.enemy[0] && v.enemy[0].box.cy) + '；'; }
  beastsEarly += v.beasts.length;
  prev = n;
}
check(ok2, '② 每按一下划掉一种，下一种出来，数一次比一次多' + (msg2 ? '：' + msg2 : ''));
check(v.enemy.length === 1 && v.enemy[0].box.cy > GROUND + 20 && v.enemy[0].box.cy < VAULT, '② 老鼠在阴沟里（' + Math.round(v.enemy[0].box.cy) + '）');

// ③ 老鼠
let ok3 = true, msg3 = '';
for (let k = 1; k <= 3; k++){
  page.click('year');
  page.click('go'); v = look();
  const n = num();
  if (v.strikes.length !== 6 || !(n > prev) || v.enemy.length !== 1){ ok3 = false; msg3 += k + ':' + meter() + '；'; }
  if ((page.el('go').textContent === '一场极端的大屠杀') !== (k === 3)){ ok3 = false; msg3 += k + ':按钮「' + page.el('go').textContent + '」；'; }
  beastsEarly += v.beasts.length;
  prev = n;
}
check(ok3, '③ 老鼠赶三次赶不绝，越赶越多，第三次以后才是大屠杀' + (msg3 ? '：' + msg3 : ''));
check(beastsEarly === 0, '⑦ 大屠杀之前，书库里一只也没画（' + beastsEarly + '）');

// ④ 大屠杀
page.click('go'); v = look();
check(v.strikes.length === 7 && v.enemy.length === 0, '④ 清单全划掉，画面上没有敌人：' + meter());
check(v.books.sort().join() === ['布封', '林内'].sort().join() && v.beasts.length === 0 && !page.el('year').hidden, '④ 书架那格亮，布封和林内；书库里还没有东西');

// ⑤ 赶不走
const before = sig(v.ops);
page.click('go'); v = look();
check(sig(v.ops) === before && /能赶走的 0/.test(meter()), '⑤ 清单空了，「赶走」按了画面一笔不变');

// ⑥ 一年一只
let ok6 = true, msg6 = '';
for (let y = 1; y <= 11; y++){
  page.click('year'); v = look();
  const names = v.beasts.map(o => o.text);
  const want = BEASTS.slice(0, Math.min(y, 9));
  if (names.slice().sort().join() !== want.slice().sort().join()){ ok6 = false; msg6 += y + '年:' + names.join('/') + '；'; }
  if (names.some(n => LISTN.includes(n))){ ok6 = false; msg6 += y + '年有清单上的；'; }
  for (const o of v.beasts){
    const i = BEASTS.indexOf(o.text), y0 = o.points[0].y;
    const atBed = i < y - 1;
    if (atBed && !(y0 < GROUND)) { ok6 = false; msg6 += y + '年 ' + o.text + ' 该在床头 ' + Math.round(y0) + '；'; }
    if (!atBed && !(y0 > VAULT - 40)) { ok6 = false; msg6 += y + '年 ' + o.text + ' 该在书库 ' + Math.round(y0) + '；'; }
  }
  // 每一年都试一次「赶走」：出来的一只也不少
  const n0 = v.beasts.length; page.click('go'); const n1 = look().beasts.length;
  if (n1 !== n0){ ok6 = false; msg6 += y + '年赶走后 ' + n0 + '→' + n1 + '；'; }
}
check(ok6, '⑥ 一年一只、照书里的次序、没有一只在清单上；出来那年在书库，之后在床头；赶不走' + (msg6 ? '：' + msg6 : ''));
check(/书库里出来的 9 · 在床头的 9/.test(meter()), '⑥ 十一年后：' + meter());

// ⑨ 动不动
const bx = () => look().beasts.map(o => Math.round(o.points[0].y)).join();
const b0 = bx(); page.run(1500); const b1 = bx();
if (REDUCE) check(b0 && b0 === b1, '⑨ 减少动效：书库里出来的不动');
else check(b0 && b0 !== b1, '⑨ 正常动效：书库里出来的在动');

// ⑧ 从头再来
page.click('again'); v = look();
check(v.strikes.length === 0 && v.books.length === 0 && v.beasts.length === 0 && /眼前的秃鹰 6/.test(meter()) && page.el('year').hidden, '⑧ 从头再来：回到秃鹰');

console.log(fail ? fail + ' 条没过' : '全过');
process.exit(fail ? 1 : 0);
