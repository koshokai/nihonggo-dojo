// 模拟考的「考后解析」：对错统计、知识点统计、逐题解析（原题、选项、你的答案、考点、解说），以前考过的也能再打开看。
// 用在：日语模拟考（app.js viewExam）、中文 / 英语模拟考（exam2.js）；学习路线的阶段测试和毕业测试（path.js）只用逐题解析。
// 考点：lang/exam-points.json（tools/build_exam_points.py 生成，逐题标注）= {语言: {题目哈希: 大类 + 具体考点}}；词汇题的考点就是考的那个词。
// 题目带 q.xr = { k: 级别 + 题干, t: 题型, o: 题库里的选项顺序, w: 考的词 }（qJlpt、exam2Q 里加）。
// 成绩记录里的 a：每题 6 个字符（哈希后 5 位 + 选了题库里第几个选项，- 是没答），所以不用存题目也能重新打开。
let XR_PTS = null, XR_P = null;
const xrLoad = () => XR_PTS ? Promise.resolve(XR_PTS) : (XR_P = XR_P || fetch('lang/exam-points.json').then(r => r.json()).then(d => (XR_PTS = d)).catch(() => { XR_P = null; return null; }));
const xrHash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h.toString(36); };   // 和 build_exam_points.py 的 h32 一样
const xrKey = s => xrHash(s).slice(-5).padStart(5, '0');
const xrT = tr => (zh, ja, en) => uiEn() ? en : tr === 'zh' ? ja : tr === 'en' ? enNat(zh, ja) : tj(zh, ja, en);

/* ---------- 大类的名字 [中文, 日语, 英语] ---------- */
const XR_READ = { rm: ['主旨和观点', '主旨・筆者の考え', 'Main idea & opinion'], rw: ['原因和理由', '理由を問う問題', 'Reasons'], rd: ['细节查找', '内容の細部', 'Details'], rx: ['词句含义', '語句の意味', 'Meaning in context'], rj: ['内容判断', '内容一致', 'True statements'] };
const XR_CAT = {
  ja: { ...XR_READ, p: ['助词', '助詞', 'Particles'], v: ['活用变形', '活用', 'Conjugation'], c: ['条件・假定', '条件・仮定', 'Conditions'], r: ['原因・理由', '原因・理由', 'Cause & reason'], o: ['转折・让步', '逆接・譲歩', 'Contrast'], t: ['时间・先后', '時・順序', 'Time & order'],
    k: ['敬语', '敬語', 'Honorifics'], g: ['授受・使役・被动', '授受・使役・受身', 'Giving, causative, passive'], j: ['推测・语气', '推量・文末表現', 'Guess & tone'], a: ['目的・打算・变化', '目的・意志・変化', 'Purpose & change'], d: ['添加・程度・限定', '添加・程度・限定', 'Addition & limits'], s: ['依据・立场', '根拠・立場', 'Basis & viewpoint'],
    n: ['名词修饰・名词化', '名詞修飾・名詞化', 'Noun clauses'], b: ['基本句型', '基本文型', 'Basic patterns'], e: ['惯用表达', '慣用表現', 'Set expressions'],
    kl: ['长音和短音', '長音・短音', 'Long & short vowels'], kd: ['清音和浊音', '清音・濁音', 'Voiced sounds'], ks: ['促音', '促音', 'Small っ'], kt: ['特殊读法', '特別な読み方', 'Special readings'], kk: ['训读', '訓読み', 'Kun readings'], ko: ['音读', '音読み', 'On readings'],
    読み: ['汉字读音', '漢字読み', 'Kanji readings'], 表記: ['汉字写法', '漢字の書き方', 'Writing in kanji'], 語形成: ['接头词・接尾词', '接頭語・接尾語', 'Prefixes & suffixes'], 文脈: ['语境选词', '文脈に合う言葉', 'Words in context'], 言換: ['近义词', '類義語', 'Synonyms'], 用法: ['词语用法', '言葉の使い方', 'Word usage'],
    文法: ['语法', '文法', 'Grammar'], 組立: ['语法', '文法', 'Grammar'], 読解: ['阅读', '読解', 'Reading'] },
  zh: { ...XR_READ, l: ['量词', '量詞・数え方', 'Measure words'], b: ['补语', '補語', 'Complements'], q: ['把 / 被 / 让', '「把」「被」「让」', '把 / 被 / 让'], h: ['比较句', '比較文', 'Comparisons'], y: ['语序・病句', '語順・間違い探し', 'Word order & errors'], x: ['关联词', '接続表現', 'Connectives'], j: ['介词', '前置詞', 'Prepositions'],
    z: ['助词', '助詞（了・着・过・的・得・地）', 'Particles'], f: ['副词', '副詞', 'Adverbs'], w: ['疑问句', '疑問文', 'Questions'], n: ['能愿动词', '助動詞', 'Modal verbs'], g: ['固定句式', '決まった形', 'Fixed patterns'], d: ['动词・搭配', '動詞・組み合わせ', 'Verbs & collocations'], vocab: ['词汇', '語彙', 'Vocabulary'], grammar: ['语法', '文法', 'Grammar'], reading: ['阅读', '読解', 'Reading'] },
  en: { ...XR_READ, t: ['时态', '時制', 'Tenses'], p: ['被动语态', '受動態', 'Passive'], r: ['定语从句', '関係詞', 'Relative clauses'], i: ['条件句・虚拟语气', '条件文・仮定法', 'Conditionals'], m: ['情态动词', '助動詞', 'Modal verbs'], n: ['不定式・动名词・分词', '不定詞・動名詞・分詞', 'to do / doing'], c: ['连词・介词短语', '接続の表現', 'Linking words'], j: ['形容词・副词・比较', '形容詞・副詞・比較', 'Comparison'],
    a: ['冠词・数量', '冠詞・数量', 'Articles & quantity'], o: ['介词', '前置詞', 'Prepositions'], w: ['疑问句・间接引语', '疑問文・間接話法', 'Questions & reported speech'], v: ['倒装・强调', '倒置・強調', 'Inversion & emphasis'], g: ['主谓搭配', '主語と動詞', 'Subject & verb'], u: ['代词', '代名詞', 'Pronouns'], d: ['固定搭配', '決まった表現', 'Set phrases'],
    vocab: ['词汇', '語彙', 'Vocabulary'], grammar: ['语法', '文法', 'Grammar'], reading: ['阅读', '読解', 'Reading'] }
};
const XR_SEC = { v: ['词汇', '語彙', 'Vocabulary'], g: ['语法', '文法', 'Grammar'], r: ['阅读', '読解', 'Reading'] };
const xrSec = t => ['文法', '組立', 'grammar'].includes(t) ? 'g' : ['読解', 'reading'].includes(t) ? 'r' : 'v';

