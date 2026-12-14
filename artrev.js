'use strict';
/* 文章复习：读完一篇文章（日语、中文、英语的阅读）给自己打个分——「读懂了 / 有点难 / 没读懂」，
   按打的分排一个复习时间（也可以自己改：明天、3 天后、1 周后、2 周后、不复习），到时间在「今天」页的任务、
   阅读列表最上面、App 的学习提醒里提示；再读一遍后重新打分，排下一次。
   - 记录：S.artRev["<语言>:<文章 id>"] = { tr, id, t: 标题, s: 标题翻译, L: 级别, h: 链接,
       d: 下次复习的日子（那天 0 点的时间戳；0 = 不复习）, k: 这次用的间隔（AR_DAYS 的下标）, r: 最近一次自评 e/m/h,
       n: 复习过几次, a: 第一次打分的时间, x: 最近一次打分 / 改时间的时间（两台设备合并时留 x 大的那条，见 cloud.js） }
   - 不复习的不删，留着 d = 0（合并时不会被另一台设备上的旧记录「复活」）。
   - 默认间隔：第一次读——没读懂 1 天、有点难 3 天、读懂了不复习；到期复习时——没读懂回到 1 天，有点难往后一档，读懂了结束。
     没到期时点「重新打分」只算改主意，不算复习一次、也不往后推。
   - 读后小测验答得不好（一半以下），会在「没读懂」上标「推荐」。
   - 文章页的复习工具（arKit）：「🖍 标难句」打开后点句子 = 标上 / 取消，标过的一直用黄色标着（m: 句子序号）；
     复习那天顶部提示里有「🎧 先只听一遍」（文字先模糊、自动朗读全文，听完再看文字读），中文、英语的翻译先遮住，点一下才显示。 */
const AR_DAYS = [1, 3, 7, 14, 30];
const AR_RATE = { e: ['读懂了', 'かんたん', 'Easy'], m: ['有点难', '少し難しい', 'A bit hard'], h: ['没读懂', '難しい', 'Hard'] };
const arT = (zh, ja, en) => tj(zh, ja, en);
const arRoot = () => (S.artRev = S.artRev && typeof S.artRev === 'object' ? S.artRev : {});
const arKey = (tr, id) => `${tr}:${id}`;
const arGet = (tr, id) => arRoot()[arKey(tr, id)] || null;
const arDay0 = days => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + days); return d.getTime(); };
const arEndOf = t => { const d = new Date(t); d.setHours(23, 59, 59, 999); return d.getTime(); };
// 还在复习中的（有下次时间的），到期的排前面
const arList = tr => Object.values(arRoot()).filter(x => x && x.tr === tr && x.d > 0 && x.h).sort((a, b) => a.d - b.d);
const arDue = (tr, at = Date.now()) => arList(tr).filter(x => x.d <= at);
const arWhen = d => {
  const days = Math.round((d - arDay0(0)) / 864e5);
  if (days <= 0) return arT('今天', '今日', 'today');
  if (days === 1) return arT('明天', '明日', 'tomorrow');
  const md = new Date(d), m = md.getMonth() + 1, dd = md.getDate();
  return arT(`${m}月${dd}日（${days} 天后）`, `${m}月${dd}日（${days}日後）`, `${md.toLocaleDateString('en', { month: 'short', day: 'numeric' })} (in ${days} days)`);
};
const arRateName = r => arT(...(AR_RATE[r] || AR_RATE.m));
// 打分后默认排多少天以后（0 = 不复习）
// 到了复习日再读的才算「复习」（没到期点「重新打分」只是改主意）
const arReview = old => !!(old && old.a && old.d > 0 && old.d <= Date.now());
function arDefault(old, r) {
  const again = arReview(old);
  if (r === 'h') return AR_DAYS[0];
  if (r === 'm') return again ? AR_DAYS[Math.min(AR_DAYS.length - 1, (old.k || 0) + 1)] : AR_DAYS[1];
  return 0;
}
function arSet(tr, id, meta, patch) {
  const k = arKey(tr, id), old = arRoot()[k] || {};
  arRoot()[k] = Object.assign({}, old, { tr, id, t: meta.t, s: meta.s || '', L: meta.L || '', h: meta.h }, patch, { x: Date.now() });
  save();
  return arRoot()[k];
}
function arRate(tr, id, meta, r) {
  const old = arGet(tr, id), days = arDefault(old, r);
  return arSet(tr, id, meta, { r, d: days ? arDay0(days) : 0, k: days ? Math.max(0, AR_DAYS.indexOf(days)) : (old && old.k) || 0, n: ((old && old.n) || 0) + (arReview(old) ? 1 : 0), a: (old && old.a) || Date.now() });
}
function arPlan(tr, id, meta, days) {
  return arSet(tr, id, meta, { d: days ? arDay0(days) : 0, k: days ? Math.max(0, AR_DAYS.indexOf(days)) : (arGet(tr, id) || {}).k || 0 });
}

