// 英语方向和日语对应的两个专题（数据都由日语那边的编译脚本一起生成）：
// 1) English at a Glance（#en/nm）：厨房、便利店、车站里的东西英语叫什么。lang/en-names.json（tools/build_names.py）；
//    厨房、便利店、车站：词、照片、看图猜词免费，例句每类前 6 个免费；分类带 mem 的（超市、医院、电脑、健身房……）整类是会员内容：
//    不是会员只看得到有哪些词，例句、录音、看图猜词是会员的（member_content「en-names.json」）。记录 S.enNm = { id: 1 看过 | 2 猜对 }。
// 2) Word building（#en/wb）：前缀、后缀、词根。lang/en-wordbuild.json（tools/en/build_wordbuild.py）；
//    每部分前 2 条免费，其余的讲解、常用词、例句、练习是会员内容（member_content「en-wordbuild.json」）。记录 S.enWb = { id: 1 看过 | 2 练习全对 }。
const exN = (zh, ja) => (typeof enNat === 'function' ? enNat(zh, ja) : zh);
const exMem = () => typeof isMember === 'function' && isMember('en');
const exSay = t => (typeof sayBtn === 'function' ? sayBtn(t, 'en-US') : '');
const exSkel = () => h('<section class="panel"><div class="skel" role="status"><i></i><i></i><i></i></div></section>');
const exFail = hold => { if (hold.isConnected) hold.innerHTML = `<p class="muted">${exN('暂时打不开，请检查网络后再试。', '読み込めませんでした。')}</p>`; };
const EX_CAT = {};
const exCat = name => EX_CAT[name] || (EX_CAT[name] = (typeof fetchJsonRetry === 'function' ? fetchJsonRetry(`lang/${name}.json`) : fetch(`lang/${name}.json`).then(r => r.json()))
  .then(d => { if (!d) throw new Error('no catalog'); return d; }).catch(e => { delete EX_CAT[name]; throw e; }));
const exFull = name => exMem() && typeof memberData === 'function' ? memberData('en', `${name}.json`).catch(() => null) : Promise.resolve(null);
const exLock = text => `<div class="wb-locked"><div class="wb-blur" aria-hidden="true"><p>…………</p><p>…………………………</p></div><p><b>${text}</b></p><a class="btn pri" href="#vip">${exN('了解会员', 'メンバーについて')}</a></div>`;
// 点选项马上判对错的小题（box 里有 [data-o] 按钮和 [data-fb]）；全部答对后调用 allOk
function exBindQuiz(p, quiz, why, allOk) {
  const got = new Set();
  p.querySelectorAll('.wb-q').forEach(box => {
    const q = quiz[+box.dataset.q], fb = box.querySelector('[data-fb]');
    box.querySelectorAll('[data-o]').forEach(btn => {
      btn.onclick = () => {
        if (box.classList.contains('ans')) return;
        const ok = +btn.dataset.o === q.a;
        box.classList.add('ans');
        box.querySelectorAll('[data-o]').forEach(x => { x.disabled = true; if (+x.dataset.o === q.a) x.classList.add('right'); });
        if (!ok) btn.classList.add('wrong'); else got.add(box.dataset.q);
        fb.textContent = `${ok ? '⭕ ' : '❌ '}${why(q)}`;
        if (got.size === quiz.length) allOk();
      };
    });
  });
}

/* ====================== English at a Glance ====================== */
const enmState = () => (S.enNm = S.enNm || {});
const enmImg = (it, cls = '') => it.im
  ? `<figure class="nm-fig ${cls}"><img src="${typeof AUD_EN === 'string' ? AUD_EN : ''}${esc(it.im.f)}" alt="" loading="lazy" decoding="async"><span class="nm-ic" aria-hidden="true">${it.ic}</span></figure>`
  : `<figure class="nm-fig noimg ${cls}"><span class="nm-ic" aria-hidden="true">${it.ic}</span></figure>`;
