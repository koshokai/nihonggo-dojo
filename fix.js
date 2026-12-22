// 改错练习（間違い探し / Spot the Mistake）：助词、动词、形容词、句型、敬语、中文思维陷阱、N3–N1 语法等，N5–N1。
// - 公开目录 lang/ja-fix.json：分类、每道题的编号/分类/级别；每类前几道免费题带全部内容
//   （其余题目是会员内容：私有仓库 → Supabase member_content「ja-fix.json」，memberData 取；tools/build_fix.py 生成）。
// - 一道题：判断对错 →（错句）错在哪、怎么改 /（对句）为什么这样用 → 为什么 → 讲解（正确句、翻译、规则、对比句）。
// - 页面：#fix 首页、#fix/s/<分类> 练一类、#fix/q 混合练习、#fix/d 每日 5 题、#fix/w 错题复习。
// - 学习记录 S.fix = { id: 1 全对过 | 2 错过（在错题本里） }，S.fixLv = 'N5' | 'N4' | ''（不限），S.fixDay = { d: 日期, n: 得分 }。
let FX_CAT = null, FX_CAT_P = null;
const fxT = () => tje('改错练习', '間違い探し', 'Spot the Mistake');
const fxL = o => o ? (uiEn() ? o.en : o.zh) : '';
const fxS = () => (S.fix = S.fix || {});
const fxMember = () => typeof isMember === 'function' && isMember('ja');
function fxCat() {
  if (FX_CAT) return Promise.resolve(FX_CAT);
  if (!FX_CAT_P) FX_CAT_P = (typeof fetchJsonRetry === 'function' ? fetchJsonRetry('lang/ja-fix.json') : fetch('lang/ja-fix.json').then(r => r.json()))
    .then(d => { if (!d) throw new Error('no catalog'); FX_CAT = d; return d; }).catch(e => { FX_CAT_P = null; throw e; });
  return FX_CAT_P;
}
const fxFull = () => fxMember() && typeof memberData === 'function' ? memberData('ja', 'ja-fix.json').catch(() => null) : Promise.resolve(null);
// 能做的题（有全部内容的）：免费题 + 会员完整版
const fxPlayable = (cat, full) => {
  const m = {}; ((full && full.items) || []).forEach(x => { m[x.id] = x; });
  return cat.items.map(x => x.s ? x : m[x.id]).filter(Boolean);
};
const fxLvOk = it => !S.fixLv || it.lv === S.fixLv;
const fxToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
// 按日期固定的顺序（每日 5 题：同一天打开几次都是同样的题）
const fxSeeded = (arr, seed) => { let x = 0; for (const c of seed) x = (x * 31 + c.charCodeAt(0)) >>> 0; const rnd = () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296); const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function viewFix(arg = '') {
  if (S.fixLv === undefined && ['N5', 'N4', 'N3', 'N2', 'N1'].includes(S.level)) S.fixLv = S.level;   // 第一次来：先只列自己级别的题（点「全部」可以看所有级别）
  const [a, b] = String(arg || '').split('/');
  const hold = h('<section class="panel"><div class="skel" role="status"><i></i><i></i><i></i></div></section>'); main.append(hold);
  Promise.all([fxCat(), fxFull()]).then(([cat, full]) => {
    if (!hold.isConnected) return;
    const node = a === 's' ? fxRun(cat, full, 's', b) : ['q', 'd', 'w'].includes(a) ? fxRun(cat, full, a) : fxHome(cat, full);
    if (node) hold.replaceWith(node); else hold.remove();
  }).catch(() => { if (hold.isConnected) hold.innerHTML = `<p class="muted">${tje('暂时打不开，请检查网络后再试。', '読み込めませんでした。', 'Could not load. Please check your connection and try again.')}</p>`; });
}