// 一题的 [大类代号, 具体考点]
function xrPoint(tr, q) {
  const x = q.xr, s = x && XR_PTS && XR_PTS[tr] && XR_PTS[tr][xrHash(x.k)], right = q.options[q.answer];
  if (!s) return [x.t, x.t === 'reading' || x.t === '読解' ? '' : x.w || right];
  const two = s.length > 1 && XR_CAT[tr][s.slice(0, 2)] ? 2 : 1;
  return [s.slice(0, two), s.slice(two)];
}
const xrPack = r => r.res.every(x => x.q.xr) ? r.res.map(x => xrKey(x.q.xr.k) + (x.pick < 0 ? '-' : x.q.xr.o.indexOf(x.q.options[x.pick]))).join('') : undefined;
const xrTime = s => s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '';

/* ---------- 统计：对错 + 知识点 ---------- */
function xrStats(tr, r, sec, jump) {
  const T = xrT(tr), its = r.res.map((x, i) => { const [c, p] = xrPoint(tr, x.q); return { i, ok: x.ok, skip: x.pick < 0, s: xrSec(x.q.xr.t), c, p }; });
  const n = its.length, ok = its.filter(x => x.ok).length, skip = its.filter(x => x.skip).length, nm = c => T(...(XR_CAT[tr][c] || [c, c, c]));
  const secs = ['v', 'g', 'r'].map(s => [s, its.filter(x => x.s === s)]).filter(([, a]) => a.length);
  // 知识点：同一大类放一起，错得多的在前面
  const by = {}; its.forEach(x => { const k = x.s + x.c; (by[k] = by[k] || { c: x.c, all: [], bad: [] }).all.push(x); if (!x.ok) by[k].bad.push(x); });
  const cats = Object.values(by), weak = cats.filter(g => g.bad.length).sort((a, b) => b.bad.length - a.bad.length || b.bad.length / b.all.length - a.bad.length / a.all.length), good = cats.filter(g => !g.bad.length);
  const lab = x => x.p ? esc(x.p) : T(`第 ${x.i + 1} 题`, `問 ${x.i + 1}`, `Q${x.i + 1}`);
  const L = tr === 'zh' ? 'zh-CN' : tr;
  const p = h(`<section class="panel xr"><h2>${T('这次考试的统计', '今回の結果', 'Your results')}</h2>
    <div class="xr-n"><div class="ok"><b>${ok}</b><span>${T('答对', '正解', 'Correct')}</span></div><div class="no"><b>${n - ok - skip}</b><span>${T('答错', '不正解', 'Wrong')}</span></div>${skip ? `<div><b>${skip}</b><span>${T('没答', '未回答', 'Skipped')}</span></div>` : ''}<div><b>${Math.round(ok / n * 100)}%</b><span>${T('正确率', '正答率', 'Accuracy')}</span></div>${sec ? `<div><b>${xrTime(sec)}</b><span>${T('用时', '時間', 'Time')}</span></div>` : ''}</div>
    <div class="xr-bars">${secs.map(([s, a]) => { const k = a.filter(x => x.ok).length; return `<div><span>${T(...XR_SEC[s])}</span><div class="bar"><i style="width:${k / a.length * 100}%"></i></div><span class="small">${k}/${a.length}</span></div>`; }).join('')}</div>
    ${weak.length ? `<h3>${T('要补的知识点', '復習したいポイント', 'Points to review')}</h3>
      <p class="small muted">${T('点一下考点，看那一题的解析。', 'タップすると、その問題の解説が見られます。', 'Tap a point to see that question.')}</p>
      <div class="xr-k">${weak.map(g => `<div><div class="t"><b>${nm(g.c)}</b><span class="small muted">${T(`${g.all.length} 题错 ${g.bad.length}`, `${g.all.length} 問中 ${g.bad.length} 問ミス`, `${g.bad.length} of ${g.all.length} wrong`)}</span></div><div class="c">${g.bad.map(x => `<button type="button" data-j="${x.i}" ${x.p ? `lang="${L}"` : ''}>${lab(x)}</button>`).join('')}</div></div>`).join('')}</div>` : `<p><b>${T('全部答对，这次考到的知识点都掌握了！', '全問正解！ 出題されたポイントはすべて身についています。', 'All correct! You know every point in this test.')}</b></p>`}
    ${ok ? `<details class="xr-ok"><summary>${T(`答对的知识点（${ok}）`, `できたポイント（${ok}）`, `Points you got right (${ok})`)}</summary><div class="xr-k">${[...good, ...weak].map(g => [g, g.all.filter(x => x.ok)]).filter(([, a]) => a.length).map(([g, a]) => `<div><div class="t"><b>${nm(g.c)}</b></div><div class="c">${a.map(x => `<button type="button" class="ok" data-j="${x.i}" ${x.p ? `lang="${L}"` : ''}>${lab(x)}</button>`).join('')}</div></div>`).join('')}</div></details>` : ''}
  </section>`);
  p.querySelectorAll('[data-j]').forEach(b => { b.onclick = () => jump(+b.dataset.j); });
  return p;
}

