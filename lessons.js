// 主线课程（日语）：一级分成一课一课，每课 ① 复习 ② 新词 ③ 语法 ④ 汉字 ⑤ 会话 ⑥ 小测，80% 过关解锁下一课。
// 数据：lang/ja-lessons-<级别>.json（tools/curriculum/build_lessons.py 生成；词、语法、汉字用 app.js 里的 id，单词卡、语法测验、汉字卡都是现成的）。
// 会员：N5 全部免费；N4 起第 6 课以后是会员内容（LES_FREE）。
// 记录：S.les[课 id] = { s: 小测最好成绩（0–1）, at: 过关时间, st: { w: 1, g: 1, k: 1, d: 1 } 各步完成 }
// 老用户：核心词大多已经在单词卡里背过（r > 0）、本课语法也学过的，算「已掌握」（不用从头来，也可以直接做小测过关）。
const LES_LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'];   // 已经做好的级别（做好一级就加进来）
const LES_FREE = { N5: 99, N4: 5, N3: 1, N2: 1, N1: 1 };   // 每级前几课免费（N3 以上第 1 课是试学）
const LES = {}, LES_P = {};
// 公开文件：免费的课是完整的，会员的课只有目录（lock）。会员再从服务器取完整版（memberData，私有仓库 dist/ja-lessons-N4.json）
const lesKey = L => L + (typeof isMember === 'function' && isMember('ja') ? '+' : '');
const lesLoad = L => { const k = lesKey(L); return LES[k] ? Promise.resolve(LES[k]) : (LES_P[k] = LES_P[k] || (typeof fetchJsonRetry === 'function' ? fetchJsonRetry(`lang/ja-lessons-${L}.json`) : fetch(`lang/ja-lessons-${L}.json`).then(r => r.json()))
  .then(d => { if (!d) throw new Error('no lessons'); return d.lessons.some(l => l.lock) && k.endsWith('+') && typeof memberData === 'function' ? memberData('ja', `ja-lessons-${L}.json`).then(full => full || d).catch(() => d) : d; })
  .then(d => { LES[k] = LES[L] = d; return d; }).catch(e => { delete LES_P[k]; throw e; })); };
const lesRec = id => ((S.les = S.les || {})[id] = S.les[id] || { s: 0, at: 0, st: {} });
const lesPassed = id => !!((S.les || {})[id] || {}).at;
const lesLv = () => LES_LEVELS.includes(S.level) ? S.level : LES_LEVELS[0];
const lesFree = l => l.n <= (LES_FREE[l.id.split('-')[0]] || 0);
const lesOpen = l => lesFree(l) || (typeof isMember === 'function' && isMember('ja'));
const lesL = (zh, en) => uiEn() ? en : zh;
// 已掌握：核心词 80% 以上背过、语法都学过（单词卡或阶段测试答对过）
function lesKnown(l) {
  const srs = S.srs || {}, words = l.core.filter(id => ITEMS[id]);
  if (!words.length) return false;
  const w = words.filter(id => (srs[id] || {}).r > 0).length / words.length;
  const g = l.g.every(id => (srs[id] || {}).r > 0 || (S.ptOk || {})[id]);
  return w >= 0.8 && g;
}
const lesDone = l => lesPassed(l.id) || lesKnown(l);
const lesNext = d => d.lessons.find(l => !lesDone(l)) || null;

function viewLes(arg = '') {
  const id = String(arg || '');
  const L = /^N\d(-|$)/.test(id) ? id.slice(0, 2) : lesLv();   // #les/N3 = N3 的课程地图
  const hold = h('<section class="panel"><div class="skel" role="status"><i></i><i></i><i></i></div></section>'); main.append(hold);
  lesLoad(L).then(d => {
    if (!hold.isConnected) return;
    const parts = id.split('/');
    const l = d.lessons.find(x => x.id === parts[0]);
    hold.replaceWith(l ? (parts[1] === 'quiz' ? lesQuiz(d, l) : lesPage(d, l)) : lesMap(d));
  }).catch(() => { if (hold.isConnected) hold.innerHTML = `<p class="muted">${tje('暂时打不开，请检查网络后再试。', '読み込めませんでした。', 'Could not load. Please check your connection.')}</p>`; });
}

