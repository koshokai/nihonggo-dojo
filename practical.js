// 实用日语（#pr）：打电话、看懂信件和表格、面试问答、易混汉字词。全部是会员内容。
// - 公开目录 lang/ja-practical.json：专题、每节的标题和级别；内容在私有仓库 → Supabase member_content「ja-practical.json」（tools/build_practical.py 生成）。
// - 页面：#pr 首页、#pr/t/<专题> 一个专题的目录、#pr/<编号> 一节、#pr/q/<专题> 混合小测。
// - 学习记录 S.pr = { id: 1 看过 | 2 小测全对 }。对话的录音 key 是「v声音:假名」（audio/ja-ex.json）。
let PR_CAT = null, PR_CAT_P = null;
const prT = () => tje('实用日语', '実用日本語', 'Everyday Japanese');
const prL = a => a ? (uiEn() ? a[1] : a[0]) : '';   // [中文, 英语]
const prS = () => (S.pr = S.pr || {});
const prMem = () => typeof isMember === 'function' && isMember('ja');
function prCat() {
  if (PR_CAT) return Promise.resolve(PR_CAT);
  if (!PR_CAT_P) PR_CAT_P = fetchJsonRetry('lang/ja-practical.json').then(d => { if (!d) throw new Error('no catalog'); PR_CAT = d; return d; }).catch(e => { PR_CAT_P = null; throw e; });
  return PR_CAT_P;
}
const prLock = () => `<div class="wb-locked"><div class="wb-blur" aria-hidden="true"><p>…………</p><p>…………………………</p></div>
  <p><b>${tje('实用日语是会员内容', '', 'Everyday Japanese is for members')}</b></p>
  <p class="small muted">${tje('逐句录音和注音的对话、真实的信件样本、讲解和小测', '', 'Dialogues with audio and furigana, sample documents, notes and quizzes')}</p>
  <a class="btn pri" href="#vip">${tje('了解会员', 'メンバーについて', 'About membership')}</a></div>`;
const prJp = (t, f) => `<span class="jp furi" lang="ja">${f && typeof furiHTML === 'function' ? furiHTML(t, f) : esc(t)}</span>`;
const prWs = ws => ws.split('・').map(w => `<span>${esc(w)}</span>`).join('');

function viewPr(arg = '') {
  const [a, b] = String(arg || '').split('/');
  const hold = h('<section class="panel"><div class="skel" role="status"><i></i><i></i><i></i></div></section>'); main.append(hold);
  Promise.all([prCat(), prMem() && typeof memberData === 'function' ? memberData('ja', 'ja-practical.json').catch(() => null) : null]).then(([cat, full]) => {
    if (!hold.isConnected) return;
    const top = cat.tops.find(t => t.id === b), it = cat.items.find(x => x.id === a);
    const node = a === 't' && top ? prTop(cat, top) : a === 'q' && top ? prQuiz(full, top) : it ? prUnit(cat, full, it) : prHome(cat);
    hold.replaceWith(node);
  }).catch(() => { if (hold.isConnected) hold.innerHTML = `<p class="muted">${tje('暂时打不开，请检查网络后再试。', '読み込めませんでした。', 'Could not load. Please check your connection and try again.')}</p>`; });
}

/* ---------- 首页：四个专题 ---------- */
function prHome(cat) {
  const st = prS(), all = cat.items, done = all.filter(x => st[x.id]).length;
  const f = document.createDocumentFragment();
  f.append(h(`<section class="panel nm-hero">
    <div class="eyebrow">${tje('专题', '特集', 'Topic')} ${typeof vipTag === 'function' ? vipTag('inl') : ''}</div>
    <h2 class="nm-title">${prT()}<small>${tje('打电话、看信、面试、选汉字：在日本生活真的会用到的', '電話・手紙・面接・漢字の使い分け', 'Phone calls, letters, interviews and choosing the right kanji')}</small></h2>
    ${done ? `<div class="row between wb-prog"><span class="small muted">${tje(`已看 ${done} / ${all.length}`, `${done} / ${all.length}`, `${done} / ${all.length} seen`)}</span><div class="bar"><i style="width:${Math.round(done / all.length * 100)}%"></i></div></div>` : ''}
    ${prMem() ? '' : prLock()}</section>`));
  f.append(h(`<section class="panel"><div class="fx-secs">${cat.tops.map(t => {
    const its = all.filter(x => x.top === t.id), n = its.filter(x => st[x.id]).length;
    return `<a class="fx-sec" href="#pr/t/${t.id}"><span class="fx-ic" lang="ja">${esc(t.ic)}</span><span class="nm-sec-t"><b>${esc(uiEn() ? t.en : t.zh)}</b><span class="small muted">${esc(uiEn() ? t.sub_en : t.sub_zh)}</span><span class="small muted">${n} / ${its.length}</span></span></a>`;
  }).join('')}</div></section>`));
  return f;
}

