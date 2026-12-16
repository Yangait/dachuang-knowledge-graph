/* 样片 01 · 从 C 源程序到机器执行
 * 分镜与事实表见同目录 storyboard.md。
 * 以 RISC-V RV32I 为例；地址、页表、寄存器编号为教学示意，不声称是某台机器的实测。
 * 一条链：main.c / add.c → 翻译单元 → 记号与语法树 → IR → add 指令 → 目标文件 → 链接 → 装载 → CPU 数据通路 → 7。
 */
(function () {
'use strict';
const { W, H, clamp, lerp, seg, smooth, ss, E, fade, rgba, mix } = VK;
const K = VKit, P = K.PAL.night;

const T = {
  hook: 0, prep: 7.2, front: 15.4, code: 26.2, link: 35.4, load: 46.2, exec: 55.4, payoff: 73.6, end: 82.0,
  macro: 8.4, split: 12.0, lex: 16.4, tree: 20.6, ir: 26.8, select: 31.2, fields: 32.6,
  objects: 35.9, resolve: 40.6, relocate: 43.2, exe: 44.4,
  map: 46.8, mmu: 51.2,
  fetch: 55.8, decode: 58.4, execute: 60.6, writeback: 65.2, ret: 68.0, exit: 70.1,
  recap: 73.8, endcard: 77.8,
};

const C = {
  bg: '#06111B', panel: 'rgba(7,17,26,.82)', line: 'rgba(143,182,201,.24)',
  dim: '#71828D', text: '#F8F9F8', sub: '#AEB8C2',
  gold: '#F8D893', goldLo: '#B09973', ice: '#64E3F6', iceLo: '#508FA6',
  rose: '#E84B75', violet: '#8477D0', green: '#72D6A0',
};

const SUBS = [
  { a: .8, b: 6.3, zh: '两行 C，怎样变成 CPU 里的{一次加法}？', en: 'How does C become an addition inside the CPU?' },
  { a: 7.2, b: 11.8, zh: '先预处理：宏 A 展开成 3，得到{翻译单元}。', en: 'Preprocess: macro A expands to 3, forming a translation unit.' },
  { a: 12.0, b: 15.2, zh: '两个源文件分别编译，各自生成目标代码。', en: 'Each source file is compiled separately.' },
  { a: 15.8, b: 20.2, zh: '前端把字符切成{词素}，再组成{记号}。', en: 'The front end cuts characters into lexemes, then tokens.' },
  { a: 20.4, b: 25.6, zh: '语法分析建出语法树；语义分析确认 {int + int}。', en: 'Parsing builds the tree; semantics confirms int + int.' },
  { a: 26.2, b: 31.2, zh: '中间表示只留下加法：t0 = x + y。', en: 'The IR keeps the addition: t0 = x + y.' },
  { a: 31.4, b: 34.9, zh: '后端按 ISA 选指令：{add a0,a0,a1}。', en: 'The backend selects add a0,a0,a1.' },
  { a: 35.5, b: 40.4, zh: '汇编器把指令装进目标文件的{节}。', en: 'The assembler packs instructions into sections.' },
  { a: 40.6, b: 45.6, zh: '链接器做{符号解析}，再用{重定位}补上地址。', en: 'The linker resolves symbols, then relocates addresses.' },
  { a: 46.2, b: 50.7, zh: '装载器建立{进程地址空间}，把代码和数据放进去。', en: 'The loader builds the process address space.' },
  { a: 50.9, b: 54.8, zh: 'MMU 查页表，把{虚拟地址}翻译成物理地址。', en: 'The MMU walks the page table to translate addresses.' },
  { a: 55.4, b: 60.0, zh: 'CPU 取指、译码：这条 32 位指令就是 add。', en: 'The CPU fetches and decodes the 32-bit add instruction.' },
  { a: 60.2, b: 65.0, zh: '寄存器 a0=3，a1=4；ALU 相加，写回 {7}。', en: 'a0=3, a1=4; the ALU adds and writes back 7.' },
  { a: 65.2, b: 69.9, zh: 'PC 移到下一条；ret 用返回地址跳回 main。', en: 'PC advances; ret jumps back to main.' },
  { a: 70.1, b: 73.4, zh: 'main 返回 7，进程以状态 {7} 结束。', en: 'main returns 7; the process exits with status 7.' },
  { a: 73.8, b: 77.8, zh: '编译把意图层层降级，硬件把语义重新执行。', en: 'Compilation lowers intent; hardware executes meaning.' },
  { a: 78.0, b: 80.4, zh: '一条 C 语句的旅程，到此闭环。', en: 'The journey of one C statement closes.' },
];

const SOUND = [
  [0.4, 'bloom', { gain: .55 }], [6.9, 'rise', { dur: .8, gain: .5 }],
  [7.4, 'tick', { pitch: 2 }], [12.0, 'soft', { gain: .5 }],
  [15.6, 'rise', { dur: .7, gain: .45 }], [16.5, 'tick', { pitch: 1 }], [17.1, 'tick', { pitch: 3 }], [17.7, 'tick', { pitch: 5 }],
  [20.6, 'tock', { pitch: 2 }], [23.1, 'soft', { gain: .4 }], [26.3, 'bloom', { gain: .5 }],
  [31.3, 'stamp', { gain: .45 }], [32.8, 'shimmer', { gain: .35 }],
  [35.6, 'chord', { root: -2, gain: .5 }], [40.7, 'tick', { pitch: 4 }], [41.5, 'stamp', { gain: .55 }], [43.4, 'tock', { pitch: 5 }],
  [46.3, 'rise', { dur: .9, gain: .45 }], [50.9, 'tick', { pitch: 2 }], [51.4, 'soft', { gain: .4 }],
  [55.5, 'bloom', { gain: .55 }], [58.1, 'tick', { pitch: 3 }], [60.5, 'tock', { pitch: 1 }], [65.3, 'tick', { pitch: 6 }],
  [68.1, 'tock', { pitch: 4 }], [70.2, 'thud', { gain: .6 }], [73.9, 'shimmer', { gain: .45 }], [79.8, 'hush', { dur: 2.2 }],
];

const STAGES = [
  { t: T.hook, zh: '源程序', en: 'SOURCE' },
  { t: T.prep, zh: '预处理', en: 'PREPROCESS' },
  { t: T.front, zh: '前端', en: 'FRONT END' },
  { t: T.code, zh: '代码生成', en: 'CODEGEN' },
  { t: T.link, zh: '链接', en: 'LINK' },
  { t: T.load, zh: '装载', en: 'LOAD' },
  { t: T.exec, zh: '执行', en: 'EXECUTE' },
];

const A = (t, a, b, fin = .45, fout = .45) => (t < a || t > b ? 0 : ss(t, a, a + fin) * (1 - ss(t, b - fout, b)));

function stageIndex(t) {
  let i = 0;
  while (i + 1 < STAGES.length && t >= STAGES[i + 1].t) i++;
  return i;
}

function panel(fr, x, y, w, h, o = {}) {
  const a = o.a === undefined ? 1 : o.a;
  const stroke = typeof o.color === 'string' && o.color[0] === '#' ? o.color : '#8FB6C9';
  fr.rect(x, y, w, h, { r: o.r === undefined ? 14 : o.r, fill: '#07121B', a: a * .86, color: stroke, w: o.w || 1.2, glow: 0 });
  fr.rect(x, y, w, h, { r: o.r === undefined ? 14 : o.r, color: stroke, w: o.w || 1.2, a: a * .24 });
  if (o.top !== false) fr.line(x + 20, y + 38, x + w - 20, y + 38, { color: stroke, w: 1, a: a * .85 });
}

function tag(fr, s, x, y, o = {}) {
  fr.text(s, x, y, { font: o.font || 'mono', size: o.size || 14, color: o.color || C.dim, align: o.align || 'l', track: o.track === undefined ? 2.4 : o.track, a: o.a === undefined ? 1 : o.a });
}

function rich(fr, parts, x, y, o = {}) {
  const size = o.size || 28, font = o.font || 'mono', ls = o.track === undefined ? 0 : o.track;
  let cx = x;
  for (const [s, color] of parts) {
    if (!s) continue;
    fr.text(s, cx, y, { font, size, color: color || o.color || C.text, align: 'l', track: ls, a: o.a === undefined ? 1 : o.a, glow: o.glow, glowColor: o.glowColor, glowA: o.glowA });
    cx += fr.measure(s, { font, size, track: ls });
  }
  return cx;
}

function codeCard(fr, x, y, w, h, name, lines, o = {}) {
  const a = o.a === undefined ? 1 : o.a;
  panel(fr, x, y, w, h, { a, color: o.color || C.line });
  fr.circle(x + 28, y + 24, 4, { fill: o.dot || C.ice, a });
  fr.circle(x + 42, y + 24, 4, { fill: C.dim, a: a * .6 });
  tag(fr, name, x + 60, y + 30, { color: o.nameColor || C.sub, size: 14, a });
  const size = o.size || 27, lh = o.lh || 43;
  lines.forEach((parts, i) => rich(fr, parts, x + 26, y + 78 + i * lh, { size, a: a * (o.lineA || 1), color: C.sub }));
}

function badge(fr, s, x, y, o = {}) {
  const size = o.size || 15, pad = o.pad || 9, w = fr.measure(s, { font: o.font || 'mono', size, track: 0 }) + pad * 2, h = size + pad * 1.3;
  const a = o.a === undefined ? 1 : o.a, col = o.color || C.ice;
  fr.rect(x, y - h * .68, w, h, { r: h * .5, fill: col, a: a * (o.fillA || .11) });
  fr.rect(x, y - h * .68, w, h, { r: h * .5, color: col, w: 1, a: a * .55 });
  fr.text(s, x + w / 2, y, { font: o.font || 'mono', size, color: col, a });
  return w;
}

function arrow(fr, x1, y1, x2, y2, o = {}) {
  const k = o.k === undefined ? 1 : o.k;
  if (k <= .001) return;
  const a = o.a === undefined ? 1 : o.a, col = o.color || C.ice;
  const xe = lerp(x1, x2, k), ye = lerp(y1, y2, k);
  fr.line(x1, y1, xe, ye, { color: col, w: o.w || 2, a, dash: o.dash, cap: 'round', glow: o.glow || 0 });
  if (k > .55) {
    const an = Math.atan2(y2 - y1, x2 - x1), s = o.head || 10;
    fr.poly([[xe, ye], [xe - s * Math.cos(an - .52), ye - s * Math.sin(an - .52)], [xe - s * Math.cos(an + .52), ye - s * Math.sin(an + .52)]], { fill: col, a });
  }
}

function dotOn(fr, x1, y1, x2, y2, k, color, r = 4) {
  if (k <= 0 || k >= 1) return;
  fr.spark(lerp(x1, x2, k), lerp(y1, y2, k), r, color, 1);
}

function rail(fr, t, a = 1) {
  const x0 = 230, x1 = 1690, y = 76, n = STAGES.length - 1;
  const idx = stageIndex(t);
  const next = Math.min(idx + 1, n);
  const frac = idx >= n ? 1 : clamp((t - STAGES[idx].t) / Math.max(.001, STAGES[next].t - STAGES[idx].t), 0, 1);
  const px = lerp(x0 + (x1 - x0) * idx / n, x0 + (x1 - x0) * next / n, E.io3(frac));
  fr.line(x0, y, x1, y, { color: C.dim, w: 1.1, a: .28 * a });
  fr.line(x0, y, px, y, { color: C.ice, w: 1.8, a: .72 * a, glow: 7 });
  for (let i = 0; i <= n; i++) {
    const x = x0 + (x1 - x0) * i / n, on = i === idx, done = i < idx;
    const col = on ? C.ice : done ? C.iceLo : C.dim;
    fr.circle(x, y, on ? 5.2 : 3.4, { fill: on ? C.ice : C.bg, color: col, w: 1.4, a: (on ? 1 : .65) * a, glow: on ? 14 : 0 });
    fr.text(STAGES[i].zh, x, y + 30, { font: 'sans', size: on ? 16 : 14, color: on ? C.ink : done ? C.sub : C.dim, a: (on ? 1 : .72) * a, track: .8 });
    fr.text(STAGES[i].en, x, y + 48, { font: 'mono', size: 9.5, color: on ? C.ice : C.dim, a: (on ? .8 : .45) * a, track: 1.6 });
  }
  if (t < T.exec + 12) fr.spark(px, y, 3.4, C.ice, .8 * a);
}

function header(fr, a = 1) {
  tag(fr, 'COMPILE / EXECUTE  ·  01', 92, 48, { size: 14, color: C.sub, a: .85 * a });
  tag(fr, 'RISC-V RV32I  ·  教学示意', 1828, 48, { size: 13, color: C.dim, align: 'r', a: .8 * a });
}

function grid(fr, a) {
  if (a <= 0) return;
  for (let x = 160; x < 1800; x += 80) fr.line(x, 150, x, 820, { color: '#31505F', w: 1, a: .045 * a });
  for (let y = 180; y < 820; y += 80) fr.line(160, y, 1800, y, { color: '#31505F', w: 1, a: .045 * a });
}

/* ---------- 01 · 钩子 ---------- */
function sceneHook(fr, t, k) {
  fr.g({ a: k }, () => {
    const float = Math.sin(t * .8) * 3;
    fr.rect(520, 190, 880, 500, { r: 26, color: rgba(C.ice, .13), w: 1.2, a: .7 });
    fr.rect(592, 250, 736, 390, { r: 14, color: rgba(C.ice, .1), w: 1, a: .7 });
    for (let i = 0; i < 12; i++) {
      const yy = 205 + i * 40;
      fr.line(500, yy, 520, yy, { color: C.ice, w: 1, a: .18 });
      fr.line(1400, yy, 1420, yy, { color: C.ice, w: 1, a: .18 });
    }
    fr.circle(960, 445, 230, { fill: rgba(C.ice, .035), color: rgba(C.ice, .13), w: 1, a: .8 });
    fr.glow(960, 445, 280, C.ice, .09);

    codeCard(fr, 200, 290 + float, 700, 300, 'main.c', [
      [['#define ', C.ice], ['A', C.gold], [' 3', C.gold]],
      [['int ', C.ice], ['add', C.gold], ['(int, int);', C.sub]],
      [['int ', C.ice], ['main', C.gold], ['(void) {', C.sub]],
      [['    return ', C.ice], ['add', C.gold], ['(', C.sub], ['A', C.gold], [', 4);', C.sub]],
      [['}', C.sub]],
    ], { a: .95, size: 25, lh: 44, color: rgba(C.gold, .2) });
    codeCard(fr, 1080, 330 - float, 580, 240, 'add.c', [
      [['int ', C.ice], ['add', C.gold], ['(int x, int y) {', C.sub]],
      [['    return ', C.ice], ['x + y', C.gold], [';', C.sub]],
      [['}', C.sub]],
    ], { a: .82, size: 25, lh: 48, color: rgba(C.ice, .18), dot: C.gold });

    const qa = A(t, 1.0, 6.7, .8, .6);
    fr.text('?', 990, 478, { font: 'serifh', size: 130, color: C.gold, a: .26 * qa, glow: 20, glowA: .18 });
    for (let i = 0; i < 10; i++) {
      const ang = i / 10 * Math.PI * 2 + t * .25, rr = 92 + 20 * Math.sin(t * 1.2 + i);
      fr.text(i % 2 ? '0' : '1', 990 + Math.cos(ang) * rr, 470 + Math.sin(ang) * rr * .55, { font: 'mono', size: 12, color: C.ice, a: .22 * qa });
    }
    tag(fr, '两个文件  ·  两个翻译单元', 250, 650, { size: 15, color: C.sub, a: .8 });
    tag(fr, '一行高层语句，如何落到晶体管？', 1200, 650, { size: 14, color: C.dim, a: .7 });
    arrow(fr, 900, 440, 1070, 440, { color: C.gold, w: 1.4, a: .5, k: A(t, .5, 2.2, .4, .4) });
  });
}

/* ---------- 02 · 预处理与分别编译 ---------- */
function scenePrep(fr, t, k) {
  fr.g({ a: k }, () => {
    codeCard(fr, 220, 235, 780, 350, 'main.c', [
      [['#define ', C.ice], ['A', C.gold], [' 3', C.gold]],
      [['int ', C.ice], ['add', C.gold], ['(int, int);', C.sub]],
      [['int ', C.ice], ['main', C.gold], ['(void) {', C.sub]],
      [['    return ', C.ice], ['add', C.gold], ['(', C.sub], ['A', C.gold], [', 4);', C.sub]],
      [['}', C.sub]],
    ], { size: 26, lh: 49, color: rgba(C.gold, .22), dot: C.gold });
    const ax = 246 + fr.measure('#define ', { font: 'mono', size: 26, track: 0 });
    const dx = 246 + fr.measure('    return add(', { font: 'mono', size: 26, track: 0 });
    fr.glow(ax + 8, 304, 100, C.gold, .14 * A(t, .2, 5.5, .5, .5));

    const m = A(t, .5, 5.3, .5, .5);
    const useA = A(t, .7, 5.8, .4, .4);
    if (useA > 0) {
      fr.rect(dx - 3, 434, 19, 30, { fill: '#07111A', a: useA * .96 });
      fr.circle(dx + 8, 450, 24, { color: C.gold, w: 1.1, a: .5 * useA });
      fr.text('3', dx + 8, 459, { font: 'mono', size: 25, color: C.gold, a: useA, glow: 10 });
    }
    tag(fr, '宏展开', 470, 192, { size: 14, color: C.gold, a: .85 * m });
    fr.text('A', 570, 200, { font: 'mono', size: 21, color: C.gold, a: m, glow: 8 });
    arrow(fr, 592, 192, 622, 192, { color: C.gold, w: 1.1, a: .6 * m, k: m, head: 6 });
    fr.text('3', 638, 200, { font: 'mono', size: 21, color: C.gold, a: m, glow: 8 });
    tag(fr, '记号替换', 680, 200, { size: 10, color: C.dim, a: .65 * m });

    codeCard(fr, 1090, 250, 610, 250, 'add.c', [
      [['int ', C.ice], ['add', C.gold], ['(int x, int y) {', C.sub]],
      [['    return ', C.ice], ['x + y', C.gold], [';', C.sub]],
      [['}', C.sub]],
    ], { size: 25, lh: 50, color: rgba(C.ice, .2), dot: C.ice });

    const s = A(t, 3.1, 7.0, .6, .5);
    fr.line(1000, 300, 1000, 570, { color: C.dim, w: 1, a: .25 * s, dash: [6, 8] });
    badge(fr, '翻译单元 1', 318, 624, { color: C.gold, a: s, size: 14 });
    badge(fr, '翻译单元 2', 1190, 624, { color: C.ice, a: s, size: 14 });
    tag(fr, '分别编译', 958, 600, { size: 14, color: C.sub, a: s, align: 'c' });
    arrow(fr, 850, 620, 1080, 620, { color: C.sub, w: 1.1, a: .35 * s, k: s });
  });
}

/* ---------- 03 · 前端 ---------- */
function sceneFront(fr, t, k) {
  fr.g({ a: k }, () => {
    grid(fr, A(t, .3, 9.5, .5, .5) * .6);
    // 源码卡留在画面里，字符从它身上被"抽"出来
    panel(fr, 140, 170, 640, 150, { a: .95, color: rgba(C.gold, .18) });
    fr.circle(168, 198, 3.5, { fill: C.gold, a: .9 });
    tag(fr, 'add.c', 184, 204, { size: 13, color: C.sub, a: .9 });
    fr.text('return x + y;', 180, 264, { font: 'mono', size: 38, color: rgba(C.sub, .3), align: 'l' });

    const chars = Array.from('return x + y;');
    const baseX = 182, baseY = 256, cw = 29;
    chars.forEach((ch, i) => {
      const gone = E.in2(seg(t, 2.8 + i * .035, 3.5 + i * .035));
      const p = E.io3(seg(t, 1.0 + i * .035, 2.55 + i * .035));
      const ax = baseX + i * cw, ay = baseY + 3 * Math.sin(t * 1.1 + i * .5);
      const bx = 902, by = 322;
      const xx = lerp(ax, bx, p), yy = lerp(ay, by, p) - 48 * Math.sin(Math.PI * p);
      const col = i < 6 ? C.ice : ch === '+' ? C.rose : ch === ';' ? C.dim : C.gold;
      if (gone < .98) fr.text(ch, xx, yy, { font: 'mono', size: 34, color: col, a: 1 - gone, glow: p > .1 ? 8 : 0, glowColor: col });
    });
    const lace = A(t, .8, 9.5, .5, .5);
    fr.circle(902, 322, 46, { color: C.ice, w: 1.4, a: .55 * lace, glow: 20 });
    for (let i = 0; i < 3; i++) {
      const a0 = t * (.8 + i * .2) + i * 2.1;
      fr.arc(902, 322, 56 + i * 8, a0, a0 + 1.1, { color: i === 1 ? C.gold : C.ice, w: 1.1, a: .42 * lace });
    }
    tag(fr, 'LEXER / 词法分析', 902, 394, { size: 11, color: C.ice, a: .8 * lace, align: 'c', track: 1.6 });

    const tok = [
      { s: 'return', t: 'KEYWORD', c: C.ice }, { s: 'x', t: 'ID', c: C.gold }, { s: '+', t: 'OP', c: C.rose },
      { s: 'y', t: 'ID', c: C.gold }, { s: ';', t: 'PUNCT', c: C.dim },
    ];
    let tx = 1002;
    tok.forEach((o, i) => {
      const size = 25, w = fr.measure(o.s, { font: 'mono', size, track: 0 }) + 30;
      const a = A(t, 2.0 + i * .12, 9.7, .35, .45);
      const yy = 296 + (1 - a) * 8;
      if (a > .01) {
        fr.rect(tx, yy - 27, w, 48, { r: 8, fill: o.c, a: a * .10 });
        fr.rect(tx, yy - 27, w, 48, { r: 8, color: o.c, w: 1.1, a: a * .6 });
        fr.text(o.s, tx + w / 2, yy + 9, { font: 'mono', size, color: o.c, a, glow: 6 });
        fr.text(o.t, tx + w / 2, yy - 42, { font: 'mono', size: 9.5, color: o.c, a: a * .8, track: 1.2 });
      }
      tx += w + 18;
    });
    tag(fr, '字符流 → 词素 → 记号', 1002, 226, { size: 13, color: C.sub, a: A(t, 2.2, 9.6, .4, .4) });

    const tk = E.out3(seg(t, 5.5, 6.7)) * A(t, 5.5, 9.8, .5, .4);
    if (tk > 0) {
      const root = [1110, 438], plus = [1110, 548], lx = [996, 660], ly = [1224, 660];
      const q = (p) => [lerp(root[0], p[0], tk), lerp(root[1], p[1], tk)];
      const pp = q(plus), lxx = q(lx), lyy = q(ly);
      fr.line(root[0], root[1], pp[0], pp[1], { color: C.ice, w: 2, a: .7, k: tk });
      fr.line(pp[0], pp[1], lxx[0], lxx[1], { color: C.ice, w: 2, a: .7, k: tk });
      fr.line(pp[0], pp[1], lyy[0], lyy[1], { color: C.ice, w: 2, a: .7, k: tk });
      node(fr, root[0], root[1], 'return', C.ice, tk);
      node(fr, pp[0], pp[1], '+', C.rose, tk);
      node(fr, lxx[0], lxx[1], 'x', C.gold, tk);
      node(fr, lyy[0], lyy[1], 'y', C.gold, tk);
      fr.text('int', lxx[0], lxx[1] + 54, { font: 'mono', size: 17, color: C.ice, a: .7 * tk, align: 'c' });
      fr.text('int', lyy[0], lyy[1] + 54, { font: 'mono', size: 17, color: C.ice, a: .7 * tk, align: 'c' });
      fr.text('int', pp[0], pp[1] + 50, { font: 'mono', size: 17, color: C.ice, a: .7 * tk, align: 'c' });
      tag(fr, 'AST / 语法树', 1110, 386, { size: 11, color: C.dim, a: .8 * tk, align: 'c', track: 1.8 });

      const tc = A(t, 6.3, 9.8, .5, .4);
      if (tc > 0) {
        panel(fr, 1320, 452, 400, 236, { a: tc, color: rgba(C.gold, .24) });
        tag(fr, 'TYPE CHECK / 语义', 1346, 488, { size: 11, color: C.gold, a: .9 * tc });
        const rows = [['x', 'int'], ['y', 'int'], ['x + y', 'int']];
        rows.forEach((r, i) => {
          const yy = 540 + i * 42;
          fr.text(r[0], 1350, yy, { font: 'mono', size: 17, color: C.sub, a: tc, align: 'l' });
          fr.text(':', 1518, yy, { font: 'mono', size: 17, color: C.dim, a: tc * .7, align: 'l' });
          fr.text(r[1], 1550, yy, { font: 'mono', size: 17, color: C.ice, a: tc, align: 'l' });
          fr.text('✓', 1680, yy, { font: 'sans', size: 16, color: C.green, a: tc * .9, align: 'l' });
        });
      }
    }

    // 一条支撑分支：正则 → NFA → DFA，填住左下的空区，也把"词法分析为什么能自动跑"接上
    const auto = A(t, 1.2, 9.2, .6, .5);
    if (auto > 0) {
      panel(fr, 150, 466, 390, 226, { a: auto * .9, color: rgba(C.violet, .24) });
      tag(fr, '理论支撑 / 自动机', 174, 502, { size: 10.5, color: C.violet, a: .9 * auto });
      const nx = [206, 302, 398], ny = 576;
      ['RE', 'NFA', 'DFA'].forEach((s, i) => {
        fr.circle(nx[i], ny, 27, { fill: C.violet, a: .10 * auto });
        fr.circle(nx[i], ny, 27, { color: C.violet, w: 1, a: .55 * auto });
        fr.text(s, nx[i], ny + 5, { font: 'mono', size: 13, color: C.ice, a: auto * .9 });
      });
      arrow(fr, nx[0] + 30, ny, nx[1] - 30, ny, { color: C.violet, w: 1.1, a: .5 * auto, k: auto, head: 6 });
      arrow(fr, nx[1] + 30, ny, nx[2] - 30, ny, { color: C.violet, w: 1.1, a: .5 * auto, k: auto, head: 6 });
      fr.arc(nx[2] + 10, ny - 42, 22, 4.2, 6.1, { color: C.violet, w: 1, a: .55 * auto });
      fr.text('正则规则', 206, 620, { font: 'mono', size: 10, color: C.dim, a: .75 * auto });
      fr.text('子集构造', 302, 620, { font: 'mono', size: 10, color: C.dim, a: .75 * auto });
      fr.text('扫描器', 398, 620, { font: 'mono', size: 10, color: C.dim, a: .75 * auto });
      fr.text('RE → NFA → DFA → 识别记号', 174, 664, { font: 'mono', size: 11, color: C.sub, a: .7 * auto });
    }
  });
}

function node(fr, x, y, s, c, a) {
  const size = 22, w = Math.max(60, fr.measure(s, { font: 'mono', size, track: 0 }) + 30);
  fr.rect(x - w / 2, y - 25, w, 50, { r: 10, fill: c, a: a * .12 });
  fr.rect(x - w / 2, y - 25, w, 50, { r: 10, color: c, w: 1.1, a: a * .65 });
  fr.text(s, x, y + 8, { font: 'mono', size, color: c, a: a, glow: 8 });
}

/* ---------- 04 · IR 与代码生成 ---------- */
function sceneCodegen(fr, t, k) {
  fr.g({ a: k }, () => {
    const t1 = A(t, .2, 9.7, .5, .5), hot = A(t, .2, 5.8, .5, .4);
    // 源码与 AST 作为上下文保留
    if (hot > .02) {
      panel(fr, 150, 214, 380, 112, { a: .72 * hot, color: rgba(C.gold, .16) });
      fr.text('add.c', 172, 246, { font: 'mono', size: 12, color: C.sub, a: .8 * hot, align: 'l' });
      fr.text('return x + y;', 172, 298, { font: 'mono', size: 19, color: C.gold, a: .85 * hot, align: 'l' });
    }
    tag(fr, 'AST', 365, 360, { size: 12, color: C.dim, a: .55 * t1 });
    fr.g({ a: .78 * t1, at: [390, 448], s: .76 }, () => {
      fr.line(0, -42, -46, 36, { color: C.ice, w: 1.4, a: .8 });
      fr.line(0, -42, 46, 36, { color: C.ice, w: 1.4, a: .8 });
      fr.text('return', 0, -58, { font: 'mono', size: 18, color: C.ice });
      fr.text('+', 0, 48, { font: 'mono', size: 22, color: C.rose });
      fr.text('x', -54, 100, { font: 'mono', size: 20, color: C.gold });
      fr.text('y', 54, 100, { font: 'mono', size: 20, color: C.gold });
    });
    arrow(fr, 510, 460, 660, 400, { color: C.ice, w: 1.5, a: .55, k: E.out3(seg(t, .8, 1.8)) });
    tag(fr, 'lowering', 548, 402, { size: 10, color: C.dim, a: .7 * E.out3(seg(t, 1.0, 1.8)) });

    panel(fr, 680, 292, 850, 166, { a: t1, color: rgba(C.ice, .25) });
    tag(fr, 'IR  ·  三地址代码', 710, 332, { size: 12, color: C.ice, a: .85 * t1 });
    rich(fr, [['t0', C.gold], [' = ', C.sub], ['x', C.gold], [' + ', C.rose], ['y', C.gold]], 820, 406, { size: 42, a: t1, glow: 10, glowColor: C.gold });
    tag(fr, '一个临时变量，只做一次加法', 1380, 406, { size: 11, color: C.dim, a: .62 * t1, align: 'r' });

    const a2 = A(t, 4.8, 9.7, .5, .5);
    if (a2 > 0) {
      arrow(fr, 1050, 460, 1050, 535, { color: C.rose, w: 1.5, a: .8 * a2, k: E.out3(seg(t, 5.0, 5.8)) });
      panel(fr, 560, 548, 960, 146, { a: a2, color: rgba(C.rose, .25) });
      tag(fr, '指令选择  ·  RISC-V RV32I', 590, 584, { size: 12, color: C.rose, a: .9 * a2 });
      rich(fr, [['add', C.rose], ['  a0, ', C.sub], ['a0', C.gold], [', ', C.sub], ['a1', C.gold]], 700, 666, { size: 42, a: a2, glow: 12, glowColor: C.rose });
      const mapA = A(t, 5.3, 9.7, .4, .4);
      const rows = [['x', 'a0'], ['y', 'a1'], ['t0', 'a0']];
      rows.forEach((r, i) => {
        const yy = 568 + i * 44;
        fr.text(r[0], 1550, yy, { font: 'mono', size: 20, color: C.gold, a: mapA * .9, align: 'l' });
        fr.text('→', 1588, yy, { font: 'mono', size: 18, color: C.dim, a: mapA * .8 });
        fr.text(r[1], 1614, yy, { font: 'mono', size: 20, color: C.ice, a: mapA * .9, align: 'l' });
      });
      tag(fr, 'ABI：参数 a0/a1，返回值 a0', 1550, 730, { size: 10.5, color: C.dim, a: .8 * mapA });
    }

    const fs = A(t, 6.2, 9.8, .5, .5);
    if (fs > 0) {
      fieldStrip(fr, 238, 752, 1444, 74, E.out3(seg(t, 6.2, 7.1)) * fs);
      fr.text('0x00B50533', 1682, 850, { font: 'mono', size: 20, color: C.gold, a: .9 * fs, align: 'r' });
      tag(fr, '32 bit', 238, 850, { size: 10.5, color: C.dim, a: .8 * fs });
    }
  });
}

const FIELDS = [
  { n: 'funct7', v: '0000000', bits: 7, c: C.ice }, { n: 'rs2', v: '01011', bits: 5, c: C.gold },
  { n: 'rs1', v: '01010', bits: 5, c: C.gold }, { n: 'funct3', v: '000', bits: 3, c: C.rose },
  { n: 'rd', v: '01010', bits: 5, c: C.gold }, { n: 'opcode', v: '0110011', bits: 7, c: C.violet },
];
function fieldStrip(fr, x, y, w, h, a) {
  if (a <= .01) return;
  let cx = x;
  for (const f of FIELDS) {
    const ww = w * f.bits / 32;
    fr.rect(cx + 1.5, y, ww - 3, h, { r: 6, fill: f.c, a: a * .08 });
    fr.rect(cx + 1.5, y, ww - 3, h, { r: 6, color: f.c, w: 1, a: a * .45 });
    fr.text(f.n, cx + ww / 2, y + 22, { font: 'mono', size: 11, color: f.c, a: a * .85, track: 1 });
    fr.text(f.v, cx + ww / 2, y + 51, { font: 'mono', size: 16, color: f.c, a: a, track: .5 });
    cx += ww;
  }
}

/* ---------- 05 · 目标文件与链接 ---------- */
function objectCard(fr, x, y, w, h, name, rows, a, color) {
  panel(fr, x, y, w, h, { a, color: rgba(color, .24) });
  fr.circle(x + 28, y + 24, 4, { fill: color, a });
  tag(fr, name, x + 48, y + 30, { size: 14, color: C.sub, a });
  rows.forEach((r, i) => {
    const yy = y + 66 + i * 48;
    fr.rect(x + 22, yy, w - 44, 36, { r: 5, fill: rgba(r.c, .055), color: rgba(r.c, .18), w: 1, a: a * .9 });
    fr.text(r.sec, x + 36, yy + 23, { font: 'mono', size: 12, color: r.c, a: a * .85, align: 'l', track: .6 });
    fr.text(r.val, x + w - 36, yy + 23, { font: 'mono', size: 12, color: r.c, a: a * .9, align: 'r', track: 0 });
  });
}
function sceneLink(fr, t, k) {
  fr.g({ a: k }, () => {
    grid(fr, .35 * A(t, .3, 9.8, .4, .4));
    objectCard(fr, 150, 252, 470, 310, 'main.o', [
      { sec: '.text', val: 'jal ra, add', c: C.ice },
      { sec: '.rela.text', val: 'R_RISCV_JAL add', c: C.rose },
      { sec: '.symtab', val: 'U add', c: C.rose },
      { sec: '.data', val: '—', c: C.dim },
    ], A(t, .2, 9.4, .4, .4), C.ice);
    objectCard(fr, 1300, 252, 470, 310, 'add.o', [
      { sec: '.text', val: 'add a0,a0,a1', c: C.ice },
      { sec: '.symtab', val: 'T add', c: C.green },
      { sec: '.rela.text', val: '—', c: C.dim },
      { sec: '.data', val: '—', c: C.dim },
    ], A(t, .3, 9.4, .4, .4), C.ice);

    const ea = A(t, .6, 9.6, .5, .4);
    arrow(fr, 620, 410, 886, 430, { color: C.ice, w: 1.4, a: .48 * ea, k: E.out3(seg(t, .8, 2.2)), head: 8 });
    arrow(fr, 1300, 410, 1036, 430, { color: C.ice, w: 1.4, a: .48 * ea, k: E.out3(seg(t, .8, 2.2)), head: 8 });
    dotOn(fr, 620, 410, 886, 430, (t * .55) % 1, C.ice, 3.2);
    dotOn(fr, 1300, 410, 1036, 430, (t * .55 + .4) % 1, C.ice, 3.2);
    tag(fr, '合并节  ·  分配地址', 960, 520, { size: 11, color: C.dim, a: .62 * ea, align: 'c' });

    const la = A(t, .4, 9.6, .5, .5);
    const cxa = 960, cya = 430;
    fr.glow(cxa, cya, 150, C.ice, .12 * la);
    fr.poly([[cxa, cya - 72], [cxa + 74, cya], [cxa, cya + 72], [cxa - 74, cya]], { fill: rgba(C.ice, .07), color: rgba(C.ice, .45 * la), w: 1.4, a: la });
    fr.text('LINKER', cxa, cya + 7, { font: 'mono', size: 14, color: C.ice, a: .9 * la, track: 2 });
    for (let i = 0; i < 4; i++) {
      const ang = i / 4 * Math.PI * 2 + t * .5;
      fr.spark(cxa + Math.cos(ang) * 94, cya + Math.sin(ang) * 64, 2.2, C.gold, .45 * la);
    }
    const rk = E.out3(seg(t, 4.8, 6.4)) * A(t, 4.4, 9.8, .5, .4);
    if (rk > 0) {
      const p1 = [622, 397], p2 = [1300, 397];
      fr.line(p1[0], p1[1], p2[0], p2[1], { color: C.ice, w: 1.6, a: .65, k: rk, glow: 8 });
      dotOn(fr, p1[0], p1[1], p2[0], p2[1], (t * .7) % 1, C.gold, 3.6);
      badge(fr, 'U add → T add', 960, 338, { color: C.green, a: rk, size: 13 });
    }
    const rel = A(t, 7.8, 9.8, .5, .4);
    if (rel > 0) {
      fr.rect(700, 575, 520, 54, { r: 8, fill: rgba(C.rose, .08), color: rgba(C.rose, .5), w: 1, a: rel });
      fr.text('R_RISCV_JAL  add', 724, 610, { font: 'mono', size: 15, color: C.rose, a: rel, align: 'l' });
      fr.text(rel > .55 ? '+0x20' : '0x????', 1194, 610, { font: 'mono', size: 18, color: C.gold, a: rel, align: 'r', glow: 8 });
      tag(fr, '重定位：把符号地址补进指令', 960, 660, { size: 11, color: C.dim, a: .8 * rel, align: 'c' });
    }
    const ex = A(t, 7.9, 9.8, .4, .4);
    if (ex > 0) {
      panel(fr, 620, 695, 680, 100, { a: ex, color: rgba(C.gold, .3) });
      tag(fr, 'a.out  ·  ELF 可执行文件', 648, 727, { size: 11, color: C.gold, a: .9 * ex });
      fr.text('.text   .data   .symtab   entry', 972, 768, { font: 'mono', size: 15, color: C.sub, a: .9 * ex, align: 'c', track: 1 });
    }
  });
}

/* ---------- 06 · 装载与地址转换 ---------- */
function sceneLoad(fr, t, k) {
  fr.g({ a: k }, () => {
    grid(fr, .4 * A(t, .3, 9.6, .4, .4));
    panel(fr, 142, 262, 380, 330, { a: .95, color: rgba(C.gold, .22) });
    tag(fr, 'a.out / ELF', 168, 302, { size: 13, color: C.gold });
    const segs = [['.text', '代码', C.ice], ['.data', '数据', C.gold], ['.rodata', '常量', C.sub]];
    segs.forEach((s, i) => {
      fr.rect(166, 340 + i * 66, 332, 48, { r: 6, fill: rgba(s[2], .07), color: rgba(s[2], .25), w: 1, a: .95 });
      fr.text(s[0], 184, 371 + i * 66, { font: 'mono', size: 15, color: s[2], align: 'l' });
      fr.text(s[1], 476, 371 + i * 66, { font: 'mono', size: 14, color: C.dim, align: 'r' });
    });
    tag(fr, '装载器读取可执行映像', 142, 628, { size: 11, color: C.dim });

    const asx = 760, asy = 192, asw = 310, ash = 590;
    fr.rect(asx, asy, asw, ash, { r: 16, fill: rgba(C.violet, .045), color: rgba(C.violet, .22), w: 1.2, a: .95 });
    tag(fr, '进程地址空间', asx + 22, asy + 34, { size: 12, color: C.violet });
    const blocks = [
      { y: 264, h: 100, name: '.text   代码', va: '0x10000', c: C.ice },
      { y: 390, h: 72, name: '.data   数据', va: '0x20000', c: C.gold },
      { y: 500, h: 54, name: '未映射', va: '…', c: C.dim },
      { y: 596, h: 112, name: 'stack   栈', va: '0x7ff…', c: C.violet },
    ];
    const mk = E.out3(seg(t, 1.0, 3.4)) * .95;
    blocks.forEach((b, i) => {
      const u = E.out3(seg(t, 1.0 + i * .22, 2.4 + i * .22));
      fr.rect(asx + 22, b.y, asw - 44, b.h, { r: 8, fill: rgba(b.c, .08 * u), color: rgba(b.c, .35 * mk), w: 1, a: u });
      fr.text(b.name, asx + 38, b.y + 33, { font: 'mono', size: 14, color: b.c, a: u * .9, align: 'l' });
      fr.text(b.va, asx + asw - 38, b.y + 33, { font: 'mono', size: 12, color: b.c, a: u * .7, align: 'r' });
    });
    arrow(fr, 530, 390, 744, 330, { color: C.gold, w: 1.6, a: .65, k: E.out3(seg(t, 2.2, 4.0)), head: 8 });
    arrow(fr, 530, 430, 744, 426, { color: C.gold, w: 1.4, a: .5, k: E.out3(seg(t, 2.6, 4.2)), head: 7 });
    dotOn(fr, 530, 390, 744, 330, (t * .55) % 1, C.gold, 3.5);

    const pca = A(t, 4.2, 9.6, .5, .4);
    fr.line(700, 300, 748, 300, { color: C.rose, w: 2, a: .75 * pca, glow: 8 });
    fr.text('PC = entry', 684, 285, { font: 'mono', size: 13, color: C.rose, a: pca, align: 'r' });

    const mp = A(t, .4, 9.6, .5, .4), ma = A(t, 5.2, 9.6, .5, .4);
    panel(fr, 1230, 260, 500, 350, { a: mp, color: rgba(C.violet, .3) });
    tag(fr, 'MMU / 页表', 1256, 300, { size: 12, color: C.violet, a: .95 * mp });
    if (ma < .02) {
      fr.text('等待地址转换', 1258, 340, { font: 'mono', size: 15, color: C.dim, a: .38 * mp, align: 'l' });
      for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) {
        fr.rect(1262 + c * 30, 444 + r * 30, 24, 24, { r: 3, fill: rgba(C.violet, .025), color: rgba(C.violet, .12), w: 1, a: mp });
      }
    } else {
      fr.text('VA  0x00010020', 1258, 346, { font: 'mono', size: 17, color: C.ice, a: ma, align: 'l' });
      fr.text('→  PA  0x003F0020', 1258, 378, { font: 'mono', size: 17, color: C.gold, a: ma, align: 'l' });
      fr.text('offset 0x020 不变', 1258, 408, { font: 'mono', size: 11, color: C.dim, a: .8 * ma, align: 'l' });
      const gx = 1262, gy = 444, gw = 24, gh = 24;
      for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) {
        const on = r === 1 && c === 2;
        fr.rect(gx + c * 30, gy + r * 30, gw, gh, { r: 3, fill: rgba(on ? C.violet : C.dim, on ? .32 : .04), color: rgba(on ? C.violet : C.dim, on ? .9 : .2), w: 1, a: ma });
        if (on) fr.text('PFN', gx + c * 30 + 12, gy + r * 30 + 16, { font: 'mono', size: 8, color: C.ice, a: ma });
      }
      fr.line(gx + 2 * 30 + 12, gy + 30 + 24, gx + 2 * 30 + 12, gy + 30 + 44, { color: C.violet, w: 1.2, a: .6 * ma });
      tag(fr, 'VPN → PFN', 1510, 580, { size: 10, color: C.violet, a: .8 * ma, align: 'r' });
      tag(fr, '地址为示意', 1510, 606, { size: 10, color: C.dim, a: .7 * ma, align: 'r' });
    }
  });
}