/* ---------- 课程地图 ---------- */
function lesMap(d) {
  const f = document.createDocumentFragment(), next = lesNext(d), done = d.lessons.filter(lesDone).length;
  const top = h(`<section class="panel les-hero">
    <div class="eyebrow">${tje('主线课程', 'メインコース', 'Main course')} · ${d.lv}</div>
    <h2>${tje(`${d.lv} 全 ${d.lessons.length} 课`, '', `${d.lv} in ${d.lessons.length} lessons`)}</h2>
    <p class="small">${tje('从第 1 课开始，一课一课往下学：每课一批新词、一两个语法、几个汉字，再用会话（高级别还有短文）把它们串起来。每课只用到前面学过的东西，过关以后解锁下一课。', '', 'Go lesson by lesson: each one adds a set of new words, a grammar point or two and a few kanji, then ties them together in a dialogue (plus a short text at higher levels). Every lesson only uses what came before, and passing unlocks the next one.')}</p>
    <div class="row between les-prog"><span class="small muted">${tje(`已完成 ${done} / ${d.lessons.length}`, '', `${done} / ${d.lessons.length} done`)}</span><div class="bar"><i style="width:${Math.round(done / d.lessons.length * 100)}%"></i></div></div>
    ${next ? `<a class="btn pri big" href="#les/${next.id}">${done ? tje('继续', '続き', 'Continue') : tje('开始第 1 课', '第 1 課から', 'Start lesson 1')}：${next.n}. <span lang="ja">${esc(next.ja)}</span></a>` : `<p><b>${tje(`${d.lv} 的课程全部完成了！`, '', `You finished every ${d.lv} lesson!`)}</b> <a href="#path/${d.lv}">${tje('去做毕业测试 →', '', 'Take the graduation test →')}</a></p>`}
    ${LES_LEVELS.includes(S.level) ? '' : `<p class="small muted">${tje(`你现在的级别是 ${S.level}。主线课程目前只有 ${LES_LEVELS.join('、')}，其他级别正在制作；可以先在这里打好基础。`, '', `Your level is ${S.level}. The main course currently covers ${LES_LEVELS.join(', ')}; other levels are on the way.`)}</p>`}
  </section>`);
  top.prepend(h(`<div class="chips les-lvs" role="tablist">${LES_LEVELS.map(x => `<a class="chip${x === d.lv ? ' on' : ''}" role="tab" aria-selected="${x === d.lv}" href="#les/${x}">${x}</a>`).join('')}</div>`));   // 换级别看课程
  f.append(top);
  const map = h('<section class="panel les-map"></section>');
  let reached = true;
  for (const l of d.lessons) {
    const st = lesPassed(l.id) ? 'done' : lesKnown(l) ? 'known' : reached ? 'now' : 'later';
    if (st === 'now') reached = false;
    const rec = (S.les || {})[l.id];
    map.append(h(`<a class="les-node ${st}" href="#les/${l.id}"><span class="les-n">${st === 'done' || st === 'known' ? '✓' : l.n}</span>
      <span class="les-t"><b lang="ja">${esc(l.ja)}</b><span class="small muted">${esc(lesL(l.zh, l.en))}</span><span class="small muted les-goal">${esc(lesL(l.goal_zh, l.goal_en))}</span></span>
      <span class="les-r">${st === 'known' ? `<span class="tag">${tje('已掌握', '習得済み', 'Known')}</span>` : rec && rec.s ? `<span class="tag">${Math.round(rec.s * 100)}%</span>` : ''}${lesOpen(l) ? '' : (typeof vipTag === 'function' ? vipTag('inl') : '')}</span></a>`));
  }
  f.append(map);
  f.append(h(`<p class="small muted center">${tje('单词表、语法表、阅读、听力、情景课程等还在原来的地方，可以随时查、随时练。', '', 'Word lists, grammar, reading, listening and scenario lessons are still where they were, for lookup and extra practice anytime.')}</p>`));
  return f;
}

