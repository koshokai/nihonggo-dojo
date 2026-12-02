// 构词专题「ことばの組み立て」：复合动词（食べ切る）、后缀（使いやすい）、口语缩约（食べちゃった）。会员内容。
// - 公开目录 lang/ja-wordbuild.json：句型、一句话意思、级别、接续规则（词典拆解用）。讲解、例句、练习只在会员完整版里
//   （私有仓库 → Supabase member_content「ja-wordbuild.json」，memberData 取；tools/build_wordbuild.py 生成）。
// - 页面：#wb 专题首页、#wb/s/<部分> 一个部分、#wb/<id> 一条、#wb/q[/<部分>] 综合练习。
// - 词典：查「食べ切れない」这样的词时拆开显示（wbDictCard，dict.js 调用）。
// - 学习记录 S.wb = { id: 1 看过 | 2 练习全对 }。
let WB_CAT = null, WB_CAT_P = null;
const WB_SECS = ['cv', 'sfx', 'col'];
const WB_IC = { cv: '複', sfx: '尾', col: '話' };
const wbL = o => o ? (uiEn() ? o.en : o.zh) : '';                 // { zh, en } → 当前界面语言
const wbSecName = s => uiEn() ? s.en : s.zh;
function wbCat() {
  if (WB_CAT) return Promise.resolve(WB_CAT);
  if (!WB_CAT_P) WB_CAT_P = (typeof fetchJsonRetry === 'function' ? fetchJsonRetry('lang/ja-wordbuild.json') : fetch('lang/ja-wordbuild.json').then(r => r.json()))
    .then(d => { if (!d) throw new Error('no catalog'); WB_CAT = d; return d; }).catch(e => { WB_CAT_P = null; throw e; });
  return WB_CAT_P;
}
// 会员完整版（不是会员、离线又没存过：null）
const wbFull = () => typeof memberData === 'function' ? memberData('ja', 'ja-wordbuild.json').catch(() => null) : Promise.resolve(null);
const wbMember = () => typeof isMember === 'function' && isMember('ja');
const wbState = () => (S.wb = S.wb || {});
const wbDoneN = items => items.filter(it => wbState()[it.id]).length;
function wbLock(msg) {
  const n = WB_CAT ? WB_CAT.items.length : 65, m = msg || tje(`构词专题是会员内容：${n} 个构词法的讲解、带录音的例句、易混对比和练习。`, '構成語の特集はメンバー限定です。', `The word-building topic is for members: ${n} patterns with explanations, example sentences with audio, comparisons and practice.`);
  if (typeof wiUpsell === 'function') wiUpsell(m); else location.hash = '#vip';
}
const wbSkel = () => h('<section class="panel"><div class="skel" role="status"><i></i><i></i><i></i></div></section>');
const wbErr = box => { box.innerHTML = `<p class="muted">${tje('暂时打不开，请检查网络后再试。', '読み込めませんでした。', 'Could not load. Please check your connection and try again.')}</p>`; };

function viewWb(arg = '') {
  const [a, b] = String(arg || '').split('/');
  const hold = wbSkel(); main.append(hold);
  Promise.all([wbCat(), wbMember() ? wbFull() : null]).then(([cat, full]) => {
    if (!hold.isConnected) return;
    const node = a === 's' && WB_SECS.includes(b) ? wbSection(cat, full, b) : a === 'q' ? wbPractice(cat, full, b) : a ? wbItem(cat, full, a) : wbHome(cat, full);
    if (node) hold.replaceWith(node); else hold.remove();
  }).catch(() => { if (hold.isConnected) wbErr(hold); });
}

// 公式：[動詞ます形] ＋ [切る]
const wbFormula = parts => `<div class="wb-formula" lang="ja">${parts.map((p, i) => `${i ? '<i>＋</i>' : ''}<span class="${i ? 'wb-suf' : ''}">${esc(p)}</span>`).join('').replace('<i>＋</i><span class="wb-suf">→', '<i>→</i><span class="wb-suf">')}</div>`;
const wbRow = it => {
  const st = wbState()[it.id];
  return `<a class="wb-row ${st ? 'done' : ''}" href="#wb/${it.id}"><span class="wb-p" lang="ja">${esc(it.p)}</span><span class="wb-m small muted">${esc(wbL(it.m))}</span>
    <span class="wb-row-r"><span class="tag">${it.lv}</span>${st === 2 ? '<span class="wb-ok" aria-label="✓">✓</span>' : st ? '<span class="wb-seen" aria-hidden="true">•</span>' : wbMember() ? '' : '<span class="wb-lock" aria-hidden="true">🔒</span>'}</span></a>`;
};

