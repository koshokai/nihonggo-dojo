// 各地方言（#hg）：11 个地区的方言、京都人的反话、同一句话各地怎么说。全部免费。
// - 数据 lang/ja-hougen.json（原稿 tools/hougen/*.txt，tools/build_hougen.py 生成），录音索引 index-hougen.json（tools/gen_audio.py hougen）。
// - 页面：#hg 首页、#hg/<地区> 一个地区、#hg/ura 京都人的反话、#hg/q[/<地区>] 小测。
// - 学习记录 S.hg = { 地区: 1 看过 | 2 小测 80 分以上 }。方言的录音 key 是「v声音:假名」，标准语的句子用默认声音。
let HG = null, HG_P = null;
const hgT = () => tje('各地方言', '方言めぐり', 'Dialects of Japan');
const hgL = a => uiEn() ? a[1] : a[0];                                  // [中文, 英语]
const hgN = a => uiEn() ? a[1] : uiJa() ? a[2] : a[0];                  // [中文, 英语, 日语]
const hgS = () => (S.hg = S.hg || {});
function hgData() {
  if (HG) return Promise.resolve(HG);
  if (!HG_P) HG_P = fetchJsonRetry('lang/ja-hougen.json').then(d => { if (!d) throw new Error('no data'); HG = d; return d; }).catch(e => { HG_P = null; throw e; });
  return HG_P;
}
const hgJp = (t, f) => `<span class="jp furi" lang="ja">${f && typeof furiHTML === 'function' ? furiHTML(t, f) : esc(t)}</span>`;
const hgSay = (d, v) => speakBtn(`v${v}:${d[1]}`);
// 只有这个地区才这么说的词：小测「猜猜是哪里话」只用这些（めんこい、こわい 这类好几个地方都说的不出）
const HG_ONLY = { osaka: ['なんでやねん', '知らんけど'], kyoto: ['おこしやす', 'はんなり'], okinawa: ['めんそーれ', 'はいさい', 'にふぇーでーびる', 'なんくるないさ', 'でーじ', 'まーさん'], hakata: ['好いとうよ', 'なんしようと？', 'とっとーと', 'ばり'], hiroshima: ['ぶち', 'たいぎい', 'はぶてる'], nagoya: ['でら', 'ケッタ', 'やっとかめ'], sendai: ['いぎなり', 'おしょうしな'], hokkaido: ['なまら'], tsugaru: ['どさ？', 'わいは', 'まいね', 'たげ'], kochi: ['こじゃんと', 'たまるか', 'おらんく', 'いごっそう'], kagoshima: ['わっぜ', 'おやっとさあ', 'よかにせ'] };

function viewHg(arg = '') {
  const [a, b] = String(arg || '').split('/');
  const hold = h('<section class="panel"><div class="skel" role="status"><i></i><i></i><i></i></div></section>'); main.append(hold);
  if (typeof audioIdx === 'function') audioIdx('hougen').catch(() => {});
  hgData().then(d => {
    if (!hold.isConnected) return;
    const r = d.regions.find(x => x.id === a);
    hold.replaceWith(a === 'q' ? hgQuiz(d, b) : a === 'ura' ? hgUra(d) : r ? hgRegion(d, r) : hgHome(d));
  }).catch(() => { if (hold.isConnected) hold.innerHTML = `<p class="muted">${tje('暂时打不开，请检查网络后再试。', '読み込めませんでした。通信環境をご確認ください。', 'Could not load. Please check your connection and try again.')}</p>`; });
}
const hgNote = () => `<p class="small muted">🔊 ${tje('录音是合成声音（VOICEVOX），用词是方言，但语调偏东京。当地人真正的高低起伏听起来会不一样。同一个地区里，不同城市、不同年纪的人说法也有差别。', '音声は合成音声（VOICEVOX）で、ことばは方言ですが、アクセントは東京寄りです。実際の抑揚とは異なります。同じ地域でも、町や世代によって言い方は違います。', 'The audio is a synthetic voice (VOICEVOX). The words are dialect, but the melody is closer to Tokyo speech than to how locals really sound. Usage also differs by town and age.')}</p>`;