/* ---------- 一课 ---------- */
const lesWord = id => { const v = ITEMS[id]; return v ? `<div class="les-word"><span class="jp furi" lang="ja">${jrWord(v.w, v.r)}</span>${speakBtn(v.r)}<span class="small muted">${esc(uiEn() ? v.en || v.m : v.m)}</span></div>` : ''; };
const lesJp = ([s, kana, furi]) => { const a = s.indexOf('['), plain = s.replace(/[[\]]/g, ''), b = a < 0 ? -1 : s.indexOf(']') - 1; return furi ? furiHTML(plain, furi, a, b) : esc(plain); };
function lesPage(d, l) {
  const i = d.lessons.indexOf(l), prev = d.lessons[i - 1], next = d.lessons[i + 1], rec = lesRec(l.id);
  const head = `<a class="small" href="#les/${d.lv}">← ${tje('课程地图', 'コース一覧', 'Course map')}</a>
    <div class="les-head"><span class="les-big-n">${l.n}</span><div><h2 lang="ja">${esc(l.ja)}</h2><div class="muted">${esc(lesL(l.zh, l.en))}</div></div></div>
    <p class="les-goalbox">🎯 ${esc(lesL(l.goal_zh, l.goal_en))}</p>`;
  if (lesOpen(l) && !l.dialog) return h(`<section class="panel les-page">${head}<p class="muted">${tje('这一课的内容还没下载下来，请联网后再打开。', '', 'This lesson hasn\'t downloaded yet. Please connect to the internet and try again.')}</p></section>`);
  if (!lesOpen(l)) return h(`<section class="panel les-page">${head}<div class="wb-locked"><p><b>${tje(`${l.id.split('-')[0]} 第 ${LES_FREE[l.id.split('-')[0]] + 1} 课以后是会员内容`, '', `Lessons from ${LES_FREE[l.id.split('-')[0]] + 1} on are for members`)}</b></p><a class="btn pri" href="#vip">${tje('了解会员', 'メンバーについて', 'About membership')}</a></div></section>`);
  if (prev && !lesDone(prev) && !rec.at && !rec.peek) {   // 跳着学：提醒一下（可以直接测试过关）
    const p = h(`<section class="panel les-page">${head}
      <p>${tje(`建议先学完第 ${prev.n} 课「`, '', `We suggest finishing lesson ${prev.n} first (`)}<span lang="ja">${esc(prev.ja)}</span>${tje('」。这一课会用到前面学过的词和语法。', '', '). This lesson builds on the words and grammar before it.')}</p>
      <div class="row"><a class="btn pri" href="#les/${prev.id}">${tje(`去第 ${prev.n} 课`, '', `Go to lesson ${prev.n}`)}</a><a class="btn" href="#les/${l.id}/quiz">${tje('已经会了，直接测试', '', 'I know this — test me')}</a><button class="btn ghost" type="button" data-peek>${tje('先看看这一课', '', 'Just look')}</button></div></section>`);
    p.querySelector('[data-peek]').onclick = () => { rec.peek = 1; save(); render(); };
    return p;
  }
  const due = typeof dueList === 'function' ? dueList(['N5', 'N4']).filter(v => d.lessons.slice(0, i).some(x => x.core.includes(v.id) || x.more.includes(v.id))) : [];
  const step = (k, n, t, body, done) => `<section class="les-step ${done ? 'done' : ''}" data-step="${k}"><div class="les-step-h"><span class="les-step-n">${done ? '✓' : n}</span><h3>${t}</h3></div>${body}</section>`;
  const gItems = l.g.map(id => ITEMS[id]).filter(Boolean);
  const gHTML = gItems.map(g => `<div class="les-g"><div class="les-g-h"><b lang="ja">${esc(g.p)}</b><span class="muted">${esc(g.m)}</span></div>${g.how ? `<p class="small">${jrNote(g.how)}</p>` : ''}
    <div class="ex-box">${(l.gx[g.id] || []).map(r => `<div class="ex"><div style="flex:1;min-width:0"><div class="jp furi" lang="ja">${lesJp(r)}</div><div class="small muted">${esc(uiEn() ? r[4] : r[3])}</div></div>${speakBtn(r[1])}</div>`).join('')}</div></div>`).join('');
  const vs = l.dialog.voices || {};
  const lines = l.dialog.lines.map(([sp, ja, kana, furi, zh, en], k) => `<div class="les-line ${k % 2 ? 'r' : ''}" data-v="v${vs[sp] || 8}:${esc(kana)}"><span class="les-sp" lang="ja">${esc(sp)}</span><div class="les-bubble"><div class="jp furi" lang="ja">${lesJp([ja, kana, furi])}</div><div class="small muted les-tr">${esc(uiEn() ? en : zh)}</div></div>${speakBtn(kana)}</div>`).join('');
  const qa = (l.qa || []).map((q, k) => `<div class="wb-q" data-qa="${k}"><div>${esc(lesL(q.q.zh, q.q.en))}</div><div class="wb-opts">${q.opts.map((o, j) => `<button type="button" class="chip-btn" data-o="${j}">${esc(lesL(o.zh, o.en))}</button>`).join('')}</div></div>`).join('');
  const text = l.text ? `<div class="les-text"><h4 lang="ja">${esc(l.text.title.ja)}</h4>${l.text.p.map(([ja, kana, furi, zh, en]) => `<div class="ex"><div style="flex:1;min-width:0"><div class="jp furi" lang="ja">${lesJp([ja, kana, furi])}</div><div class="small muted les-tr">${esc(uiEn() ? en : zh)}</div></div>${speakBtn(kana)}</div>`).join('')}</div>` : '';
  const st = rec.st;
  const p = h(`<section class="panel les-page">${head}
    ${due.length ? step('r', '0', tje('复习', '復習', 'Review'), `<p class="small muted">${tje(`前面几课有 ${due.length} 个词到了复习时间。`, '', `${due.length} words from earlier lessons are due.`)}</p><button class="btn" type="button" data-rev>${tje(`复习 ${due.length} 张`, '', `Review ${due.length}`)}</button>`, false) : ''}
    ${step('w', 1, tje('新词', '新しい言葉', 'New words'), `<div class="les-words">${l.core.map(lesWord).join('')}</div>
      ${l.more.length ? `<details class="les-more"><summary>${tje(`补充词 ${l.more.length} 个（可选）`, '', `${l.more.length} extra words (optional)`)}</summary><div class="les-words">${l.more.map(lesWord).join('')}</div></details>` : ''}
      <button class="btn pri" type="button" data-cards>${tje(`用单词卡记住这些词（${l.core.length} 张）`, '', `Learn them with flashcards (${l.core.length})`)}</button>`, st.w)}
    ${gItems.length ? step('g', 2, tje('语法', '文法', 'Grammar'), gHTML, st.g) : ''}
    ${l.k.length ? step('k', 3, tje('汉字', '漢字', 'Kanji'), `<p class="small muted">${tje('点一个字：笔顺动画、读音、用到它的词，还能写一写。', '', 'Tap a kanji for stroke order, readings, words that use it, and writing practice.')}</p><div class="les-kanji">${l.k.map(k => `<button type="button" class="les-kj" data-kj="${esc(k)}" lang="ja">${esc(k)}</button>`).join('')}</div>`, st.k) : ''}
    ${step('d', 4, tje('会话', '会話', 'Dialogue'), `<p class="small muted">${esc(lesL(l.dialog.scene_zh, l.dialog.scene_en))}</p>
      <div class="row"><button class="btn" type="button" data-play>▶ ${tje('播放全部', 'すべて再生', 'Play all')}</button><button class="btn ghost" type="button" data-tr>${tje('隐藏翻译', '訳を隠す', 'Hide translation')}</button></div>
      <div class="les-dialog">${lines}</div>${text}<h4>${tje('听懂了吗？', '', 'Did you follow?')}</h4>${qa}`, st.d)}
    ${step('q', 5, tje('小测', '確認テスト', 'Lesson test'), `<p class="small muted">${tje('单词、语法和会话，10 题左右，答对 80% 过关。', '', 'About 10 questions on the words, grammar and dialogue. 80% to pass.')}${rec.s ? ` ${tje('最好成绩', '', 'Best')}：${Math.round(rec.s * 100)}%` : ''}</p><a class="btn pri" href="#les/${l.id}/quiz">${rec.at ? tje('再测一次', 'もう一度', 'Take it again') : tje('开始小测', 'テスト開始', 'Start the test')}</a>`, rec.at)}
    <div class="row between wb-nav">${prev ? `<a class="btn ghost" href="#les/${prev.id}">← ${prev.n}</a>` : '<span></span>'}${next ? `<a class="btn ghost" href="#les/${next.id}">${next.n} <span lang="ja">${esc(next.ja)}</span> →</a>` : ''}</div>
  </section>`);
  // 每个角色用自己的声音（index-lessons.json，key「v声音:假名」）；还没有的句子用默认声音
  const swapV = () => p.querySelectorAll('.les-line[data-v]').forEach(r => { if (AUDIO_IDX[r.dataset.v]) r.querySelector('[data-say]').dataset.say = r.dataset.v; });
  if (typeof audioIdx === 'function') audioIdx('lessons').then(swapV).catch(() => {});
  // 会员的课：录音在私有存储（audio/ja-lessons.json），取好临时播放地址
  if (!lesFree(l) && typeof memberAudioKeys === 'function') memberAudioKeys('ja', 'ja-lessons', [...p.querySelectorAll('.les-line[data-v]')].map(r => r.dataset.v).concat([...p.querySelectorAll('[data-say]')].map(b => b.dataset.say))).then(swapV).catch(() => {});
  // 完成一步：编号变 ✓、按钮变成「已完成」，滚到下一步
  const mark = (k, btn) => {
    rec.st[k] = 1; save();
    const s = p.querySelector(`[data-step="${k}"]`); if (!s) return;
    s.classList.add('done'); s.querySelector('.les-step-n').textContent = '✓';
    if (btn) { btn.textContent = '✓ ' + tje('看懂了', 'わかった', 'Got it'); btn.disabled = true; btn.classList.add('ok'); }
    const nx = s.nextElementSibling;
    if (btn && nx && nx.classList.contains('les-step')) setTimeout(() => nx.scrollIntoView({ behavior: 'smooth', block: 'start' }), 250);
  };
  const rev = p.querySelector('[data-rev]');
  if (rev) rev.onclick = () => { main.innerHTML = ''; const host = h('<div></div>'); main.append(host); startCards(host, due.map(v => v.id), tje('复习', '復習', 'Review'), () => render()); };
  p.querySelector('[data-cards]').onclick = () => { mark('w'); main.innerHTML = ''; const host = h('<div></div>'); main.append(host); startCards(host, l.core.filter(id => ITEMS[id] && ITEMS[id].q), `${l.n}. ${l.ja}`, () => render()); };
  // 语法：滚到最后一个例句（看过了）就算这一步完成，不用再点按钮
  const gLast = [...p.querySelectorAll('[data-step="g"] .ex')].pop();
  if (gLast && !st.g && typeof IntersectionObserver === 'function') { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); mark('g'); } }, { threshold: 0.6 }); io.observe(gLast); }
  p.querySelectorAll('[data-kj]').forEach(b => { b.onclick = () => { if (typeof kanjiSheet === 'function') kanjiSheet(b.dataset.kj); const all = [...p.querySelectorAll('[data-kj]')]; b.classList.add('seen'); if (all.every(x => x.classList.contains('seen'))) mark('k'); }; });
  p.querySelector('[data-tr]').onclick = e => { const box = p.querySelector('[data-step="d"]'); box.classList.toggle('no-tr'); e.target.textContent = box.classList.contains('no-tr') ? tje('显示翻译', '訳を表示', 'Show translation') : tje('隐藏翻译', '訳を隠す', 'Hide translation'); };
  // 播放全部：一句接一句（每句放完再放下一句）
  p.querySelector('[data-play]').onclick = () => {
    const rows = [...p.querySelectorAll('.les-line')]; let k = 0;
    const one = () => { rows.forEach(r => r.classList.remove('on')); if (k >= rows.length || !p.isConnected) return; const r = rows[k++]; r.classList.add('on'); r.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); speak(r.querySelector('[data-say]').dataset.say, { onend: () => setTimeout(one, 350) }); };
    one();
  };
  const got = new Set();
  p.querySelectorAll('[data-qa]').forEach(box => {
    const q = l.qa[+box.dataset.qa];
    box.querySelectorAll('[data-o]').forEach(btn => { btn.onclick = () => {
      if (box.classList.contains('ans')) return;
      box.classList.add('ans');
      box.querySelectorAll('[data-o]').forEach(x => { x.disabled = true; if (+x.dataset.o === q.a) x.classList.add('right'); });
      if (+btn.dataset.o !== q.a) btn.classList.add('wrong'); else got.add(q);
      if (p.querySelectorAll('[data-qa].ans').length === l.qa.length) mark('d');
    }; });
  });
  return p;
}