/* ---------- 专题首页 ---------- */
function wbHome(cat, full) {
  const items = cat.items, done = wbDoneN(items), mem = wbMember();
  const nEg = full ? full.items.reduce((n, it) => n + it.eg.length, 0) : items.length * 4, nQ = full ? full.items.reduce((n, it) => n + it.quiz.length, 0) : items.length * 2;
  const next = items.find(it => !wbState()[it.id]) || items[0];
  const f = document.createDocumentFragment();
  const hero = h(`<section class="panel wb-hero">
    <div class="eyebrow">${tje('专题', '特集', 'Topic')} ${typeof vipTag === 'function' ? vipTag('inl') : ''}</div>
    <h2 class="wb-title"><span lang="ja">ことばの組み立て</span><small>${tje('构词专题：复合动词 · 后缀 · 口语缩约', '複合動詞・接尾語・話し言葉の縮約形', 'Word building: compound verbs, suffixes, casual contractions')}</small></h2>
    <div class="wb-demo" lang="ja" aria-hidden="true"><span>食べ</span><i>＋</i><span class="wb-suf">切れない</span><i>＝</i><b>食べ切れない</b></div>
    <p class="small">${tje('认识一个「零件」，就能看懂几十个新词。食べ切れない（吃不完）、使いやすい（好用）、やっとく（先做好）——课本里零散出现、真实日语里天天用的构词法，在这里一次学成体系：讲解、常用词、带录音的例句、易混对比和练习。',
    '', 'Learn one building block and you can read dozens of new words. 食べ切れない (can\'t finish eating), 使いやすい (easy to use), やっとく (I\'ll get it done) — patterns textbooks scatter around but real Japanese uses every day, all in one place: explanations, common words, example sentences with audio, look-alike comparisons and practice.')}</p>
    <div class="wb-stats"><span><b>${items.length}</b>${tje('个构词法', '項目', 'patterns')}</span><span><b>${nEg}${full ? '' : '+'}</b>${tje('句例句', '例文', 'examples')}</span><span><b>${nQ}</b>${tje('道练习', '問', 'quiz questions')}</span></div>
    <div class="row between wb-prog"><span class="small muted">${tje(`已学 ${done} / ${items.length}`, `${done} / ${items.length}`, `${done} / ${items.length} learned`)}</span><div class="bar"><i style="width:${Math.round(done / items.length * 100)}%"></i></div></div>
    <div class="row"><a class="btn pri" href="#wb/${next.id}">${done ? tje('继续学习', '続きから', 'Continue') : tje('从第一条开始', '最初から', 'Start from the first one')}</a><a class="btn" href="#wb/q" data-wb-q>${tje('综合练习 10 题', '総合練習 10 問', 'Mixed practice · 10')}</a></div>
    ${mem ? '' : `<p class="small wb-note">${tje('这是会员内容。下面的目录可以先看看都有什么，打开每一条会提示开通会员。', '', 'This is member content. Browse the list below to see what\'s inside; opening an entry will ask you to join.')} <a href="#vip">${tje('了解会员', 'メンバーについて', 'About membership')}</a></p>`}
  </section>`);
  if (!mem) hero.querySelector('[data-wb-q]').onclick = e => { e.preventDefault(); wbLock(); };
  f.append(hero);
  for (const s of cat.secs) {
    const its = items.filter(it => it.sec === s.id), d = wbDoneN(its);
    f.append(h(`<section class="panel wb-sec">
      <a class="wb-sec-head" href="#wb/s/${s.id}"><span class="sh-ic" lang="ja">${WB_IC[s.id]}</span><span><b>${esc(wbSecName(s))}</b> <span class="small muted" lang="ja">${esc(s.ja)}</span><span class="small muted wb-sub" lang="ja">${esc(uiEn() ? s.sub_en : s.sub_zh)}</span></span><span class="tag">${d} / ${its.length}</span></a>
      <div class="wb-list">${its.map(wbRow).join('')}</div>
    </section>`));
  }
  return f;
}