/* ---------- 首页 ---------- */
function fxHome(cat, full) {
  const st = fxS(), mem = fxMember(), all = cat.items, done = all.filter(x => st[x.id] === 1).length, wrong = all.filter(x => st[x.id] === 2).length;
  const day = S.fixDay && S.fixDay.d === fxToday() ? S.fixDay : null;
  const f = document.createDocumentFragment();
  f.append(h(`<section class="panel fx-hero">
    <div class="eyebrow">${tje('专题', '特集', 'Topic')}</div>
    <h2 class="nm-title">${fxT()}<small>${tje('这句话哪里不对？助词、动词、形容词为什么这样用', 'この文、どこが違う？ 助詞・動詞・形容詞の「なぜ」', 'What\'s wrong with this sentence? The "why" behind particles, verbs and adjectives')}</small></h2>
    <div class="fx-demo" lang="ja">図書館<s>に</s><b>で</b>勉強します。</div>
    ${done ? '' : `<p class="small">${tje(`每道题三步：先判断对错，再找出错在哪、怎么改（对的句子就问为什么这样用），最后选出原因，看讲解和对比句。一共 ${all.length} 道，N5–N1；每类前 ${cat.free} 道免费，其余是会员内容。`,
      '', `Three steps per question: decide if it's right, find and fix the mistake (or say why it's right), then pick the reason and read the explanation. ${all.length} questions, N5–N1. The first ${cat.free} in each group are free; the rest are for members.`)}</p>`}
    <div class="row between wb-prog"><span class="small muted">${tje(`全对 ${done} / ${all.length}`, `${done} / ${all.length}`, `${done} / ${all.length} mastered`)}</span><div class="bar"><i style="width:${Math.round(done / all.length * 100)}%"></i></div></div>
    <div class="row"><a class="btn pri" href="#fix/d">${day ? tje(`今天的 5 题：${day.n} / 5 ✓`, `今日の5問：${day.n} / 5 ✓`, `Today's 5: ${day.n} / 5 ✓`) : tje('每日 5 题', '今日の5問', 'Daily 5')}</a>
      <a class="btn" href="#fix/q">${tje('混合练习', 'ミックス練習', 'Mixed practice')}</a>
      ${wrong ? `<a class="btn" href="#fix/w">${tje(`错题复习 ${wrong}`, `間違えた問題 ${wrong}`, `Review mistakes (${wrong})`)}</a>` : ''}</div>
    <div class="row fx-lv" role="group" aria-label="${tje('级别', 'レベル', 'Level')}">${[['', tje('全部', 'すべて', 'All')], ['N5', 'N5'], ['N4', 'N4'], ['N3', 'N3'], ['N2', 'N2'], ['N1', 'N1']].map(([v, t]) => `<button type="button" class="chip ${(S.fixLv || '') === v ? 'on' : ''}" data-lv="${v}">${t}</button>`).join('')}</div>
    ${mem ? '' : `<p class="small muted">🔒 ${tje('会员可以做全部题目，错题自动进复习。', 'メンバーは全問題を練習できます。', 'Members get every question, with automatic review of mistakes.')} <a href="#vip">${tje('了解会员', 'メンバーについて', 'About membership')} ›</a></p>`}
  </section>`));
  const LVS = ['N5', 'N4', 'N3', 'N2', 'N1'];
  f.append(h(`<section class="panel"><div class="fx-secs">${cat.secs.map(s => {
    const its = all.filter(x => x.sec === s.id), n = its.filter(x => st[x.id] === 1).length;
    if (S.fixLv && !its.some(x => x.lv === S.fixLv)) return '';
    const lv = LVS.filter(l => its.some(x => x.lv === l)), span = lv.length > 1 ? `${lv[0]}–${lv[lv.length - 1]}` : (lv[0] || '');
    return `<a class="fx-sec" href="#fix/s/${s.id}"><span class="fx-ic" lang="ja">${esc(s.ic)}</span><span class="nm-sec-t"><b>${esc(fxL(s))}</b><span class="small muted">${esc(uiEn() ? s.sub_en : s.sub_zh)}</span>
      <span class="small muted">${span} · ${n} / ${its.length}${mem ? '' : ` · <span class="tag">${tje(`免费 ${Math.min(cat.free, its.length)} 题`, `無料 ${Math.min(cat.free, its.length)} 問`, `${Math.min(cat.free, its.length)} free`)}</span>`}</span></span></a>`;
  }).join('')}</div></section>`));
  setTimeout(() => document.querySelectorAll('.fx-lv [data-lv]').forEach(b => { b.onclick = () => { S.fixLv = b.dataset.lv; save(); main.innerHTML = ''; viewFix(''); }; }), 0);
  return f;
}

/* ---------- 一组题 ---------- */
function fxRun(cat, full, mode, sid) {
  const st = fxS(), sec = sid && cat.secs.find(x => x.id === sid);
  if (mode === 's' && !sec) { location.replace('#fix'); return null; }
  const play = fxPlayable(cat, full);
  let pool = play.filter(it => (!sec || it.sec === sec.id));
  if (mode !== 's' || pool.some(fxLvOk)) pool = pool.filter(fxLvOk);
  let qs;
  if (mode === 'd') qs = fxSeeded(pool, fxToday()).sort((x, y) => (st[x.id] === 1) - (st[y.id] === 1)).slice(0, 5);
  else if (mode === 'w') qs = shuffle(pool.filter(it => st[it.id] === 2)).slice(0, 10);
  else qs = [...shuffle(pool.filter(it => !st[it.id])), ...shuffle(pool.filter(it => st[it.id] === 2)), ...shuffle(pool.filter(it => st[it.id] === 1))].slice(0, 10);
  const back = sec ? `#fix/s/${sec.id}` : '#fix';
  const locked = cat.items.filter(x => (!sec || x.sec === sec.id) && !play.some(y => y.id === x.id)).length;
  const upsell = locked ? `<div class="wb-card fx-up"><p>🔒 ${tje(`${sec ? '这一类' : ''}还有 ${locked} 道会员题：更多助词、动词、句型的陷阱，错题自动进复习。`, `メンバー限定の問題があと ${locked} 問あります。`, `${locked} more questions${sec ? ' in this group' : ''} are for members, with automatic review of mistakes.`)}</p><a class="btn pri" href="#vip">${tje('了解会员', 'メンバーについて', 'About membership')}</a></div>` : '';
  if (!qs.length) return h(`<section class="panel"><a class="small" href="#fix">← ${fxT()}</a>
    <p>${mode === 'w' ? tje('错题本是空的，太棒了！', '間違えた問題はありません。すばらしい！', 'No mistakes to review. Great job!') : tje('这里暂时没有可以做的题。', '今はできる問題がありません。', 'No questions available here yet.')}</p>${upsell}</section>`);
  const title = mode === 'd' ? tje('每日 5 题', '今日の5問', 'Daily 5') : mode === 'w' ? tje('错题复习', '間違えた問題', 'Review mistakes') : sec ? fxL(sec) : tje('混合练习', 'ミックス練習', 'Mixed practice');
  const host = h('<div></div>');
  setTimeout(() => fxQuiz(host, qs, { title, onDone: r => {
    if (!r) { location.hash = back; return; }
    if (mode === 'd') S.fixDay = { d: fxToday(), n: r.score };
    save();
    quizSummary(host, r, { title, extraHTML: upsell, again: () => { main.innerHTML = ''; viewFix(mode === 's' ? `s/${sec.id}` : mode === 'd' ? 'q' : mode); } });
  } }), 0);
  return host;
}

// 把改法 [原文片段, 改成] 显示成句子里的删除线 + 新字（只标出真正不同的部分）
function fxEdit(s, a, b) {
  let p = 0; while (p < a.length && p < b.length && a[p] === b[p]) p++;
  let q = 0; while (q < a.length - p && q < b.length - p && a[a.length - 1 - q] === b[b.length - 1 - q]) q++;
  const i = s.indexOf(a), del = a.slice(p, a.length - q), ins = b.slice(p, b.length - q);
  return esc(s.slice(0, i + p)) + (del ? `<s>${esc(del)}</s>` : '') + (ins ? `<b>${esc(ins)}</b>` : '') + esc(s.slice(i + a.length - q));
}
const fxSent = (t, f, a = -1, b = -1) => `<div class="fx-sent jp furi" lang="ja">${typeof furiHTML === 'function' && f ? furiHTML(t, f, a, b) : esc(t)}</div>`;

function fxQuiz(host, qs, { title, onDone }) {
  let i = 0, combo = 0;
  const res = [], st = fxS();
  host.innerHTML = '';
  const box = h(`<section class="panel quiz fx-quiz">
    <div class="row between"><h2>${esc(title)}</h2><button class="btn ghost" type="button" data-exit>${tje('退出', 'やめる', 'Quit')}</button></div>
    <div class="progress-top"><span class="small" data-count></span><div class="bar"><i data-bar style="width:0"></i></div><span class="small" data-extra></span></div>
    <div data-stage></div></section>`);
  host.append(box);
  const stage = box.querySelector('[data-stage]');
  focusMode(true);
  box.querySelector('[data-exit]').onclick = async () => {
    if (res.length && res.length < qs.length && !await askConfirm(tje('确定退出吗？这一轮的进度不会保存。', 'やめますか？ このラウンドの進み具合は保存されません。', 'Quit? Your progress in this round won\'t be saved.'), tje('退出', 'やめる', 'Quit'), tje('继续做题', '続ける', 'Keep going'))) return;
    keyHandler = null; focusMode(false); onDone(null);
  };
  function show() {
    const it = qs[i], en = uiEn();
    box.querySelector('[data-count]').textContent = `${i + 1} / ${qs.length}`;
    box.querySelector('[data-bar]').style.width = (i / qs.length * 100) + '%';
    box.querySelector('[data-extra]').innerHTML = combo >= 3 ? `<span class="combo">${tje(`${combo} 连对`, `${combo} 問連続正解`, `${combo} in a row`)}</span>` : '';
    const sec = (FX_CAT && FX_CAT.secs.find(s => s.id === it.sec)) || {};
    const fo = it.ok ? it.s.indexOf(it.fo) : -1;
    const marks = [];   // 每一步答对没有
    stage.innerHTML = `<div class="q-prompt pop"><div class="row"><span class="tag lv">${it.lv}</span><span class="tag">${esc(fxL(sec))}</span></div>
      <div data-sent>${fxSent(it.s, it.sf)}</div></div><div data-step></div><div data-fb role="status" aria-live="polite"></div>`;
    const step = stage.querySelector('[data-step]'), fb = stage.querySelector('[data-fb]');
    // 一步：题目 + 选项（打乱），选完标出对错，延迟进入下一步
    const ask = (q, opts, lang, cb) => {
      const order = shuffle(opts.map((_, k) => k));
      step.innerHTML = `<p class="fx-q"><b>${q}</b></p><div class="opts">${order.map((k, j) => `<button class="opt" type="button" data-o="${k}"><span class="k">${j + 1}</span><span ${lang ? `lang="${lang}"` : ''}>${opts[k]}</span></button>`).join('')}</div>`;
      const btns = [...step.querySelectorAll('[data-o]')];
      let done = false;
      const pick = k => {
        if (done) return; done = true; keyHandler = null;
        const ok = k === 0; marks.push(ok);
        btns.forEach(b => { b.disabled = true; if (+b.dataset.o === 0) b.classList.add('right'); else if (+b.dataset.o === k) b.classList.add('wrong'); });
        buzz(ok ? 12 : [30, 50, 30]);
        setTimeout(() => cb(ok, k), ok ? 450 : 1100);
      };
      btns.forEach(b => { b.onclick = () => pick(+b.dataset.o); });
      keyHandler = e => { const j = +e.key - 1; if (j >= 0 && j < btns.length) pick(+btns[j].dataset.o); };
    };
    const why = () => ask(it.ok ? tje(`为什么这里用「${esc(it.fo)}」？`, `なぜここは「${esc(it.fo)}」？`, `Why 「${esc(it.fo)}」 here?`) : tje('为什么？', 'なぜ？', 'Why?'),
      (en ? it.why.en : it.why.zh).map(esc), '', () => finish());
    // ① 对还是错
    step.innerHTML = `<p class="fx-q"><b>${tje('这句话对吗？', 'この文は正しい？', 'Is this sentence correct?')}</b></p>
      <div class="fx-judge"><button class="opt" type="button" data-j="1"><span class="k">1</span>⭕ ${tje('对', '正しい', 'Correct')}</button><button class="opt" type="button" data-j="0"><span class="k">2</span>❌ ${tje('有错', '間違いがある', 'Has a mistake')}</button></div>`;
    const judge = v => {
      keyHandler = null;
      const ok = (v === 1) === it.ok; marks.push(ok);
      step.querySelectorAll('[data-j]').forEach(b => { b.disabled = true; if ((+b.dataset.j === 1) === it.ok) b.classList.add('right'); else b.classList.add('wrong'); });
      buzz(ok ? 12 : [30, 50, 30]);
      setTimeout(() => {
        if (it.ok) {   // 对句：标出要问的地方，问为什么
          stage.querySelector('[data-sent]').innerHTML = fxSent(it.s, it.sf, fo, fo + it.fo.length);
          why();
        } else ask(tje('错在哪？怎么改？', 'どこが違う？ どう直す？', 'Where\'s the mistake? How do you fix it?'), it.fix.map(([a, b]) => fxEdit(it.s, a, b)), 'ja', () => why());
      }, ok ? 450 : 1100);
    };
    step.querySelectorAll('[data-j]').forEach(b => { b.onclick = () => judge(+b.dataset.j); });
    keyHandler = e => { if (e.key === '1') judge(1); else if (e.key === '2') judge(0); };
    function finish() {
      const ok = marks.every(Boolean), right = marks.filter(Boolean).length;
      res.push({ q: { explain: esc(it.s), options: [it.ans, ok ? it.ans : tje(`${right} / ${marks.length} 步答对`, `${right} / ${marks.length} 正解`, `${right} of ${marks.length} steps right`)], answer: 0, optLang: 'ja' }, pick: ok ? 0 : 1, ok });
      if (ok) { if (st[it.id] !== 1) st[it.id] = 1; } else st[it.id] = 2;
      combo = ok ? combo + 1 : 0;
      addXP(ok ? 10 + (combo && combo % 5 === 0 ? 5 : 0) : right * 2);
      if (ok) popFrom(step);
      const p = it.pair;
      step.innerHTML = '';
      fb.innerHTML = `<div class="feedback ${ok ? 'ok' : 'no'}"><div class="fb-t">
          <b>${ok ? tje('全部答对！', '全問正解！', 'All steps correct!') : tje(`答对 ${right} / ${marks.length} 步，已记入错题本`, `${right} / ${marks.length} 正解。間違えた問題に記録しました`, `${right} of ${marks.length} steps right. Saved for review.`)}</b>
          <div class="fx-steps">${marks.map(m => m ? '✅' : '❌').join(' ')}</div></div></div>
        <div class="wb-card"><h3>${it.ok ? tje('⭕ 这句是对的', '⭕ この文は正しい', '⭕ This sentence is correct') : tje('✏️ 正确的句子', '✏️ 正しい文', '✏️ Corrected sentence')}</h3>
          ${it.ok ? '' : `<div class="fx-was small muted" lang="ja">${fxEdit(it.s, it.fix[0][0], it.fix[0][1])}</div>`}
          ${fxSent(it.ans, it.af)}<p class="small muted">${esc(en ? it.en : it.zh)}</p></div>
        <div class="wb-card"><h3>💡 ${tje('为什么', 'なぜ', 'Why')}</h3><p>${esc(en ? it.why.en[0] : it.why.zh[0])}</p><p class="fx-rule"><b>${tje('规则：', 'ルール：', 'Rule: ')}</b>${esc(fxL(it.rule))}</p></div>
        ${p ? `<div class="wb-card"><h3>🔁 ${tje('对比一下', '比べてみよう', 'Compare')}</h3>${fxSent(p[0], it.pf)}<p class="small muted">${esc(en ? p[2] : p[1])}</p></div>` : ''}
        <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn pri" type="button" data-next>${i + 1 < qs.length ? tje('下一题', '次へ', 'Next') : tje('查看结果', '結果を見る', 'See results')}${KBD ? (uiEn() ? ' (Enter)' : '（Enter）') : ''}</button></div>`;
      save();
      const nx = fb.querySelector('[data-next]');
      nx.onclick = next; nx.focus({ preventScroll: true });
      keyHandler = e => { if (e.key === 'Enter') next(); };
      requestAnimationFrame(() => fb.scrollIntoView({ block: 'start', behavior: reduceMotion() ? 'auto' : 'smooth' }));
    }
  }
  function next() { i++; if (i < qs.length) show(); else { keyHandler = null; focusMode(false); onDone({ res, score: res.filter(r => r.ok).length, total: res.length }); } }
  show();
}