/* ---------- 小测 ---------- */
function lesQuiz(d, l) {
  if (!lesOpen(l) || !l.dialog) { location.replace(`#les/${l.id}`); return h('<div></div>'); }
  const qs = [];
  const words = shuffle(l.core.map(id => ITEMS[id]).filter(v => v && v.q)).slice(0, 5);
  for (const v of words) qs.push(qVocab(v, sample(['reading', 'meaning', 'word'], 1)[0]));
  for (const id of l.g) {
    const g = ITEMS[id], rows = l.gx[id] || [];
    if (!g) continue;
    const r = rows.length ? sample(rows, 1)[0] : null;
    qs.push(qGrammar(g, r ? gramEg([r[0], r[1], uiEn() ? r[4] : r[3], r[2]]) : undefined));
  }
  for (const q of l.qa || []) {
    const opts = q.opts.map(o => lesL(o.zh, o.en));
    qs.push({ id: null, kind: 'listen', options: opts, answer: q.a, prompt: `<div class="eyebrow">${tje('会话', '会話', 'Dialogue')}</div><div>${esc(lesL(q.q.zh, q.q.en))}</div>`, explain: '' });
  }
  const host = h('<div></div>');
  const title = `${l.n}. ${l.ja}`;
  setTimeout(() => runQuiz(host, shuffle(qs).slice(0, 12), { title, xpEach: 10, act: ['g', 'ja'], onDone: r => {
    if (!r) { location.hash = `#les/${l.id}`; return; }
    const rec = lesRec(l.id), score = r.score / r.total, pass = score >= 0.8;
    rec.s = Math.max(rec.s || 0, score); if (pass && !rec.at) rec.at = Date.now();
    save();
    const i = d.lessons.indexOf(l), next = d.lessons[i + 1];
    quizSummary(host, r, { title, again: () => { main.innerHTML = ''; viewLes(`${l.id}/quiz`); },
      extraHTML: pass ? `<p class="les-pass">🎉 ${tje('过关！', '合格！', 'Passed!')} ${next ? `<a class="btn pri" href="#les/${next.id}">${tje(`下一课：${next.n}. `, '', `Next: ${next.n}. `)}<span lang="ja">${esc(next.ja)}</span></a>` : `<a class="btn pri" href="#path/${d.lv}">${tje('去做毕业测试', '', 'Take the graduation test')}</a>`}</p>`
        : `<p class="small muted">${tje('还差一点：再看一遍这一课的词和语法，然后再测。', '', 'Almost there: review this lesson\'s words and grammar, then try again.')} <a href="#les/${l.id}">${tje('回到这一课', '', 'Back to the lesson')}</a></p>` });
  } }), 0);
  return host;
}