/* ---------- 一个部分 ---------- */
function wbSection(cat, full, sid) {
  const s = cat.secs.find(x => x.id === sid), its = cat.items.filter(it => it.sec === sid), fs = full && full.secs.find(x => x.id === sid);
  const p = h(`<section class="panel wb-sec">
    <a class="small" href="#wb">← ${tje('构词专题', '特集トップ', 'Word building')}</a>
    <h2><span class="sh-ic" lang="ja">${WB_IC[sid]}</span> ${esc(wbSecName(s))} <span class="small muted" lang="ja">${esc(s.ja)}</span></h2>
    ${fs ? `<p class="small">${esc(uiEn() ? fs.intro_en : fs.intro_zh)}</p>` : `<p class="small muted" lang="ja">${esc(uiEn() ? s.sub_en : s.sub_zh)}</p>`}
    <div class="row between"><span class="small muted">${tje(`已学 ${wbDoneN(its)} / ${its.length}`, '', `${wbDoneN(its)} / ${its.length} learned`)}</span><a class="btn" href="#wb/q/${sid}" data-wb-q>${tje('练习这一部分', 'この部分を練習', 'Practice this part')}</a></div>
    <div class="wb-list">${its.map(wbRow).join('')}</div>
  </section>`);
  if (!full) p.querySelector('[data-wb-q]').onclick = e => { e.preventDefault(); wbLock(); };
  return p;
}