const enmGloss = it => exN(it.zh, it.ja);
function enNmPage(parts) {
  const [a, b] = parts || [];
  const hold = exSkel(); main.append(hold);
  Promise.all([exCat('en-names'), exFull('en-names')]).then(([cat, full]) => {
    if (!hold.isConnected) return;
    const node = a === 'q' ? enmQuiz(cat, b) : a === 's' ? enmSec(cat, b) : a ? enmItem(cat, full, a) : enmHome(cat);
    if (node) hold.replaceWith(node); else hold.remove();
  }).catch(() => exFail(hold));
}
function enmHome(cat) {
  const items = cat.items, st = enmState(), done = items.filter(it => st[it.id]).length;
  const f = document.createDocumentFragment();
  f.append(h(`<section class="panel nm-hero">
    <div class="eyebrow">Topic</div>
    <h2 class="nm-title">English at a Glance<small>${exN('这个英语叫什么？天天看到却叫不出名字的东西', 'これ、英語でなんて言う？毎日見るのに名前が出てこないもの')}</small></h2>
    <div class="nm-demo" aria-hidden="true"><span>🥄</span><i>→</i><b lang="en">ladle</b><span>🎫</span><i>→</i><b lang="en">ticket gate</b></div>
    ${done ? '' : `<p class="small">${exN(`生活、计算机、运动、社交 ${cat.secs.length} 个分类，一共 ${items.length} 个词，很多配了照片，可以看图猜词。标着 VIP 的分类是会员内容，其他分类的例句前 6 个免费。`,
      `暮らし・パソコン・スポーツ・人づきあいの ${cat.secs.length} テーマ、${items.length} 語。写真クイズもできます。VIP のテーマはメンバー向け、ほかのテーマは最初の 6 語の例文が無料です。`)}</p>`}
    <div class="row between wb-prog"><span class="small muted">${done} / ${items.length}</span><div class="bar"><i style="width:${Math.round(done / items.length * 100)}%"></i></div></div>
    <div class="row"><a class="btn pri" href="#en/nm/q">Picture quiz</a></div>
  </section>`));
  const tabs = (cat.groups || [{ id: '' }]).map(g => {
    const secs = cat.secs.filter(s => !g.id || s.g === g.id);
    const el = h(`<section class="panel">${g.id ? `<h3 class="nm-group-h">${g.ic} ${esc(g.en)} <small>${esc(exN(g.zh, g.ja))}</small></h3>` : ''}<div class="nm-secs">${secs.map(s => {
      const its = items.filter(it => it.sec === s.id), n = its.filter(it => st[it.id]).length, cover = its.find(it => it.im) || its[0];
      return `<a class="nm-sec" href="#en/nm/s/${s.id}">${enmImg(cover, 'sm')}<span class="nm-sec-t"><b>${s.ic} ${esc(s.en)}${s.mem && typeof vipTag === 'function' ? ' ' + vipTag('inl') : ''}</b><span class="small muted">${esc(exN(s.zh, s.ja))}</span><span class="small muted">${n} / ${its.length}</span></span></a>`;
    }).join('')}</div></section>`);
    return { id: g.id, label: `${g.ic} ${g.en}`, el };
  });
  if (tabs.length > 1 && typeof groupTabs === 'function') f.append(groupTabs(tabs, 'ennm', tabs[0].id));
  tabs.forEach(t => f.append(t.el));
  return f;
}
function enmSec(cat, sid) {
  const s = cat.secs.find(x => x.id === sid);
  if (!s) { location.replace('#en/nm'); return null; }
  const st = enmState(), its = cat.items.filter(it => it.sec === sid), mem = exMem();
  return h(`<section class="panel">
    <a class="small" href="#en/nm">← English at a Glance</a>
    <h2 class="nm-sec-h">${s.ic} ${esc(s.en)} <small>${esc(exN(s.zh, s.ja))}</small></h2>
    <div class="nm-grid">${its.map(it => `<a class="nm-card ${st[it.id] ? 'done' : ''}" href="#en/nm/${it.id}">${enmImg(it, 'sm')}
      <b lang="en">${esc(it.w)}</b><span class="small muted">${esc(enmGloss(it))}</span>
      <span class="nm-mark">${st[it.id] === 2 ? '✓' : st[it.id] ? '•' : it.ex && !mem ? '<span class="tag">Free</span>' : ''}</span></a>`).join('')}</div>
    ${s.mem && !mem ? exLock(exN('这一类的例句、录音和看图猜词是会员内容', 'このテーマの例文・音声・写真クイズはメンバー向けです')) : `<div class="row"><a class="btn pri" href="#en/nm/q/${sid}">Quiz on this group</a></div>`}
  </section>`);
}
function enmItem(cat, full, id) {
  const it = cat.items.find(x => x.id === id);
  if (!it) { location.replace('#en/nm'); return null; }
  const s = cat.secs.find(x => x.id === it.sec), its = cat.items.filter(x => x.sec === it.sec), i = its.indexOf(it), prev = its[i - 1], next = its[i + 1];
  const st = enmState(); st[id] = st[id] || 1; save();
  const ex = it.ex || ((full && full.items.find(x => x.id === id)) || {}).ex;
  const nav = `<div class="row between wb-nav">${prev ? `<a class="btn ghost" href="#en/nm/${prev.id}">← ${esc(prev.w)}</a>` : '<span></span>'}${next ? `<a class="btn ghost" href="#en/nm/${next.id}">${esc(next.w)} →</a>` : `<a class="btn ghost" href="#en/nm/q/${it.sec}">Quiz →</a>`}</div>`;
  const cred = it.im ? `<p class="nm-cred small muted">📷 ${esc(it.im.by)} · ${esc(it.im.lic)} · <a href="${esc(it.im.url)}" target="_blank" rel="noopener">Wikimedia Commons</a></p>` : '';
  const body = ex ? `<div class="wb-card"><h3>Example</h3><div class="nm-ex"><div lang="en">${typeof enTap === 'function' ? enTap(ex[0]) : esc(ex[0])}</div>${exSay(ex[0])}</div><p class="small muted">${esc(exN(ex[1], ex[2]))}</p></div>`
    : exLock(exN('这个词的例句和例句录音是会员内容', 'この語の例文と音声はメンバー向けです'));
  return h(`<section class="panel wb-item nm-item">
    <a class="small" href="#en/nm/s/${it.sec}">← ${s.ic} ${esc(s.en)}</a>
    ${enmImg(it, 'big')}${cred}
    <div class="nm-head"><h2 class="nm-w" lang="en">${esc(it.w)}</h2>${s.mem && !exMem() ? '' : exSay(it.w)}</div>
    ${it.alt.length ? `<p class="small muted" lang="en">also: ${esc(it.alt.join(', '))}</p>` : ''}
    <p class="wb-mean">${esc(enmGloss(it))}</p>
    ${body}${nav}</section>`);
}
function enmQuiz(cat, sid) {
  const st = enmState(), s = cat.secs.find(x => x.id === sid);
  if (s && s.mem && !exMem()) { location.replace(`#en/nm/s/${s.id}`); return null; }
  const locked = new Set(exMem() ? [] : cat.secs.filter(x => x.mem).map(x => x.id));
  const pool = cat.items.filter(it => s ? it.sec === s.id : !locked.has(it.sec));
  const qs = shuffle(pool.slice()).slice(0, 10).map(it => {
    const same = pool.filter(x => x.id !== it.id && x.sec === it.sec && x.w !== it.w), opts = shuffle([it, ...shuffle(same).slice(0, 3)]).map(x => x.w);
    return { id: null, kind: 'grammar', options: opts, answer: opts.indexOf(it.w), optLang: 'en', say: it.w, sayLang: 'en-US', nm: it.id,
      prompt: `<div class="eyebrow">${exN('这个英语叫什么？', 'これ、英語でなんて言う？')}</div>${enmImg(it, 'q')}<div class="small muted">${esc(enmGloss(it))}</div>`,
      explain: `<div><span lang="en">${esc(it.w)}</span>：${esc(enmGloss(it))}</div><div class="small muted"><a href="#en/nm/${it.id}">See this word ›</a></div>` };
  });
  const host = h('<div></div>'), title = s ? s.en : 'Picture quiz';
  setTimeout(() => runQuiz(host, qs, { title, noRecord: true, xpEach: 5, act: ['s', 'en'], onDone: r => {
    if (!r) { location.hash = s ? `#en/nm/s/${s.id}` : '#en/nm'; return; }
    r.res.forEach(x => { if (x.ok && x.q.nm) st[x.q.nm] = 2; });
    save();
    quizSummary(host, r, { title, again: () => { main.innerHTML = ''; enNmPage(s ? ['q', s.id] : ['q']); } });
  } }), 0);
  return host;
}