/* ---------- 首页 ---------- */
function hgHome(d) {
  const st = hgS(), done = d.regions.filter(r => st[r.id]).length, f = document.createDocumentFragment();
  f.append(h(`<section class="panel nm-hero">
    <div class="eyebrow">${tje('专题', '特集', 'Topic')} <span class="tag">${tje('免费', '無料', 'Free')}</span></div>
    <h2 class="nm-title">${hgT()}<small>${tje('教科书只教标准语，可一到大阪、京都、冲绳，听到的就不一样了', '教科書では習わない、各地の生きたことば', 'Textbooks teach standard Japanese. Then you visit Osaka, Kyoto or Okinawa')}</small></h2>
    ${done ? `<div class="row between wb-prog"><span class="small muted">${tje(`去过 ${done} / ${d.regions.length} 个地方`, `${done} / ${d.regions.length} 地域`, `${done} / ${d.regions.length} places visited`)}</span><div class="bar"><i style="width:${Math.round(done / d.regions.length * 100)}%"></i></div></div>` : ''}
    <div class="wb-card" data-day></div>
    <div class="row"><a class="btn pri" href="#hg/q">${tje('小测：猜猜是哪里话', 'どこの方言？クイズ', 'Quiz: which dialect?')}</a></div></section>`));
  // 今天的一句：按日期定，点「换一句」随机
  const all = d.regions.flatMap(r => r.w.map(w => ({ r, w }))), box = f.querySelector('[data-day]');
  let k = [...dkey()].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 100003, 7) % all.length;
  const day = () => {
    const { r, w } = all[k];
    box.innerHTML = `<div class="row between"><h3>${r.ic} ${tje('今天的方言', '今日の方言', 'Dialect of the day')} · ${esc(hgN(r.t))}</h3><button class="btn ghost" type="button" data-next>${tje('换一句', 'ほかの方言', 'Another')}</button></div>
      <div class="pr-sent"><div>${hgJp(w.e[0], w.e[2])}<span class="small muted">${esc(hgL(w.et))}</span><p class="small"><b lang="ja">${esc(w.d[0])}</b> = <span lang="ja">${esc(w.s)}</span></p></div>${hgSay(w.e, w.v)}</div>`;
    box.querySelector('[data-next]').onclick = () => { k = (k + 1 + Math.floor(Math.random() * (all.length - 1))) % all.length; day(); };
  };
  day();
  f.append(h(`<section class="panel"><h2>${tje('去哪儿听听？', 'どこへ行く？', 'Where to?')}</h2>
    <div class="hg-grid">${d.regions.map(r => `<a class="hg-card" href="#hg/${r.id}"><span class="hg-ic" aria-hidden="true">${r.ic}</span><span><b>${esc(hgN(r.t))}${st[r.id] ? ` <span class="pr-ok" aria-hidden="true">${st[r.id] === 2 ? '✓✓' : '✓'}</span>` : ''}</b><span class="small muted" lang="ja">${esc(r.w[0].d[0])}</span></span></a>`).join('')}
      <a class="hg-card hg-ura" href="#hg/ura"><span class="hg-ic" aria-hidden="true">😏</span><span><b>${tje('京都人的反话', '京都の「いけず」', 'Kyoto\'s polite irony')}${st.ura ? ' <span class="pr-ok" aria-hidden="true">✓</span>' : ''}</b><span class="small muted">${tje('嘴上夸你，其实在说……', 'ほめ言葉の本当の意味は？', 'It sounds like praise, but…')}</span></span></a></div></section>`));
  f.append(hgCmp(d));
  f.append(h(`<section class="panel">${hgNote()}</section>`));
  return f;
}
// 同一句话，各地怎么说：下拉菜单选一句
function hgCmp(d) {
  const p = h(`<section class="panel"><h2>${tje('同一句话，各地怎么说', '同じことば、各地でどう言う？', 'One phrase, many ways')}</h2>
    <label class="pick grp-pick"><span class="pick-l">${tje('标准语', '標準語', 'Standard')}</span><select>${d.cmp.map((c, i) => `<option value="${i}">${esc(c.s)}${uiJa() ? '' : `（${esc(hgL(c.t))}）`}</option>`).join('')}</select></label>
    <div class="hg-cmp"></div></section>`);
  const sel = p.querySelector('select'), out = p.querySelector('.hg-cmp');
  const show = () => { out.innerHTML = d.cmp[sel.value].r.map(([a, t]) => {
    const r = typeof a === 'string' && d.regions.find(x => x.id === a), nm = esc(hgN(r ? r.t : a));
    return `<div class="hg-cmp-r"><span>${r ? `<a href="#hg/${r.id}">${r.ic} ${nm}</a>` : nm}</span><b class="jp" lang="ja">${esc(t)}</b>${speakBtn(`v8:${t.replace(/^〜/, '')}`)}</div>`;
  }).join(''); };
  sel.onchange = show; show();
  return p;
}