/* ---------- 一条 ---------- */
// 例句：[日语（[]标出构词部分）, 朗读假名, 中文, 英文, 注音]
function wbJp(jp, furi) {
  const a = jp.indexOf('['), b = jp.indexOf(']') - 1, plain = jp.replace('[', '').replace(']', '');
  return typeof furiHTML === 'function' && furi ? furiHTML(plain, furi, a, b) : esc(plain.slice(0, a)) + '<mark>' + esc(plain.slice(a, b)) + '</mark>' + esc(plain.slice(b));
}
const wbWord = (w, r) => typeof jrWord === 'function' ? jrWord(w, r) : esc(w);
function wbItem(cat, full, id) {
  const pub = cat.items.find(it => it.id === id);
  if (!pub) { location.replace('#wb'); return null; }
  const i = cat.items.indexOf(pub), prev = cat.items[i - 1], nextIt = cat.items[i + 1], sec = cat.secs.find(s => s.id === pub.sec);
  const it = full && full.items.find(x => x.id === id);
  const nav = `<div class="row between wb-nav">${prev ? `<a class="btn ghost" href="#wb/${prev.id}">← <span lang="ja">${esc(prev.p)}</span></a>` : '<span></span>'}${nextIt ? `<a class="btn ghost" href="#wb/${nextIt.id}"><span lang="ja">${esc(nextIt.p)}</span> →</a>` : `<a class="btn ghost" href="#wb">${tje('回到目录', '目次へ', 'Back to the list')}</a>`}</div>`;
  const head = `<a class="small" href="#wb/s/${pub.sec}">← ${esc(wbSecName(sec))}</a>
    <div class="wb-head"><h2 class="wb-big" lang="ja">${esc(pub.p)}</h2><span class="tag">${pub.lv}</span></div>
    <p class="wb-mean">${esc(wbL(pub.m))}</p>`;
  if (!it) {   // 不是会员：只有标题和意思
    const p = h(`<section class="panel wb-item">${head}
      <div class="wb-locked"><div class="wb-blur" aria-hidden="true"><p>…………</p><p>…………………………</p><p>…………………</p></div>
        <p><b>${tje('这一条的讲解、常用词、例句和练习是会员内容', '', 'The explanation, words, examples and practice here are for members')}</b></p>
        <p class="small muted">${tje(`会员可以学完整个构词专题：${cat.items.length} 个构词法，每个都有讲解、常用词、4 句以上带录音的例句、易混对比和练习。`, '', `Members get the whole topic: ${cat.items.length} patterns, each with an explanation, common words, 4+ example sentences with audio, a look-alike comparison and practice.`)}</p>
        <a class="btn pri" href="#vip">${tje('了解会员', 'メンバーについて', 'About membership')}</a></div>${nav}</section>`);
    return p;
  }
  wbState()[id] = wbState()[id] || 1; save();
  const words = it.words.map(([w, r, zh, en]) => `<div class="wb-word"><span class="jp furi" lang="ja">${wbWord(w, r)}</span>${speakBtn(r)}<span class="small muted">${esc(uiEn() ? en : zh)}</span></div>`).join('');
  const egs = it.eg.map(([jp, k, zh, en, f]) => `<div class="ex"><div style="flex:1;min-width:0"><div class="jp furi" lang="ja">${wbJp(jp, f)}</div><div class="small muted">${esc(uiEn() ? en : zh)}</div></div>${speakBtn(k)}</div>`).join('');
  const quiz = it.quiz.map((q, n) => `<div class="wb-q" data-q="${n}"><div class="jp furi" lang="ja">${wbBlank(q)}</div><div class="wb-opts">${q.opts.map((o, j) => `<button type="button" class="chip-btn" data-o="${j}" lang="ja">${esc(o)}</button>`).join('')}</div><div class="wb-fb small" data-fb></div></div>`).join('');
  const p = h(`<section class="panel wb-item">${head}
    ${wbFormula(it.parts)}
    <div class="wb-card"><h3>${tje('怎么接', '接続', 'How it attaches')}</h3><p>${esc(wbL(it.how))}</p></div>
    <div class="wb-card"><h3>${tje('讲解', '解説', 'What it means')}</h3><p>${esc(wbL(it.note))}</p>${it.tip ? `<p class="wb-tip small">💡 ${esc(wbL(it.tip))}</p>` : ''}</div>
    <div class="wb-card"><h3>${tje('常用词', 'よく使う言葉', 'Common words')}</h3><div class="wb-words">${words}</div></div>
    <div class="wb-card"><h3>${tje('例句', '例文', 'Examples')}</h3><div class="ex-box">${egs}</div></div>
    <div class="wb-card wb-vs"><h3>${tje('别搞混', '似ている表現', 'Don\'t mix it up')}：${/⇔/.test(it.vs.p) ? `<span lang="ja">${esc(it.vs.p)}</span>` : `<span lang="ja">${esc(it.p)}</span> ⇄ <span lang="ja">${esc(it.vs.p)}</span>`}</h3><p>${esc(wbL(it.vs))}</p></div>
    <div class="wb-card"><h3>${tje('小练习', 'ミニ練習', 'Quick check')}</h3>${quiz}</div>
    ${nav}</section>`);
  // 小练习：点选项马上判对错，两题都对记为「学会」
  const got = new Set();
  p.querySelectorAll('.wb-q').forEach(box => {
    const q = it.quiz[+box.dataset.q], fb = box.querySelector('[data-fb]');
    box.querySelectorAll('[data-o]').forEach(btn => {
      btn.onclick = () => {
        if (box.classList.contains('ans')) return;
        const ok = +btn.dataset.o === q.a;
        box.classList.add('ans');
        box.querySelectorAll('[data-o]').forEach(x => { x.disabled = true; if (+x.dataset.o === q.a) x.classList.add('right'); });
        if (!ok) btn.classList.add('wrong');
        box.querySelector('.jp').innerHTML = wbFilled(q);
        fb.innerHTML = `${ok ? '⭕ ' : '❌ '}${esc(uiEn() ? q.en : q.zh)} ${speakBtn(q.k)}`;
        if (ok) got.add(q);
        if (got.size === it.quiz.length) { wbState()[id] = 2; save(); if (typeof addXP === 'function') addXP(10); toast(tje('这一条学会了 ✓', 'マスター ✓', 'Got it ✓')); }
      };
    });
  });
  return p;
}
// 练习题：空格处显示成方框；答完显示完整句子（注音按整句算，空格范围内的字不标）
function wbBlank(q) {
  const i = q.q.indexOf('＿＿'), ans = q.opts[q.a], plain = q.q.replace('＿＿', ans);
  if (typeof furiHTML !== 'function' || !q.f) return esc(q.q).replace('＿＿', '<span class="wb-blank"></span>');
  const html = furiHTML(plain, q.f, i, i + ans.length);
  return html.replace(/<mark>[\s\S]*?<\/mark>/, '<span class="wb-blank"></span>');
}
function wbFilled(q) {
  const i = q.q.indexOf('＿＿'), ans = q.opts[q.a], plain = q.q.replace('＿＿', ans);
  return typeof furiHTML === 'function' && q.f ? furiHTML(plain, q.f, i, i + ans.length) : esc(plain);
}