/* ---------- 一个专题的目录 ---------- */
function prTop(cat, top) {
  const st = prS(), its = cat.items.filter(x => x.top === top.id), n = its.filter(x => st[x.id]).length;
  const mark = x => st[x.id] === 2 ? '<span class="pr-ok" aria-hidden="true">✓</span>' : '';
  const row = x => x.ws ? `<a class="pr-row" href="#pr/${x.id}"><span class="pr-ws" lang="ja">${prWs(x.ws)}</span><span class="nm-sec-t"><b lang="ja">${esc(x.r)}</b><span class="small muted">${esc(prL(x.t))}</span></span><span class="small muted">${x.lv}${mark(x)}</span></a>`
    : `<a class="pr-row" href="#pr/${x.id}"><span class="pr-ic" aria-hidden="true">${x.ic}</span><span class="nm-sec-t"><b>${esc(prL(x.t))}</b><span class="small muted" lang="ja">${esc(x.t[2])}</span></span><span class="small muted">${x.lv}${mark(x)}</span></a>`;
  const f = document.createDocumentFragment();
  f.append(h(`<section class="panel nm-hero"><a class="small" href="#pr">← ${prT()}</a>
    <h2 class="nm-sec-h">${esc(top.ic)} ${esc(uiEn() ? top.en : top.zh)} <small>${n} / ${its.length}</small></h2>
    <p class="small muted">${esc(uiEn() ? top.sub_en : top.sub_zh)}</p>
    ${prMem() ? `<div class="row"><a class="btn pri" href="#pr/q/${top.id}">${tje('混合小测 10 题', 'ミックステスト 10 問', 'Mixed quiz · 10')}</a></div>` : prLock()}</section>`));
  // 汉字词有 57 组：按级别分开，一次只显示一组
  const groups = top.id === 'kanji' ? [['N5–N4', ['N5', 'N4']], ['N3', ['N3']], ['N2', ['N2']], ['N1', ['N1']]] : [['', null]];
  const tabs = groups.map(([label, lvs]) => ({ id: label, label, el: h(`<section class="panel"><div class="pr-rows">${its.filter(x => !lvs || lvs.includes(x.lv)).map(row).join('')}</div></section>`) }));
  if (tabs.length > 1) f.append(groupTabs(tabs, 'pr-kanji', S.level === 'N5' || S.level === 'N4' ? 'N5–N4' : S.level));
  tabs.forEach(t => f.append(t.el));
  return f;
}

