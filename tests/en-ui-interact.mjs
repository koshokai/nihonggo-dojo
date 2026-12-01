// 英语界面检查（交互部分）：en-ui-audit.mjs 只看每一页刚打开的样子；这里再点开弹窗、浮层、单词卡、测验、提示，找还没翻译成英语的文字。
// 判断方法和 en-ui-audit.mjs 一样：学习内容本身（lang="ja" / "zh"）不算，其余地方的汉字、假名（拉丁字母不到两倍）算没翻译。
// 用法：node tests/en-ui-interact.mjs [输出文件]
import { createRequire } from 'node:module';
import http from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = new URL('..', import.meta.url).pathname;
const OUT = process.argv[2] || '/tmp/en-ui-interact.json';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const server = http.createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(req.url.split('?')[0])).replace(/^(\.\.[/\\])+/, ''), file = path === '/' ? 'index.html' : path;
  try { const body = await readFile(join(ROOT, file)); res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' }); res.end(body); } catch { res.writeHead(404); res.end(); }
}).listen(0);
const BASE = `http://127.0.0.1:${server.address().port}/`;
const MOCK = await readFile(join(ROOT, 'tests/mock-supabase.js'), 'utf8');
const scan = tr => {
  const out = [], cjk = /[぀-ヿ㐀-鿿]/, learn = new RegExp('^' + (tr === 'zh' ? 'zh' : 'ja'), 'i');
  const mixedOk = t => { const a = (t.match(/[぀-ヿ㐀-鿿]/g) || []).length, b = (t.match(/[A-Za-z]/g) || []).length; return b > a * 2; };
  const shown = el => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width && r.height && cs.visibility !== 'hidden' && cs.display !== 'none' && !el.closest('[hidden],[aria-hidden="true"]'); };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walker.nextNode());) {
    const t = n.textContent.replace(/\s+/g, ' ').trim(); if (!t || !cjk.test(t)) continue;
    const el = n.parentElement; if (!el || el.closest('script,style') || !shown(el)) continue;
    if (learn.test((el.closest('[lang]') || {}).lang || '')) continue;
    if (/^[\s猫先生·]+$/.test(t) || mixedOk(t)) continue;
    out.push(t.slice(0, 120));
  }
  for (const el of document.querySelectorAll('[placeholder],[title],[aria-label]')) {
    if (!shown(el)) continue;
    for (const a of ['placeholder', 'title', 'aria-label']) { const t = (el.getAttribute(a) || '').trim(); if (t && cjk.test(t) && !mixedOk(t) && !/^[\s猫先生·]+$/.test(t) && !learn.test((el.closest('[lang]') || {}).lang || '')) out.push(`[${a}] ` + t.slice(0, 110)); }
  }
  return [...new Set(out)];
};
// 每一步：[说明, 动作]。动作是选择器（点第一个看得见的），或者函数
const dq = q => async pg => { await pg.fill('#dict-q', q); await pg.press('#dict-q', 'Enter'); await pg.waitForTimeout(1400); };
// 把一套选择题做完（每题：选第一个选项 → 记一次 → 下一题 → 记一次），一直到结算页
const quizAll = (n = 14) => async (pg, note) => {
  for (let i = 0; i < n; i++) {
    const opt = await pg.$('.opt:not([disabled])'); if (opt) { await opt.click().catch(() => {}); await pg.waitForTimeout(250); await note('answer' + i); }
    const nx = await pg.$('[data-next]'); if (nx && await nx.isVisible().catch(() => false)) { await nx.click().catch(() => {}); await pg.waitForTimeout(300); }
    else if (!opt) break;
  }
  await pg.waitForTimeout(1200); await note('summary');
};
// 单词卡：翻面、评分，做 n 张
const cardsAll = (n = 12) => async (pg, note) => {
  for (let i = 0; i < n; i++) {
    const c = await pg.$('[data-card]'); if (!c) break;
    await c.click().catch(() => {}); await pg.waitForTimeout(200); if (i < 2) await note('flip' + i);
    const g = await pg.$(`[data-g="${i % 4}"]`); if (g) { await g.click().catch(() => {}); await pg.waitForTimeout(250); }
  }
  await pg.waitForTimeout(800); await note('done');
};
const FLOWS = {
  ja: [
    ['kana', [['sheet', '.kana[data-say="あ"]'], ['pad', '.kana-sheet [data-pad]'], ['trace', '[data-write]'], ['anim', '[data-anim]']]],
    ['kana', [['quiz', '[data-quiz], [data-kq]'], ['all', quizAll(12)]]],
    ['vocab', [['expand', 'tr.vrow'], ['study', '[data-study]'], ['cards', cardsAll(12)]]],
    ['vocab', [['quiz', '[data-quiz]'], ['all', quizAll(12)]]],
    ['vocab', [['demon', '[data-demon]'], ['all', quizAll(6)]]],
    ['kanji', [['pick', '.kj:nth-child(5)'], ['quiz', '[data-quiz]'], ['all', quizAll(12)]]],
    ['grammar', [['open', '.gram-item summary, details summary'], ['quiz', '[data-quiz], [data-gq]'], ['all', quizAll(12)]]],
    ['dict', [['card', dq('開ける')], ['all-forms', '.wconj-all summary'], ['tip-group', '[data-wtip="g2"]'], ['close', '.info-box [data-x]'], ['kanji', '.kpart'], ['close', '.info-box [data-x]'], ['pitch', '.dict-card .dict-r .pitch'], ['close', '.info-box [data-x]'], ['add', '.dict-card [data-add]'],
      ['more', dq('頓珍漢')], ['none', dq('zzzzqqq')], ['en-query', dq('station')]]],
    ['read/n5-07', [['word', '.wd'], ['more', '.word-sheet [data-more]'], ['back', '.dict-layer [data-close]'], ['play', '[data-play], .ra-play'], ['quiz', '[data-rq], [data-quiz]'], ['all', quizAll(5)]]],
    ['conj', [['start', '[data-conj-go]'], ['all', quizAll(12)]]],
    ['exam', [['start', '[data-start], .btn.pri'], ['all', quizAll(8)], ['quit', '[data-quit], [data-exit], .q-x']]],
    ['me/settings', [['roma', '[data-roma="1"]'], ['furi', '[data-furi="smart"]'], ['goal', '[data-goal="100"]'], ['theme', '[data-theme-set="dark"]'], ['fs', '[data-fs="l"]']]],
    ['commute', [['play', '[data-play]']]],
    ['trans', [['order', '[data-mode="order"]'], ['start', '[data-start]'], ['pick', '[data-bank] [data-n]'], ['check', '[data-check]'], ['next', '[data-next]']]],
    ['trans', [['write', '[data-mode="write"]'], ['start', '[data-start]'], ['show', '[data-show]'], ['grade', '[data-g="2"]']]],
    ['dictation', [['start', '[data-start], [data-go], main .btn.pri'], ['check', '[data-check], main .btn.pri'], ['next', '[data-next]']]],
    ['game', [['node', async pg => { await pg.$eval('.node:not([disabled])', b => b.click()); }], ['play', '[data-play]'], ['all', quizAll(8)]]],
    ['listen', [['open', 'main a[href^="#listen/"], main .card, main [data-id]'], ['play', '[data-play]'], ['all', quizAll(5)]]],
    ['course/campus/campus-01', [['quiz', '[data-quiz], [data-cq], main .btn.pri'], ['all', quizAll(6)]]],
    ['home', [['task', '.task button'], ['all', quizAll(4)]]],
    ['me/weak', [['go', 'main .btn.pri'], ['all', quizAll(4)]]],
    ['week', [['open', 'main a, main .card']]],
    ['anime', [['open', 'main a[href^="#anime/"], main .card']]],
    ['biz', [['open', 'main a[href^="#biz/"], main .card']]],
    ['duel', [['start', 'main .btn.pri'], ['all', quizAll(6)]]],
    ['me/check', [['start', 'main .btn.pri'], ['all', quizAll(6)]]],
  ],
  zh: [
    ['zh', [['new', '[data-new]'], ['cards', cardsAll(6)]]],
    ['zh/pinyin', [['quiz', '[data-tq]'], ['all', quizAll(8)]]],
    ['zh/read/zh-r01', [['word', '.zh-line ruby, .zw'], ['more', '.word-sheet [data-more]']]],
    ['zh/study', [['quiz', '[data-quiz], main .btn.pri'], ['all', quizAll(8)]]],
    ['zh/grammar', [['open', 'details summary'], ['quiz', '[data-quiz]'], ['all', quizAll(8)]]],
    ['zh/exam', [['start', '[data-start], .btn.pri'], ['all', quizAll(6)]]],
    ['zh/course', [['open', 'main a[href^="#zh/course/"]'], ['quiz', '[data-quiz], main .btn.pri'], ['all', quizAll(5)]]],
    ['me/settings', [['py', '[data-zpy="0"]']]],
  ],
};
const browser = await chromium.launch();
const report = {}; const ERR = [];
for (const tr of Object.keys(FLOWS)) {
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 }, locale: 'en-US' });
  await ctx.route('**/vendor/supabase.js', r => r.fulfill({ contentType: 'text/javascript', body: MOCK }));
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  await ctx.addInitScript(t => {
    localStorage.setItem('dojo-en-dev', '1');
    localStorage.setItem('nihongo-dojo:v1', JSON.stringify({ onboarded: true, xp: 40, track: t, native: 'en', petals: false, uiV2: 1, installHint: 1, level: 'N5', zhLevel: 'HSK1' }));
    localStorage.setItem('sb-test-auth-token', '1');
    // 提示条（toast）很快消失：把出现过的文字都记下来
    window.__toasts = [];
    document.addEventListener('DOMContentLoaded', () => new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1 && (n.classList.contains('toast') || n.querySelector?.('.toast'))) window.__toasts.push(n.textContent.trim()); }))).observe(document.documentElement, { childList: true, subtree: true }));
  }, tr);
  for (const [hash, steps] of FLOWS[tr]) {
    const pg = await ctx.newPage(); pg.on('pageerror', e => ERR.push(`${tr}#${hash}: ${e.message}`));
    await pg.goto(BASE + '#' + hash); await pg.waitForTimeout(1500);
    const note = async label => {
      const found = await pg.evaluate(scan, tr);
      const toasts = await pg.evaluate(() => { const t = window.__toasts.splice(0); return t.filter(x => /[぀-ヿ㐀-鿿]/.test(x) && (x.match(/[A-Za-z]/g) || []).length <= (x.match(/[぀-ヿ㐀-鿿]/g) || []).length * 2).map(x => '[toast] ' + x.slice(0, 110)); });
      const all = [...found, ...toasts];
      if (all.length) report[`${tr}:${hash} › ${label}`] = all;
    };
    await note('open');
    for (const [label, act] of steps) {
      try {
        if (typeof act === 'function') await act(pg, l => note(label + '/' + l));
        else { const els = await pg.$$(act); let done = false; for (const el of els) { if (await el.isVisible().catch(() => false)) { await el.click({ timeout: 2000 }).catch(() => {}); done = true; break; } } if (!done) { report[`${tr}:${hash} › ${label}`] = ['(没找到可点的元素：' + act + ')']; continue; } }
      } catch (e) { report[`${tr}:${hash} › ${label}`] = ['(动作失败：' + e.message.slice(0, 80) + ')']; continue; }
      await pg.waitForTimeout(650);
      await note(label);
    }
    await pg.close();
  }
  await ctx.close();
}
await browser.close(); server.close();
await writeFile(OUT, JSON.stringify(report, null, 1));
const base = new Set();   // 页面刚打开时就有的（en-ui-audit.mjs 管的）不重复报
for (const [k, v] of Object.entries(report)) if (k.endsWith('› open')) v.forEach(x => base.add(k.split(' › ')[0] + '|' + x));
let n = 0; const seen = new Set();
for (const [k, v] of Object.entries(report)) {
  const page = k.split(' › ')[0];
  const fresh = v.filter(x => (k.endsWith('› open') || !base.has(page + '|' + x)) && !seen.has(x));
  fresh.forEach(x => seen.add(x));
  if (fresh.length) { console.log(k); fresh.forEach(x => console.log('    ' + x)); n += fresh.filter(x => !x.startsWith('(')).length; }
}
console.log(`== 交互里没翻译的文字 ${n} 条；页面报错 ${ERR.length} 个`); ERR.slice(0, 10).forEach(e => console.log('ERR ' + e));
