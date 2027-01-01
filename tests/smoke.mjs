// 冒烟测试：在无头浏览器里把三种语言的主要页面都打开一遍，再走几个关键流程。
// 任何页面报 JS 错误、页面空白或流程走不通都算失败。服务器（Supabase）用 tests/mock-supabase.js 代替。
// 本地运行：npx playwright@1.48.2 install chromium && node tests/smoke.mjs
import { createRequire } from 'node:module';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');   // 也能用全局安装的 playwright（NODE_PATH）
const ROOT = new URL('..', import.meta.url).pathname;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const server = http.createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(req.url.split('?')[0])).replace(/^(\.\.[/\\])+/, '');
  const file = path === '/' ? 'index.html' : path;
  try { const body = await readFile(join(ROOT, file)); res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
}).listen(0);
const BASE = `http://127.0.0.1:${server.address().port}/`;
const MOCK = await readFile(join(ROOT, 'tests/mock-supabase.js'), 'utf8');

const PAGES = ['read', 'read/t-sake', 'read/t-food', 'read/t-life', 'read/t-trip', 'week', 'en', 'en/words/A1', 'en/words/C1', 'en/ri', 'en/grammar/A2', 'en/read/B1', 'en/read/r-B1-03', 'en/listen/A1', 'en/exam', 'en/exam/B2', 'zh/exam', 'zh/exam/HSK4', 'en/path/A1', 'en/course', 'en/course/food/food-01', 'en/biz', 'en/forms', 'en/nm', 'en/nm/s/kitchen', 'en/nm/manaita', 'en/nm/q', 'en/nm/s/pc', 'en/nm/s/yasai', 'en/fix', 'en/fix/s/article', 'en/fix/q', 'zh/fix', 'zh/fix/s/le', 'zh/fix/d', 'en/wb', 'en/wb/un', 'en/wb/dis', 'en/wb/q', 'en/bz', 'en/bz/dagongren', 'en/bz/q', 'en/biz/vocab', 'en/placement', 'en/abc', 'en/dict', 'en/dictation', 'en/trans', 'zh/dictation', 'zh/trans', 'zh/week', 'en/week', 'me/features', 'calendar', 'commute', 'fav', 'offline', 'me/exam', 'me/weak', 'path', 'path/N4', 'zh', 'zh/grammar', 'zh/grammar/zg-041', 'zh/placement', 'zh/path', 'zh/ri', 'zh/listen', 'zh/pinyin', 'zh/words', 'zh/words/HSK4', 'zh/read', 'zh/read/zh-r01', 'zh/course', 'zh/biz', 'zh/biz/vocab', 'zh/dict', 'zh/study', 'home', 'duel', 'buddy', 'me/settings', 'me/inbox', 'me/device', 'me/account', 'conj', 'course', 'course/campus', 'course/campus/campus-01', 'course/biz', 'course/biz/biz-09', 'biz/s/s-b3', 'read/tp-c06', 'study', 'ri', 'game', 'kana', 'vocab', 'kanji', 'grammar', 'read', 'listen', 'exam', 'biz', 'anime', 'trans', 'conj', 'dictation', 'dict', 'me', 'plan', 'about',
  'les', 'les/N5-01', 'les/N5-12', 'les/N4-01', 'les/N4-09', 'les/N3-01', 'les/N2-01', 'les/N1-01', 'les/N1-05', 'les/N3', 'les/N5-01/w', 'les/N5-01/g', 'les/N5-01/k', 'les/N5-01/d', 'les/N5-01/x', 'les/N3-01/d', 'les/N1-01/x', 'les/N5-R1/g', 'les/N5-R1', 'les/N5-R1/quiz', 'les/N4-R2', 'zh/course/hsk1/hsk1-01', 'zh/course/sumai/sumai-01', 'en/course/a1/a1-01', 'en/course/housing/housing-01', 'bz', 'bz/neijuan', 'bz/pua', 'bz/q', 'nm', 'nm/s/street', 'nm/s/zoo', 'nm/zokirin', 'nm/takoyaki', 'nm/tsukiyama', 'nm/q', 'nm/q/shrine', 'nm/s/sights', 'nm/shika', 'nm/s/konbini', 'nm/kaisatsu', 'nm/q/eki', 'fix', 'fix/s/waga', 'fix/s/chuu', 'fix/s/n3', 'fix/s/jita', 'fix/s/n1b', 'fix/s/biz', 'fix/q', 'fix/d', 'fix/w', 'pr', 'pr/t/tel', 'pr/t/kanji', 'pr/q/tel', 'hg', 'hg/osaka', 'hg/kyoto', 'hg/okinawa', 'hg/ura', 'hg/q', 'hg/q/kyoto', 'news', 'news/q', 'news/2026-12-01', 'news/c/all', 'news/c/econ', 'news/c/sports/10', 'wb', 'wb/s/cv', 'wb/s/col', 'wb/kiru', 'ko', 'conj/group', 'conj/jita', 'conj/pitch'];   // 韩语板块已删除：旧链接回首页