/* ---------- 一节 ---------- */
// 选项打乱：返回 [{ t 文字, ja 是不是日语, ok }]
const prOpts = q => shuffle(q.o.map((o, i) => ({ t: Array.isArray(o) ? (o.length > 1 ? prL(o) : o[0]) : o, ja: !Array.isArray(o) || o.length === 1, ok: i === 0 })));
function prUnit(cat, full, x) {
  const top = cat.tops.find(t => t.id === x.top), its = cat.items.filter(y => y.top === x.top), k = its.indexOf(x), prev = its[k - 1], next = its[k + 1];
  const it = full && full.items.find(y => y.id === x.id), kj = x.top === 'kanji';
  const nav = `<div class="row between wb-nav">${prev ? `<a class="btn ghost" href="#pr/${prev.id}">← ${esc(kj ? prev.ws : prL(prev.t))}</a>` : '<span></span>'}${next ? `<a class="btn ghost" href="#pr/${next.id}">${esc(kj ? next.ws : prL(next.t))} →</a>` : ''}</div>`;
  const head = `<a class="small" href="#pr/t/${x.top}">← ${esc(uiEn() ? top.en : top.zh)}</a>
    ${kj ? `<h2 class="pr-h"><span class="pr-ws big" lang="ja">${prWs(x.ws)}</span><small lang="ja">${esc(x.r)}</small> <span class="tag">${x.lv}</span></h2><p class="muted">${esc(prL(x.t))}</p>`
      : `<h2 class="pr-h">${x.ic} ${esc(prL(x.t))} <span class="tag">${x.lv}</span></h2><p class="muted" lang="ja">${esc(x.t[2])}</p>`}`;
  if (!it) return h(`<section class="panel wb-item">${head}${prLock()}${nav}</section>`);
  const st = prS(); if (!st[x.id]) { st[x.id] = 1; save(); }
  const sent = (ja, kana, furi, zh, en, extra = '') => `<div class="pr-sent"><div>${prJp(ja, furi)}<span class="small muted">${esc(prL([zh, en]))}</span>${extra}</div>${kana ? speakBtn(kana) : ''}</div>`;
  let body = '', qs = [];
  if (kj) {
    qs = it.qs.map(q => ({ fill: q, opts: prOpts(q) }));
    body = `<div class="wb-card"><p>${esc(prL(it.rule))}</p></div>
      ${it.w.map(w => `<div class="wb-card"><h3><span class="pr-w" lang="ja">${esc(w[0])}</span> ${esc(prL([w[1], w[2]]))}</h3>${sent(w[3], w[4], w[5], w[6], w[7])}</div>`).join('')}`;
  } else {
    qs = it.qs.map(q => ({ ...q, opts: prOpts(q) }));
    const who = [...new Set(it.lines.map(l => l[0]))];
    body = `<p>${esc(prL(it.intro))}</p>
      ${it.lines.length ? `<div class="wb-card" data-dlg><div class="row between"><h3>${who.length > 1 ? tje('对话', '会話', 'Dialogue') : tje('范文', '例文', 'Sample')}</h3><span class="row"><button class="btn ghost" type="button" data-play>▶ ${tje('全部播放', '通しで再生', 'Play all')}</button><button class="btn ghost" type="button" data-tr>${tje('隐藏翻译', '訳を隠す', 'Hide translation')}</button></span></div>
        ${it.lines.map(l => `<div class="les-line ${who.indexOf(l[0]) % 2 ? 'r' : ''}"><span class="les-sp" lang="ja">${esc(l[0])}</span><div class="les-bubble">${prJp(l[1], l[3])}<div class="small muted les-tr">${esc(prL([l[4], l[5]]))}</div></div>${speakBtn(`v${l[6]}:${l[2]}`)}</div>`).join('')}</div>` : ''}
      ${it.doc ? `<div class="pr-paper"><div class="pr-paper-h">${prJp(it.doc.t[0], it.doc.t[1])}<span class="small muted">${esc(prL([it.doc.t[2], it.doc.t[3]]))}</span></div>
        ${it.doc.rows.map(r => `<div class="pr-paper-r"><div>${r[0] ? prJp(r[0], r[1]) : ''}</div><div>${prJp(r[2], r[3])}<span class="small muted">${esc(prL([r[4], r[5]]))}</span></div></div>`).join('')}</div>` : ''}
      ${it.ng.map(g => `<div class="wb-card pr-ng"><h3>🙅 ${tje('不要这样说', 'こう言わないで', 'Avoid saying')}</h3><div class="pr-sent"><div>${prJp(g[0], g[1])}<span class="small muted">${esc(prL([g[2], g[3]]))}</span></div></div><p class="small">${esc(prL([g[4], g[5]]))}</p></div>`).join('')}
      <div class="wb-card"><h3>${it.doc ? tje('关键词', 'キーワード', 'Key words') : tje('记住这几句', '覚えたい表現', 'Phrases to remember')}</h3>${it.ph.map(p => sent(p[0], p[1], p[2], p[3], p[4], `<p class="small">${esc(prL([p[5], p[6]]))}</p>`)).join('')}</div>
      <div class="wb-card pr-tip"><h3>💡 ${tje('在日本要知道', '知っておきたいこと', 'Good to know')}</h3>${it.tip.map(t => `<p>${esc(prL(t))}</p>`).join('')}</div>`;
  }
  const p = h(`<section class="panel wb-item pr-item">${head}${body}
    <div class="wb-card"><h3>${tje('小测', '確認テスト', 'Quick check')}</h3>${qs.map((q, i) => `<div class="wb-q" data-q="${i}">${q.fill ? `<div class="jp" lang="ja">${esc(q.fill.s)}</div>` : `<p>${esc(prL(q.q))}</p>`}<div class="wb-opts ${q.fill ? '' : 'bz-opts'}">${q.opts.map((o, j) => `<button type="button" class="chip-btn" data-o="${j}" ${o.ja ? 'lang="ja"' : ''}>${esc(o.t)}</button>`).join('')}</div><div class="small" data-fb></div></div>`).join('')}</div>
    ${nav}</section>`);
  const tr = p.querySelector('[data-tr]');
  if (tr) tr.onclick = () => { const d = p.querySelector('[data-dlg]'), off = d.classList.toggle('no-tr'); tr.textContent = off ? tje('显示翻译', '訳を表示', 'Show translation') : tje('隐藏翻译', '訳を隠す', 'Hide translation'); };
  // 全部播放：一句接一句，再点一下停止
  const play = p.querySelector('[data-play]'); let run = 0;
  if (play) play.onclick = () => {
    const rows = [...p.querySelectorAll('.les-line')], label = `▶ ${tje('全部播放', '通しで再生', 'Play all')}`;
    if (play.dataset.on) { run++; delete play.dataset.on; play.textContent = label; rows.forEach(r => r.classList.remove('on')); return; }
    const my = ++run; let i = 0; play.dataset.on = 1; play.textContent = '■ ' + tje('停止', '停止', 'Stop');
    if (typeof audioPrime === 'function') audioPrime();
    const one = () => {
      if (my !== run || !p.isConnected) return;
      rows.forEach(r => r.classList.remove('on'));
      if (i >= rows.length) { delete play.dataset.on; play.textContent = label; return; }
      const r = rows[i++]; r.classList.add('on'); r.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      speak(r.querySelector('[data-say]').dataset.say, { onend: () => setTimeout(one, 350) });
    };
    one();
  };
  let right = 0;
  p.querySelectorAll('.wb-q').forEach(box => {
    const q = qs[+box.dataset.q];
    box.querySelectorAll('[data-o]').forEach(btn => { btn.onclick = () => {
      if (box.classList.contains('ans')) return;
      const ok = q.opts[+btn.dataset.o].ok;
      box.classList.add('ans'); if (ok) right++;
      box.querySelectorAll('[data-o]').forEach(b => { b.disabled = true; if (q.opts[+b.dataset.o].ok) b.classList.add('right'); });
      if (!ok) btn.classList.add('wrong');
      const fb = box.querySelector('[data-fb]');
      if (q.fill) { box.querySelector('.jp').innerHTML = prJp(q.fill.full, q.fill.f); fb.innerHTML = `${ok ? '⭕' : '❌'} ${esc(prL(q.fill.t))} ${speakBtn(q.fill.k)}`; }
      else fb.textContent = `${ok ? '⭕' : '❌'} ${prL(q.why)}`;
      if (right === qs.length && st[x.id] !== 2) { st[x.id] = 2; save(); if (typeof addXP === 'function') addXP(10); toast(tje('这一节学会了 ✓', 'マスター ✓', 'Got it ✓')); }
    }; });
  });
  return p;
}