/* ---------- 07 · CPU 执行 ---------- */
function wire(fr, x1, y1, x2, y2, a, color = C.ice, active = 0) {
  fr.line(x1, y1, x2, y2, { color, w: active > 0 ? 2.6 : 2, a: (active > 0 ? .9 : .35) * a, glow: active > 0 ? 10 : 0, cap: 'round' });
  if (active > 0) dotOn(fr, x1, y1, x2, y2, active, color, 4.2);
}
function cpuBox(fr, x, y, w, h, title, sub, c, a, active = 0) {
  fr.rect(x, y, w, h, { r: 10, fill: rgba(c, active ? .10 : .045), color: rgba(c, active ? .8 : .28), w: active ? 1.8 : 1.1, a: a, glow: active ? 12 : 0 });
  fr.text(title, x + w / 2, y + (sub ? 38 : 24), { font: 'mono', size: 13, color: c, a: a * .95, track: 1.2 });
  if (sub) fr.text(sub, x + w / 2, y + 62, { font: 'mono', size: 11, color: C.dim, a: a * .8 });
}
function sceneExec(fr, t, k) {
  fr.g({ a: k }, () => {
    const fa = A(t, .3, 17.4, .5, .4), wordA = A(t, .3, 10.4, .5, .4);
    grid(fr, .5 * fa);
    if (wordA > .01) {
      fieldStrip(fr, 360, 160, 1200, 64, .85 * E.out3(seg(t, .3, 1.2)) * wordA);
      fr.text('0x00B50533', 1580, 204, { font: 'mono', size: 16, color: C.gold, a: .8 * wordA, align: 'l' });
      tag(fr, 'IR', 300, 196, { size: 10, color: C.dim, a: .6 * wordA, align: 'r' });
    }

    const fetchA = A(t, .6, 3.1, .4, .35), decA = A(t, 3.0, 5.6, .4, .35), exeA = A(t, 5.2, 9.6, .4, .35), wbA = A(t, 9.2, 12.2, .4, .35), retA = A(t, 12.4, 15.6, .5, .4);
    const pcv = retA > .45 ? '0x10044' : ss(t, 9.8, 10.5) > .5 ? '0x10004' : '0x10000';
    fr.text('main 已把 3、4 放进 a0/a1；jal 进入 add', 150, 252, { font: 'mono', size: 11, color: C.dim, a: .55 * fa, align: 'l' });
    cpuBox(fr, 150, 318, 180, 104, 'PC', pcv, C.rose, fa, fetchA);
    cpuBox(fr, 402, 296, 260, 148, 'INSTRUCTION', '32-bit', C.ice, fa, fetchA);
    cpuBox(fr, 732, 280, 250, 170, 'DECODER', 'opcode / fields', C.ice, fa, decA);
    cpuBox(fr, 732, 494, 250, 108, 'CONTROL', '读寄存器 / ALU op', C.gold, fa, decA * .9);
    cpuBox(fr, 1054, 286, 300, 210, 'REGISTERS', '', C.gold, fa, decA);
    cpuBox(fr, 1430, 438, 240, 170, 'ALU', 'ADD', C.rose, fa, exeA);

    const addI = fa * (1 - ss(t, 11.8, 12.5)), retI = fa * ss(t, 12.2, 12.9);
    if (addI > .01) {
      fr.text('add a0, a0, a1', 532, 364, { font: 'mono', size: 17, color: C.ice, a: addI, glow: 6 });
      fr.text('0x00B50533', 532, 398, { font: 'mono', size: 12, color: C.dim, a: .8 * addI });
    }
    if (retI > .01) {
      fr.text('ret', 532, 364, { font: 'mono', size: 19, color: C.rose, a: retI, glow: 8 });
      fr.text('jalr x0, 0(ra)', 532, 398, { font: 'mono', size: 12, color: C.sub, a: .9 * retI });
    }
    fr.text(retI > .5 ? 'PC 已指向 ret' : 'next: ret', 532, 425, { font: 'mono', size: 11, color: C.dim, a: .6 * fa });
    const a0v = ss(t, 9.8, 10.6) > .5 ? '7' : '3';
    const regRows = [['a0', a0v, C.gold], ['a1', '4', C.gold], ['ra', '0x10044', C.sub]];
    regRows.forEach((r, i) => {
      const yy = 350 + i * 44, hot = (i === 0 || i === 1) && (exeA > 0 || wbA > 0);
      fr.rect(1072, yy - 20, 264, 34, { r: 4, fill: rgba(r[2], hot ? .10 : .025), color: rgba(r[2], hot ? .45 : .13), w: 1, a: fa });
      fr.text(r[0], 1086, yy + 3, { font: 'mono', size: 15, color: r[2], a: fa * .9, align: 'l' });
      fr.text(r[1], 1320, yy + 3, { font: 'mono', size: 15, color: r[2], a: fa * .9, align: 'r', glow: hot ? 8 : 0 });
    });
    fr.text('REGISTER FILE', 1204, 486, { font: 'mono', size: 10, color: C.dim, a: .55 * fa, align: 'c', track: 1.4 });

    wire(fr, 330, 370, 402, 370, fa, C.ice, fetchA > .15 ? (t * .9) % 1 : 0);
    wire(fr, 662, 370, 732, 370, fa, C.ice, fetchA > .4 ? (t * .9 + .3) % 1 : 0);
    wire(fr, 982, 365, 1054, 365, fa, C.gold, decA > .2 ? (t * .9) % 1 : 0);
    wire(fr, 1354, 385, 1430, 485, fa, C.gold, exeA > .15 ? (t * .8) % 1 : 0);
    wire(fr, 1354, 430, 1430, 525, fa, C.gold, exeA > .35 ? (t * .8 + .3) % 1 : 0);
    wire(fr, 1548, 438, 1548, 282, fa, C.rose, wbA > .1 ? (t * .9) % 1 : 0);
    wire(fr, 1548, 282, 1354, 330, fa, C.rose, wbA > .4 ? (t * .9 + .2) % 1 : 0);
    const pcLoop = A(t, 9.2, 11.2, .35, .35);
    if (pcLoop > 0) {
      fr.line(240, 318, 240, 282, { color: C.rose, w: 1.3, a: .38 * pcLoop, dash: [4, 4] });
      fr.line(240, 282, 300, 282, { color: C.rose, w: 1.3, a: .38 * pcLoop, dash: [4, 4] });
      arrow(fr, 300, 282, 300, 310, { color: C.rose, w: 1.3, a: .45 * pcLoop, k: 1, head: 6 });
      fr.text('+4', 270, 274, { font: 'mono', size: 10, color: C.rose, a: .65 * pcLoop, align: 'c' });
    }

    const vfade = 1 - ss(t, 9.2, 10.0);
    const v1 = E.out3(seg(t, 5.6, 6.6)) * vfade, v2 = E.out3(seg(t, 6.0, 6.9)) * vfade;
    if (v1 > 0) {
      const x = lerp(1204, 1450, v1), y = lerp(340, 500, v1);
      fr.glow(x, y, 26, C.gold, .35);
      fr.text('3', x, y + 8, { font: 'mono', size: 20, color: C.gold, a: v1 });
    }
    if (v2 > 0) {
      const x = lerp(1204, 1450, v2), y = lerp(384, 540, v2);
      fr.glow(x, y, 26, C.gold, .35);
      fr.text('4', x, y + 8, { font: 'mono', size: 20, color: C.gold, a: v2 });
    }
    const sum = A(t, 7.0, 10.8, .4, .4);
    if (sum > 0) {
      const x = 1552, y = 535;
      fr.circle(x, y, 42, { fill: rgba(C.rose, .13), color: C.rose, w: 1.4, a: sum, glow: 22 });
      fr.text('7', x, y + 10, { font: 'mono', size: 30, color: C.gold, a: sum, glow: 12 });
      const u = E.io3(seg(t, 9.5, 10.7));
      if (u > 0 && u < 1) {
        const xx = lerp(1552, 1204, u), yy = lerp(535, 282, u) - 40 * Math.sin(Math.PI * u);
        fr.text('7', xx, yy, { font: 'mono', size: 18, color: C.gold, a: .9 * (1 - u), glow: 8 });
      }
    }
    if (decA > 0) {
      fr.line(870, 450, 870, 494, { color: C.gold, w: 1.5, a: .7 * decA, dash: [4, 4] });
      fr.text('ctrl', 888, 476, { font: 'mono', size: 10, color: C.gold, a: .75 * decA, align: 'l' });
      fr.line(982, 548, 1054, 470, { color: C.gold, w: 1.2, a: .55 * decA, dash: [4, 4] });
    }
    if (retA > 0) {
      const curve = [];
      for (let i = 0; i <= 30; i++) { const u = i / 30; curve.push([lerp(1204, 240, u), 442 + 150 * Math.sin(Math.PI * u)]); }
      fr.poly(curve, { color: C.rose, w: 1.6, a: .4 * retA, k: E.out3(seg(t, 12.6, 14.0)), dash: [6, 6] });
      fr.text('ret → ra', 720, 610, { font: 'mono', size: 12, color: C.rose, a: .8 * retA, align: 'c' });
      fr.text('PC ← ra', 780, 635, { font: 'mono', size: 11, color: C.dim, a: .65 * retA, align: 'c' });
    }
    const cycles = [['FETCH', fetchA, C.ice], ['DECODE', decA, C.ice], ['EXECUTE', exeA, C.rose], ['WRITEBACK', wbA, C.gold]];
    cycles.forEach((c, i) => {
      const x = 520 + i * 220;
      fr.text(c[0], x, 742, { font: 'mono', size: 10.5, color: c[2], a: .55 + .4 * c[1], track: 1 });
      fr.line(x - 20, 758, x + 150, 758, { color: c[2], w: 2, a: .15 + .5 * c[1] });
    });
    if (retA > 0) {
      fr.text('RETURN', 1440, 742, { font: 'mono', size: 10.5, color: C.rose, a: .45 + .5 * retA, track: 1 });
      fr.line(1420, 758, 1590, 758, { color: C.rose, w: 2, a: .15 + .5 * retA });
    }
    const ex = A(t, 14.4, 15.6, .4, .3);
    if (ex > 0) {
      panel(fr, 730, 660, 460, 64, { a: ex, color: rgba(C.gold, .3) });
      fr.text('exit status  =  7', 960, 702, { font: 'mono', size: 19, color: C.gold, a: ex, align: 'c', glow: 8 });
    }
  });
}