const NEWS_SAMPLE = await readFile(new URL('./news-sample.json', import.meta.url), 'utf8');
const fails = [];
const browser = await chromium.launch();
// 几组同时跑（每组自己的浏览器环境，互不影响）：页面分 N 组、窄屏版面检查分 N 组、关键流程一组。SMOKE_WORKERS=1 就是原来一个一个跑
const N = Math.max(1, +process.env.SMOKE_WORKERS || 4);
const split = arr => Array.from({ length: N }, (_, i) => arr.filter((_, j) => j % N === i));
const mainCtx = async () => {
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 } });
  await ctx.route('**/vendor/supabase.js', r => r.fulfill({ contentType: 'text/javascript', body: MOCK }));
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());   // 不访问外网
  await ctx.route('**/nihonggo-dojo-audio/news/latest.json*', r => r.fulfill({ contentType: 'application/json', body: NEWS_SAMPLE }));   // 每日时事：用测试样本
  await ctx.addInitScript(() => {
    if (!localStorage.getItem('nihongo-dojo:v1')) localStorage.setItem('nihongo-dojo:v1', JSON.stringify({ onboarded: true, xp: 40, track: 'ja', petals: false, uiV2: 1, installHint: 1, level: 'N5' }));
    localStorage.setItem('sb-test-auth-token', '1');
  });
  return ctx;
};
// 页面出错时记在哪一页（每组各自记）
const watch = (page, at, tag = '') => {
  page.on('pageerror', e => fails.push(`${at.cur}${tag}: JS 错误 ${e.message}`));
  page.on('console', m => { if (/Content Security Policy|Refused to (load|execute|connect|apply)/.test(m.text())) fails.push(`${at.cur}: 被安全策略（CSP）拦下 ${m.text().slice(0, 160)}`); });
};

async function runPages(list) {
  const ctx = await mainCtx(), page = await ctx.newPage(), at = { cur: '' };
  watch(page, at);
  for (const p of list) {
    at.cur = '#' + p;
    await page.goto(BASE + '#' + p);
    await page.waitForTimeout(900);
    // 数据还没到时页面只有标题和加载动画（测试里外部录音目录连不上，要重试约 4.5 秒）：最多再等 8 秒，还是空的才算失败
    const mainText = () => page.evaluate(() => (document.querySelector('main') || document.body).innerText.trim());
    let text = await mainText();
    for (let k = 0; k < 40 && text.length < 20; k++) { await page.waitForTimeout(200); text = await mainText(); }
    if (text.length < 20) fails.push(`${at.cur}: 页面几乎是空的（${text}）`);
    if (/加载失败/.test(text)) fails.push(`${at.cur}: 显示“加载失败”`);
  }
  await ctx.close();
}