/* ---------- 混合小测 ---------- */
function prQuiz(full, top) {
  if (!full) { location.replace(`#pr/t/${top.id}`); return h('<div></div>'); }
  const all = full.items.filter(x => x.top === top.id).flatMap(x => x.qs.map(q => ({ x, q })));
  const qs = shuffle(all).slice(0, 10).map(({ x, q }) => {
    const opts = prOpts(q), a = opts.findIndex(o => o.ok), kj = top.id === 'kanji';
    return { id: null, kind: 'grammar', options: opts.map(o => o.t), answer: a, ...(opts[0].ja ? { optLang: 'ja' } : {}), ...(kj ? { say: q.k } : {}),
      prompt: kj ? `<div class="eyebrow">${tje('选正确的汉字', '正しい漢字はどれ？', 'Which kanji is right?')}</div><div class="q-sent jp" lang="ja">${esc(q.s)}</div><div class="small muted">${esc(prL(q.t))}</div>`
        : `<div class="eyebrow">${esc(prL(x.t))}</div><div class="q-sent">${esc(prL(q.q))}</div>`,
      explain: kj ? `<div>${prJp(q.full, q.f)}</div><div class="small muted">${esc(prL(x.rule))}</div>` : `<div><b ${opts[0].ja ? 'lang="ja"' : ''}>${esc(opts[a].t)}</b></div><div class="small muted">${esc(prL(q.why))} <a href="#pr/${x.id}">${tje('看这一节', 'くわしく', 'See this unit')} ›</a></div>` };
  });
  const host = h('<div></div>'), title = uiEn() ? top.en : top.zh;
  setTimeout(() => runQuiz(host, qs, { title, noRecord: true, xpEach: 5, onDone: r => {
    if (!r) { location.hash = `#pr/t/${top.id}`; return; }
    quizSummary(host, r, { title, again: () => { main.innerHTML = ''; viewPr(`q/${top.id}`); } });
  } }), 0);
  return host;
}