/* ---------- 综合练习 ---------- */
function wbPractice(cat, full, sid) {
  if (!full) { wbLock(); location.replace(sid ? `#wb/s/${sid}` : '#wb'); return null; }
  const pool = full.items.filter(it => !sid || it.sec === sid);
  // 学过的优先（没学过的也可以混进来）；句子填空 + 词义选择
  const seen = pool.filter(it => wbState()[it.id]), base = seen.length >= 5 ? seen : pool;
  const qs = [];
  for (const it of shuffle(base.slice())) {
    if (qs.length >= 10) break;
    if (Math.random() < .7 || it.words.length < 2) {
      const q = it.quiz[Math.floor(Math.random() * it.quiz.length)];
      qs.push({ id: null, kind: 'grammar', options: q.opts, answer: q.a, optLang: 'ja', say: q.k,
        prompt: `<div class="eyebrow">${tje('填入合适的说法', '適切な表現を選んでください', 'Pick the right form')}</div><div class="q-sent jp furi" lang="ja">${wbBlank(q)}</div>`,
        explain: `<div class="jp furi" lang="ja">${wbFilled(q)}</div><div class="small">${esc(uiEn() ? q.en : q.zh)}</div><div class="small muted"><a href="#wb/${it.id}" lang="ja">${esc(it.p)}</a>：${esc(wbL(it.m))}</div>` });
    } else {
      const w = it.words[Math.floor(Math.random() * it.words.length)], mean = x => uiEn() ? x[3] : x[2];
      const others = shuffle(full.items.filter(x => x.id !== it.id).flatMap(x => x.words)).map(mean).filter(m => m !== mean(w));
      const opts = shuffle([mean(w), ...[...new Set(others)].slice(0, 3)]);
      qs.push({ id: null, kind: 'grammar', options: opts, answer: opts.indexOf(mean(w)), say: w[1],
        prompt: `<div class="eyebrow">${tje('这个词是什么意思？', 'この言葉の意味は？', 'What does this word mean?')}</div><div class="q-big jp furi" lang="ja">${wbWord(w[0], w[1])}</div>`,
        explain: `<span lang="ja">${esc(w[0])}</span>（${esc(w[1])}）= ${esc(mean(w))} · <a href="#wb/${it.id}" lang="ja">${esc(it.p)}</a>` });
    }
  }
  const host = h('<div></div>');
  const title = tje('构词练习', '構成語の練習', 'Word-building practice') + (sid ? ` · ${wbSecName(cat.secs.find(s => s.id === sid))}` : '');
  setTimeout(() => runQuiz(host, qs, { title, noRecord: true, xpEach: 5, onDone: r => { if (!r) { location.hash = sid ? `#wb/s/${sid}` : '#wb'; return; } quizSummary(host, r, { title, again: () => { main.innerHTML = ''; viewWb(sid ? `q/${sid}` : 'q'); } }); } }), 0);
  return host;
}