/* ---------- 逐题解析：题号 + 一次看一题 ---------- */
// name(x)：题目上方显示的「题型 / 考点」
function xrList(tr, r, { name = () => '', redo } = {}) {
  const T = xrT(tr), all = r.res.map((_, i) => i), bad = all.filter(i => !r.res[i].ok);
  const secs = r.res.every(x => x.q.xr) ? ['v', 'g', 'r'].filter(s => r.res.some(x => xrSec(x.q.xr.t) === s)) : [];
  const p = h(`<section class="panel xr"><div class="row between"><h2>${T('逐题解析', '問題ごとの解説', 'Question review')}</h2><span data-f></span></div>
    <div class="xr-g" role="group" aria-label="${T('题号', '問題番号', 'Question numbers')}"></div><div class="xr-q" data-q></div></section>`);
  let set = bad.length ? 'bad' : 'all', cur = 0;
  const ids = () => set === 'bad' ? bad : set === 'all' ? all : all.filter(i => xrSec(r.res[i].q.xr.t) === set);
  const pick = i => {
    cur = i; const x = r.res[i], q = x.q, l = ids(), k = l.indexOf(i), box = p.querySelector('[data-q]');
    p.querySelectorAll('.xr-g button').forEach(b => { const on = +b.dataset.i === i; b.classList.toggle('on', on); b.setAttribute('aria-current', on); });
    box.innerHTML = `<div class="xr-h"><b>${T(`第 ${i + 1} 题`, `問 ${i + 1}`, `Question ${i + 1}`)}</b><span class="tag ${x.ok ? 'done' : 'xr-bad'}">${x.ok ? T('答对', '正解', 'Correct') : x.pick < 0 ? T('没答', '未回答', 'Skipped') : T('答错', '不正解', 'Wrong')}</span>${name(x)}</div>
      <div class="q-prompt">${q.prompt}</div>
      <div class="xr-o">${q.options.map((o, j) => `<div class="${j === q.answer ? 'right' : j === x.pick ? 'wrong' : ''}"><span ${q.optLang ? `lang="${q.optLang}"` : ''}>${esc(o)}</span>${j === q.answer || j === x.pick ? `<small>${j === q.answer ? (x.ok ? T('✓ 你选对了', '✓ 正解', '✓ Your answer') : T('✓ 正确答案', '✓ 正解', '✓ Correct answer')) : T('✗ 你选的', '✗ あなたの答え', '✗ Your answer')}</small>` : ''}</div>`).join('')}</div>
      ${q.explain ? `<div class="xr-e"><b>${T('解说', '解説', 'Explanation')}</b><div>${q.explain}</div></div>` : ''}
      <div class="xr-nv"><button class="btn" type="button" data-p ${k > 0 ? '' : 'disabled'}>${T('上一题', '前の問題', 'Previous')}</button><span class="small muted">${k + 1} / ${l.length}</span><button class="btn pri" type="button" data-n ${k < l.length - 1 ? '' : 'disabled'}>${T('下一题', '次の問題', 'Next')}</button></div>`;
    const mv = d => () => { pick(l[k + d]); box.scrollIntoView({ block: 'start' }); };
    box.querySelector('[data-p]').onclick = mv(-1); box.querySelector('[data-n]').onclick = mv(1);
  };
  const grid = i => {
    p.querySelector('[data-f]').innerHTML = coSel(T('显示哪些题', '表示する問題', 'Show'), [...(bad.length ? [['bad', T(`只看错题（${bad.length}）`, `間違えた問題（${bad.length}）`, `Mistakes (${bad.length})`)]] : []), ['all', T(`全部题目（${all.length}）`, `すべて（${all.length}）`, `All (${all.length})`)], ...(secs.length > 1 ? secs.map(s => [s, T(...XR_SEC[s])]) : [])], set);
    p.querySelector('[data-f] select').onchange = e => { set = e.target.value; grid(); };
    const l = ids(), g = p.querySelector('.xr-g');
    g.innerHTML = l.map(j => `<button type="button" data-i="${j}" class="${r.res[j].ok ? 'ok' : 'no'}" aria-label="${T(`第 ${j + 1} 题`, `問 ${j + 1}`, `Question ${j + 1}`)} ${r.res[j].ok ? '✓' : '✗'}">${j + 1}</button>`).join('');
    g.querySelectorAll('button').forEach(b => { b.onclick = () => pick(+b.dataset.i); });
    pick(i !== undefined && l.includes(i) ? i : l[0]);
  };
  grid();
  if (redo && bad.length) {
    const b = h(`<div class="row"><button class="btn soft" type="button">${T(`把错的 ${bad.length} 题再做一遍`, `間違えた ${bad.length} 問をもう一度`, `Redo the ${bad.length} missed`)}</button>${typeof weakHref === 'function' ? `<a class="btn ghost" href="${weakHref()}">${T('我的弱项', '弱点ノート', 'My weak points')}</a>` : ''}</div>`);
    b.querySelector('button').onclick = () => redo(bad.map(i => r.res[i].q)); p.append(b);
  }
  p.jump = i => { if (!ids().includes(i)) set = 'all'; grid(i); p.querySelector('[data-q]').scrollIntoView({ block: 'start', behavior: reduceMotion() ? 'auto' : 'smooth' }); };
  return p;
}

