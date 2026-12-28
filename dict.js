'use strict';
/* 日语道场 — 词典。依赖 app.js 的全局函数，在 app.js 之前加载，只定义函数。
   数据：本站 JLPT 词表（中文释义）+ JMdict 常用词（dict.json，英文释义，CC BY-SA 4.0）+ 本站全部例句。 */

let JMDICT = null, jmLoading = null, dictQuery = '', dictDir = null;
// 扩展词典（dict-more/，tools/build_dict_more.py）：常用词典里查不到时，按查询的第一个字下载一小份。只查「完全一致」「开头一致」
const DICT_MORE = {};   // 文件名 → 词条（已加载）；加载中是 Promise
const dictMoreKey = s => { const c = toHira(s.slice(0, 1)); return /[぀-ゟ]/.test(c) ? 'k' + c.charCodeAt(0).toString(16).padStart(4, '0') : 'h' + (s.codePointAt(0) % 128); };
function dictMoreLoad(keys) {
  return Promise.all(keys.map(k => DICT_MORE[k] && !DICT_MORE[k].then ? DICT_MORE[k] : (DICT_MORE[k] = DICT_MORE[k] || fetch(`${(window.DOJO_APP && DOJO_APP.remote) || ''}dict-more/${k}.json`).then(r => r.ok ? r.json() : [])
    .then(d => (DICT_MORE[k] = d.map(([k2, r, s2, p2, zh, mt]) => ({ k: k2, r, rh: r.map(toHira), s: s2, p: p2, zh: (typeof uiEn === 'function' && uiEn()) ? '' : (zh || ''), mt: !!mt, more: 1 })))).catch(() => (DICT_MORE[k] = [])))));
}
const dictMoreKeys = (q, hq) => [...new Set([q, hq].filter(x => x && /[぀-ヿ㐀-鿿々]/.test(x.slice(0, 1))).map(dictMoreKey))];
function loadJmdict() {
  if (JMDICT) return Promise.resolve(JMDICT);
  if (!jmLoading) {
    if (typeof dictJaIdx === 'function') dictJaIdx();   // 词典词条的录音目录一起下载（app.js）
    jmLoading = fetch('dict.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(d => { const EN = typeof uiEn === 'function' && uiEn(); JMDICT = d.map(([k, r, s, p, zh, mt]) => ({ k, r, rh: r.map(toHira), s, p, zh: EN ? '' : (zh || ''), mt: !!mt })); return JMDICT; })   // zh：本站编写的中文释义
      .catch(e => { jmLoading = null; throw e; });
  }
  return jmLoading;
}

/* 罗马字 → 平假名（简易版，够查词用） */
const ROMA = { a: 'あ', i: 'い', u: 'う', e: 'え', o: 'お', ka: 'か', ki: 'き', ku: 'く', ke: 'け', ko: 'こ', sa: 'さ', si: 'し', shi: 'し', su: 'す', se: 'せ', so: 'そ', ta: 'た', ti: 'ち', chi: 'ち', tu: 'つ', tsu: 'つ', te: 'て', to: 'と', na: 'な', ni: 'に', nu: 'ぬ', ne: 'ね', no: 'の', ha: 'は', hi: 'ひ', hu: 'ふ', fu: 'ふ', he: 'へ', ho: 'ほ', ma: 'ま', mi: 'み', mu: 'む', me: 'め', mo: 'も', ya: 'や', yu: 'ゆ', yo: 'よ', ra: 'ら', ri: 'り', ru: 'る', re: 'れ', ro: 'ろ', wa: 'わ', wo: 'を', ga: 'が', gi: 'ぎ', gu: 'ぐ', ge: 'げ', go: 'ご', za: 'ざ', zi: 'じ', ji: 'じ', zu: 'ず', ze: 'ぜ', zo: 'ぞ', da: 'だ', di: 'ぢ', du: 'づ', de: 'で', do: 'ど', ba: 'ば', bi: 'び', bu: 'ぶ', be: 'べ', bo: 'ぼ', pa: 'ぱ', pi: 'ぴ', pu: 'ぷ', pe: 'ぺ', po: 'ぽ', fa: 'ふぁ', fi: 'ふぃ', fe: 'ふぇ', fo: 'ふぉ', ja: 'じゃ', ju: 'じゅ', jo: 'じょ', je: 'じぇ', sha: 'しゃ', shu: 'しゅ', sho: 'しょ', cha: 'ちゃ', chu: 'ちゅ', cho: 'ちょ', che: 'ちぇ', '-': 'ー' };
['k', 'g', 's', 'z', 't', 'd', 'n', 'h', 'b', 'p', 'm', 'r'].forEach(c => {
  const base = ROMA[c + 'i']; if (!base) return;
  ROMA[c + 'ya'] = base + 'ゃ'; ROMA[c + 'yu'] = base + 'ゅ'; ROMA[c + 'yo'] = base + 'ょ';
});
ROMA.jya = 'じゃ'; ROMA.jyu = 'じゅ'; ROMA.jyo = 'じょ'; ROMA.sya = 'しゃ'; ROMA.syu = 'しゅ'; ROMA.syo = 'しょ'; ROMA.tya = 'ちゃ'; ROMA.tyu = 'ちゅ'; ROMA.tyo = 'ちょ';
function romaToHira(s) {
  s = s.toLowerCase();
  let out = '', i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === 'n' && (s[i + 1] === 'n' || (s[i + 1] && !'aiueoy'.includes(s[i + 1])) || i === s.length - 1)) { out += 'ん'; i += s[i + 1] === 'n' ? 2 : 1; continue; }
    if (c === s[i + 1] && /[bcdfghjkmprstvwz]/.test(c)) { out += 'っ'; i++; continue; }
    let hit = false;
    for (const len of [3, 2, 1]) { const part = s.slice(i, i + len); if (ROMA[part]) { out += ROMA[part]; i += len; hit = true; break; } }
    if (!hit) { out += c; i++; }
  }
  return out;
}
const toHira = s => s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
const hasCJK = s => /[一-鿿]/.test(s);
const hasKana = s => /[぀-ヿ]/.test(s);
const isLatin = s => /^[a-z\s'\-]+$/i.test(s);

/* 全站例句库：单词例句 + 语法例句 */
let CORPUS = null;
function corpus() {
  if (!CORPUS) {
    CORPUS = [];
    if (typeof EXAMPLES !== 'undefined') for (const w in EXAMPLES) for (const [jp, kana, zh, furi] of EXAMPLES[w]) CORPUS.push({ jp, kana, zh, furi });
    for (const L of LEVELS) for (const g of GRAM[L]) for (const e of g.eg) CORPUS.push({ jp: e.full, kana: e.kana, zh: e.t, furi: e.furi });
  }
  return CORPUS;
}
function sentencesWith(q, n = 5) {
  return corpus().filter(x => x.jp.includes(q)).sort((a, b) => a.jp.length - b.jp.length).slice(0, n);
}
const sentenceHTML = (x, mark) => `<div class="ex"><div style="flex:1;min-width:0"><div class="jp furi jtap" lang="ja">${x.furi ? jaTapHTML(x.jp, x.furi, mark ? x.jp.indexOf(mark) : -1, mark && x.jp.indexOf(mark) >= 0 ? x.jp.indexOf(mark) + mark.length : -1) : mark ? esc(x.jp).split(esc(mark)).join(`<mark>${esc(mark)}</mark>`) : esc(x.jp)}</div><div class="small muted">${esc(x.zh)}</div></div>${speakBtn(x.kana, '朗读例句')}${shadowBtn(x.jp, x.kana, x.zh)}${typeof favBtn === 'function' ? favBtn('s', x.jp, x.zh, 'ja', x.furi || '', x.kana || '') : ''}</div>`;

/* 搜索 */
function searchAll(raw) {
  const q = raw.trim();
  if (!q) return { vocab: [], jm: [], sentences: [] };
  const latin = isLatin(q);
  const hq = latin ? romaToHira(q.replace(/\s+/g, '')) : toHira(q);
  const ql = q.toLowerCase();
  const enRe = latin ? new RegExp(`(^|[^a-z])${ql.replace(/[^a-z\s'\-]/g, '')}`, 'i') : null;
  const score = (forms, reads) => {
    if (forms.includes(q) || reads.includes(hq)) return 0;
    if (forms.some(f => f.startsWith(q)) || reads.some(r => r.startsWith(hq))) return 1;
    if (q.length > 1 && (forms.some(f => f.includes(q)) || (hasKana(q) || latin) && reads.some(r => r.includes(hq)))) return 2;
    return 9;
  };
  // JLPT 词表（有中文）
  const vocab = [];
  for (const v of allVocab()) {
    let s = score([v.w, ...v.alt], [toHira(v.r)]);
    if (s === 9 && hasCJK(q) && !hasKana(q) && v.m.includes(q)) s = 3;          // 中文查日文
    if (s === 9 && latin && enRe.test(v.en)) s = 4;
    if (s < 9) vocab.push([s, v]);
  }
  vocab.sort((a, b) => a[0] - b[0] || a[1].w.length - b[1].w.length);
  // JMdict（英文）
  const jm = [];
  if (JMDICT) {
    const seen = new Set(vocab.map(([, v]) => v.w + '|' + toHira(v.r)));
    for (const e of JMDICT) {
      let s = score(e.k, e.rh);
      if (s === 9 && hasCJK(q) && !hasKana(q) && e.zh && e.zh.includes(q)) s = 3;   // 中文查日文
      if (s === 9 && latin && e.s.some(g => g.some(x => enRe.test(x)))) s = 4;
      if (s < 9 && !seen.has((e.k[0] || e.r[0]) + '|' + e.rh[0])) jm.push([s, e]);
    }
    // 扩展词典（已经下载的那几份）：只要「完全一致」「开头一致」
    for (const k of dictMoreKeys(q, hq)) {
      const more = DICT_MORE[k]; if (!Array.isArray(more)) continue;
      for (const e of more) { const sc = score(e.k, e.rh); const id = (e.k[0] || e.r[0]) + '|' + e.rh[0]; if (sc <= 1 && !seen.has(id)) { seen.add(id); jm.push([sc + 0.5, e]); } }
    }
    jm.sort((a, b) => a[0] - b[0] || (a[1].k[0] || a[1].r[0]).length - (b[1].k[0] || b[1].r[0]).length);
  }
  // 中文查例句：译文里含有这个中文的句子
  const sentences = hasCJK(q) && !hasKana(q) ? corpus().filter(x => x.zh.includes(q)).slice(0, 6) : [];
  return { vocab: vocab.slice(0, 20).map(x => x[1]), jm: jm.slice(0, 20).map(x => x[1]), sentences, hq };
}

/* 句子：按词典最长匹配切分，方便逐词查 */
function segment(text) {
  const forms = new Set();
  for (const v of allVocab()) { if (v.q) forms.add(v.w); }
  if (JMDICT) for (const e of JMDICT) { e.k.forEach(k => forms.add(k)); }
  const out = [];
  let i = 0;
  while (i < text.length) {
    let hit = '';
    for (let len = Math.min(8, text.length - i); len >= 2; len--) { const part = text.slice(i, i + len); if (forms.has(part)) { hit = part; break; } }
    if (hit && hasCJK(hit)) { out.push(hit); i += hit.length; } else i++;
  }
  return [...new Set(out)];
}

function viewDict(_, host = main) {
  const p = h(`<section class="panel">
    <h2>词典</h2>
    <form class="dict-form" data-form role="search">
      <input type="search" id="dict-q" placeholder="日语 / 假名 / 罗马字 / 中文" value="${esc(dictQuery)}" aria-label="查词" autocomplete="off">
      <button class="btn pri" type="submit">查</button>
    </form>
    <div class="row small"><span class="muted">试试：</span>${['勉強', 'たべる', 'arigatou', '学习', '迷惑', 'study'].map(w => `<button type="button" class="chip-btn" data-try="${w}">${w}</button>`).join('')}</div>
    <p class="small muted" data-status></p>
  </section>`);
  const res = h('<div class="dict-res"></div>');
  if (host === main && typeof readReturn !== 'undefined' && readReturn) {
    const back = h(`<a class="btn pri back-read" href="#${esc(readReturn.hash)}">← 返回继续阅读《<span lang="ja">${esc(readReturn.title)}</span>》</a>`);
    main.append(back);
  }
  host.append(p, res);
  const input = p.querySelector('#dict-q'), status = p.querySelector('[data-status]');
  const run = () => {
    dictQuery = input.value;
    const q = input.value.trim();
    res.innerHTML = '';
    if (!q) { status.textContent = '收录：JLPT 词表（中文释义）、JMdict 常用词（英文释义）和本站全部例句。'; return; }
    const r = searchAll(q);
    // 常用词典里结果很少：下载扩展词典里对应的那一份，再查一次
    if (JMDICT && r.vocab.length + r.jm.length < 3) {
      const keys = dictMoreKeys(q, r.hq).filter(k => !Array.isArray(DICT_MORE[k]));
      if (keys.length) dictMoreLoad(keys).then(() => { if (p.isConnected && input.value.trim() === q) run(); });
    }
    const longText = q.length >= 6 && (hasKana(q) || hasCJK(q)) && !r.vocab.length && !r.jm.length;
    const total = r.vocab.length + r.jm.length;
    status.textContent = total ? `找到 ${total} 个结果${!JMDICT ? '（扩展词典加载中……）' : ''}` : (JMDICT ? '没有找到这个词。' : '扩展词典加载中……');
    // 翻译链接：自动判断方向，也可以手动切换
    const enc = encodeURIComponent(q);
    const isJa = hasKana(q) || r.vocab.some(v => v.w === q || v.alt.includes(q)) || r.jm.some(e => e.k.includes(q) || e.r.includes(q));
    const EN = typeof uiEn === 'function' && uiEn();
    const auto = EN ? (isJa || !isLatin(q) ? 'ja-en' : 'en-ja') : isJa ? 'ja-zh' : isLatin(q) ? 'en-ja' : 'zh-ja';
    const dir = dictDir || auto;
    const DIRS = EN ? { 'ja-en': ['JA → EN', 'ja', 'en', 'ja/en'], 'en-ja': ['EN → JA', 'en', 'ja', 'en/ja'] }
      : { 'ja-zh': ['日→中', 'ja', 'zh-CN', 'ja/zh'], 'zh-ja': ['中→日', 'zh-CN', 'ja', 'zh/ja'], 'en-ja': ['英→日', 'en', 'ja', 'en/ja'] };
    const [, sl, tl, dl] = DIRS[dir];
    const tr = h(`<section class="panel trans">
      <div class="row between"><b>翻译</b>${hasKana(q) ? speakBtn(toHira(q)) : r.vocab[0] ? speakBtn(r.vocab[0].r) : r.jm[0] && (!r.jm[0].more || jmHasAudio(r.jm[0].k[0] || r.jm[0].r[0], r.jm[0].r[0])) ? speakBtn(r.jm[0].r[0]) : ''}</div>
      <div class="seg" role="group" aria-label="翻译方向">${Object.entries(DIRS).map(([k, [lab]]) => `<button type="button" data-dir="${k}" class="${k === dir ? 'on' : ''}" aria-pressed="${k === dir}">${lab}${k === auto ? '<span class="small muted">（自动）</span>' : ''}</button>`).join('')}</div>
      <div class="row">
        <a class="btn pri" href="https://translate.google.com/?sl=${sl}&tl=${tl}&text=${enc}&op=translate" target="_blank" rel="noopener">Google 翻译</a>
        <a class="btn" href="https://www.deepl.com/translator#${dl}/${enc}" target="_blank" rel="noopener">DeepL 翻译</a>
      </div>
      <p class="small muted" data-tip="dict">整句翻译会在新标签页打开 Google 或 DeepL。方向不对的话点上面切换。下面是本站词典里的结果。</p>
    </section>`);
    tr.querySelectorAll('[data-dir]').forEach(b => { b.onclick = () => { dictDir = b.dataset.dir === auto ? null : b.dataset.dir; run(); }; });
    res.append(tr);
    const wbc = typeof wbDictCard === 'function' && wbDictCard(q); if (wbc) res.append(wbc);   // 构词拆解（wordbuild.js）
    if (longText) {
      const segs = segment(q);
      if (segs.length) {
        res.append(h(`<section class="panel"><b>句子里的词</b><p class="small muted">点一个词查看意思和例句。</p><div class="row">${segs.map(w => `<button type="button" class="chip-btn big" data-try="${esc(w)}" lang="ja">${esc(w)}</button>`).join('')}</div></section>`));
      }
    }
    r.vocab.forEach(v => res.append(vocabCard(v)));
    r.jm.forEach(e => res.append(jmCard(e)));
    if (r.sentences.length) res.append(h(`<section class="panel"><b>译文中有「${esc(q)}」的例句</b><div class="ex-box">${r.sentences.map(x => sentenceHTML(x)).join('')}</div></section>`));
    res.querySelectorAll('[data-try]').forEach(b => { b.onclick = () => { input.value = b.dataset.try; run(); if (host === main) scrollTo(0, 0); else host.scrollTop = 0; }; });
  };
  p.querySelector('[data-form]').addEventListener('submit', e => { e.preventDefault(); run(); });
  let t;
  input.addEventListener('input', () => { dictDir = null; clearTimeout(t); t = setTimeout(run, 250); });
  p.querySelectorAll('[data-try]').forEach(b => { b.onclick = () => { input.value = b.dataset.try; run(); }; });
  run();
  if (typeof wbCat === 'function') wbCat().then(() => { if (p.isConnected && input.value.trim()) run(); }).catch(() => {});
  loadJmdict().then(() => { if (p.isConnected) run(); }).catch(() => { status.textContent = '扩展词典加载失败，只能查 JLPT 词表。请检查网络后刷新。'; });
  if (host === main) setTimeout(() => input.focus({ preventScroll: true }), 50);
}

// 在当前页面上盖一层词典：做题、阅读、闯关时查词不离开原来的页面，关掉就回到刚才的位置（进度不丢）。
// 手机的返回键 / 返回手势也是关掉这一层，而不是退出原来的页面。
function dictOverlay(q) {
  dictQuery = q || ''; dictDir = null;
  const old = document.querySelector('.dict-layer');
  if (old) { old._fill(); return; }
  const layer = h(`<div class="dict-layer" role="dialog" aria-modal="true" aria-label="${tj('词典', '辞書')}">
    <div class="dict-layer-top"><button class="btn ghost" type="button" data-close>${tj('← 返回', '← 戻る')}</button><span class="small muted">${tj('关掉词典就回到刚才的页面', '辞書を閉じると元のページに戻ります')}</span></div>
    <div class="dict-layer-body"></div></div>`);
  const body = layer.querySelector('.dict-layer-body');
  layer._fill = () => { body.innerHTML = ''; viewDict(null, body); body.scrollTop = 0; };
  let closed = false;
  const close = () => { if (closed) return; closed = true; layer.remove(); document.body.classList.remove('dict-open'); removeEventListener('popstate', onPop); removeEventListener('hashchange', close); };
  const onPop = () => close();
  layer.querySelector('[data-close]').onclick = () => { if (history.state && history.state.dictLayer) history.back(); else close(); };
  try { history.pushState({ dictLayer: 1 }, ''); } catch (e) { /* 不支持时只能点「返回」 */ }
  addEventListener('popstate', onPop);
  addEventListener('hashchange', close);
  document.body.append(layer);
  document.body.classList.add('dict-open');
  layer._fill();
}
// 词典页以外都用浮层；已经在词典页就直接刷新词典页
function openDict(q) {
  if (location.hash === '#dict') { dictQuery = q || ''; dictDir = null; render(); return; }
  dictOverlay(q);
}

function vocabCard(v) {
  const sents = exList(v.w, v.L).length ? exList(v.w, v.L).map(([jp, kana, zh, furi]) => ({ jp, kana, zh, furi })) : ['N3', 'N2', 'N1'].includes(v.L) && !isMember('ja') ? [] : sentencesWith(v.w, 4);
  const inDeck = !!S.srs[v.id], EN = typeof uiEn === 'function' && uiEn();   // 英语母语：释义用英语
  const c = h(`<section class="panel dict-card">
    <div class="row between"><div class="row"><span class="dict-w furi" lang="ja">${jrWord(v.w, v.r)}</span><span class="dict-r" lang="ja">${typeof pitchHTML === 'function' ? pitchHTML(v.w, v.r) : esc(v.r)}${romaHTML(v.r)}</span>${speakBtn(v.r)}</div><span class="tag learn">${v.L}</span></div>
    ${wordInfoHTML(v.w, v.r, verbCode(v.w, v.r))}
    <div class="dict-m">${esc(EN && v.en ? v.en : v.m)}</div>${loanHTML(v.w, v.r)}
    ${v.en && !EN ? `<div class="small muted">英文：${esc(v.en)}</div>` : ''}
    ${v.alt.length ? `<div class="small muted">其他写法：<span lang="ja">${esc(v.alt.join('、'))}</span></div>` : ''}
    ${sents.length ? `<div class="ex-box">${sents.slice(0, 5).map(x => sentenceHTML(x, markStem(v.w))).join('')}</div>` : ''}${exLockHTML(v)}
    <div class="row"><button class="btn ${inDeck ? '' : 'soft'}" type="button" data-add ${inDeck || !v.q ? 'disabled' : ''}>${inDeck ? '已在单词卡里' : '加入单词卡'}</button></div>
  </section>`);
  const add = c.querySelector('[data-add]');
  add.onclick = () => { S.srs[v.id] = { i: 0, e: 2.5, r: 0, due: Date.now() }; save(); add.textContent = '已加入，今天就会复习'; add.disabled = true; toast(`「${v.w}」已加入单词卡`); };
  return c;
}
const markStem = w => w.length > 1 && /[るうくすつぬむぶぐい]$/.test(w) ? w.slice(0, -1) : w;

// 扩展词典的词条大多还没有录音：有录音的才显示朗读按钮
const jmHasAudio = (w, r) => !!((typeof DICT_JA !== 'undefined' && DICT_JA && (DICT_JA[`${w}|${r}`] || DICT_JA[r])) || AUDIO_IDX[r] || AUDIO_IDX[w] || HUMAN_JA[r] || (typeof dictJa2 === 'function' && isMember('ja') && dictJa2(`${w}|${r}`)));
// 次常用词有录音、但不是会员：显示带锁的朗读按钮，点了说明（录音是会员内容）
const jmLockedAudio = (w, r) => typeof dictJa2 === 'function' && !isMember('ja') && !!dictJa2(`${w}|${r}`);
function jmCard(e) {
  const w = e.k[0] || e.r[0];
  const sents = sentencesWith(w, 3);
  return h(`<section class="panel dict-card">
    <div class="row between"><div class="row"><span class="dict-w furi" lang="ja">${jrWord(w, e.r[0])}</span><span class="dict-r" lang="ja">${typeof pitchHTML === 'function' ? pitchHTML(w, e.r[0]) : esc(e.r[0])}${e.r.length > 1 ? esc('・' + e.r.slice(1).join('・')) : ''}${romaHTML(e.r[0])}</span>${!e.more || jmHasAudio(w, e.r[0]) ? speakBtn(`${w}|${e.r[0]}`) : jmLockedAudio(w, e.r[0]) ? `<button class="speak speak-lock" type="button" data-wi-vip="audio" aria-label="${tj('会员可以听录音', 'メンバーは音声を聞けます', 'Audio for members')}">${typeof SPEAK_SVG !== 'undefined' ? SPEAK_SVG : '🔊'}<i aria-hidden="true">🔒</i></button>` : ''}</div>${jmPos(e.p) ? `<span class="tag">${esc(jmPos(e.p))}</span>` : ''}</div>
    ${wordInfoHTML(w, e.r[0], jmCode(e.p))}
    ${e.zh ? `<div class="dict-zh"><b>${esc(e.zh)}</b></div>` : ''}
    <ol class="dict-senses ${e.zh ? 'small muted' : ''}" lang="en">${e.s.map(g => `<li>${esc(g.join('; '))}</li>`).join('')}</ol>${loanHTML(w, e.r[0])}
    ${e.k.length > 1 ? `<div class="small muted">其他写法：<span lang="ja">${esc(e.k.slice(1).join('、'))}</span></div>` : ''}
    ${sents.length ? `<div class="ex-box">${sents.map(x => sentenceHTML(x, w)).join('')}</div>` : ''}
    <div class="row between small"><span class="muted">${e.zh ? (e.mt ? '中文释义为机器翻译（仅供参考），英文释义来自 JMdict' : '中文释义为本站编写，英文释义来自 JMdict') : '英文释义来自 JMdict'}${e.zh && e.mt && typeof cloudOn === 'function' && cloudOn() ? ` · <button class="link-btn" type="button" data-report-kind="word" data-report="${esc(`${w}（${e.r[0]}）`)}" data-report-zh="${esc(e.zh)}">${tj('释义有误？', '意味が違う？')}</button>` : ''}</span><a href="https://translate.google.com/?sl=ja&tl=${typeof uiEn === 'function' && uiEn() ? 'en' : 'zh-CN'}&text=${encodeURIComponent(w)}&op=translate" target="_blank" rel="noopener">看中文翻译 ↗</a></div>
  </section>`);
}

/* ---------- 每一页顶部的查词框 ---------- */
// 输入时下拉显示前几个结果；点一个、或者回车，都打开词典页看完整释义、例句和翻译。
function initGlobalSearch() {
  const form = document.querySelector('.gsearch'); if (!form) return;
  const input = form.querySelector('input'), drop = form.querySelector('.gs-drop');
  const hide = () => { drop.hidden = true; };
  const toHit = x => x.type === 'v' ? { w: x.w, r: x.r, zh: x.m, v: x } : { w: x.k[0] || x.r[0], r: x.r[0], zh: x.zh, en: x.s.slice(0, 3).map(g => g.join('; ')), jm: x };
  let items = [];
  const show = () => {
    const q = input.value.trim();
    if (!q) { hide(); return; }
    if (typeof langSearch === 'function' && langSearch(q, drop)) return;
    const r = searchAll(q);
    // 结果很少：下载扩展词典里对应的那一份，再显示一次
    if (JMDICT && r.vocab.length + r.jm.length < 3) {
      const keys = dictMoreKeys(q, r.hq).filter(k => !Array.isArray(DICT_MORE[k]));
      if (keys.length) dictMoreLoad(keys).then(() => { if (input.value.trim() === q && document.activeElement === input) show(); });
    }
    items = [...r.vocab.slice(0, 6), ...r.jm.slice(0, Math.max(0, 6 - r.vocab.length))];
    drop.innerHTML = items.map((x, i) => {
      const t = toHit(x);
      return `<button type="button" class="gs-item" data-i="${i}"><span class="gs-w" lang="ja">${esc(t.w)}</span><span class="gs-r" lang="ja">${t.r !== t.w ? esc(t.r) : ''}</span><span class="gs-m">${esc(t.zh || t.en[0] || '')}</span>${t.v ? `<span class="tag lv">${t.v.L}</span>` : ''}</button>`;
    }).join('') + (typeof wbDecompose === 'function' ? wbDecompose(q).map(({ it, base, f }) => `<button type="button" class="gs-item gs-wb" data-wb="${it.id}"><span class="gs-w" lang="ja">${esc(base)} ＋ 〜${esc(f)}</span><span class="gs-m">${esc(tje('构词', '組み立て', 'Word building'))} · <span lang="ja">${esc(it.p)}</span>：${esc(wbL(it.m))}</span></button>`).join('') : '') + (typeof siteSearchHTML === 'function' ? siteSearchHTML(q) : '') + `<button type="button" class="gs-all" data-all>${items.length ? tj('查看全部结果和整句翻译 →', 'すべての結果と文の翻訳を見る →') : (JMDICT ? tj('没有找到这个词，去词典页翻译 →', '見つかりませんでした。辞書ページで翻訳する →') : tj('扩展词典加载中…… 去词典页 →', '辞書データを読み込み中… 辞書ページへ →'))}</button>`;
    drop.hidden = false;
  };
  const goDict = () => { const q = input.value.trim(); input.value = ''; hide(); input.blur(); openDict(q); };
  let t;
  input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(show, 150); });
  input.addEventListener('focus', () => { loadJmdict().then(() => { if (document.activeElement === input && input.value.trim()) show(); }).catch(() => {}); if (input.value.trim()) show(); });
  input.addEventListener('keydown', e => { if (e.key === 'Escape') { hide(); input.blur(); } });
  form.addEventListener('submit', e => { e.preventDefault(); if (document.body.dataset.track && document.body.dataset.track !== 'ja') return show(); if (input.value.trim()) goDict(); });
  drop.addEventListener('mousedown', e => e.preventDefault());   // 点下拉项时输入框不要先失焦
  drop.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    e.stopPropagation();
    if (b.dataset.all !== undefined) return goDict();
    if (b.dataset.wb) { input.value = ''; hide(); input.blur(); location.hash = `#wb/${b.dataset.wb}`; return; }   // 构词拆解
    // 点一个词：打开词典页（完整释义、例句、整句翻译都在那里）
    const x = items[+b.dataset.i]; input.value = ''; hide(); input.blur();
    openDict(toHit(x).w);
  });
  document.addEventListener('click', e => { if (!form.contains(e.target)) hide(); });
  addEventListener('hashchange', () => { hide(); document.body.classList.toggle('on-dict', location.hash === '#dict'); });
  document.body.classList.toggle('on-dict', location.hash === '#dict');
}