/* ---------- 一个地区 ---------- */
function hgRegion(d, r) {
  const st = hgS(), k = d.regions.indexOf(r), prev = d.regions[k - 1], next = d.regions[k + 1];
  if (!st[r.id]) { st[r.id] = 1; save(); }
  const line = l => `<div class="les-line ${l[0] === 'B' ? 'r' : ''}"><span class="les-sp">${l[0]}</span><div class="les-bubble">${hgJp(l[1], l[3])}<div class="small muted hg-std">＝ ${hgJp(l[4], l[6])}</div>${uiJa() ? '' : `<div class="small muted les-tr">${esc(uiEn() ? l[8] : l[7])}</div>`}</div>${speakBtn(`v${l[9]}:${l[2]}`)}</div>`;
  const word = w => `<details class="hg-w"><summary><span class="hg-w-d">${hgJp(w.d[0], w.d[2])}${w.trap ? `<span class="tag hg-trap">${tje('别误会', '注意', 'Careful')}</span>` : ''}</span><span class="hg-w-t"><span lang="ja">${esc(w.s)}</span>${uiJa() ? '' : `<span class="small muted">${esc(hgL(w.t))}</span>`}</span></summary>
      <div class="pr-sent"><div>${hgJp(w.e[0], w.e[2])}${uiJa() ? '' : `<span class="small muted">${esc(hgL(w.et))}</span>`}</div>${hgSay(w.e, w.v)}</div>
      <div class="pr-sent"><div><span class="small muted">${tje('标准语', '標準語', 'Standard Japanese')}</span>${hgJp(w.es[0], w.es[2])}</div>${speakBtn(w.es[1])}</div>
      ${uiJa() ? '' : `<p class="small">💡 ${esc(hgL(w.n))}</p>`}</details>`;
  const p = h(`<section class="panel wb-item"><a class="small" href="#hg">← ${hgT()}</a>
    <h2 class="pr-h">${r.ic} ${esc(hgN(r.t))} ${uiJa() ? '' : `<small lang="ja">${esc(r.t[2])}</small>`}</h2>
    ${uiJa() ? '' : `<p>${esc(hgL(r.intro))}</p>`}
    ${r.id === 'kyoto' ? `<a class="hg-card hg-ura" href="#hg/ura"><span class="hg-ic" aria-hidden="true">😏</span><span><b>${tje('京都人的反话', '京都の「いけず」', 'Kyoto\'s polite irony')}</b><span class="small muted">${tje('嘴上夸你，其实在说……', 'ほめ言葉の本当の意味は？', 'It sounds like praise, but…')}</span></span></a>` : ''}
    ${uiJa() ? '' : `<div class="wb-card"><h3>${tje('三个特点', '', 'Three things to notice')}</h3>${r.rules.map(x => `<p><b lang="ja">${esc(x[0])}</b><br><span class="small">${esc(uiEn() ? x[2] : x[1])}</span></p>`).join('')}</div>`}
    <div class="wb-card" data-dlg><div class="row between"><h3>${esc(hgN(r.dlg.t))}</h3><span class="row"><button class="btn ghost" type="button" data-play>▶ ${tje('全部播放', '通しで再生', 'Play all')}</button><button class="btn ghost" type="button" data-std aria-pressed="false">${tje('对照标准语', '標準語も表示', 'Show standard')}</button></span></div>${r.dlg.l.map(line).join('')}</div>
    <div class="wb-card"><h3>${tje('常用说法', 'よく使うことば', 'Words and phrases')} <small class="muted">${r.w.length}</small></h3>${uiJa() ? '' : `<p class="small muted">${tje('点开听例句', '', 'Tap one to hear an example')}</p>`}${r.w.map(word).join('')}</div>
    <div class="row"><a class="btn pri" href="#hg/q/${r.id}">${tje('小测', '確認テスト', 'Quiz')}${st[r.id] === 2 ? ' ✓' : ''}</a></div>
    ${hgNote()}
    <div class="row between wb-nav">${prev ? `<a class="btn ghost" href="#hg/${prev.id}">← ${esc(hgN(prev.t))}</a>` : '<span></span>'}${next ? `<a class="btn ghost" href="#hg/${next.id}">${esc(hgN(next.t))} →</a>` : ''}</div></section>`);
  const sb = p.querySelector('[data-std]'); sb.onclick = () => sb.setAttribute('aria-pressed', p.querySelector('[data-dlg]').classList.toggle('std-on'));
  // 全部播放：一句接一句，再点一下停止
  const play = p.querySelector('[data-play]'), rows = [...p.querySelectorAll('.les-line')], label = play.textContent; let run = 0;
  const end = () => { run++; delete play.dataset.on; play.textContent = label; rows.forEach(x => x.classList.remove('on')); };
  play.onclick = () => {
    if (play.dataset.on) { end(); stopSpeech(); return; }
    const my = ++run; let i = 0; play.dataset.on = 1; play.textContent = '■ ' + tje('停止', '停止', 'Stop');
    if (typeof audioPrime === 'function') audioPrime();
    const one = () => {
      if (my !== run || !p.isConnected) return;
      rows.forEach(x => x.classList.remove('on'));
      if (i >= rows.length) { end(); return; }
      const x = rows[i++]; x.classList.add('on'); x.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      speak(x.querySelector('[data-say]').dataset.say, { onend: () => setTimeout(one, 350) });
    };
    one();
  };
  return p;
}