let nFlow = 0;
async function runFlows() {
const ctx = await mainCtx(), page = await ctx.newPage(), at = { cur: '' };
watch(page, at);
// 关键流程
const flow = async (name, fn) => { at.cur = name; nFlow++; try { await page.goto(BASE + 'blank'); await fn();   /* 每个流程从新页面开始（上一个流程可能还停在做题中） */ } catch (e) { fails.push(`${name}: ${e.message.split('\n')[0]}`); } };
await flow('日语闯关第 1 关', async () => {
  await page.goto(BASE + '#study'); await page.goto(BASE + '#game');
  await page.$eval('.node:not([disabled])', b => b.click());
  await page.click('[data-play]', { timeout: 5000 });
  await page.click('.opt', { timeout: 5000 });
  await page.waitForSelector('.feedback', { timeout: 5000 });
});
await flow('日语翻译练习', async () => {
  await page.goto(BASE + '#home'); await page.goto(BASE + '#trans');
  // 排序作答
  await page.click('[data-mode="order"]', { timeout: 8000 }); await page.click('[data-start]', { timeout: 8000 });
  await page.click('[data-bank] [data-n] >> nth=0', { timeout: 5000 }); await page.click('[data-check]', { timeout: 5000 });
  await page.waitForSelector('.tr-explain', { timeout: 5000 });
  // 直接作答
  await page.goto(BASE + 'blank'); await page.goto(BASE + '#trans');
  await page.click('[data-mode="write"]', { timeout: 8000 }); await page.click('[data-start]', { timeout: 8000 });
  await page.click('[data-show]', { timeout: 5000 });
  await page.click('[data-g="2"]', { timeout: 5000 });
});
await flow('翻译练习', async () => {
  await page.goto(BASE + '#home'); await page.goto(BASE + '#trans');
  await page.click('[data-start]', { timeout: 8000 });
  await page.click('[data-show]', { timeout: 5000 });
});
// 在首页里直接做的练习（网址一直是 #home、#zh），做完点结果页的「回到今天」要能回到首页
const finishQuiz = async () => {
  for (let i = 0; i < 25; i++) {
    if (await page.$('[data-again]')) return;
    const opt = await page.$('.opt:not([disabled])'); if (opt) { await opt.click(); await page.waitForTimeout(120); }
    const nx = await page.$('[data-next]'); if (nx) { await nx.click(); await page.waitForTimeout(200); }
  }
  throw new Error('练习没有结束');
};
await flow('首页专练弱项 → 回到今天', async () => {
  await page.goto(BASE + '#home'); await page.waitForTimeout(1200);
  await page.evaluate(() => { Object.keys(ITEMS).filter(id => ITEMS[id].w).slice(0, 3).forEach(id => { S.wrong[id] = { n: 1, t: Date.now() }; }); save(); });
  await page.goto(BASE + 'blank'); await page.goto(BASE + '#home'); await page.waitForTimeout(1200);
  await page.click('.task:has-text("专练弱项") button', { timeout: 5000 });
  await finishQuiz();
  await page.click('main a.btn[href="#home"]', { timeout: 5000 });
  await page.waitForSelector('.home-head', { timeout: 5000 });
});
await flow('中文首页声调练习 → ホームへ', async () => {
  await page.goto(BASE + '#zh'); await page.waitForTimeout(2000);
  await page.click('.task:has-text("声調トレーニング") button', { timeout: 5000 });
  await finishQuiz();
  await page.click('main a.btn[href="#zh"]', { timeout: 5000 });
  await page.waitForSelector('.home-head', { timeout: 5000 });
  await page.evaluate(() => { S.track = 'ja'; save(); });
});
await flow('主线课程：一屏一步走完一课', async () => {
  await page.goto(BASE + '#les/N5-01'); await page.click('.co-go', { timeout: 8000 });
  for (let i = 0; i < 40 && !/\/quiz$/.test(page.url()); i++) { await page.click('.co-foot [data-nx]', { timeout: 5000 }); await page.waitForTimeout(80); }
  await page.waitForSelector('.opt', { timeout: 8000 });
  if (await page.evaluate(() => Object.keys(S.les['N5-01'].st).sort().join('')) !== 'dgkwx') throw new Error('五步没有都记下完成');
});
await flow('情景课程：换分类、分步、外来语原词', async () => {
  await page.goto(BASE + '#course'); await page.selectOption('[data-ccat]', '3', { timeout: 8000 });
  await page.click('.co-cc', { timeout: 5000 }); await page.click('.co-le', { timeout: 8000 });
  await page.click('.course-lesson .co-foot [data-nx]', { timeout: 8000 }); await page.waitForSelector('.cl-lines .les-line', { timeout: 5000 });
  if (await page.evaluate(() => [...document.querySelectorAll('.cl-lines .les-line')].some(x => !x.offsetHeight))) throw new Error('对话没有全部放在一页里');
  await page.goto(BASE + 'blank'); await page.goto(BASE + '#dict'); await page.fill('#dict-q', 'テレビ', { timeout: 8000 }); await page.press('#dict-q', 'Enter');
  await page.waitForFunction(() => /television/.test((document.querySelector('.dict-card .loan') || {}).innerText || ''), null, { timeout: 8000 });
});
await flow('模拟考：考后解析、从最近成绩再打开', async () => {
  await page.goto(BASE + '#exam'); await page.click('[data-start]', { timeout: 8000 });
  for (let i = 0; i < 40 && await page.$('.opt'); i++) await page.evaluate(() => document.querySelector('.opt').click());
  const n = await page.waitForSelector('.xr-tabs', { timeout: 8000 }).then(() => page.evaluate(() => document.querySelectorAll('.xr-k [data-j]').length));
  if (n < 20) throw new Error(`知识点只有 ${n} 个`);
  await page.evaluate(() => document.querySelector('.xr-k [data-j]').click());
  await page.waitForFunction(() => (document.querySelector('.xr-e') || {}).offsetHeight > 0, null, { timeout: 5000 });
  await page.goto(BASE + 'blank'); await page.goto(BASE + '#exam'); await page.waitForSelector('[data-xr]', { timeout: 8000 });
  await page.evaluate(() => document.querySelector('[data-xr]').click()); await page.waitForSelector('.xr-top', { timeout: 8000 }); await page.waitForSelector('.xr-tabs', { timeout: 8000 });
});
await flow('自他动词练习', async () => {
  await page.goto(BASE + '#home'); await page.goto(BASE + '#conj/jita');
  await page.click('.opt', { timeout: 8000 });
  await page.waitForSelector('.feedback', { timeout: 5000 });
});
await flow('词典的单词信息、标签说明', async () => {
  await page.goto(BASE + '#home'); await page.goto(BASE + '#dict'); await page.fill('#dict-q', '開ける', { timeout: 8000 }); await page.press('#dict-q', 'Enter');
  await page.waitForSelector('.dict-card .wconj', { timeout: 8000 });
  await page.click('.dict-card [data-wtip]', { timeout: 5000 }); await page.waitForSelector('.info-box', { timeout: 5000 });
});
await flow('日语变形练习', async () => {
  await page.goto(BASE + '#home'); await page.goto(BASE + '#conj');
  await page.click('[data-conj-go]', { timeout: 8000 });
  await page.click('.opt', { timeout: 5000 });
  await page.waitForSelector('.feedback', { timeout: 5000 });
});
await flow('英语阅读文章', async () => {
  await page.goto(BASE + '#en/read/A1'); await page.click('a.read-card', { timeout: 5000 });
  await page.waitForSelector('.en-art', { timeout: 5000 });
});
await flow('英语小游戏：60 秒冲刺、配对消除', async () => {
  await page.goto(BASE + '#en/path/A1'); await page.click('[data-g="sprint"]', { timeout: 8000 });
  await page.click('.opt', { timeout: 5000 }); await page.click('[data-exit]', { timeout: 5000 });
  await page.click('[data-g="match"]', { timeout: 8000 });
  for (let r = 0; r < 3; r++) {
    const ids = await page.$$eval('.tile[data-side="a"]', a => a.map(x => x.dataset.id), { timeout: 5000 });
    if (ids.length !== 6) throw new Error(`第 ${r + 1} 轮只有 ${ids.length} 对`);
    for (const id of ids) { await page.click(`.tile[data-side="a"][data-id="${id}"]`); await page.click(`.tile[data-side="b"][data-id="${id}"]`); }
    await page.waitForTimeout(600);
  }
  await page.waitForSelector('[data-again]', { timeout: 5000 });
});
await flow('接受好友挑战', async () => {
  await page.goto(BASE + '#home'); await page.goto(BASE + '#buddy');
  await page.click('[data-chal]', { timeout: 8000 });
  await page.waitForSelector('.duel-target', { timeout: 5000 });
  await page.click('.opt', { timeout: 5000 });
});
await flow('做题中查词典、按返回不丢进度', async () => {
  await page.goto(BASE + '#home'); await page.goto(BASE + '#conj');
  await page.click('[data-conj-go]', { timeout: 8000 }); await page.click('.opt', { timeout: 5000 }); await page.waitForSelector('.feedback', { timeout: 5000 });
  await page.fill('.gsearch input', '勉強'); await page.press('.gsearch input', 'Enter');
  await page.waitForSelector('.dict-layer .dict-card', { timeout: 8000 });
  await page.goBack(); await page.waitForTimeout(300);
  if (await page.$('.dict-layer') || !await page.$('.feedback')) throw new Error('关掉词典后没有回到题目');
  await page.goBack(); await page.waitForSelector('.ask-mask', { timeout: 5000 });
  await page.mouse.move(0, 0);   // 鼠标停在按钮边缘时，悬停上浮 1px 会来回抖动，测试工具会一直等它「稳定」
  await page.click('.ask-mask [data-k="0"]'); await page.waitForTimeout(300);
  if (!await page.$('.feedback')) throw new Error('选「继续做题」后题目不见了');
});
await flow('中国語：声調クイズと単語カード', async () => {
  await page.goto(BASE + '#zh/pinyin'); await page.click('[data-tq]', { timeout: 8000 });
  await page.click('.opt', { timeout: 5000 }); await page.waitForSelector('.feedback', { timeout: 5000 });
  await page.goto(BASE + 'blank'); await page.goto(BASE + '#zh/words');
  await page.click('[data-new]', { timeout: 8000 }); await page.click('[data-card]', { timeout: 5000 }); await page.click('[data-g="2"]', { timeout: 5000 });
});
await flow('假名写一写', async () => {
  await page.goto(BASE + '#kana'); await page.click('.kana[data-say="あ"]', { timeout: 8000 });
  await page.click('.kana-sheet [data-pad]', { timeout: 5000 });
  await page.waitForSelector('.pad-area .pad-plain path', { timeout: 8000 });
});
await flow('后台页面', async () => {
  await page.goto(BASE + 'admin.html'); await page.waitForSelector('table', { timeout: 8000 });
});
await ctx.close();
}

