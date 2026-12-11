// 热词翻译所（流行語ラボ / Buzzword Lab）：中文网络热词（打工人、内卷、躺平……）用日语、英语怎么说。
// - 公开目录 lang/ja-buzz.json：全部词条的标题；现在全部是会员内容（词条带 free 的会带完整内容）
//   （私有仓库 → Supabase member_content「ja-buzz.json」，memberData 取；tools/build_buzz.py 生成）。
// - 页面：#bz 首页、#bz/<id> 一个热词、#bz/q 小测（看过的词优先）。
// - 学习记录 S.bz = { id: 1 看过 | 2 小测答对 }。
let BZ_CAT = null, BZ_CAT_P = null;
const bzL = o => o ? (uiEn() ? o.en : o.zh) : '';
const BZ_TAG = { slang: ['热词', 'Slang'], daily: ['日常', 'Everyday'], news: ['新闻', 'News'], idiom: ['惯用语', 'Idiom'] };
function bzCat() {
  if (BZ_CAT) return Promise.resolve(BZ_CAT);
  if (!BZ_CAT_P) BZ_CAT_P = (typeof fetchJsonRetry === 'function' ? fetchJsonRetry('lang/ja-buzz.json') : fetch('lang/ja-buzz.json').then(r => r.json()))
    .then(d => { if (!d) throw new Error('no catalog'); BZ_CAT = d; return d; }).catch(e => { BZ_CAT_P = null; throw e; });
  return BZ_CAT_P;
}
const bzMember = () => typeof isMember === 'function' && isMember('ja');
const bzFull = () => bzMember() && typeof memberData === 'function' ? memberData('ja', 'ja-buzz.json').catch(() => null) : Promise.resolve(null);
const bzState = () => (S.bz = S.bz || {});
// 一个词条的完整内容：免费的在公开目录里，会员的在会员完整版里（没有就返回 null）
const bzGet = (cat, full, id) => { const p = cat.items.find(it => it.id === id); return p && p.talk ? p : (full && full.items.find(it => it.id === id)) || null; };

function viewBz(arg = '') {
  const a = String(arg || '').split('/')[0];
  const hold = h('<section class="panel"><div class="skel" role="status"><i></i><i></i><i></i></div></section>'); main.append(hold);
  Promise.all([bzCat(), bzFull()]).then(([cat, full]) => {
    if (!hold.isConnected) return;
    const node = a === 'q' ? bzQuiz(cat, full) : a ? bzItem(cat, full, a) : bzHome(cat, full);
    if (node) hold.replaceWith(node); else hold.remove();
  }).catch(() => { if (hold.isConnected) hold.innerHTML = `<p class="muted">${tje('暂时打不开，请检查网络后再试。', '読み込めませんでした。', 'Could not load. Please check your connection and try again.')}</p>`; });
}

/* ---------- 首页 ---------- */
function bzHome(cat, full) {
  const items = cat.items, st = bzState(), done = items.filter(it => st[it.id]).length, mem = bzMember();
  const open = it => !!(it.talk || full);
  const next = items.find(it => open(it) && !st[it.id]) || items[0];
  const f = document.createDocumentFragment();
  f.append(h(`<section class="panel bz-hero">
    <div class="eyebrow">${tje('专题', '特集', 'Topic')}</div>
    <h2 class="bz-title">${tje('热词翻译所', '流行語ラボ', 'Buzzword Lab')}<small>${tje('打工人、内卷、躺平……用日语和英语怎么说？', '中国のネット流行語を日本語と英語で', 'Chinese internet slang, in Japanese and English')}</small></h2>
    <div class="bz-demo" aria-hidden="true"><span>内卷</span><i>→</i><s lang="ja">内巻き</s><em>💇</em><i>→</i><b lang="ja">消耗戦</b></div>
    <p class="small">${tje('直译会翻车：「内巻き」在日语里是发型，「PUA」是搭讪达人。每个热词告诉你日本人真正怎么说、英语怎么说、直译会被听成什么，再配一段小对话和一道小测。',
      '', 'Literal translations crash: 内巻き is a hairstyle in Japanese. Each buzzword shows what Japanese people really say, the English for it, what the literal version sounds like, plus a short dialogue and a quick question.')}</p>
    <div class="row between wb-prog"><span class="small muted">${tje(`已看 ${done} / ${items.length}`, `${done} / ${items.length}`, `${done} / ${items.length} read`)}</span><div class="bar"><i style="width:${Math.round(done / items.length * 100)}%"></i></div></div>
    <div class="row"><a class="btn pri" href="#bz/${next.id}">${done ? tje('继续看', '続きから', 'Continue') : tje('从第一个开始', '最初から', 'Start')}</a><a class="btn" href="#bz/q">${tje('小测 · 直译翻车了吗', 'ミニテスト', 'Quick quiz')}</a></div>
  </section>`));
  for (const s of cat.secs) {
    const its = items.filter(it => it.sec === s.id);
    f.append(h(`<section class="panel wb-sec">
      <div class="bz-sec-head"><b>${esc(bzL(s))}</b><span class="small muted">${esc(uiEn() ? s.sub_en : s.sub_zh)}</span></div>
      <div class="bz-grid">${its.map(it => `<a class="bz-card ${st[it.id] ? 'done' : ''}" href="#bz/${it.id}">
        <b class="bz-zh" lang="zh">${esc(it.zh)}</b><span class="bz-ja" lang="ja">${esc(it.ja[0].w)}</span><span class="bz-en small muted">${esc(it.en[0].w)}</span>
        <span class="bz-mark">${st[it.id] === 2 ? '✓' : st[it.id] ? '•' : open(it) ? (it.talk && !mem ? `<span class="tag">${tje('免费', '無料', 'Free')}</span>` : '') : '🔒'}</span></a>`).join('')}</div>
    </section>`));
  }
  if (!mem) f.append(h(`<section class="panel"><p class="small muted">${typeof vipTag === 'function' ? vipTag('inl') : ''} ${tje(`这里的 ${items.length} 个热词是会员内容：日语和英语说法、直译翻车、小剧场、小测。`, '', `These ${items.length} buzzwords are for members: Japanese and English expressions, translation traps, mini dialogues and quizzes.`)} <a href="#vip">${tje('了解会员 ›', 'メンバーについて ›', 'About membership ›')}</a></p></section>`));
  return f;
}