// 模拟考的结果页：把统计和逐题解析放在成绩下面。again(host) 重新画出整个结果页（重做错题以后回来用）
function xrAttach(tr, host, r, sec, title, back) {
  const at = h('<div class="xr-w"><section class="panel"><div class="skel" role="status"><i></i><i></i></div></section></div>'), T = xrT(tr);
  host.firstElementChild.after(at);
  const redo = qs => {
    main.innerHTML = ''; const hs = h('<div></div>'); main.append(hs); scrollTo(0, 0);
    const run = () => runQuiz(hs, qs.map(q => { const o = shuffle(q.options.slice()); return { ...q, options: o, answer: o.indexOf(q.options[q.answer]) }; }), { title: `${title} · ${T('错题重做', '間違い直し', 'Redo mistakes')}`, noRecord: true, xpEach: 8, onDone: x => {
      if (!x) return back();
      quizSummary(hs, x, { title: T('错题重做', '間違い直し', 'Redo mistakes'), again: run, extraHTML: `<div class="row"><button class="btn soft" type="button" data-xrb>${T('回到考试解析', '試験の解説に戻る', 'Back to the review')}</button></div>` });
      hs.querySelector('[data-xrb]').onclick = back;
    } });
    run();
  };
  return xrLoad().then(() => {
    const list = xrList(tr, r, { redo, name: x => { const [c, p] = xrPoint(tr, x.q); return `<span class="xr-c">${T('考点：', 'ポイント：', 'Point: ')}${T(...(XR_CAT[tr][c] || [c, c, c]))}${p ? ` · <b lang="${tr === 'zh' ? 'zh-CN' : tr}">${esc(p)}</b>` : ''}</span>`; } });
    // 两个标签页：知识点 / 逐题解析（放在一页里要翻四五屏）
    const bad = r.res.filter(x => !x.ok).length, tabs = h(`<div class="co-tabs xr-tabs" role="tablist"><button type="button" role="tab">${T('统计和知识点', '結果とポイント', 'Points')}</button><button type="button" role="tab">${T('逐题解析', '問題の解説', 'Questions')}${bad ? T(`（错 ${bad}）`, `（ミス ${bad}）`, ` (${bad} wrong)`) : ''}</button></div>`);
    const show = k => { [stats, list].forEach((x, i) => { x.hidden = i !== k; }); [...tabs.children].forEach((b, i) => { b.classList.toggle('on', i === k); b.setAttribute('aria-selected', i === k); }); };
    const stats = xrStats(tr, r, sec, i => { show(1); list.jump(i); });
    [...tabs.children].forEach((b, i) => { b.onclick = () => show(i); });
    at.innerHTML = ''; at.append(tabs, stats, list); show(0);
  });
}