// 版面检查：在最窄的手机（320px）上把所有页面再打开一遍，任何内容超出屏幕都算失败。
// 用很长、没有空格的文字（弱项、收藏、学习方案的一句话、16 字的昵称）压一压，以前「我的弱项」就是这样被撑出页面的
const LONG = 'これはとても長い説明文で画面の外まで伸びないかを確かめるためのテキスト superlongwordwithoutanyspaces_abcdefghijklmnopqrstuvwxyz0123456789';
const NICK = 'abcdefghijklmnop';
const wkLong = Object.fromEntries(['v', 'g', 'r', 'l', 'k'].map((sk, i) => ['x' + i, { n: 5 - i, c: 0, t: Date.now(), sk, l: LONG, m: LONG, href: '#read' }]));
const stress = { onboarded: true, xp: 4000, track: 'ja', petals: false, uiV2: 1, installHint: 1, level: 'N5', tips: { dict: 1, read: 1, winfo: 1 }, wk: { ja: wkLong, zh: wkLong, en: wkLong }, lb: { on: true, nick: NICK },
  fav: [{ k: 'w', t: LONG, s: LONG, l: 'ja', at: Date.now() }, { k: 's', t: LONG, s: LONG, l: 'en', at: Date.now() }, { k: 's', t: LONG, s: LONG, l: 'zh', at: Date.now() }],
  plan: { why: 'travel', L: 'N5', mins: 15, days: [1, 2, 3, 4, 5, 6], it: { new: 10, rev: 1, gram: 1, read: 1, listen: 1, course: 1, anime: 0, biz: 0, game: 0 }, since: '2026-11-01', reviewed: '2026-11-01', motto: LONG } };
