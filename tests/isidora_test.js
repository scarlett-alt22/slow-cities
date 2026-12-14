// 无头跑 isidora.html：桩掉 DOM/canvas，一段段骑到头、进城、来回看梦里，每一步录下最后一帧的全部绘图调用。
// 往页面里插三个记号（函数开头）：ground / city / him，每帧切成三段来比。
// 检查（书里的东西写在这个文件里，不从页面读）：
// ① 五样东西照书的次序一段想出一样；上一段画过的城，这一段原样还在，只在后面添
// ② 城里的他从头到尾不变；骑马的他每段都不一样，头发一段比一段白，背一段比一段弯
// ③ 进城：城跟梦里最后那座逐个调用相同；看一眼梦里的、再回来，除了「他」别的都相同，「他」不同
// ④ 墙上四个位子，梦里一直只坐三个，空的那个就是他到了以后坐的
// ⑤ 到了以后马上没有人
// ⑥ 字：路上「想要」，到了「记得」，后面的单子一字不差；看梦里时又变回「想要」
// ⑦ 按钮：没到之前不能看梦，到了以后不能再走
// 变异（自检用）：MUT=1..8 各弄坏一处，这个文件必须以非 0 退出。
const fs = require('fs');
const html = fs.readFileSync(process.argv[2], 'utf8'), shared = fs.readFileSync(process.argv[3], 'utf8');
let inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n');
const MUT = process.env.MUT || '';
function swap(a, b){ if (inline.split(a).length !== 2) throw new Error('anchor not unique: ' + a); inline = inline.replace(a, () => b); }
if (MUT === '1') swap("ITEMS.slice(0, n).forEach(", "ITEMS.slice(arrived ? 1 : 0, n).forEach(");
if (MUT === '2') swap("else SC.figure(ctx, C.lamp, YOUNG[0], YOUNG[1], 1.4, 0);", "else SC.figure(ctx, C.lamp, YOUNG[0], YOUNG[1], 1.4, ridden * .02);");
if (MUT === '3') swap("if (i !== GAP) sitter(", "if (i !== GAP || ridden > 3) sitter(");
if (MUT === '4') swap("rider(ctx, x, y - 82, ridden / LAST)", "rider(ctx, x, y - 82, Math.min(ridden, 3) / LAST)");
if (MUT === '5') swap("if (!arrived) rider(", "if (!arrived || look === 'dream') rider(");
if (MUT === '6') swap("(now ? '记得：' : '想要：')", "(arrived ? '记得：' : '想要：')");
if (MUT === '7') swap("$('look').disabled = !arrived;", "$('look').disabled = false;");
if (MUT === '8') swap("['螺旋梯', '望远镜', '小提琴', '第三个女人', '斗鸡']", "['螺旋梯', '小提琴', '望远镜', '第三个女人', '斗鸡']");
swap("  function ground(ctx){\n", "  function ground(ctx){\n    ctx.__mark('ground');\n");
swap("  function city(ctx, n){\n", "  function city(ctx, n){\n    ctx.__mark('city');\n");
swap("  function him(ctx, where){\n", "  function him(ctx, where){\n    ctx.__mark('him');\n");

const BOOK = ['螺旋梯', '望远镜', '小提琴', '第三个女人', '斗鸡'];
const els = {}, handlers = {};
let calls = [];
const ctx = new Proxy({ canvas: { width: 1600, height: 1000 } }, { get(t, k){ if (k in t) return t[k];
  if (k === 'createLinearGradient') return (...a) => { calls.push([k, a]); return { addColorStop(){} }; };
  return (...a) => { for (const v of a) if (typeof v === 'number' && !isFinite(v)) throw new Error('non-finite arg to ' + String(k)); calls.push([String(k), a]); }; },
  set(t, k, v){ calls.push(['=' + String(k), v]); t[k] = v; return true; } });
function el(id){ return els[id] || (els[id] = { id, textContent: '', disabled: false, setAttribute(){}, addEventListener(ev, f){ handlers[id] = f; },
  getBoundingClientRect(){ return { left: 0, top: 0, width: 800, height: 500 }; }, getContext(){ return ctx; } }); }
global.window = { matchMedia: () => ({ matches: false }), addEventListener(){}, devicePixelRatio: 1 };
global.document = { getElementById: el, documentElement: {}, fonts: null };
global.getComputedStyle = () => ({ getPropertyValue: n => n });
global.performance = { now: () => 0 }; global.requestAnimationFrame = () => {};
eval(shared); global.SC = window.SC; eval(inline);