/* ---------- 08 · 收束 ---------- */
function scenePayoff(fr, t, k) {
  fr.g({ a: k }, () => {
    const endMix = ss(t, 4.2, 5.2);
    if (endMix < 1) {
      fr.g({ a: 1 - endMix }, () => {
        tag(fr, 'THE WHOLE JOURNEY', 190, 250, { size: 13, color: C.ice, a: .65 });
        fr.text('从 C 源程序', 180, 360, { font: 'serif', size: 78, color: C.ink, align: 'l', track: 2, glow: 10, glowA: .15 });
        fr.text('到机器执行', 180, 462, { font: 'serif', size: 78, color: C.gold, align: 'l', track: 2, glow: 14, glowA: .2 });
        fr.text('编译把意图层层降级，硬件把语义重新执行。', 184, 548, { font: 'sans', size: 27, color: C.sub, align: 'l' });

        const path = [[180, 640], [520, 640], [640, 690], [900, 690], [1000, 640], [1180, 640]];
        fr.poly(path, { color: C.ice, w: 1.6, a: .3, k: 1, dash: [5, 7] });
        path.forEach((p, i) => fr.circle(p[0], p[1], 3.5, { fill: i === 5 ? C.gold : C.ice, a: .7 }));
        const labels = ['C', 'IR', 'add', '.o', 'ELF', 'CPU'];
        path.forEach((p, i) => fr.text(labels[i], p[0], p[1] + 34, { font: 'mono', size: 11, color: C.dim, a: .7, align: 'c' }));

        panel(fr, 1210, 330, 520, 255, { a: .95, color: rgba(C.ice, .24) });
        tag(fr, 'terminal', 1240, 368, { size: 11, color: C.dim });
        fr.text('$ ./sum', 1250, 430, { font: 'mono', size: 22, color: C.sub, align: 'l' });
        fr.text('$ echo $?', 1250, 482, { font: 'mono', size: 22, color: C.sub, align: 'l' });
        fr.text('7', 1250, 558, { font: 'mono', size: 58, color: C.gold, align: 'l', glow: 16, glowA: .25 });
        fr.circle(1710, 584, 3, { fill: C.rose, a: .8 });
        tag(fr, '进程退出状态', 1698, 610, { size: 10, color: C.dim, align: 'r' });
      });
    }
    if (endMix > 0) {
      fr.g({ a: endMix }, () => {
        fr.circle(960, 420, 250, { fill: rgba(C.ice, .035), color: rgba(C.ice, .14), w: 1 });
        fr.text('从 C 源程序到机器执行', 960, 402, { font: 'serifh', size: 72, color: C.ink, glow: 18, glowA: .2, track: 7 });
        fr.text('编译把意图层层降级，硬件把语义重新执行。', 960, 486, { font: 'sans', size: 26, color: C.sub, track: 1 });
        fr.line(720, 540, 1200, 540, { color: C.gold, w: 1, a: .3 });
        fr.text('样片 01  ·  RISC-V RV32I 示例', 960, 584, { font: 'mono', size: 13, color: C.gold, track: 2 });
        fr.text('依据：WG14 N1570 · RISC-V ISA · GNU ld · xv6 · MIT 6.823', 960, 760, { font: 'mono', size: 11, color: C.dim, track: 1.2 });
      });
    }
  });
}