/* 文章页底部的卡片：meta = { t, s, L, h } */
function arCard(tr, id, meta) {
  const el = h('<section class="ar-card" data-ar></section>');
  let redo = false;
  const draw = () => {
    const x = arGet(tr, id), due = x && x.d > 0 && x.d <= Date.now(), rated = x && x.a;
    const ask = !rated || due || redo;
    // 每个按钮下面写上选了以后什么时候复习
    const after = r => { const n = arDefault(x, r); return n === 0 ? arT('不用复习', '復習なし', 'No review') : n === 1 ? arT('明天复习', '明日復習', 'Tomorrow') : arT(`${n} 天后复习`, `${n}日後に復習`, `In ${n} days`); };
    const rates = `<div class="ar-rates">${['e', 'm', 'h'].map(r => `<button type="button" class="ar-rate ar-${r}${x && x.r === r && !ask ? ' on' : ''}" data-r="${r}"><b>${esc(arRateName(r))}</b><span class="ar-after"><span class="ar-dot" aria-hidden="true"></span>${esc(after(r))}</span></button>`).join('')}</div>`;
    const chips = x && rated ? `<div class="ar-chips" role="group" aria-label="${esc(arT('复习时间', '復習のタイミング', 'Review time'))}">${[[1, arT('明天', '明日', 'Tomorrow')], [3, arT('3 天后', '3日後', 'In 3 days')], [7, arT('1 周后', '1週間後', 'In 1 week')], [14, arT('2 周后', '2週間後', 'In 2 weeks')], [0, arT('不复习', '復習しない', 'No review')]]
      .map(([n, l]) => `<button type="button" class="chip-btn${(n ? x.d === arDay0(n) : !x.d) ? ' on' : ''}" data-p="${n}">${esc(l)}</button>`).join('')}</div>` : '';
    const state = !x || !rated ? ''
      : x.d > 0 ? `<p class="ar-state">${due ? arT('📅 今天该复习这篇了。', '📅 今日はこの文章の復習日です。', '📅 This story is due for review today.') : arT(`📅 已安排在 <b>${esc(arWhen(x.d))}</b> 复习，到时会在「今天」页提醒你。`, `📅 <b>${esc(arWhen(x.d))}</b>に復習します。その日になると「今日」のページでお知らせします。`, `📅 Review scheduled for <b>${esc(arWhen(x.d))}</b>. It will show up on your Today page.`)}</p>`
      : `<p class="ar-state">${arT('✓ 不安排复习。想再读的时候，选一个复习时间就好。', '✓ 復習の予定はありません。また読みたくなったら、日にちを選んでください。', '✓ No review planned. Pick a time if you want to read it again.')}</p>`;
    const nm = ((x && x.m) || []).length;
    const markTip = !x || !rated || ask ? '' : nm ? `<p class="small muted">${arT(`🖍 标了 ${nm} 句难句，复习时会用黄色标出来。`, `🖍 難しい文に ${nm} か所印をつけました。復習のときに黄色で表示します。`, `🖍 ${nm} hard sentence(s) marked. They'll be highlighted when you review.`)}</p>`
      : x.r !== 'e' ? `<p class="small muted">${arT('💡 打开上面的「🖍 标难句」，点一下没看懂的句子，复习时会用黄色标出来。', '💡 上の「🖍 難しい文に印」をオンにして、わからなかった文をタップすると、復習のときに黄色で表示します。', '💡 Turn on "🖍 Mark hard sentences" above and tap the sentences you didn\'t get. They\'ll be highlighted when you review.')}</p>` : '';
    const last = x && rated ? `<span class="small muted">${arT(`上次：${arRateName(x.r)}`, `前回：${arRateName(x.r)}`, `Last time: ${arRateName(x.r)}`)}${x.n ? arT(` · 已复习 ${x.n} 次`, ` · 復習 ${x.n} 回`, ` · reviewed ${x.n}×`) : ''}</span>` : '';
    el.className = `ar-card${due ? ' due' : ''}`;
    el.innerHTML = `<div class="row between"><h3>${ask ? (rated ? arT('再读一遍，这次感觉怎么样？', 'もう一度読んでみて、今回はどうでしたか？', 'How was it this time?') : arT('读完感觉怎么样？', '読んでみてどうでしたか？', 'How did this story feel?')) : arT('复习计划', '復習の予定', 'Review plan')}</h3>${last}</div>
      ${ask ? `<p class="small muted">${arT('按难度排好复习时间，到时会在「今天」页提醒你，之后还可以改。', '難しさに合わせて復習の日を決めます。その日になると「今日」のページでお知らせします。あとから変更もできます。', 'We\'ll plan a review based on how it felt and remind you on your Today page. You can change it later.')}</p>${rates}` : ''}
      ${ask ? '' : state + chips + markTip}
      ${!ask ? `<div class="row"><button type="button" class="btn small ghost" data-redo>${arT('重新打分', '評価し直す', 'Rate again')}</button></div>` : ''}`;
    el.querySelectorAll('[data-r]').forEach(b => { b.onclick = () => {
      const r = b.dataset.r, y = arRate(tr, id, meta, r); redo = false;
      draw();
      toast(y.d ? arT(`${arRateName(r)} · ${arWhen(y.d)}复习`, `${arRateName(r)} · ${arWhen(y.d)}に復習`, `${arRateName(r)} · review ${arWhen(y.d)}`) : arT('读懂了！不用复习', '読めました！復習はなし', 'Got it! No review needed'));
    }; });
    el.querySelectorAll('[data-p]').forEach(b => { b.onclick = () => { const n = +b.dataset.p; arPlan(tr, id, meta, n); draw(); }; });
    const rd = el.querySelector('[data-redo]'); if (rd) rd.onclick = () => { redo = true; draw(); };
  };
  el._draw = draw;
  draw();
  return el;
}
// 小测验答得不好：在「没读懂」上标推荐
function arSuggest(root, right, total) {
  const el = root && root.querySelector('[data-ar]');
  if (!el || !total) return;
  const r = right / total <= .5 ? 'h' : right < total ? 'm' : 'e';
  el.querySelectorAll('[data-r]').forEach(b => { b.classList.toggle('sug', b.dataset.r === r); b.dataset.sug = arT('推荐', 'おすすめ', 'Suggested'); });
}
// 文章页顶部：今天该复习的提示
function arBanner(tr, id) {
  const x = arGet(tr, id);
  if (!x || !(x.d > 0 && x.d <= Date.now())) return '';
  return `<div class="ar-banner" data-arb><p>${arT(`📅 今天复习这篇。上次你觉得「${esc(arRateName(x.r))}」。`, `📅 今日はこの文章の復習日。前回は「${esc(arRateName(x.r))}」でした。`, `📅 Review day. Last time it felt "${esc(arRateName(x.r))}".`)}</p></div>`;
}