/* ---------- 一个热词 ---------- */
const bzWho = w => w === 'm' ? ['ミケ', 'bz-m'] : ['パン', 'bz-p'];
function bzItem(cat, full, id) {
  const pub = cat.items.find(it => it.id === id);
  if (!pub) { location.replace('#bz'); return null; }
  const i = cat.items.indexOf(pub), prev = cat.items[i - 1], nextIt = cat.items[i + 1], it = bzGet(cat, full, id);
  const nav = `<div class="row between wb-nav">${prev ? `<a class="btn ghost" href="#bz/${prev.id}">← ${esc(prev.zh)}</a>` : '<span></span>'}${nextIt ? `<a class="btn ghost" href="#bz/${nextIt.id}">${esc(nextIt.zh)} →</a>` : `<a class="btn ghost" href="#bz/q">${tje('小测', 'ミニテスト', 'Quiz')} →</a>`}</div>`;
  const head = `<a class="small" href="#bz">← ${tje('热词翻译所', '流行語ラボ', 'Buzzword Lab')}</a>
    <div class="bz-head"><h2 class="bz-big" lang="zh">${esc(pub.zh)}</h2><span class="small muted">${esc(pub.py)}</span></div>
    <p class="wb-mean">${esc(bzL(pub.gist))}</p>`;
  const jaWord = j => `<span class="jp furi bz-w" lang="ja">${typeof jrWord === 'function' ? jrWord(j.w, j.r) : esc(j.w)}</span>${speakBtn(j.r)}`;
  if (!it) {   // 不是会员：标题、一句话意思、日语和英语的说法（没有讲解、小剧场、小测）
    return h(`<section class="panel wb-item">${head}
      <div class="wb-card"><h3>${tje('日语怎么说', '日本語では', 'In Japanese')}</h3>${jaWord(pub.ja[0])}</div>
      <div class="wb-locked"><div class="wb-blur" aria-hidden="true"><p>…………</p><p>…………………………</p><p>…………………</p></div>
        <p><b>${tje('这个热词的讲解、直译翻车、小剧场和小测是会员内容', '', 'The notes, the literal-translation trap, the dialogue and the quiz for this one are for members')}</b></p>
        <a class="btn pri" href="#vip">${tje('了解会员', 'メンバーについて', 'About membership')}</a></div>${nav}</section>`);
  }
  const st = bzState(); st[id] = st[id] || 1; save();
  const tag = t => `<span class="tag bz-tag-${t}">${BZ_TAG[t][uiEn() ? 1 : 0]}</span>`;
  const p = h(`<section class="panel wb-item bz-item">${head}
    <div class="wb-card"><h3>🇯🇵 ${tje('日语怎么说', '日本語では', 'In Japanese')}</h3>
      ${it.ja.map(j => `<div class="bz-row"><div class="bz-row-h">${jaWord(j)}${tag(j.tag)}</div><p class="small">${esc(bzL(j))}</p></div>`).join('')}</div>
    <div class="wb-card bz-trap"><h3>⚠️ ${tje('直译翻车', '直訳すると…', 'Lost in translation')}</h3>
      <div class="bz-row-h"><s class="jp bz-w" lang="ja">${it.trap.r && typeof jrWord === 'function' ? jrWord(it.trap.lit, it.trap.r) : esc(it.trap.lit)}</s><span class="bz-x" aria-hidden="true">✗</span></div><p class="small">${esc(bzL(it.trap))}</p></div>
    <div class="wb-card"><h3>💬 ${tje('日本人的感觉', '日本での使われ方', 'How it feels in Japan')}</h3><p class="small">${esc(bzL(it.vibe))}</p></div>
    <div class="wb-card"><h3>🇬🇧 ${tje('英语怎么说', '英語では', 'In English')}</h3>
      ${it.en.map(e => `<div class="bz-row"><div class="bz-row-h"><span class="bz-w bz-enw" lang="en">${esc(e.w)}</span>${typeof sayBtn === 'function' ? sayBtn(e.w, 'en') : ''}</div><p class="small">${esc(bzL(e))}</p></div>`).join('')}</div>
    <div class="wb-card"><h3>🎭 ${tje('小剧场', 'ミニ会話', 'Mini dialogue')}</h3>
      <div class="bz-talk">${it.talk.map(([w, jp, k, zh, en, fu]) => `<div class="bz-line ${bzWho(w)[1]}"><span class="bz-who" lang="ja">${bzWho(w)[0]}</span><div class="bz-bub"><div class="jp furi" lang="ja">${typeof furiHTML === 'function' && fu ? furiHTML(jp, fu) : esc(jp)}</div><div class="small muted">${esc(uiEn() ? en : zh)}</div></div>${speakBtn(k)}</div>`).join('')}</div></div>
    <div class="wb-card"><h3>✏️ ${tje('小测', 'ミニテスト', 'Quick check')}</h3>
      <div class="wb-q" data-q><p>${esc(bzL(it.quiz.q))}</p><div class="wb-opts bz-opts">${it.quiz.opts.map((o, j) => `<button type="button" class="chip-btn" data-o="${j}" lang="${/[ぁ-ゖァ-ヺ]/.test(o) ? 'ja' : ''}">${esc(o)}</button>`).join('')}</div><div class="small" data-fb></div></div></div>
    ${nav}</section>`);
  const box = p.querySelector('[data-q]'), fb = box.querySelector('[data-fb]');
  box.querySelectorAll('[data-o]').forEach(btn => {
    btn.onclick = () => {
      if (box.classList.contains('ans')) return;
      const ok = +btn.dataset.o === it.quiz.a;
      box.classList.add('ans');
      box.querySelectorAll('[data-o]').forEach(x => { x.disabled = true; if (+x.dataset.o === it.quiz.a) x.classList.add('right'); });
      if (!ok) btn.classList.add('wrong');
      fb.textContent = `${ok ? '⭕ ' : '❌ '}${bzL(it.quiz.why)}`;
      if (ok && st[id] !== 2) { st[id] = 2; save(); if (typeof addXP === 'function') addXP(5); }
    };
  });
  return p;
}