/* ---------- 章节过渡：不把两套版式叠在一起，也不留空场 ---------- */
const CHAPTERS = [
  { t: T.prep, no: '02', zh: '预处理', en: 'PREPROCESS' },
  { t: T.front, no: '03', zh: '前端', en: 'FRONT END' },
  { t: T.code, no: '04', zh: '代码生成', en: 'CODEGEN' },
  { t: T.link, no: '05', zh: '链接', en: 'LINK' },
  { t: T.load, no: '06', zh: '装载', en: 'LOAD' },
  { t: T.exec, no: '07', zh: '执行', en: 'EXECUTE' },
  { t: T.payoff, no: '08', zh: '结果', en: 'RESULT' },
];
function chapterVeil(fr, t) {
  for (const c of CHAPTERS) {
    const d = Math.abs(t - c.t);
    if (d >= .38) continue;
    const a = 1 - d / .38;
    fr.rect(0, 136, W, 696, { fill: '#02070C', a: .86 * a });
    fr.line(250, 548, 744, 548, { color: C.gold, w: 1, a: .36 * a });
    fr.line(1176, 548, 1670, 548, { color: C.gold, w: 1, a: .36 * a });
    fr.text(c.no, 250, 552, { font: 'latin', size: 92, color: C.gold, a: .32 * a, align: 'l' });
    fr.text('STAGE  ' + c.no, 960, 468, { font: 'mono', size: 11, color: C.ice, a: .7 * a, track: 3 });
    fr.text(c.zh, 960, 520, { font: 'serifh', size: 62, color: C.ink, a, track: 5, glow: 16, glowA: .2 });
    fr.text(c.en, 960, 570, { font: 'mono', size: 12, color: C.sub, a: .8 * a, track: 3 });
    fr.text('从 C 源程序到机器执行', 960, 650, { font: 'mono', size: 10, color: C.dim, a: .55 * a, track: 2 });
  }
}

