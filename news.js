// 每日时事（今日の日本 / Japan Today）：每天 10 条日本新闻，用简单日语重新写（N4–N3），附中文、英文、关键词、出处。
// - 当天的内容在音频仓库 news/latest.json（每天在线更新，网站和 App 都不用发版；tools/build_news.py 生成）。
// - 往期是会员内容：Supabase member_content「ja-news-<年-月>.json」（memberData 取）。
// - 录音：音频仓库 ja/index-news.json（只有当天的），speak() 按读音找。
// - 页面：#news 今天、#news/<日期> 往期、#news/q 今日小测。学习记录 S.news = { 日期: { 读过的 id: 1 } }。
let NEWS = null, NEWS_P = null;
const newsL = o => o ? (uiEn() ? o.en : o.zh) : '';
const NEWS_CAT = { life: ['生活', '暮らし', 'Life'], culture: ['文化', '文化', 'Culture'], econ: ['经济', '経済', 'Economy'], sci: ['科学', '科学', 'Science'],
  sports: ['体育', 'スポーツ', 'Sports'], weather: ['天气', '天気', 'Weather'], travel: ['旅游', '旅行', 'Travel'], tech: ['科技', 'テクノロジー', 'Tech'] };
const newsCat = c => (NEWS_CAT[c] ? tje(...NEWS_CAT[c]) : c);
function newsLatest() {
  if (NEWS) return Promise.resolve(NEWS);
  // 每天一换：URL 带上今天的日期，免得拿到浏览器缓存里的昨天那份
  const u = `${AUD_EN}news/latest.json?d=${new Date().toISOString().slice(0, 10)}`;
  if (!NEWS_P) NEWS_P = fetch(u, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(d => { NEWS = d; if (typeof audioIdx === 'function') audioIdx('news').catch(() => {}); return d; })
    .catch(e => { NEWS_P = null; throw e; });
  return NEWS_P;
}
const newsMember = () => typeof isMember === 'function' && isMember('ja');
const newsState = () => (S.news = S.news || {});
const newsMD = d => { const [, m, dd] = d.split('-'); return tje(`${+m}月${+dd}日`, `${+m}月${+dd}日`, new Date(d + 'T00:00:00').toLocaleDateString('en', { month: 'short', day: 'numeric' })); };

function viewNews(arg = '') {
  const a = String(arg || '').split('/')[0];
  const hold = h('<section class="panel"><div class="skel" role="status"><i></i><i></i><i></i></div></section>'); main.append(hold);
  const fail = () => { if (hold.isConnected) hold.innerHTML = `<p class="muted">${tje('暂时打不开，请检查网络后再试。', '読み込めませんでした。', 'Could not load. Please check your connection and try again.')}</p>`; };
  newsLatest().then(d => {
    if (!hold.isConnected) return;
    if (a === 'q') return hold.replaceWith(newsQuiz(d));
    if (a && a !== d.date) {   // 往期
      if (!newsMember()) return hold.replaceWith(newsLocked(d, a));
      return memberData('ja', `ja-news-${a.slice(0, 7)}.json`).then(m => {
        if (!hold.isConnected) return;
        const items = m && m.days && m.days[a];
        if (!items) { location.replace('#news'); return; }
        hold.replaceWith(newsPage(d, a, items, true));
      }).catch(fail);
    }
    hold.replaceWith(newsPage(d, d.date, d.items, false));
  }).catch(fail);
}

const newsBack = () => `<a class="small" href="#news">← ${tje('每日时事', '今日の日本', 'Japan Today')}</a>`;
function newsLocked(d, date) {
  return h(`<section class="panel">${newsBack()}<h2>${newsMD(date)}</h2>
    <div class="wb-locked"><div class="wb-blur" aria-hidden="true"><p>…………</p><p>…………………………</p><p>…………………</p></div>
      <p><b>${tje('往期新闻是会员内容。今天的 10 条大家都能看。', '', 'Past issues are for members. Today\'s 10 stories are free for everyone.')}</b></p>
      <a class="btn pri" href="#vip">${tje('了解会员', 'メンバーについて', 'About membership')}</a></div></section>`);
}

/* ---------- 一天的新闻 ---------- */
function newsPage(d, date, items, past) {
  const st = newsState(), read = st[date] || {}, n = Object.keys(read).length;
  const f = document.createDocumentFragment();
  const cats = [...new Set(items.map(it => it.cat))];
  f.append(h(`<section class="panel bz-hero nw-hero">
    ${past ? newsBack() : `<div class="eyebrow">${tje('每日更新', '毎日更新', 'Updated daily')}</div>`}
    <h2 class="bz-title">${past ? newsMD(date) : tje('每日时事', '今日の日本', 'Japan Today')}<small>${past ? tje('往期新闻', 'バックナンバー', 'Past issue') : `${newsMD(date)} · ${tje('用简单的日语读懂日本的新闻', 'やさしい日本語で読むニュース', 'Japanese news in easy Japanese')}`}</small></h2>
    <p class="small">${tje('每天 10 条日本新闻，用学过的日语重新写过：每句都有注音、录音、翻译，再配关键词和小题。', '', 'Ten stories from Japan every day, rewritten in learner-friendly Japanese with furigana, audio, translations, key words and a quick question.')}</p>
    <div class="row between wb-prog"><span class="small muted" data-nprog>${tje(`已读 ${n} / ${items.length}`, `${n} / ${items.length}`, `${n} / ${items.length} read`)}</span><div class="bar"><i data-nbar style="width:${Math.round(n / items.length * 100)}%"></i></div></div>
    <div class="row">${past ? '' : `<a class="btn pri" href="#news/q">${tje('今日小测', '今日のテスト', 'Today\'s quiz')}</a>`}<label class="nw-tr"><input type="checkbox" data-tr ${S.newsTr === false ? '' : 'checked'}> ${tje('显示翻译', '訳を表示', 'Show translation')}</label></div>
    <div class="nw-cats">${['all', ...cats].map(c => `<button type="button" class="chip-btn ${c === 'all' ? 'on' : ''}" data-cat="${c}">${c === 'all' ? tje('全部', 'すべて', 'All') : newsCat(c)}</button>`).join('')}</div>
  </section>`));
  const list = h('<div class="nw-list"></div>');
  items.forEach((it, i) => list.append(newsItem(it, date, i === 0 && !past)));
  f.append(list);
  if (!past && d.days && d.days.length) {
    f.append(h(`<section class="panel"><h3>${tje('往期', 'バックナンバー', 'Past issues')}</h3>
      <div class="nw-days">${d.days.slice(0, 30).map(x => `<a class="chip-btn" href="#news/${x}">${newsMember() ? '' : '🔒 '}${newsMD(x)}</a>`).join('')}</div>
      ${newsMember() ? '' : `<p class="small muted">${typeof vipTag === 'function' ? vipTag('inl') : ''} ${tje('往期新闻是会员内容。', '', 'Past issues are for members.')} <a href="#vip">${tje('了解会员 ›', 'メンバーについて ›', 'About membership ›')}</a></p>`}</section>`));
  }
  f.append(h(`<section class="panel"><p class="small muted">${tje('新闻内容根据各条注明的出处、用简单的日语重新编写，详细内容请看原文。', '', 'Each story is rewritten in simple Japanese from the sources listed; see the originals for full details.')}</p></section>`));
  const box = h('<div></div>'); box.append(f);
  // 翻译开关、分类筛选
  box.querySelector('[data-tr]').onchange = e => { S.newsTr = e.target.checked; save(); box.classList.toggle('nw-notr', !S.newsTr); };
  box.classList.toggle('nw-notr', S.newsTr === false);
  box.querySelectorAll('button[data-cat]').forEach(b => { b.onclick = () => {
    box.querySelectorAll('button[data-cat]').forEach(x => x.classList.toggle('on', x === b));
    box.querySelectorAll('.nw-item').forEach(x => { x.hidden = b.dataset.cat !== 'all' && x.dataset.cat !== b.dataset.cat; });
  }; });
  box.addEventListener('nw-read', () => {
    const k = Object.keys(newsState()[date] || {}).length, pr = box.querySelector('[data-nprog]'), bar = box.querySelector('[data-nbar]');
    if (pr) pr.textContent = tje(`已读 ${k} / ${items.length}`, `${k} / ${items.length}`, `${k} / ${items.length} read`);
    if (bar) bar.style.width = Math.round(k / items.length * 100) + '%';
  });
  return box;
}

function newsItem(it, date, open) {
  const st = newsState(), furi = (jp, fu) => typeof furiHTML === 'function' && fu ? furiHTML(jp, fu) : esc(jp);
  const optText = o => Array.isArray(o) ? (uiEn() ? o[1] : o[0]) : o;
  const done = st[date] && st[date][it.id];
  const el = h(`<details class="panel nw-item ${done ? 'done' : ''}" data-cat="${it.cat}" ${open ? 'open' : ''}>
    <summary><span class="tag nw-tag-${it.cat}">${newsCat(it.cat)}</span><span class="small muted">${newsMD(date.slice(0, 5) + it.d)}</span>${done ? '<span class="nw-done">✓</span>' : ''}
      <div class="nw-t jp furi" lang="ja">${furi(it.t.ja, it.t.furi)}</div><div class="nw-tr-t small muted">${esc(newsL(it.t))}</div></summary>
    <div class="row nw-play"><button type="button" class="btn ghost" data-all>▶ ${tje('连续播放', '続けて聞く', 'Play all')}</button></div>
    <div class="nw-body">${it.s.map(([jp, k, zh, en, fu]) => `<div class="nw-s"><div><div class="jp furi" lang="ja">${furi(jp, fu)}</div><div class="nw-tr-s small muted">${esc(uiEn() ? en : zh)}</div></div>${speakBtn(k)}</div>`).join('')}</div>
    <div class="nw-kw">${it.kw.map(w => `<span class="nw-k"><span class="jp furi" lang="ja">${typeof jrWord === 'function' ? jrWord(w.w, w.r) : esc(w.w)}</span>${speakBtn(w.r)}<span class="small">${esc(newsL(w))}</span></span>`).join('')}</div>
    <div class="wb-q nw-q" data-q><p class="small"><b>Q.</b> ${esc(uiEn() ? it.q.q[1] : it.q.q[0])}</p><div class="wb-opts">${it.q.opts.map((o, j) => `<button type="button" class="chip-btn" data-o="${j}" ${Array.isArray(o) ? '' : 'lang="ja"'}>${esc(optText(o))}</button>`).join('')}</div></div>
    <p class="small muted nw-src">${tje('出处', '出典', 'Source')}：${it.src.map(s => `<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.n)}</a>`).join(' · ')}</p>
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
