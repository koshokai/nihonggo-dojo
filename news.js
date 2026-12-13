// 每日时事（今日の日本 / Japan Today）：每天 10 条日本新闻，用简单日语重新写（N4–N3），附中文、英文、关键词、出处。
// - 全部是会员内容（当天和往期都是）：正文、关键词、小题在 Supabase member_content「ja-news-<年-月>.json」（memberData 取）。
// - 公开的只有标题和配图：音频仓库 news/latest.json（当天 10 条的标题 + 往期的日期和头条；每天在线更新，网站和 App 都不用发版；tools/build_news.py 生成）。
//   不是会员的人看到当天的 10 个标题和「开通会员」的提示。
// - 录音：会员存储，索引 audio/ja-news.json（memberAudioKeys 取临时播放地址），speak() 按读音找。
// - 页面：#news 今天的总入口（头条 + 分类卡片）、#news/c/<分类> 今天这个分类的新闻（all = 全部）、
//   #news/<日期> 往期的总入口、#news/<日期>/<分类> 往期的分类、#news/q 今日小测。学习记录 S.news = { 日期: { 读过的 id: 1 } }。
// - 配图：每条的 im = { f: 音频仓库里的 webp, c: 作者 / 授权, u: Commons 页面, r: 宽高比 }；没有图或还没下载好时用分类插图。
let NEWS = null, NEWS_P = null;
const newsL = o => o ? (uiEn() ? o.en : o.zh) : '';
// 分类按这个顺序排（经济、文化、体育在前）；[中文, 日语, 英语, 图标字, 颜色]
const NEWS_CAT = { econ: ['经济', '経済', 'Economy', '経', '#d99a1e'], culture: ['文化', '文化', 'Culture', '文', '#c8457a'], sports: ['运动', 'スポーツ', 'Sports', '運', '#e2622d'],
  sci: ['科学', '科学', 'Science', '科', '#3f6fd8'], tech: ['科技', 'テクノロジー', 'Tech', '技', '#56607a'], life: ['生活', '暮らし', 'Life', '暮', '#2e9a58'],
  travel: ['旅游', '旅行', 'Travel', '旅', '#7a55d6'], weather: ['天气', '天気', 'Weather', '天', '#2b93b3'] };
const newsCat = c => (NEWS_CAT[c] ? tje(...NEWS_CAT[c].slice(0, 3)) : c);
// 配图（没有图、或者图还没下载好时显示分类插图）
// 分类插图：很淡的分类色底 + 点阵 + 白色圆角方块里的线条图标，右下角一个很淡的大字
const NEWS_ICON = {
  econ: 'M3 17l6-6 4 4 8-8M15 7h6v6',
  culture: 'M3 5.5q9 2.2 18 0M5 9.5h14M7 6.6V20M17 6.6V20M12 6.9v2.6',
  sports: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8M10 17h4',
  sci: 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3M7.4 15h9.2',
  tech: 'M8 6h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM10 10h4v4h-4zM9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4',
  life: 'M3 11l9-7 9 7M5 9.5V20h14V9.5M10 20v-5h4v5',
  travel: 'M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11zM12 8a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',
  weather: 'M7.5 19h9a3.5 3.5 0 0 0 0-7h-.3A5 5 0 0 0 6.6 13.4 2.8 2.8 0 0 0 7.5 19zM6 4v1.5M2 9h1.5M3.2 5.2l1 1M10 5.2l-.6.6M5.5 11.6a3 3 0 0 1 4-4.2',
};
const newsArt = c => { const x = NEWS_CAT[c] || ['', '', '', '報', '#888']; const d = NEWS_ICON[c] || 'M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM8 9h8M8 13h8M8 17h5';
  return `<div class="nw-art" style="--c:${x[4]}" aria-hidden="true"><span lang="ja">${x[3]}</span><i><svg viewBox="0 0 24 24"><path d="${d}"/></svg></i></div>`; };
