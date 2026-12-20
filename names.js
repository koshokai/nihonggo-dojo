// 一看就懂的日语（見てわかる日本語 / Japanese at a Glance）：天天看到、却叫不出日语名字的东西。
// - 公开目录 lang/ja-names.json：全部词条的词、读音、中英文意思、图标、照片；每类前 6 个免费词条带讲解和例句
//   （其余的讲解、例句是会员内容：私有仓库 → Supabase member_content「ja-names.json」，memberData 取；tools/build_names.py 生成）。
// - 照片：音频仓库 names/img/<id>.webp（Wikimedia Commons，出处和授权在词条的 im 里，页面上标出来）。
// - 页面：#nm 首页、#nm/s/<分类> 一类的全部词、#nm/<id> 一个词、#nm/q 或 #nm/q/<分类> 看图猜词（全部免费）。
// - 学习记录 S.nm = { id: 1 看过 | 2 猜对过 }。
let NM_CAT = null, NM_CAT_P = null;
const nmL = o => o ? (uiEn() ? o.en : o.zh) : '';
const nmT = () => tje('一看就懂的日语', '見てわかる日本語', 'Japanese at a Glance');
function nmCat() {
  if (NM_CAT) return Promise.resolve(NM_CAT);
  if (!NM_CAT_P) NM_CAT_P = (typeof fetchJsonRetry === 'function' ? fetchJsonRetry('lang/ja-names.json') : fetch('lang/ja-names.json').then(r => r.json()))
    .then(d => { if (!d) throw new Error('no catalog'); NM_CAT = d; return d; }).catch(e => { NM_CAT_P = null; throw e; });
  return NM_CAT_P;
}
const nmMember = () => typeof isMember === 'function' && isMember('ja');
const nmFull = () => nmMember() && typeof memberData === 'function' ? memberData('ja', 'ja-names.json').catch(() => null) : Promise.resolve(null);
const nmState = () => (S.nm = S.nm || {});
const nmImg = (it, cls = '') => it.im
  ? `<figure class="nm-fig ${cls}"><img src="${typeof AUD_EN === 'string' ? AUD_EN : ''}${esc(it.im.f)}" alt="${esc(nmL(it))}" loading="lazy" decoding="async"><span class="nm-ic" aria-hidden="true">${it.ic}</span></figure>`
  : `<figure class="nm-fig noimg ${cls}"><span class="nm-ic" aria-hidden="true">${it.ic}</span></figure>`;
document.addEventListener('error', e => { const t = e.target; if (t && t.tagName === 'IMG' && t.parentNode && t.parentNode.classList && t.parentNode.classList.contains('nm-fig')) t.parentNode.classList.add('noimg'); }, true);
// 讲解和例句：免费词条在公开目录里，会员词条在会员完整版里（没有就返回 null）
const nmMore = (it, full) => it.note ? it : (full && full.items.find(x => x.id === it.id)) || null;

function viewNm(arg = '') {
  const [a, b] = String(arg || '').split('/');
  const hold = h('<section class="panel"><div class="skel" role="status"><i></i><i></i><i></i></div></section>'); main.append(hold);
  Promise.all([nmCat(), nmFull()]).then(([cat, full]) => {
    if (!hold.isConnected) return;
    const node = a === 'q' ? nmQuiz(cat, b) : a === 's' ? nmSec(cat, b) : a ? nmItem(cat, full, a) : nmHome(cat);
    if (node) hold.replaceWith(node); else hold.remove();
  }).catch(() => { if (hold.isConnected) hold.innerHTML = `<p class="muted">${tje('暂时打不开，请检查网络后再试。', '読み込めませんでした。', 'Could not load. Please check your connection and try again.')}</p>`; });
}