/* 文章页里的复习工具（三条线共用）
   o = { tr, id, meta, root: 整篇文章, text: 正文, sents: 句子元素（顺序 = 句子序号）, tools: 放开关的那一行,
         listen(done): 从头读一遍全文（不管循环播放），自然读完叫 done（中途按了停止就不叫）, cover: 复习时先遮住的翻译（选择器；日语线不用，本来就是点句子才显示中文）, peekSent: 点句子就显示这句翻译 } */
function arKit(o) {
  const { tr, id, meta, root, text, sents } = o;
  if (!root || !text || !sents || !sents.length) return;
  const marks = () => new Set(((arGet(tr, id) || {}).m || []).filter(i => i >= 0 && i < sents.length));
  const paint = () => { const m = marks(); sents.forEach((el, i) => { el.classList.add('ar-sent'); el.classList.toggle('ar-hard', m.has(i)); }); };
  paint();
  // 「🖍 标难句」：打开后点句子 = 标上 / 取消（不朗读、不查词）
  const sw = h(`<label class="switch ar-mk"><input type="checkbox" data-armark> 🖍 ${arT('标难句', '難しい文に印', 'Mark hard sentences')}</label>`);
  const box = sw.querySelector('input');
  if (o.tools) o.tools.append(sw);
  box.onchange = () => {
    text.classList.toggle('ar-marking', box.checked);
    if (box.checked) toast(arT('点没看懂的句子，标上黄色；再点一次取消。', 'わからなかった文をタップすると黄色の印がつきます。もう一度タップで消えます。', 'Tap a sentence you didn\'t get to highlight it. Tap again to remove.'));
  };
  const flip = el => {
    const i = sents.indexOf(el), m = marks();
    if (m.has(i)) m.delete(i); else m.add(i);
    arSet(tr, id, meta, { m: [...m].sort((a, b) => a - b) });
    paint();
    if (typeof buzz === 'function') buzz(10);
    const c = root.querySelector('[data-ar]'); if (c && c._draw) c._draw();
  };
  const hit = e => box.checked && !text.classList.contains('ar-listen') && !e.target.closest('button, a, input, label') && sents.find(s => s.contains(e.target));
  text.addEventListener('click', e => { const el = hit(e); if (!el) return; e.preventDefault(); e.stopPropagation(); flip(el); }, true);
  text.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; const el = hit(e); if (!el) return; e.preventDefault(); e.stopPropagation(); flip(el); }, true);

  // 复习那天：先听、再看（翻译先遮住）
  const x = arGet(tr, id), ban = root.querySelector('[data-arb]');
  if (!ban || !x || !(x.d > 0 && x.d <= Date.now())) return;
  if (o.cover) {
    root.classList.add('ar-cover');
    root.addEventListener('click', e => {
      if (!root.classList.contains('ar-cover') || box.checked) return;
      const s = sents.find(el => el.contains(e.target));
      if (s && (o.peekSent || e.target.closest(o.cover))) s.classList.add('peek');
    });
  }
  const nm = marks().size;
  const steps = [arT('先只听一遍，不看文字', 'まず文字を見ないで、音声だけ聞く', 'Listen once without looking at the text'),
    o.cover ? arT('再看着文字读一遍：翻译先遮住了，点一下才显示', '次に文字を見て読む（訳は隠してあります。タップすると表示）', 'Read it again: translations are hidden — tap to show one')
      : arT('再看着文字读一遍，没把握的句子再点开看中文', '次に文字を見て読む。自信のない文だけタップして訳を確認', 'Read it again and tap only the sentences you\'re unsure about'),
    arT('读完到最下面重新打分', '読み終わったら、いちばん下で評価', 'Rate it again at the bottom')];
  ban.append(h(`<div class="ar-steps"><ol>${steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
    ${nm ? `<p class="small">${arT(`🖍 上次标的 ${nm} 句难句用黄色标出来了，重点看。`, `🖍 前回印をつけた ${nm} 文は黄色で表示しています。`, `🖍 The ${nm} sentence(s) you marked last time are highlighted.`)}</p>` : ''}
    <div class="row"><button type="button" class="btn small pri" data-arlisten>🎧 ${arT('先只听一遍', 'まず聞くだけ', 'Listen first')}</button>${o.cover ? `<button type="button" class="btn small ghost" data-arshow>${arT('显示全部翻译', '訳をすべて表示', 'Show all translations')}</button>` : ''}</div></div>`));
  const lb = ban.querySelector('[data-arlisten]');
  const again = () => { lb.textContent = `🎧 ${arT('再听一遍（不看文字）', 'もう一度聞くだけ', 'Listen again (no text)')}`; };
  // 文字变清楚；正在读的不打断（接着听、对着文字看）
  const reveal = auto => {
    if (!text.classList.contains('ar-listen')) return;
    text.classList.remove('ar-listen'); again();
    if (auto) toast(arT('听完了！现在看着文字再读一遍', '聞き終わりました。今度は文字を見ながら読んでみよう', 'Done! Now read it with the text'));
  };
  lb.onclick = () => {
    if (text.classList.contains('ar-listen')) return reveal(false);
    text.classList.add('ar-listen');
    lb.textContent = `👀 ${arT('听完了，看文字', '聞き終わった・文字を見る', 'Done — show the text')}`;
    // 在点击当下开始放（iPhone 只允许点击当下开始播放），从第一句读到最后一句，读完自动显示文字
    if (o.listen) o.listen(() => reveal(true));
    text.scrollIntoView({ block: 'start', behavior: typeof reduceMotion === 'function' && reduceMotion() ? 'auto' : 'smooth' });
  };
  // 文字模糊时，点正文也是「看文字」
  text.addEventListener('click', e => { if (text.classList.contains('ar-listen')) { e.preventDefault(); e.stopPropagation(); lb.click(); } }, true);
  const sb = ban.querySelector('[data-arshow]');
  if (sb) sb.onclick = () => { root.classList.remove('ar-cover'); sb.remove(); };
}
// 阅读列表最上面：复习中的文章（到期的在前）
function arPanel(tr) {
  const list = arList(tr);
  if (!list.length) return null;
  const now = Date.now(), due = list.filter(x => x.d <= now).length;
  const row = x => `<a class="ar-row${x.d <= now ? ' due' : ''}" href="${esc(x.h)}"><span class="ar-dot ar-${esc(x.r || 'm')}" aria-hidden="true"></span><span class="ar-row-t"><b${tr === 'en' ? ' lang="en"' : tr === 'zh' ? ' lang="zh-CN"' : ' lang="ja"'}>${esc(x.t)}</b><span class="small muted">${x.L ? `${esc(x.L)} · ` : ''}${esc(x.s || '')}</span></span><span class="tag${x.d <= now ? ' due' : ''}">${x.d <= now ? arT('今天复习', '今日', 'Today') : esc(arWhen(x.d).replace(/（.*$|\s\(.*$/, ''))}</span></a>`;
  const el = h(`<section class="panel ar-panel"><div class="row between"><h3>${arT('复习中的文章', '復習中の文章', 'Stories to review')}</h3><span class="small muted">${due ? arT(`今天 ${due} 篇`, `今日 ${due} 本`, `${due} due today`) : arT(`共 ${list.length} 篇`, `${list.length} 本`, `${list.length} planned`)}</span></div>
    <div class="ar-list">${list.slice(0, 3).map(row).join('')}</div>
    ${list.length > 3 ? `<details class="ar-more"><summary class="small">${arT(`全部 ${list.length} 篇`, `すべて（${list.length} 本）`, `All ${list.length}`)}</summary><div class="ar-list">${list.slice(3).map(row).join('')}</div></details>` : ''}</section>`);
  return el;
}
// 「今天」页的任务
function arTask(tr) {
  const due = arDue(tr);
  if (!due.length) return null;
  return { ic: '読', t: arT('复习文章', '文章の読み返し', 'Review stories'), d: arT(`${due.length} 篇到了复习时间：${due[0].t}${due.length > 1 ? ' 等' : ''}`, `復習の日になった文章が ${due.length} 本：${due[0].t}${due.length > 1 ? ' ほか' : ''}`, `${due.length} due: ${due[0].t}${due.length > 1 ? ' and more' : ''}`), go: () => { location.hash = due[0].h.replace(/^#/, ''); } };
}
// 学习提醒（remind.js）：那天到期的文章
const arDueOn = (tr, at) => arDue(tr, arEndOf(at));