/* ---------- 词典里的拆解：食べ切れない = 食べる ＋ 〜切れない ---------- */
let WB_WORDS = null, WB_READS = null;
function wbWordSet() {
  if (WB_WORDS) return WB_WORDS;
  const s = new Set(), r = new Set();
  if (typeof allVocab === 'function') for (const v of allVocab()) { s.add(v.w); (v.alt || []).forEach(a => s.add(a)); if (!/[㐀-鿿]/.test(v.w)) s.add(v.r); r.add(v.r); }
  if (typeof JMDICT !== 'undefined' && JMDICT) { for (const e of JMDICT) { e.k.forEach(k => s.add(k)); if (!e.k.length) e.r.forEach(x => s.add(x)); e.r.forEach(x => r.add(x)); } WB_WORDS = s; WB_READS = r; }
  WB_READS = WB_READS || r;
  return s;
}
const WB_I2U = { い: 'う', き: 'く', ぎ: 'ぐ', し: 'す', ち: 'つ', に: 'ぬ', び: 'ぶ', み: 'む', り: 'る' };
const WB_A2U = { わ: 'う', か: 'く', が: 'ぐ', さ: 'す', た: 'つ', な: 'ぬ', ば: 'ぶ', ま: 'む', ら: 'る' };
// 词干 → 可能的原形（按接续方式）
function wbBases(stem, join, form) {
  const out = [], last = stem.slice(-1), head = stem.slice(0, -1);
  const verbMasu = () => { out.push(stem + 'る'); if (WB_I2U[last]) out.push(head + WB_I2U[last]); if (last === 'し') out.push(head + 'する'); if (stem === '来' || stem === 'き') out.push('来る'); };
  if (join === 'masu') verbMasu();
  else if (join === 'nai') { out.push(stem + 'る'); if (WB_A2U[last]) out.push(head + WB_A2U[last]); if (last === 'し') out.push(head + 'する'); if (stem === 'こ' || stem === '来') out.push('来る'); }
  else if (join === 'te') {
    const voiced = /^[じでど]/.test(form);
    if (voiced) { if (last === 'ん') out.push(head + 'む', head + 'ぶ', head + 'ぬ'); if (last === 'い') out.push(head + 'ぐ'); }
    else {
      out.push(stem + 'る');
      if (last === 'っ') out.push(head + 'う', head + 'つ', head + 'る', head + 'く');
      if (last === 'い') out.push(head + 'く');
      if (last === 'し') out.push(head + 'す', head + 'する');
      if (stem === '来' || stem === 'き') out.push('来る');
    }
  } else if (join === 'noun' || join === 'na') out.push(stem);
  else if (join === 'adj') { out.push(stem + 'い'); if (stem.length >= 2) out.push(stem); }
  else { out.push(stem, stem + 'い'); verbMasu(); }
  return out;
}
function wbDecompose(q) {
  if (!WB_CAT || !q || q.length < 2 || q.length > 12 || /[^ぁ-ゖァ-ヺー㐀-鿿々]/.test(q)) return [];
  const words = wbWordSet(), reads = WB_READS, hits = [];
  if (!/[㐀-鿿]/.test(q) && q.length < 4) return [];
  for (const it of WB_CAT.items) {
    for (const f of it.forms.slice().sort((a, b) => b.length - a.length)) {
      if (!q.endsWith(f) || q.length <= f.length) continue;
      const stem = q.slice(0, -f.length), kanji = /[㐀-鿿]/.test(stem);
      if (!kanji && (stem.length < 2 || f.length < 2 || (it.join !== 'masu' && it.join !== 'te' && it.join !== 'nai'))) continue;   // 假名词干：只认动词（つけっぱなし、やり通す）
      if (f.length === 1 && it.join !== 'adj' && stem.length < 2) continue;   // 目的、文化、女性、途中……不是「目＋的」
      const ok = b => kanji ? words.has(b) : reads.has(b);
      let bases = wbBases(stem, it.join, f).filter(ok);
      if (it.join === 'adj' && f.length === 1 && stem.length < 2) bases = bases.filter(b => b.endsWith('い'));   // 高さ、甘み 可以；「下げ」不是「下＋げ」
      if (bases.length) { hits.push({ it, stem, base: [...new Set(bases)].slice(0, 2).join('／'), f }); break; }
    }
  }
  hits.sort((a, b) => b.f.length - a.f.length);
  return hits.slice(0, 2);
}
function wbDictCard(q) {
  if (!WB_CAT) { wbCat().catch(() => {}); return null; }
  const hits = wbDecompose(q.trim());
  if (!hits.length) return null;
  const mem = wbMember();
  return h(`<section class="panel wb-dict">
    <div class="row between"><b>${tje('构词拆解', '言葉の組み立て', 'Word breakdown')}</b>${typeof vipTag === 'function' ? vipTag('inl') : ''}</div>
    ${hits.map(({ it, stem, base, f }) => `<a class="wb-dict-row" href="#wb/${it.id}">
      <div class="wb-demo sm" lang="ja"><span>${esc(base)}</span><i>→</i><span>${esc(stem)}</span><i>＋</i><span class="wb-suf">${esc(f)}</span></div>
      <div class="small"><span lang="ja">${esc(it.p)}</span>：${esc(wbL(it.m))}</div>
      <div class="small muted">${mem ? tje('查看讲解、例句和练习 →', '解説・例文・練習を見る →', 'See the explanation, examples and practice →') : tje('讲解、例句和练习是会员内容 →', 'メンバー限定 →', 'Explanation, examples and practice are for members →')}</div></a>`).join('')}
  </section>`);
}
// 打开词典时先把目录取好（拆解要用）
document.addEventListener('focusin', e => { if (e.target && (e.target.id === 'dict-q' || (e.target.closest && e.target.closest('.gsearch')))) wbCat().catch(() => {}); });