let fail = 0; const check = (ok, msg) => { console.log((ok ? '✓ ' : '✗ ') + msg); if (!ok) fail++; };
const J = JSON.stringify;
function frame(){
  let s = calls.length - 1; while (calls[s][0] !== 'createLinearGradient') s--;
  const f = calls.slice(s), at = n => { const i = f.findIndex(c => c[0] === '__mark' && c[1][0] === n); if (i < 0) throw new Error('no mark ' + n); return i; };
  const g = at('ground'), c = at('city'), h = at('him');
  if (!(g < c && c < h)) throw new Error('mark order');
  const ground = f.slice(g + 1, c), city = f.slice(c + 1, h), him = f.slice(h + 1);
  // 坐着的人：头是半径 8 的圆、圆心高过墙面 47；站着的女人头也是半径 8，但圆心低得多
  const seats = p => p.filter(x => x[0] === 'arc' && x[1][2] === 8 && x[1][1] < 520).map(x => x[1][0]);
  const head = ground.find(x => x[0] === 'arc' && x[1][2] === 11), hair = ground.find(x => x[0] === '=strokeStyle' && /^rgb\(/.test(x[1]));
  return { pre: J(f.slice(0, g)), ground, city, him, citySeats: seats(city), hisSeat: seats(him), head: head && head[1], hair: hair && +hair[1].match(/\d+/)[0],
    meter: els.meter.textContent, go: els.go.disabled, look: els.look.disabled, caption: els.caption.textContent, moral: els.moral.textContent };
}
const go = () => handlers.go(), look = () => handlers.look();

const F = [frame()];
for (let i = 0; i < 5; i++){ go(); F.push(frame()); }
check(F[0].meter === '想要：一座城', '① 一开始只想要一座城（「' + F[0].meter + '」）');
for (let i = 1; i <= 5; i++){
  check(F[i].meter === '想要：' + BOOK.slice(0, i).join('、'), '① 第 ' + i + ' 段想出「' + BOOK[i - 1] + '」');
  check(F[i].city.length > F[i - 1].city.length + 5 && J(F[i].city.slice(0, F[i - 1].city.length)) === J(F[i - 1].city), '① 第 ' + i + ' 段的城＝上一段的城＋新的一样');
}
check(F.every(f => J(f.him) === J(F[0].him)) && F[0].him.length > 5, '② 城里的他从头到尾一笔不变');
check(F.every((f, i) => !i || f.hair > F[i - 1].hair), '② 骑马的他头发一段比一段白（' + F.map(f => f.hair) + '）');
check(F.every((f, i) => !i || (f.head[0] > F[i - 1].head[0] && f.head[1] > F[i - 1].head[1])), '② 背一段比一段弯（头往前、往下）');
check(F.every(f => f.citySeats.length === 3 && f.hisSeat.length === 0), '④ 梦里墙上一直只坐三个');
check(F.every(f => f.look) && F.every(f => !f.go), '⑦ 路上不能看梦，可以再走');
look(); check(J(frame()) === J(F[5]), '⑦ 没到时硬按「看梦」什么都不变');

go(); const N = frame();
check(J(N.city) === J(F[5].city), '③ 到的这座城跟梦里的逐个调用相同（' + N.city.length + ' 个）');
check(J(N.him) !== J(F[5].him), '③ 只有他不一样');
check(N.hisSeat.length === 1 && new Set([...N.citySeats, ...N.hisSeat]).size === 4 && N.hisSeat[0] > Math.min(...N.citySeats) && N.hisSeat[0] < Math.max(...N.citySeats), '④ 他坐进三个老人中间那个空位');
check(!N.head && F[5].head, '⑤ 马上没有人了');
check(N.meter === '记得：' + BOOK.join('、'), '⑥ 到了：「记得」，单子一样不少');
check(N.go && !N.look, '⑦ 到了就不能再走，可以看梦');
look(); const D = frame();
check(D.pre === N.pre && J(D.ground) === J(N.ground) && J(D.city) === J(N.city) && J(D.him) === J(F[5].him), '③ 看梦里：除了他别的都没动，他回到广场上');
check(D.meter === '想要：' + BOOK.join('、'), '⑥ 看梦里时又是「想要」');
look(); check(J(frame()) === J(N), '③ 再按一下，回到墙上，跟刚到时一样');
go(); check(J(frame()) === J(N), '⑦ 到了以后硬按「进城」什么都不变');

console.log(fail ? fail + ' 条没过' : '全过');
process.exit(fail ? 1 : 0);
// 跑：node tests/isidora_test.js cities/isidora.html shared.js