/* ---------- 主片 ---------- */
VK.film({
  dur: T.end, theme: 'night', meta: { title: '从 C 源程序到机器执行', root: -2, drone: .75 },
  draw(fr, t) {
    fr.look.bg = 'night';
    const calm = 1 - .45 * ss(t, 55.4, 57.0) - .25 * ss(t, 73.6, 75.0);
    fr.look.bgo = { stars: .48 * calm, core: .6, tint: '#06111B' };
    fr.look.bloom = .95;
    fr.look.grain = .045;

    rail(fr, t, 1);
    header(fr, 1);

    VK.scene(fr, t, T.hook, T.prep, (lt, k) => sceneHook(fr, lt, k), .5, .5);
    VK.scene(fr, t, T.prep, T.front, (lt, k) => scenePrep(fr, lt, k), .5, .5);
    VK.scene(fr, t, T.front, T.code, (lt, k) => sceneFront(fr, lt, k), .5, .5);
    VK.scene(fr, t, T.code, T.link, (lt, k) => sceneCodegen(fr, lt, k), .5, .5);
    VK.scene(fr, t, T.link, T.load, (lt, k) => sceneLink(fr, lt, k), .5, .5);
    VK.scene(fr, t, T.load, T.exec, (lt, k) => sceneLoad(fr, lt, k), .5, .5);
    VK.scene(fr, t, T.exec, T.payoff, (lt, k) => sceneExec(fr, lt, k), .5, .5);
    VK.scene(fr, t, T.payoff, T.end, (lt, k) => scenePayoff(fr, lt, k), .5, .5);
    chapterVeil(fr, t);

    if (t > 80.2) fr.rect(0, 0, W, H, { fill: rgba('#02060A', .18 * ss(t, 80.2, 81.6)) });
    K.subs(fr, t, SUBS, 'night');
    for (const [tt, name, p] of SOUND) fr.sfx(tt, name, p);
  },
});
})();