/* ---------- 首页：分类 ---------- */
function nmHome(cat) {
  const items = cat.items, st = nmState(), done = items.filter(it => st[it.id]).length;
  const f = document.createDocumentFragment();
  f.append(h(`<section class="panel nm-hero">
    <div class="eyebrow">${tje('专题', '特集', 'Topic')}</div>
    <h2 class="nm-title">${nmT()}<small>${tje('这个日语叫什么？见过却叫不出名字的东西', 'これ、なんて言う？見たことはあるけど名前が出てこないもの', 'What\'s it called? Things you see but cannot name in Japanese')}</small></h2>
    <div class="nm-demo" aria-hidden="true"><span>🦪</span><i>→</i><b lang="ja">焼き牡蠣</b><span>⛩️</span><i>→</i><b lang="ja">鳥居</b><span>⛰️</span><i>→</i><b lang="ja">築山</b></div>
    <p class="small">${tje(`生活、计算机、运动、社交、日本文化和四季 5 大类，${cat.secs.length} 个分类，一共 ${items.length} 个词，都有录音，大多配了照片；标着 VIP 的分类全部是会员内容，其他分类的讲解和例句前 6 个免费。`,
      '', `${items.length} words in ${cat.secs.length} topics across daily life, computers, sports, social life, and culture and seasons, all with audio and most with a photo. Topics marked VIP are for members; in the others, notes and examples are free for the first 6.`)}</p>
    <div class="row between wb-prog"><span class="small muted">${tje(`已看 ${done} / ${items.length}`, `${done} / ${items.length}`, `${done} / ${items.length} seen`)}</span><div class="bar"><i style="width:${Math.round(done / items.length * 100)}%"></i></div></div>
    <div class="row"><a class="btn pri" href="#nm/q">${tje('看图猜词', '写真でクイズ', 'Picture quiz')}</a></div>
  </section>`));
  // 大分类（生活、计算机、运动、社交、日本文化）：顶上一排按钮跳到那一组，下面一组一组列分类
  const groups = cat.groups || [{ id: '', zh: '', en: '', ic: '' }], mem = nmMember();
  if (groups.length > 1) f.append(h(`<section class="panel"><div class="nm-groups">${groups.map(g => `<button type="button" class="chip" data-g="${g.id}">${g.ic} ${esc(nmL(g))}</button>`).join('')}</div></section>`));
  for (const g of groups) {
    const secs = cat.secs.filter(s => !g.id || s.g === g.id);
    if (!secs.length) continue;
    f.append(h(`<section class="panel" id="nm-g-${g.id}">${g.id ? `<h3 class="nm-group-h">${g.ic} ${esc(nmL(g))} <small>${secs.length}</small></h3>` : ''}<div class="nm-secs">${secs.map(s => {
      const its = items.filter(it => it.sec === s.id), n = its.filter(it => st[it.id]).length, cover = its.find(it => it.im) || its[0];
      if (!cover) return '';
      const vip = !its.some(it => it.free) && typeof vipTag === 'function' ? ' ' + vipTag('inl') : '';   // 整类都是会员内容
      return `<a class="nm-sec" href="#nm/s/${s.id}">${nmImg(cover, 'sm')}<span class="nm-sec-t"><b>${s.ic} ${esc(nmL(s))}${vip}</b><span class="small muted">${esc(uiEn() ? s.sub_en : s.sub_zh)}</span><span class="small muted">${n} / ${its.length}</span></span></a>`;
    }).join('')}</div></section>`));
  }
  f.querySelectorAll('[data-g]').forEach(b => b.addEventListener('click', () => { const el = document.getElementById('nm-g-' + b.dataset.g); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
  return f;
}

/* ---------- 一类的全部词 ---------- */
function nmSec(cat, sid) {
  const s = cat.secs.find(x => x.id === sid);
  if (!s) { location.replace('#nm'); return null; }
  const st = nmState(), its = cat.items.filter(it => it.sec === sid), mem = nmMember();
  return h(`<section class="panel">
    <a class="small" href="#nm">← ${nmT()}</a>
    <h2 class="nm-sec-h">${s.ic} ${esc(nmL(s))} <small lang="ja">${esc(s.ja)}</small></h2>
    <p class="small muted">${esc(uiEn() ? s.sub_en : s.sub_zh)}</p>
    <div class="nm-grid">${its.map(it => `<a class="nm-card ${st[it.id] ? 'done' : ''}" href="#nm/${it.id}">${nmImg(it, 'sm')}
      <b class="jp" lang="ja">${esc(it.w)}</b><span class="small muted">${esc(nmL(it))}</span>
      <span class="nm-mark">${st[it.id] === 2 ? '✓' : st[it.id] ? '•' : it.note && !mem ? `<span class="tag">${tje('免费', '無料', 'Free')}</span>` : ''}</span></a>`).join('')}</div>
    <div class="row"><a class="btn pri" href="#nm/q/${sid}">${tje('这一类看图猜词', 'このテーマでクイズ', 'Quiz on this group')}</a></div>
  </section>`);
}

/* ---------- 一个词 ---------- */
function nmItem(cat, full, id) {
  const it = cat.items.find(x => x.id === id);
  if (!it) { location.replace('#nm'); return null; }
  const s = cat.secs.find(x => x.id === it.sec), its = cat.items.filter(x => x.sec === it.sec), i = its.indexOf(it), prev = its[i - 1], next = its[i + 1];
  const st = nmState(); st[id] = st[id] || 1; save();
  const more = nmMore(it, full);
  const nav = `<div class="row between wb-nav">${prev ? `<a class="btn ghost" href="#nm/${prev.id}">← ${esc(prev.w)}</a>` : '<span></span>'}${next ? `<a class="btn ghost" href="#nm/${next.id}">${esc(next.w)} →</a>` : `<a class="btn ghost" href="#nm/q/${it.sec}">${tje('小测', 'クイズ', 'Quiz')} →</a>`}</div>`;
  const cred = it.im ? `<p class="nm-cred small muted">📷 ${esc(it.im.by)} · ${esc(it.im.lic)} · <a href="${esc(it.im.url)}" target="_blank" rel="noopener">Wikimedia Commons</a></p>` : '';
  const body = more ? `<div class="wb-card"><h3>💡 ${tje('小知识', 'ひとこと', 'Good to know')}</h3><p>${esc(nmL(more.note))}</p></div>
    <div class="wb-card"><h3>💬 ${tje('例句', '例文', 'Example')}</h3>
      <div class="nm-ex"><div class="jp furi" lang="ja">${typeof furiHTML === 'function' && more.ex[4] ? furiHTML(more.ex[0], more.ex[4]) : esc(more.ex[0])}</div>${speakBtn(more.ex[1])}</div>
      <p class="small muted">${esc(uiEn() ? more.ex[3] : more.ex[2])}</p></div>`
    : `<div class="wb-locked"><div class="wb-blur" aria-hidden="true"><p>…………</p><p>…………………………</p></div>
      <p><b>${tje('这个词的小知识和例句是会员内容', '', 'The note and example sentence for this word are for members')}</b></p>
      <a class="btn pri" href="#vip">${tje('了解会员', 'メンバーについて', 'About membership')}</a></div>`;
  return h(`<section class="panel wb-item nm-item">
    <a class="small" href="#nm/s/${it.sec}">← ${s.ic} ${esc(nmL(s))}</a>
    ${nmImg(it, 'big')}${cred}
    <div class="nm-head"><h2 class="jp furi nm-w" lang="ja">${typeof jrWord === 'function' ? jrWord(it.w, it.r) : esc(it.w)}</h2>${speakBtn(it.r)}</div>
    <p class="small muted nm-r" lang="ja">${esc(it.r)}</p>
    <p class="wb-mean">${uiEn() ? esc(it.en) : `${esc(it.zh)}<span class="small muted"> · ${esc(it.en)}</span>`}</p>
    ${body}${nav}</section>`);
}

/* ---------- 看图猜词：照片（没有照片就用图标和中文）→ 选日语 ---------- */
function nmQuiz(cat, sid) {
  const st = nmState(), s = cat.secs.find(x => x.id === sid);
  const pool = cat.items.filter(it => !s || it.sec === s.id);
  const base = shuffle(pool.slice()).slice(0, 10);
  const qs = base.map(it => {
    const same = pool.filter(x => x.id !== it.id && x.sec === it.sec), others = shuffle(same.length >= 3 ? same : pool.filter(x => x.id !== it.id)).slice(0, 3);
    const opts = shuffle([it, ...others]).map(x => x.w);
    return { id: null, kind: 'grammar', options: opts, answer: opts.indexOf(it.w), optLang: 'ja', say: it.r,
      prompt: `<div class="eyebrow">${tje('这个日语叫什么？', 'これ、なんて言う？', 'What is this called?')}</div>${nmImg(it, 'q')}<div class="small muted">${esc(nmL(it))}</div>`,
      explain: `<div><span lang="ja">${esc(it.w)}</span>（<span lang="ja">${esc(it.r)}</span>）：${esc(nmL(it))}</div><div class="small muted"><a href="#nm/${it.id}">${tje('看这个词', 'くわしく', 'See this word')} ›</a></div>`,
      nm: it.id };
  });
  const host = h('<div></div>'), title = s ? nmL(s) : tje('看图猜词', '写真でクイズ', 'Picture quiz');
  setTimeout(() => runQuiz(host, qs, { title, noRecord: true, xpEach: 5, onDone: r => {
    if (!r) { location.hash = s ? `#nm/s/${s.id}` : '#nm'; return; }
    r.res.forEach(x => { if (x.ok && x.q.nm) st[x.q.nm] = 2; });
    save();
    quizSummary(host, r, { title, again: () => { main.innerHTML = ''; viewNm(s ? `q/${s.id}` : 'q'); } });
  } }), 0);
  return host;
}