async function runNarrow(items) {
const narrow = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 320, height: 640 } });
await narrow.route('**/vendor/supabase.js', r => r.fulfill({ contentType: 'text/javascript', body: MOCK.replace(/'小林'|'ゆい'|'たけし'/g, `'${NICK}'`) }));
await narrow.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
await narrow.route('**/nihonggo-dojo-audio/news/latest.json*', r => r.fulfill({ contentType: 'application/json', body: NEWS_SAMPLE }));
await narrow.addInitScript(s => { if (!localStorage.getItem('nihongo-dojo:v1')) localStorage.setItem('nihongo-dojo:v1', JSON.stringify(s)); localStorage.setItem('sb-test-auth-token', '1'); }, stress);
const np = await narrow.newPage(), at = { cur: '' };
np.on('pageerror', e => fails.push(`${at.cur}（320px）: JS 错误 ${e.message}`));
// 每一页都重新载入（只改网址的 # 时，前一页可能还留在屏幕上）；等骨架屏消失再量
const overflowAt = async (name, h, track) => {
  at.cur = name;
  if (track) await np.evaluate(t => { const s = JSON.parse(localStorage.getItem('nihongo-dojo:v1') || '{}'); s.track = t; localStorage.setItem('nihongo-dojo:v1', JSON.stringify(s)); }, track);
  await np.goto(`${BASE}?n=${Math.random().toString(36).slice(2)}#${h}`);
  await np.waitForTimeout(600);
  for (let i = 0; i < 12 && await np.$('main .skel'); i++) await np.waitForTimeout(250);
  const out = await np.evaluate(() => {
    const W = document.documentElement.clientWidth, bad = [];
    // 放在可以左右滑动（或本来就裁掉）的容器里的不算
    const inScroller = e => { for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(a).overflowX) && a.getBoundingClientRect().right <= W + 1) return true; } return false; };
    for (const e of document.querySelectorAll('body *')) {
      const r = e.getBoundingClientRect(); if (!r.width || !r.height || getComputedStyle(e).visibility === 'hidden') continue;
      if ((r.right > W + 1 || r.left < -1) && !inScroller(e)) bad.push(e);
    }
    return bad.filter(e => !bad.includes(e.parentElement)).slice(0, 3).map(e => `${e.tagName.toLowerCase()}.${String(e.className).trim().split(/\s+/).join('.')} 「${(e.innerText || '').slice(0, 20).replace(/\s+/g, ' ')}」`);
  });
  if (out.length) fails.push(`${name}: 窄屏（320px）上内容超出屏幕：${out.join('；')}`);
};
await np.goto(BASE + 'blank');
for (const [name, hh, track] of items) await overflowAt(name, hh, track);
await narrow.close();
}
// 三种语言共用的页面（「我的」里的各页、收藏、伙伴……）：日语、中文、英语各量一次
const SHARED_PAGES = ['me', 'me/weak', 'fav', 'buddy', 'plan', 'calendar', 'me/exam', 'me/features', 'me/settings', 'me/inbox', 'me/account', 'me/device', 'path', 'check', 'commute', 'offline', 'duel'];
const NARROW = [...PAGES.map(p => ['#' + p, p]), ...['ja', 'zh', 'en'].flatMap(t => SHARED_PAGES.map(p => [`#${p}（${t}）`, p, t]))];

const t0 = Date.now();
await Promise.all([...split(PAGES).map(runPages), runFlows(), ...split(NARROW).map(runNarrow)]);
await browser.close();
server.close();
if (fails.length) { console.error(`失败 ${fails.length} 项：\n` + fails.map(f => ' - ' + f).join('\n')); process.exit(1); }
console.log(`全部通过：${PAGES.length} 个页面 + ${nFlow} 个流程 + 窄屏版面检查（${Math.round((Date.now() - t0) / 1000)} 秒）`);