// 学习页最上面的「主线课程」卡片（hub.js 调用）
function lesHubCard() {
  const L = lesLv();
  const card = h(`<a class="panel les-card" href="#les"><div class="eyebrow">${tje('主线课程', 'メインコース', 'Main course')} · ${L}</div><div class="les-card-t" data-t><b>${tje('一课一课，循序渐进', '', 'Step by step, lesson by lesson')}</b></div><span class="btn pri" data-go>${tje('打开课程', 'コースを開く', 'Open the course')}</span></a>`);
  lesLoad(L).then(dd => {
    if (!card.isConnected) return;
    const next = lesNext(dd), done = dd.lessons.filter(lesDone).length;
    card.href = next ? `#les/${next.id}` : '#les';
    card.querySelector('[data-t]').innerHTML = next ? `<b>${next.n}. <span lang="ja">${esc(next.ja)}</span></b><span class="small muted">${esc(lesL(next.zh, next.en))} · ${esc(lesL(next.goal_zh, next.goal_en))}</span>` : `<b>${tje(`${L} 课程全部完成`, '', `All ${L} lessons done`)}</b>`;
    card.querySelector('[data-go]').textContent = next ? (done ? tje('继续学习', '続きから', 'Continue') : tje('开始第 1 课', '第 1 課から', 'Start lesson 1')) : tje('查看课程', 'コースを見る', 'View the course');
    card.append(h(`<div class="row between les-prog"><span class="small muted">${done} / ${dd.lessons.length}</span><div class="bar"><i style="width:${Math.round(done / dd.lessons.length * 100)}%"></i></div></div>`));
  }).catch(() => {});
  return card;
}