const newsImg = (it, cls = '') => it.im ? `<figure class="nw-fig ${cls}"><img src="${AUD_EN}${esc(it.im.f)}" alt="" loading="lazy" decoding="async">${newsArt(it.cat)}</figure>`
  : `<figure class="nw-fig noimg ${cls}">${newsArt(it.cat)}</figure>`;
// 图片读不到（还没下载好、离线）就露出下面的分类插图（CSP 不允许写在标签里的 onerror）
document.addEventListener('error', e => { const t = e.target; if (t && t.tagName === 'IMG' && t.parentNode && t.parentNode.classList.contains('nw-fig')) t.parentNode.classList.add('noimg'); }, true);
const newsCredit = it => it.im ? `<p class="nw-credit small muted">${tje('图片', '写真', 'Photo')}：<a href="${esc(it.im.u)}" target="_blank" rel="noopener">${esc(it.im.c)}</a> · Wikimedia Commons</p>` : '';
function newsLatest() {
  if (NEWS) return Promise.resolve(NEWS);
  // 每天一换：URL 带上今天的日期，免得拿到浏览器缓存里的昨天那份
  const u = `${AUD_EN}news/latest.json?d=${new Date().toISOString().slice(0, 10)}`;
  if (!NEWS_P) NEWS_P = fetch(u, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(d => { NEWS = d; return d; })
    .catch(e => { NEWS_P = null; throw e; });
  return NEWS_P;
}
const newsMember = () => typeof isMember === 'function' && isMember('ja');
const newsState = () => (S.news = S.news || {});
const newsMD = d => { const [, m, dd] = d.split('-'); return tje(`${+m}月${+dd}日`, `${+m}月${+dd}日`, new Date(d + 'T00:00:00').toLocaleDateString('en', { month: 'short', day: 'numeric' })); };

function viewNews(arg = '') {
  const parts = String(arg || '').split('/'), a = parts[0];
  const hold = h('<section class="panel"><div class="skel" role="status"><i></i><i></i><i></i></div></section>'); main.append(hold);
  const fail = () => { if (hold.isConnected) hold.innerHTML = `<p class="muted">${tje('暂时打不开，请检查网络后再试。', '読み込めませんでした。', 'Could not load. Please check your connection and try again.')}</p>`; };
  const show = (d, date, items, past, cat) => hold.replaceWith(cat ? newsPage(d, date, items, past, cat) : newsHub(d, date, items, past));
  newsLatest().then(d => {
    if (!hold.isConnected) return;
    const today = a === 'q' || a === 'c' || !a || a === d.date, date = today ? d.date : a;
    // 不是会员：当天只看标题，往期只看到锁
    if (!newsMember()) return hold.replaceWith(today ? newsTeaser(d) : newsLocked(d, a));
    return memberData('ja', `ja-news-${date.slice(0, 7)}.json`).then(m => {
      if (!hold.isConnected) return;
      const items = m && m.days && m.days[date];
      if (!items) { if (today) return hold.replaceWith(newsTeaser(d, true)); location.replace('#news'); return; }   // 当天的正文还没导入好：先看标题
      // 录音在会员存储里：先取好这一天的临时播放地址（取到之前点朗读会晚一点出声）
      if (typeof memberAudioKeys === 'function') memberAudioKeys('ja', 'ja-news', items.flatMap(it => [it.t.k, ...it.s.map(x => x[1]), ...it.kw.map(w => w.r)])).catch(() => {});
      if (a === 'q') return hold.replaceWith(newsQuiz({ items }));
      show(d, date, items, !today, a === 'c' ? parts[1] || 'all' : today ? '' : parts[1]);
    }).catch(fail);
  }).catch(fail);
}

const newsBack = () => `<a class="small" href="#news">← ${tje('每日时事', '今日の日本', 'Japan Today')}</a>`;
function newsLocked(d, date) {
  return h(`<section class="panel">${newsBack()}<h2>${newsMD(date)}</h2>
    <div class="wb-locked"><div class="wb-blur" aria-hidden="true"><p>…………</p><p>…………………………</p><p>…………………</p></div>
      <p><b>${tje('每日时事是会员内容：正文、逐句翻译、录音、关键词和小题。', '', 'Japan Today is for members: full text, translations, audio, key words and quizzes.')}</b></p>
      <a class="btn pri" href="#vip">${tje('了解会员', 'メンバーについて', 'About membership')}</a></div></section>`);
}
// 不是会员（或者当天的正文还没准备好 wait=true）：当天 10 条的标题和配图，下面是开通会员的提示
function newsTeaser(d, wait) {
  const lock = wait ? `<p class="small muted">${tje('今天的正文正在更新，过一会儿再来看。', '今日の本文は準備中です。', 'Today\'s full stories are being prepared. Please check back soon.')}</p>`
    : `<div class="wb-locked"><p><b>${typeof vipTag === 'function' ? vipTag('inl') : ''} ${tje('每日时事是会员内容', '「今日の日本」はメンバー向けです', 'Japan Today is for members')}</b></p>
      <p class="small">${tje('开通后每天 10 条都能读：简单日语的正文、注音、逐句翻译、录音、关键词和小题，往期也能看。', '', 'Members read all 10 stories every day: easy Japanese text with readings, translations, audio, key words and a quiz, plus all past issues.')}</p>
      <a class="btn pri" href="#vip">${tje('了解会员', 'メンバーについて', 'About membership')}</a></div>`;
  return h(`<div class="nw-hub">
    <section class="panel bz-hero nw-hero"><div class="eyebrow">${tje('每日更新', '毎日更新', 'Updated daily')}</div>
      <h2 class="bz-title">${tje('每日时事', '今日の日本', 'Japan Today')}<small>${newsMD(d.date)} · ${tje('用简单的日语读懂日本的新闻', 'やさしい日本語で読むニュース', 'Japanese news in easy Japanese')}</small></h2>
      ${lock}</section>
    <section class="panel"><h3>${tje('今天的 10 条', '今日のニュース', 'Today\'s stories')}</h3>
      <div class="nw-past-list">${d.items.map(it => `<div class="nw-past-it">${newsImg(it)}<div><span class="tag nw-tag-${it.cat}">${newsCat(it.cat)}</span><b class="jp" lang="ja">${esc(it.t.ja)}</b><span class="small muted">${esc(newsL(it.t))}</span></div></div>`).join('')}</div>
      ${wait ? '' : `<p class="small muted">${typeof vipTag === 'function' ? vipTag('inl') : ''} ${tje('会员可以点开每一条，看正文、听录音、做小题。', '', 'Members can open each story to read, listen and take the quiz.')} <a href="#vip">${tje('了解会员', 'メンバーについて', 'About membership')} ›</a></p>`}</section>
    <section class="panel"><p class="small muted">${tje('配图来自 Wikimedia Commons（自由授权），不是新闻现场的照片。', '写真は Wikimedia Commons（自由なライセンス）のもので、ニュースの現場の写真ではありません。', 'Photos are from Wikimedia Commons (free licenses) and do not show the actual events.')}</p></section>
  </div>`);
}

/* ---------- 总入口：头条 + 分类卡片 ---------- */
const newsBase = (date, past) => past ? `#news/${date}` : '#news';
const newsCatHref = (date, past, c) => past ? `#news/${date}/${c}` : `#news/c/${c}`;
const newsProg = (date, items) => { const r = newsState()[date] || {}; return items.filter(it => r[it.id]).length; };
function newsHub(d, date, items, past) {
  const n = newsProg(date, items), read = newsState()[date] || {};
  const cats = Object.keys(NEWS_CAT).filter(c => items.some(it => it.cat === c));
  const top = items[0];
  const f = h(`<div class="nw-hub">
    <section class="panel bz-hero nw-hero">
      ${past ? newsBack() : `<div class="eyebrow">${tje('每日更新', '毎日更新', 'Updated daily')}</div>`}
      <h2 class="bz-title">${past ? newsMD(date) : tje('每日时事', '今日の日本', 'Japan Today')}<small>${past ? tje('往期新闻', 'バックナンバー', 'Past issue') : `${newsMD(date)} · ${tje('用简单的日语读懂日本的新闻', 'やさしい日本語で読むニュース', 'Japanese news in easy Japanese')}`}</small></h2>
      <div class="row between wb-prog"><span class="small muted">${tje(`已读 ${n} / ${items.length}`, `${n} / ${items.length}`, `${n} / ${items.length} read`)}</span><div class="bar"><i style="width:${Math.round(n / items.length * 100)}%"></i></div></div>
      ${past ? '' : `<div class="row"><a class="btn pri" href="#news/q">${tje('今日小测', '今日のテスト', 'Today\'s quiz')}</a>${d.days && d.days.length ? `<a class="btn ghost" href="#news" data-past>${tje('往期', 'バックナンバー', 'Past issues')}</a>` : ''}</div>`}
    </section>
    <a class="panel nw-top" href="${newsCatHref(date, past, top.cat)}/1">${newsImg(top, 'nw-top-fig')}
      <div class="nw-top-txt"><span class="tag nw-tag-${top.cat}">${newsCat(top.cat)}</span> <span class="eyebrow">${tje('头条', 'トップ', 'Top story')}</span>
        <div class="nw-t jp" lang="ja">${esc(top.t.ja)}</div><div class="small muted">${esc(newsL(top.t))}</div></div></a>
    <section class="panel"><div class="row between"><h3>${tje('按分类看', 'ジャンル別に読む', 'Browse by topic')}</h3><a class="small" href="${newsCatHref(date, past, 'all')}">${tje(`全部 ${items.length} 条 ›`, `すべて ${items.length} 本 ›`, `All ${items.length} ›`)}</a></div>
      <div class="nw-grid">${cats.map(c => {
        const xs = items.filter(it => it.cat === c), pic = xs.find(it => it.im) || xs[0], r = xs.filter(it => read[it.id]).length;
        return `<a class="nw-tile" href="${newsCatHref(date, past, c)}" style="--c:${NEWS_CAT[c][4]}">${newsImg(pic)}<div class="nw-tile-txt"><b>${newsCat(c)}</b><span>${tje(`${xs.length} 条`, `${xs.length} 本`, `${xs.length} ${xs.length > 1 ? 'stories' : 'story'}`)}${r ? ` · ${r === xs.length ? '✓' : `${r}/${xs.length}`}` : ''}</span></div></a>`;
      }).join('')}</div></section>
  </div>`);
  // 往期：每天一张卡片（头条的图和标题），点进去看那天的 10 条（会员）；更早的只列日期
  if (!past && d.days && d.days.length) {
    const P = d.past || [], mem = newsMember(), more = d.days.filter(x => !P.some(p => p.date === x));
    f.append(h(`<section class="panel nw-past" id="nw-past"><div class="row between"><h3>${tje('往期', 'バックナンバー', 'Past issues')}</h3>${mem ? '' : `<a class="small" href="#vip">${typeof vipTag === 'function' ? vipTag('inl') : ''} ${tje('会员可看', 'メンバー限定', 'Members')}</a>`}</div>
      ${P.length ? `<div class="nw-past-list">${P.map(p => `<a class="nw-past-it" href="#news/${p.date}">${newsImg(p)}<div><span class="small muted">${newsMD(p.date)} · ${tje(`${p.n} 条`, `${p.n} 本`, `${p.n} stories`)}${mem ? '' : ' 🔒'}</span><b class="jp" lang="ja">${esc(p.t.ja)}</b><span class="small muted">${esc(newsL(p.t))}</span></div></a>`).join('')}</div>` : ''}
      ${more.length ? `<div class="nw-days">${more.slice(0, 30).map(x => `<a class="chip-btn" href="#news/${x}">${mem ? '' : '🔒 '}${newsMD(x)}</a>`).join('')}</div>` : ''}
      </section>`));
  }
  const pb = f.querySelector('[data-past]'); if (pb) pb.onclick = e => { e.preventDefault(); const t = f.querySelector('#nw-past') || document.getElementById('nw-past'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  f.append(h(`<section class="panel"><p class="small muted">${tje('新闻内容根据各条注明的出处、用简单的日语重新编写，详细内容请看原文。配图来自 Wikimedia Commons（自由授权），不是新闻现场的照片。', 'ニュースは各記事の出典をもとに、やさしい日本語で書き直したものです。詳しくは元の記事をご覧ください。写真は Wikimedia Commons（自由ライセンス）のもので、ニュースの現場写真ではありません。', 'Each story is rewritten in simple Japanese from the sources listed; see the originals for full details. Photos are freely licensed images from Wikimedia Commons, not photos of the news events.')}</p></section>`));
  return f;
}

/* ---------- 一个分类的新闻 ---------- */
function newsPage(d, date, items, past, cat) {
  if (cat !== 'all' && !NEWS_CAT[cat]) cat = 'all';
  const openN = +(String(location.hash).split('/').pop()) || 0;   // #news/c/econ/1：从头条点进来，直接打开那一条
  const list = cat === 'all' ? items : items.filter(it => it.cat === cat);
  const cats = Object.keys(NEWS_CAT).filter(c => items.some(it => it.cat === c));
  const f = h(`<div class="nw-cat-page">
    <section class="panel nw-head">
      <a class="small" href="${newsBase(date, past)}">← ${past ? newsMD(date) : tje('每日时事', '今日の日本', 'Japan Today')}</a>
      <h2>${cat === 'all' ? tje('全部新闻', 'すべてのニュース', 'All stories') : newsCat(cat)} <small class="muted">${newsMD(date)}</small></h2>
      <div class="nw-cats" role="tablist">${['all', ...cats].map(c => `<a class="chip-btn ${c === cat ? 'on' : ''}" href="${newsCatHref(date, past, c)}">${c === 'all' ? tje('全部', 'すべて', 'All') : newsCat(c)}</a>`).join('')}</div>
      <label class="nw-tr"><input type="checkbox" data-tr ${S.newsTr === false ? '' : 'checked'}> ${tje('显示翻译', '訳を表示', 'Show translation')}</label>
    </section>
    <div class="nw-list"></div></div>`);
  const box = f.querySelector('.nw-list');
  list.forEach(it => box.append(newsItem(it, date, openN ? items.indexOf(it) + 1 === openN : false)));
  f.querySelector('[data-tr]').onchange = e => { S.newsTr = e.target.checked; save(); f.classList.toggle('nw-notr', !S.newsTr); };
  f.classList.toggle('nw-notr', S.newsTr === false);
  if (openN) setTimeout(() => { const o = box.querySelector('details[open]'); if (o) o.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 60);
  return f;
}

function newsItem(it, date, open) {
  const st = newsState(), furi = (jp, fu) => typeof furiHTML === 'function' && fu ? furiHTML(jp, fu) : esc(jp);
  const optText = o => Array.isArray(o) ? (uiEn() ? o[1] : o[0]) : o;
  const done = st[date] && st[date][it.id];
  const el = h(`<details class="panel nw-item ${done ? 'done' : ''}" data-cat="${it.cat}" ${open ? 'open' : ''}>
    <summary>${newsImg(it, 'nw-card-fig')}<div class="nw-sum"><span class="tag nw-tag-${it.cat}">${newsCat(it.cat)}</span><span class="small muted">${newsMD(date.slice(0, 5) + it.d)}</span>${done ? '<span class="nw-done">✓</span>' : ''}
      <div class="nw-t jp furi" lang="ja">${furi(it.t.ja, it.t.furi)}</div><div class="nw-tr-t small muted">${esc(newsL(it.t))}</div></div></summary>
    <div class="row nw-play"><button type="button" class="btn ghost" data-all>▶ ${tje('连续播放', '続けて聞く', 'Play all')}</button></div>
    <div class="nw-body">${it.s.map(([jp, k, zh, en, fu]) => `<div class="nw-s"><div><div class="jp furi" lang="ja">${furi(jp, fu)}</div><div class="nw-tr-s small muted">${esc(uiEn() ? en : zh)}</div></div>${speakBtn(k)}</div>`).join('')}</div>
    <div class="nw-kw">${it.kw.map(w => `<span class="nw-k"><span class="jp furi" lang="ja">${typeof jrWord === 'function' ? jrWord(w.w, w.r) : esc(w.w)}</span>${speakBtn(w.r)}<span class="small">${esc(newsL(w))}</span></span>`).join('')}</div>
    <div class="wb-q nw-q" data-q><p class="small"><b>Q.</b> ${esc(uiEn() ? it.q.q[1] : it.q.q[0])}</p><div class="wb-opts">${it.q.opts.map((o, j) => `<button type="button" class="chip-btn" data-o="${j}" ${Array.isArray(o) ? '' : 'lang="ja"'}>${esc(optText(o))}</button>`).join('')}</div></div>
    <p class="small muted nw-src">${tje('出处', '出典', 'Source')}：${it.src.map(s => `<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.n)}</a>`).join(' · ')}</p>${newsCredit(it)}
  </details>`);
  const mark = () => {
    const s = newsState(); s[date] = s[date] || {};
    if (s[date][it.id]) return;
    s[date][it.id] = 1; save(); el.classList.add('done');
    el.dispatchEvent(new Event('nw-read', { bubbles: true }));
  };
  // 连续播放：标题和每一句接着放
  el.querySelector('[data-all]').onclick = () => {
    const seq = [it.t.k, ...it.s.map(x => x[1])]; let i = 0;
    const next = () => { if (i < seq.length && el.isConnected) speak(seq[i++], { onend: () => setTimeout(next, 350) }); };
    if (typeof audioPrime === 'function') audioPrime();
    next(); mark();
  };
  const q = el.querySelector('[data-q]');
  q.querySelectorAll('[data-o]').forEach(b => { b.onclick = () => {
    if (q.classList.contains('ans')) return;
    q.classList.add('ans');
    q.querySelectorAll('[data-o]').forEach(x => { x.disabled = true; if (+x.dataset.o === it.q.a) x.classList.add('right'); });
    if (+b.dataset.o !== it.q.a) b.classList.add('wrong'); else if (typeof addXP === 'function') addXP(2);
    mark();
  }; });
  return el;
}

/* ---------- 今日小测：每条新闻一题 ---------- */
function newsQuiz(d) {
  const optText = o => Array.isArray(o) ? (uiEn() ? o[1] : o[0]) : o;
  const qs = shuffle(d.items).map(it => {
    const opts = it.q.opts.map(optText);
    return { id: null, kind: 'grammar', options: opts, answer: it.q.a, optLang: it.q.opts.every(o => !Array.isArray(o)) ? 'ja' : '',
      prompt: `<div class="eyebrow">${newsCat(it.cat)}</div><div class="jp furi" lang="ja">${typeof furiHTML === 'function' && it.t.furi ? furiHTML(it.t.ja, it.t.furi) : esc(it.t.ja)}</div><div class="q-sent">${esc(uiEn() ? it.q.q[1] : it.q.q[0])}</div>`,
      explain: `<div class="small jp" lang="ja">${esc(it.s.map(x => x[0]).join(''))}</div>` };
  });
  const host = h('<div></div>'), title = tje('今日小测', '今日のテスト', 'Today\'s quiz');
  setTimeout(() => runQuiz(host, qs, { title, noRecord: true, xpEach: 3, onDone: r => { if (!r) { location.hash = '#news'; return; } quizSummary(host, r, { title, again: () => { main.innerHTML = ''; viewNews('q'); } }); } }), 0);
  return host;
}