/* ---------- 以前考过的：从成绩表里打开 ---------- */
const xrHistBtn = (e, i, tr) => e.a ? `<button class="chip-btn" type="button" data-xr="${i}">${xrT(tr)('解析', '解説', 'Review')}</button>` : '';
// load() → [{ k: 级别 + 题干, make: () => 题目 }]
function xrOpen(tr, e, lv, load) {
  const T = xrT(tr), fail = () => toast(T('题目暂时读不到，请检查网络后再试', '問題を読み込めませんでした。通信状況を確認してください', 'Could not load the questions. Please check your connection.'));
  return Promise.resolve(load()).then(bank => {
    const by = {}; (bank || []).forEach(x => { by[xrKey(x.k)] = x; });
    const res = (e.a.match(/.{6}/g) || []).map(s => { const b = by[s.slice(0, 5)]; if (!b) return null; const q = b.make(), pick = s[5] === '-' ? -1 : q.options.indexOf(q.xr.o[+s[5]]); return { q, pick, ok: pick === q.answer }; }).filter(Boolean);
    if (!res.length) return fail();
    const title = `${lv} ${T('模拟考', '模擬試験', 'Practice test')}`, r = { res, score: res.filter(x => x.ok).length, total: res.length };
    const show = () => {
      main.innerHTML = ''; keyHandler = null; const hs = h('<div></div>'); main.append(hs); scrollTo(0, 0);
      hs.append(h(`<div class="xr-top"><button type="button" class="co-back" aria-label="${T('返回', '戻る', 'Back')}"></button><div><b>${esc(title)}</b><span class="small muted">${e.date} · ${e.score}/${e.total}</span></div></div>`));
      hs.querySelector('.co-back').onclick = () => { render(); scrollTo(0, 0); };
      return xrAttach(tr, hs, r, e.s, title, show);
    };
    return show();
  }).catch(fail);
}