/* ---------- 小测：能看的词条里抽 8 题（看过的优先） ---------- */
function bzQuiz(cat, full) {
  const pool = cat.items.map(it => bzGet(cat, full, it.id)).filter(Boolean), st = bzState();
  if (!pool.length) return h(`<section class="panel"><a class="small" href="#bz">← ${tje('热词翻译所', '流行語ラボ', 'Buzzword Lab')}</a><p>🔒 ${tje('热词小测是会员内容。', '', 'The buzzword quiz is for members.')} <a href="#vip">${tje('了解会员 ›', 'メンバーについて ›', 'About membership ›')}</a></p></section>`);
  const seen = pool.filter(it => st[it.id]), base = shuffle((seen.length >= 4 ? seen : pool).slice()).slice(0, 8);
  const qs = base.map(it => {
    // 一半出词条自己的题，一半出「这个热词日语怎么说」
    if (Math.random() < .5) return { id: null, kind: 'grammar', options: it.quiz.opts, answer: it.quiz.a, optLang: 'ja',
      prompt: `<div class="eyebrow" lang="zh">${esc(it.zh)}</div><div class="q-sent">${esc(bzL(it.quiz.q))}</div>`, explain: `<div class="small">${esc(bzL(it.quiz.why))}</div><div class="small muted"><a href="#bz/${it.id}">${esc(it.zh)}</a></div>` };
    const others = shuffle(pool.filter(x => x.id !== it.id)).slice(0, 2).map(x => x.ja[0].w), opts = shuffle([it.ja[0].w, it.trap.lit, ...others]);
    return { id: null, kind: 'grammar', options: opts, answer: opts.indexOf(it.ja[0].w), optLang: 'ja', say: it.ja[0].r,
      prompt: `<div class="eyebrow">${tje('日本人会怎么说？', '日本語では？', 'What would a Japanese speaker say?')}</div><div class="q-big" lang="zh">${esc(it.zh)}</div><div class="small muted">${esc(bzL(it.gist))}</div>`,
      explain: `<div><span lang="ja">${esc(it.ja[0].w)}</span>：${esc(bzL(it.ja[0]))}</div><div class="small muted">✗ <span lang="ja">${esc(it.trap.lit)}</span>：${esc(bzL(it.trap))}</div>` };
  });
  const host = h('<div></div>'), title = tje('热词小测', '流行語ミニテスト', 'Buzzword quiz');
  setTimeout(() => runQuiz(host, qs, { title, noRecord: true, xpEach: 5, onDone: r => { if (!r) { location.hash = '#bz'; return; } quizSummary(host, r, { title, again: () => { main.innerHTML = ''; viewBz('q'); } }); } }), 0);
  return host;
}