/* ---------- 京都人的反话：先看表面的意思，点一下才看真正的意思 ---------- */
function hgUra(d) {
  const st = hgS(); if (!st.ura) { st.ura = 1; save(); }
  const p = h(`<section class="panel wb-item"><a class="small" href="#hg/kyoto">← ${esc(hgN(d.regions.find(r => r.id === 'kyoto').t))}</a>
    <h2 class="pr-h">😏 ${tje('京都人的反话', '京都の「いけず」', 'Kyoto\'s polite irony')}</h2>
    <p>${tje('日本人常开玩笑说：京都人夸你的时候，要多想一想。先看表面的意思猜一猜，再点开看“其实”。', 'ほめられたら、ちょっと考えてみて。まず表の意味を見て、本当の意味を当ててみましょう。', 'The joke in Japan goes: when someone from Kyoto praises you, think twice. Read the surface meaning, guess, then tap to see what may really be meant.')}</p>
    <p class="small muted">${tje('多数是流传很广的段子，不是人人都这么说话，真心夸你的时候也很多。别拿它去猜每一个京都人。', '多くは有名な「あるある」や笑い話です。本当にほめていることもたくさんあります。', 'Most of these are well-known jokes. Not everyone in Kyoto talks this way, and plenty of praise is sincere, so don\'t second-guess everyone you meet.')}</p>
    ${d.ura.map(u => `<div class="wb-card"><div class="pr-sent"><div>${hgJp(u.d[0], u.d[2])}<span class="small muted">${uiJa() ? esc(u.s[0]) : `${tje('表面：', '', 'Sounds like: ')}${esc(hgL(u.lit))}`}</span></div>${hgSay(u.d, u.v)}</div>
      <details class="hg-real"><summary>${tje('其实是……', '本当の意味は…', 'What it may mean')}</summary><p><b>${esc(hgN(u.real))}</b></p>${uiJa() ? '' : `<p class="small">🙋 ${tje('怎么接：', '', 'What to do: ')}${esc(hgL(u.do))}</p><p class="small muted">${esc(hgL(u.n))}</p>`}</details></div>`).join('')}
    <div class="row"><a class="btn pri" href="#hg/q/kyoto">${tje('小测', '確認テスト', 'Quiz')}</a></div>${hgNote()}</section>`);
  return p;
}