/* ====================== Word building ====================== */
const ewbState = () => (S.enWb = S.enWb || {});
const ewbGet = (cat, full, id) => { const p = cat.items.find(it => it.id === id); return p && p.note ? p : (full && full.items.find(it => it.id === id)) || null; };
const ewbFormula = (parts, aff) => `<div class="wb-formula" lang="en">${parts.map((p, i) => `${i ? '<i>＋</i>' : ''}<span class="${parts.length === 1 || aff.replace(/-/g, '').split(' / ').includes(p) ? 'wb-suf' : ''}">${esc(p)}</span>`).join('')}</div>`;
function enWbPage(parts) {
  const [a, b] = parts || [];
  const hold = exSkel(); main.append(hold);
  Promise.all([exCat('en-wordbuild'), exFull('en-wordbuild')]).then(([cat, full]) => {
    if (!hold.isConnected) return;
    const node = a === 'q' ? ewbQuiz(cat, full, b) : a ? ewbItem(cat, full, a) : ewbHome(cat, full);
    if (node) hold.replaceWith(node); else hold.remove();
  }).catch(() => exFail(hold));
}
function ewbHome(cat, full) {
  const items = cat.items, st = ewbState(), done = items.filter(it => st[it.id]).length, mem = exMem();
  const open = it => !!(it.note || full);
  const next = items.find(it => open(it) && !st[it.id]) || items[0];
  const f = document.createDocumentFragment();
  f.append(h(`<section class="panel wb-hero">
    <div class="eyebrow">Topic</div>
    <h2 class="wb-title">Word building<small>${exN('构词专题：前缀 · 后缀 · 词根', '語の組み立て：接頭辞・接尾辞・語根')}</small></h2>
    <div class="wb-demo" lang="en" aria-hidden="true"><span class="wb-suf">un</span><i>＋</i><span>believe</span><i>＋</i><span class="wb-suf">able</span><i>＝</i><b>unbelievable</b></div>
    <p class="small">${exN('认识一个「零件」，就能看懂几十个新词：un-、re-、-ful、-less、port、spect……每条有讲解、常用词、带录音的例句和小练习。',
      '部品を一つ覚えると、知らない語がたくさん読めるようになります：un-・re-・-ful・-less・port・spect など。それぞれ解説、よく使う語、音声つきの例文、ミニ練習があります。')}</p>
    <div class="wb-stats"><span><b>${items.length}</b>${exN('个构词法', '項目')}</span><span><b>${items.length * 5}</b>${exN('个常用词', '語')}</span><span><b>${items.length * 2}</b>${exN('道练习', '問')}</span></div>
    <div class="row between wb-prog"><span class="small muted">${done} / ${items.length}</span><div class="bar"><i style="width:${Math.round(done / items.length * 100)}%"></i></div></div>
    <div class="row"><a class="btn pri" href="#en/wb/${next.id}">${done ? 'Continue' : 'Start'}</a><a class="btn" href="#en/wb/q">Practice</a></div>
  </section>`));
  for (const s of cat.secs) {
    const its = items.filter(it => it.sec === s.id);
    f.append(h(`<section class="panel wb-sec">
      <div class="bz-sec-head"><b>${esc(s.en)} · ${esc(exN(s.zh, s.ja))}</b><span class="small muted">${esc(exN(s.sub_zh, s.sub_ja))}</span></div>
      <div class="wb-list">${its.map(it => `<a class="wb-row ${st[it.id] ? 'done' : ''}" href="#en/wb/${it.id}"><span class="wb-p" lang="en">${esc(it.p)}</span><span class="wb-m small muted">${esc(exN(it.m.zh, it.m.ja))}</span>
        <span class="wb-row-r"><span class="tag">${it.lv}</span>${st[it.id] === 2 ? '<span class="wb-ok">✓</span>' : st[it.id] ? '<span class="wb-seen" aria-hidden="true">•</span>' : open(it) ? (mem ? '' : '<span class="tag">Free</span>') : '<span class="wb-lock" aria-hidden="true">🔒</span>'}</span></a>`).join('')}</div>
    </section>`));
  }
  if (!mem) f.append(h(`<section class="panel"><p class="small muted">${typeof vipTag === 'function' ? vipTag('inl') : ''} ${exN('每部分前 2 条免费；其余的讲解、常用词、例句和练习是会员内容。', '各パートの最初の 2 項目は無料。残りの解説・単語・例文・練習はメンバー向けです。')} <a href="#vip">${exN('了解会员 ›', 'メンバーについて ›')}</a></p></section>`));
  return f;
}
const ewbBlank = q => esc(q).replace(/_{3,}/, '<mark>＿＿＿</mark>');
function ewbItem(cat, full, id) {
  const pub = cat.items.find(it => it.id === id);
  if (!pub) { location.replace('#en/wb'); return null; }
  const i = cat.items.indexOf(pub), prev = cat.items[i - 1], nextIt = cat.items[i + 1], sec = cat.secs.find(s => s.id === pub.sec), it = ewbGet(cat, full, id);
  const nav = `<div class="row between wb-nav">${prev ? `<a class="btn ghost" href="#en/wb/${prev.id}">← <span lang="en">${esc(prev.p)}</span></a>` : '<span></span>'}${nextIt ? `<a class="btn ghost" href="#en/wb/${nextIt.id}"><span lang="en">${esc(nextIt.p)}</span> →</a>` : `<a class="btn ghost" href="#en/wb/q">Practice →</a>`}</div>`;
  const head = `<a class="small" href="#en/wb">← Word building · ${esc(sec.en)}</a>
    <div class="wb-head"><h2 class="wb-big" lang="en">${esc(pub.p)}</h2><span class="tag">${pub.lv}</span></div>
    <p class="wb-mean">${esc(exN(pub.m.zh, pub.m.ja))}</p>${ewbFormula(pub.parts, pub.p)}`;
  if (!it) return h(`<section class="panel wb-item">${head}
    <div class="wb-card"><h3>${exN('常用词', 'よく使う語')}</h3><p lang="en">${pub.words.map(w => esc(w[0])).join(' · ')} …</p></div>
    ${exLock(exN('这一条的讲解、常用词释义、例句和练习是会员内容', 'この項目の解説・単語の意味・例文・練習はメンバー向けです'))}${nav}</section>`);
  const st = ewbState(); st[id] = st[id] || 1; save();
  const p = h(`<section class="panel wb-item">${head}
    <div class="wb-card"><h3>${exN('讲解', '解説')}</h3><p>${esc(exN(it.note.zh, it.note.ja))}</p></div>
    <div class="wb-card"><h3>${exN('常用词', 'よく使う語')}</h3><div class="wb-words">${it.words.map(([w, zh, ja]) => `<div class="wb-word"><span lang="en"><b>${esc(w)}</b></span>${exSay(w)}<span class="small muted">${esc(exN(zh, ja))}</span></div>`).join('')}</div></div>
    <div class="wb-card"><h3>${exN('例句', '例文')}</h3><div class="ex-box">${it.eg.map(([en, zh, ja]) => `<div class="ex"><div style="flex:1;min-width:0"><div lang="en">${typeof enTap === 'function' ? enTap(en) : esc(en)}</div><div class="small muted">${esc(exN(zh, ja))}</div></div>${exSay(en)}</div>`).join('')}</div></div>
    <div class="wb-card"><h3>${exN('小练习', 'ミニ練習')}</h3>${it.quiz.map((q, n) => `<div class="wb-q" data-q="${n}"><div lang="en">${ewbBlank(q.q)}</div><div class="wb-opts">${q.opts.map((o, j) => `<button type="button" class="chip-btn" data-o="${j}" lang="en">${esc(o)}</button>`).join('')}</div><div class="wb-fb small" data-fb></div></div>`).join('')}</div>
    ${nav}</section>`);
  exBindQuiz(p, it.quiz, q => exN(q.why.zh, q.why.ja), () => { if (st[id] !== 2) { st[id] = 2; save(); if (typeof addXP === 'function') addXP(5); } });
  return p;
}
function ewbQuiz(cat, full) {
  const pool = cat.items.map(it => ewbGet(cat, full, it.id)).filter(Boolean);
  const qs = shuffle(pool.flatMap(it => it.quiz.map(q => ({ it, q })))).slice(0, 10).map(({ it, q }) => ({ id: null, kind: 'grammar', options: q.opts, answer: q.a, optLang: 'en',
    prompt: `<div class="eyebrow" lang="en">${esc(it.p)}</div><div class="q-sent" lang="en">${ewbBlank(q.q)}</div>`,
    explain: `<div class="small">${esc(exN(q.why.zh, q.why.ja))}</div><div class="small muted"><a href="#en/wb/${it.id}">${esc(it.p)} ›</a></div>` }));
  const host = h('<div></div>'), title = 'Word building';
  setTimeout(() => runQuiz(host, qs, { title, noRecord: true, xpEach: 5, act: ['s', 'en'], onDone: r => { if (!r) { location.hash = '#en/wb'; return; } quizSummary(host, r, { title, again: () => { main.innerHTML = ''; enWbPage(['q']); } }); } }), 0);
  return host;
}