/* ---------- 小测 ---------- */
function hgQuiz(d, id) {
  const r = d.regions.find(x => x.id === id), back = r ? `#hg/${r.id}` : '#hg';
  const mk = (options, right, eyebrow, main_, say, explain) => { const o = shuffle([right, ...options]); return { id: null, kind: 'grammar', options: o, answer: o.indexOf(right), ...(say ? { say } : {}), prompt: `<div class="eyebrow">${eyebrow}</div>${main_}`, explain }; };
  const mean = x => uiJa() ? x.s : hgL(x.t), pick = (arr, n) => shuffle([...new Set(arr)]).slice(0, n);
  const sent = w => `<div>${hgJp(w.e[0], w.e[2])}</div><div class="small muted"><span lang="ja">${esc(w.es[0])}</span>${uiJa() ? '' : ` ${esc(hgL(w.et))}`}</div>`;
  const qMean = (rg, w) => mk(pick(rg.w.filter(x => mean(x) !== mean(w)).map(mean), 3), mean(w), `${rg.ic} ${esc(hgN(rg.t))} · ${tje('是什么意思？', 'どういう意味？', 'What does it mean?')}`,
    `<div class="q-sent">${hgJp(w.d[0], w.d[2])}</div><div class="small">${hgJp(w.e[0], w.e[2])}</div>`, `v${w.v}:${w.e[1]}`, `${sent(w)}${uiJa() ? '' : `<div class="small muted">${esc(hgL(w.n))}</div>`}`);
  const qWhere = (rg, w) => mk(pick(d.regions.filter(x => x !== rg).map(x => hgN(x.t)), 3), hgN(rg.t), tje('这是哪里话？', 'どこの方言？', 'Where is this from?'),
    `<div class="q-sent">${hgJp(w.e[0], w.e[2])}</div>${uiJa() ? '' : `<div class="small muted">${esc(hgL(w.et))}</div>`}`, `v${w.v}:${w.e[1]}`, `<div><b lang="ja">${esc(w.d[0])}</b> = <span lang="ja">${esc(w.s)}</span> · <a href="#hg/${rg.id}">${esc(hgN(rg.t))} ›</a></div>`);
  const qUra = u => mk(pick(d.ura.filter(x => x !== u).map(x => hgN(x.real)), 3), hgN(u.real), `😏 ${tje('其实是什么意思？', '本当の意味は？', 'What may it really mean?')}`,
    `<div class="q-sent">${hgJp(u.d[0], u.d[2])}</div><div class="small muted">${esc(uiJa() ? u.s[0] : hgL(u.lit))}</div>`, `v${u.v}:${u.d[1]}`, uiJa() ? '' : `<div class="small muted">${esc(hgL(u.do))}</div>`);
  const qs = r ? shuffle([...shuffle(r.w).slice(0, r.id === 'kyoto' ? 6 : 8).map(w => qMean(r, w)), ...(r.id === 'kyoto' ? shuffle(d.ura).slice(0, 3).map(qUra) : [])])
    : shuffle(d.regions.flatMap(x => { const only = shuffle(x.w.filter(w => (HG_ONLY[x.id] || []).includes(w.d[0]))).slice(0, 1); return only.map(w => qWhere(x, w)); })).slice(0, 10);
  const host = h('<div></div>'), title = r ? hgN(r.t) : hgT();
  setTimeout(() => runQuiz(host, qs, { title, noRecord: true, xpEach: 5, onDone: res => {
    if (!res) { location.hash = back; return; }
    if (r && res.score / res.total >= .8 && hgS()[r.id] !== 2) { hgS()[r.id] = 2; save(); }
    quizSummary(host, res, { title, again: () => { main.innerHTML = ''; viewHg(`q/${id || ''}`); }, extraHTML: `<p><a class="btn ghost" href="${back}">← ${esc(r ? hgN(r.t) : hgT())}</a></p>` });
  } }), 0);
  return host;
}
