'use strict';
/* 「学习」页（新排版）：
   1. 继续学习：学习路线上的下一步（path.js），一键开始
   2. 基础：单词、语法、汉字、假名，带本级进度（学完的排到后面，标「已掌握」）
   3. 练习、场景：一行一项的紧凑列表，按级别调整顺序
   4. 工具：一排小图标（词典、收藏、水平测试、我的弱项、学习伙伴）
   日语「学习」（studyHubJa）、中文「学ぶ」（studyHubLang('zh')）、英语「Learn」（studyHubLang('en'，阅读听力也在这一页)、
   日语「阅读 · 听力」和中文「読む・聴く」（riHub）都用这一套。 */
const hubPct = x => Math.round(Math.max(0, Math.min(1, x)) * 100);

// 继续学习：路线上现在这一步（英语、中文的数据要下载，先显示骨架）
function hubContinue(tr) {
  const T = (zh, ja) => ptT(tr, zh, ja), lv = ptCurLv(tr);
  const box = h('<section class="panel sh-continue"><div class="skel" role="status"><i></i><i></i></div></section>');
  const fill = ph => {
    const cur = ptCurIdx(tr, lv, ph);
    if (cur >= ph.length) {
      const nx = ptNextLv(tr, lv);
      box.innerHTML = `<div class="sh-c-top"><span class="sh-c-ic">🎓</span><div><div class="eyebrow">${T('继续学习', '続きから')}</div><b>${T(`${lv} 已经毕业`, `${lv} 卒業`)}</b></div></div>
        <div class="row">${nx ? `<button class="btn pri" type="button" data-up>${T(`升到 ${nx}`, `${nx} へ進む`)}</button>` : ''}<a class="btn ghost" href="#path/${lv}">${T('查看路线', 'ロードマップ')} ›</a></div>`;
      const up = box.querySelector('[data-up]'); if (up) up.onclick = () => { ptSetLv(tr, nx); render(); };
      return;
    }
    const x = ph[cur], all = (cur + x.prog) / ph.length;
    box.innerHTML = `<div class="sh-c-top"><span class="sh-c-ic" lang="${tr === 'en' ? 'en' : 'ja'}">${esc(x.ic)}</span><div class="sh-c-t"><div class="eyebrow">${T('继续学习', '続きから')} · ${esc(lv)} ${T(`第 ${cur + 1} 步`, `ステップ ${cur + 1}`)}</div><b>${esc(x.t)}</b><div class="small muted">${esc(x.d)}</div></div><span class="sh-c-pct">${hubPct(x.prog)}%</span></div>
      <div class="bar"><i style="width:${hubPct(x.prog)}%"></i></div>
      <div class="row sh-c-acts">${x.acts.map(([t, a]) => `<button class="btn soft" type="button" data-act="${esc(a)}">${esc(t)}</button>`).join('')}
        ${x.mock ? '' : `<button class="btn ${x.grad || x.prog >= PT_PASS ? 'pri' : 'ghost'}" type="button" data-test>${x.grad ? T('毕业测试', '卒業テスト') : x.prog >= PT_PASS ? T('阶段测试', 'ステージテスト') : T('直接挑战', 'いきなり挑戦')}</button>`}
        <a class="small sh-c-more" href="#path/${lv}">${T(`整个 ${lv} 的路线 · ${hubPct(all)}%`, `${lv} 全体 · ${hubPct(all)}%`)} ›</a></div>`;
    box.querySelectorAll('[data-act]').forEach(b => { b.onclick = () => ptAct(tr, lv, ph, b.dataset.act); });
    const tb = box.querySelector('[data-test]'); if (tb) tb.onclick = () => ptStart(tr, lv, x, false);
  };
  if (tr === 'ja') fill(ptPhasesJa(lv));
  else ptPhases(tr, lv).then(ph => { if (box.isConnected) fill(ph); }).catch(() => box.remove());
  return box;
}

// 一个分组：tiles = 带进度的大格子；names = 只有图标和名字的格子（两列，场景多的时候不会拉得很长）；rows = 一行一项
function hubSection(title, cls, items, kind, into) {
  const sec = into ? h(`<div class="sh-sub ${cls}"><h3>${esc(title)}</h3></div>`) : h(`<section class="panel sh-sec ${cls}"><h3>${esc(title)}</h3></section>`);
  if (kind === 'tiles') sec.append(h(`<div class="sh-tiles">${items.map(it => `<a class="sh-tile ${it.done ? 'done' : ''}" href="${it.href}"><span class="sh-ic" lang="ja">${esc(it.ic)}</span><span class="sh-tile-t"><b>${esc(it.t)}</b>
      <span class="small muted">${esc(it.sub)}</span>${it.p != null ? `<span class="bar"><i style="width:${hubPct(it.p)}%"></i></span>` : ''}</span></a>`).join('')}</div>`));
  else if (kind === 'names') sec.append(h(`<div class="sh-tiles sh-names">${items.map(it => `<a class="sh-tile" href="${it.href}" title="${esc(it.sub)}"><span class="sh-ic" lang="ja">${esc(it.ic)}</span><span class="sh-tile-t"><b>${esc(it.t)}</b>${it.tag ? `<span class="small muted">${esc(it.tag)}</span>` : ''}</span></a>`).join('')}</div>`));
  else sec.append(h(`<div class="sh-list">${items.map(it => `<a class="sh-row" href="${it.href}"><span class="sh-ic" lang="ja">${esc(it.ic)}</span><span class="sh-row-t"><b>${esc(it.t)}</b><span class="small muted">${esc(it.sub)}</span></span>${it.tag ? `<span class="tag">${esc(it.tag)}</span>` : ''}<span class="sh-go">›</span></a>`).join('')}</div>`));
  if (into) { into.append(sec); return into; }
  return sec;
}

// 折叠分组：不常用的练习、游戏收在这里，默认合上，「学习」页一屏看得完
function hubFold(title, items, open = false) {
  return h(`<details class="panel sh-sec sh-fold"${open ? ' open' : ''}><summary><h3>${esc(title)}</h3><span class="small muted">${items.length}</span></summary><div class="sh-list">${items.map(it => `<a class="sh-row" href="${it.href}"><span class="sh-ic" lang="ja">${esc(it.ic)}</span><span class="sh-row-t"><b>${esc(it.t)}</b><span class="small muted">${esc(it.sub)}</span></span>${it.tag ? `<span class="tag">${esc(it.tag)}</span>` : ''}<span class="sh-go">›</span></a>`).join('')}</div></details>`);
}

// 考试与测试：模拟考、本级阶段测试和毕业测试、水平测试（原来底部导航的「考试」）
function hubExams(tr) {
  const lv = tr === 'ja' ? S.level : ptCurLv(tr), J = (ja, en) => uiEn() ? en : ja;
  const L = tr === 'ja' ? (zh, ja, en) => tje(zh, ja, en) : tr === 'zh' ? (zh, ja, en) => J(ja, en) : (zh, ja, en) => en;
  const sub = tr === 'en' ? (zh, ja) => enNat(zh, ja) : tr === 'zh' ? (zh, ja, en) => J(ja, en) : (zh, ja, en) => tje(zh, ja, en);
  const mock = tr === 'ja' ? 'JLPT' : tr === 'zh' ? 'HSK' : 'CEFR';
  return hubSection(L('考试与测试', '試験・テスト', 'Tests'), 'g-exam', [
    { ic: '試', t: L('模拟考试', '模擬試験', 'Mock exams'), href: tr === 'ja' ? '#exam' : `#${tr}/exam`, sub: sub(`${mock} 题型，计时作答，看各部分得分`, `${mock} 形式・時間を計って本番練習`, `${mock}-style, timed, with section scores`) },
    { ic: '関', t: L(`${lv} 阶段测试`, `${lv} ステージテスト`, `${lv} stage tests`), href: `#path/${lv}`, sub: sub('按单元检查，全部通过后挑战毕业测试', '単元ごとに確認し、最後は卒業テスト', 'Check each unit, then take the graduation test') },
    { ic: '測', t: L('水平测试', 'レベルチェック', 'Level check'), href: '#check', sub: sub('测一下现在的水平，自动调整级别和学习方案', '今のレベルを測って、級と学習プランを調整', 'Find your level; your plan adjusts to it') }], 'rows');
}
// 首页的「接下来」：有主线课程的级别直接显示下一课（一键接着学）；日语 N5 假名还没认全、或这一级还没有课程时，仍然显示学习路线
function homeNextCard() {
  const tr = S.track || 'ja', path = pathCard();   // pathCard 还会记下路线进度（学习提醒要用），所以总是算一次
  try {
    if (tr === 'ja') return typeof LES_LEVELS !== 'undefined' && LES_LEVELS.includes(S.level) && typeof lesHubCard === 'function' && !(S.level === 'N5' && (S.kanaRight || 0) < 80) ? lesHubCard() : path;
    return typeof hubMainCard === 'function' ? hubMainCard(tr) : path;
  } catch (e) { return path; }
}

// 中文、英语的主线课程卡片（HSK1–6 / A1–C1）：显示下一课，一键接着学
function hubMainCard(tr) {
  const en = tr === 'en', lv = ptCurLv(tr);
  const J = (ja, enT) => uiEn() ? enT : ja, L = (zh, ja, e) => en ? (e || enNat(zh, ja)) : J(ja, zh);
  const tid = en ? ({ A1: 'a1', A2: 'a2', B1: 'b1', B2: 'b2', C1: 'c1' }[lv] || 'b1') : `hsk${Math.max(1, Math.min(6, +String(lv).replace(/\D/g, '') || 1))}`;
  const head = en ? 'Main course' : J('メインコース', 'Main course');
  const card = h(`<a class="panel les-card" href="#${tr}/course/${tid}"><div class="eyebrow">${esc(head)} · ${esc(tid.toUpperCase())}</div><div class="les-card-t" data-t><b>${esc(L('一课一课，循序渐进', '一課ずつ、順番に', 'Step by step, lesson by lesson'))}</b></div><span class="btn pri" data-go>${esc(L('打开课程', 'コースを開く', 'Open the course'))}</span></a>`);
  const load = en ? enCoGet('lang/en-course.json') : zhCourse();
  load.then(idx => {
    const t = (idx || []).find(x => x.id === tid); if (!t || !card.isConnected) return;
    const st = (en ? S.enCourse : S.zhCourse) || {}, done = t.lessons.filter(l => l.id in st).length, i = t.lessons.findIndex(l => !(l.id in st)), next = t.lessons[i];
    const title = x => en ? `<span lang="en">${esc(x.title_en)}</span>` : esc(x.title), sub = x => en ? esc(enCoTitle(x)) : '';
    card.href = next ? (next.lock && !(en ? enCoMem() : isMember('zh')) ? '#vip' : `#${tr}/course/${tid}/${next.id}`) : `#${tr}/course/${tid}`;
    card.querySelector('[data-t]').innerHTML = next ? `<b>${i + 1}. ${title(next)}${next.lock && !(en ? enCoMem() : isMember('zh')) ? ' ' + vipTag('inl') : ''}</b>${sub(next) ? `<span class="small muted">${sub(next)}</span>` : ''}` : `<b>${esc(L(`${tid.toUpperCase()} 全部学完了`, `${tid.toUpperCase()} 全課修了`, `${tid.toUpperCase()} complete`))}</b>`;
    card.querySelector('[data-go]').textContent = next ? (done ? L('继续学习', '続きから', 'Continue') : L('开始第 1 课', '第 1 課から', 'Start lesson 1')) : L('查看课程', 'コースを見る', 'View the course');
    card.append(h(`<div class="row between les-prog"><span class="small muted">${done} / ${t.lessons.length}</span><div class="bar"><i style="width:${Math.round(done / t.lessons.length * 100)}%"></i></div></div>`));
  }).catch(() => {});
  return card;
}

function studyHubJa() {
  // 三层：① 主线课程（一课一课往下学）② 专项练习（单项练熟）③ 资料库（随时查、随便看）
  const T = (zh, ja) => tj(zh, ja), L = S.level, frag = document.createDocumentFragment();
  const ratio = (list, f) => list.length ? list.filter(f).length / list.length : 0;
  const wp = ratio(VOCAB[L], learned), gp = ratio(GRAM[L].filter(g => !g.plus), g => ptGramDone('ja', g)), kp = ratio(KANJI[L] || [], k => ((S.srs || {})[k.id] || {}).r > 0), kana = Math.min(1, (S.kanaRight || 0) / 80);
  const course = typeof LES_LEVELS !== 'undefined' && LES_LEVELS.includes(L);
  // 假名还不熟：第 1 课默认已经认识假名，先提示学五十音
  if (L === 'N5' && kana < 1) frag.append(h(`<a class="panel sh-kana" href="#kana"><span class="sh-ic" lang="ja">あ</span><span><b>${tje('第 0 步：先认全五十音', 'ステップ 0：五十音から', 'Step 0: learn kana first')}</b><span class="small muted">${tje(`课程从第 1 课起都用假名。平假名、片假名 · 已掌握 ${hubPct(kana)}%`, `ひらがな・カタカナ · ${hubPct(kana)}%`, `Lessons use kana from lesson 1. Hiragana and katakana · ${hubPct(kana)}%`)}</span></span><span class="sh-go">›</span></a>`));
  // ① 主线课程（有课程的级别）；还没有课程的级别仍然用原来的学习路线
  if (course && typeof lesHubCard === 'function') frag.append(lesHubCard());
  if (!course) frag.append(hubContinue('ja'));
  // 今天要复习的单词卡
  const due = typeof dueList === 'function' ? dueList(LEVELS).length : 0;
  if (due) { const r = h(`<a class="panel sh-due" href="#vocab"><span class="sh-ic" lang="ja">復</span><span><b>${tje(`今天要复习 ${due} 个词`, `今日の復習 ${due} 語`, `${due} words to review today`)}</b><span class="small muted">${tje('间隔复习：快忘的时候再见一次，记得最牢', '忘れかけた頃にもう一度。いちばん定着します', 'Spaced review: see each word again just before you forget it')}</span></span><span class="sh-go">›</span></a>`); frag.append(r); }
  // ② 基础：单词、语法、汉字（带本级进度，学完的排到后面）
  const ns = typeof nextStage === 'function' ? nextStage(L) : 1, wbn = Object.keys(S.wb || {}).length, cn = Object.keys(S.course || {}).length;
  const base = [
    { ic: '词', t: tje('单词', '単語', 'Words'), href: '#vocab', p: wp, sub: `${L} · ${hubPct(wp)}%`, done: wp >= 1 },
    { ic: '文', t: tje('语法', '文法', 'Grammar'), href: '#grammar', p: gp, sub: `${L} · ${hubPct(gp)}%`, done: gp >= 1 },
    { ic: '漢', t: T('汉字', '漢字'), href: '#kanji', p: kp, sub: `${L} · ${hubPct(kp)}%`, done: kp >= 1 },
    ...(L === 'N5' && kana >= 1 ? [{ ic: 'あ', t: T('假名', 'かな'), href: '#kana', p: null, sub: tje('五十音表和测验', '五十音表とクイズ', 'Kana chart and quizzes') }] : [])];
  base.sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0));
  frag.append(hubSection(tje('基础', '基礎', 'Basics'), 'g-base', base, 'tiles'));
  // ③ 场景与拓展：课程之外的会话
  frag.append(hubSection(tje('场景与拓展', '場面・テーマ', 'Scenes & topics'), 'g-scene', [
    { ic: '课', t: T('情景课程', 'シーン別レッスン'), href: '#course', sub: T('生活、职场、校园、旅行……真实场景的会话', '生活・職場・学校・旅行…本物の場面の会話'), tag: cn ? T(`已学 ${cn} 课`, `${cn} 課 学習済み`) : '' },
    { ic: '劇', t: T('动漫·日剧台词', 'アニメ・ドラマのセリフ'), href: '#anime', sub: T('名台词和生活里的用法', '名セリフと日常での使い方') },
    { ic: '報', t: tje('每日时事', '今日の日本', 'Japan Today'), href: '#news', sub: tje('每天 10 条日本新闻，用简单的日语读', '毎日10本のニュースをやさしい日本語で', 'Ten stories a day in easy Japanese'), tag: tje('每日', '毎日', 'Daily') },
    { ic: '誤', t: tje('改错练习', '間違い探し', 'Spot the Mistake'), href: '#fix', sub: tje('这句哪里错？に还是で、は还是が，为什么这样用', 'どこが違う？ に・で、は・が の「なぜ」', 'What\'s wrong here? に or で, は or が, and why'), tag: tje('新', 'NEW', 'New') },
    { ic: '方', t: tje('各地方言', '方言めぐり', 'Dialects of Japan'), href: '#hg', sub: tje('大阪腔、京都人的反话、冲绳话……11 个地方的话', '大阪・京都・沖縄…11 地域のことば', 'Osaka, Kyoto irony, Okinawa and more: 11 regions'), tag: tje('免费', '無料', 'Free') },
    { ic: '話', t: tje('实用日语', '実用日本語', 'Everyday Japanese'), href: '#pr', sub: tje('打电话、看懂信件和表格、面试问答、易混汉字词', '電話・手紙と書類・面接・漢字の使い分け', 'Phone calls, letters and forms, interviews, tricky kanji'), tag: tje('新', 'NEW', 'New') },
    { ic: '見', t: tje('一看就懂的日语', '見てわかる日本語', 'Japanese at a Glance'), href: '#nm', sub: tje('动物、水果、鱼，做饭的动词、心情、JR 电车、超市、医院、四季……日语怎么说？', '動物・果物・魚、料理の動詞、気持ち、JR、スーパー・病院・四季の言葉を写真で', 'Animals, fruit and fish, cooking verbs, feelings, JR trains, shops, clinics and the seasons, in photos'), tag: 'VIP' },
    { ic: '流', t: tje('热词翻译所', '流行語ラボ', 'Buzzword Lab'), href: '#bz', sub: tje('打工人、内卷、躺平……日语和英语怎么说', '中国のネット流行語を日本語と英語で', 'Chinese internet slang in Japanese and English'), tag: '' },
    { ic: '商', t: T('商务日语', 'ビジネス日本語'), href: '#biz', sub: T('敬语、邮件、会议', '敬語・メール・会議') }], 'names'));
  // ④ 考试与测试（底部导航不再单独放「考试」）
  frag.append(hubExams('ja'));
  // ⑤ 练习与游戏（折叠）
  frag.append(hubFold(tje('更多练习与游戏', 'もっと練習・ゲーム', 'More practice & games'), [
    { ic: '変', t: T('变形练习', '活用練習'), href: '#conj', sub: tje('动词、形容词的变形；动词分类、自他、音调', '動詞・形容詞の活用、グループ・自他・アクセント', 'Verb and adjective forms; verb groups, verb pairs, pitch') },
    { ic: '組', t: tje('构词专题', '構成語の特集', 'Word building'), href: '#wb', sub: tje(`食べ切れない、使いやすい、やっとく${wbn ? ` · 已学 ${wbn}` : ''}`, '複合動詞・接尾語・縮約形', `食べ切れない, 使いやすい, やっとく${wbn ? ` · ${wbn} learned` : ''}`), tag: 'VIP' },
    { ic: '訳', t: T('翻译练习', '翻訳練習'), href: '#trans', sub: T('中日互译，自己打分', '日中翻訳、自己採点') },
    { ic: '関', t: T('闯关', 'ステージ'), href: '#game', sub: T('每关一组新词，3 条命', '1 ステージ 1 セット、ライフ 3 つ'), tag: T(`第 ${ns} 关`, `ステージ ${ns}`) },
    { ic: '戦', t: T('对战', '対戦'), href: '#duel', sub: T('和在线的人比单词速答', 'オンラインで単語の早押し') },
    ...(course ? [] : [{ ic: '課', t: tje('N5 主线课程', 'N5 メインコース', 'N5 main course'), href: '#les', sub: tje('25 课，从头打基础或复习', '全 25 課、基礎の復習に', '25 lessons, for basics or review') }])]));
  const tools = [['#dict', '🔍', T('词典', '辞書')], ['#fav', '★', T('收藏', 'お気に入り')], ['#me/weak', '弱', T('我的弱项', '弱点ノート')], ['#buddy', '伴', T('学习伙伴', '学習仲間')]];
  frag.append(h(`<section class="panel sh-tools"><h3>${T('工具', 'ツール')}</h3><div class="sh-tool-row">${tools.map(([href, ic, t]) => `<a class="sh-tool" href="${href}"><span class="sh-ic" lang="ja">${esc(ic)}</span><span class="small">${esc(t)}</span></a>`).join('')}</div></section>`));
  return frag;
}

// 工具一排
function hubTools(tr, list) {
  const T = (zh, ja) => ptT(tr, zh, ja);
  return h(`<section class="panel sh-tools"><h3>${tr === 'en' ? 'Tools' : T('工具', 'ツール')}</h3><div class="sh-tool-row">${list.map(([href, ic, t]) => `<a class="sh-tool" href="${href}"><span class="sh-ic" lang="ja">${esc(ic)}</span><span class="small">${esc(t)}</span></a>`).join('')}</div></section>`);
}
// 先放一块骨架，数据（单词表、语法、阅读、听力）下载好以后换成各个分组
function hubLater(tr, build) {
  const hold = h('<section class="panel"><div class="skel" role="status"><i></i><i></i><i></i></div></section>');
  ptData(tr, ptCurLv(tr)).then(D => { if (!hold.isConnected) return; const f = document.createDocumentFragment(); build(D).forEach(n => f.append(n)); hold.replaceWith(f); })
    .catch(() => { if (hold.isConnected) hold.innerHTML = `<p class="muted">${ptT(tr, '暂时打不开，请检查网络后再试。', '読み込めませんでした。通信状況を確認してください。')}</p>`; });
  return hold;
}
const hubRatio = (list, f) => list.length ? list.filter(f).length / list.length : 0;

// 中文「学ぶ」、英语「Learn」
function studyHubLang(tr) {
  const T = (zh, ja) => ptT(tr, zh, ja), lv = ptCurLv(tr), frag = document.createDocumentFragment(), en = tr === 'en';
  const J = (ja, enT) => uiEn() ? enT : ja;
  // ① 主线课程（HSK1–6 / A1–C1）放最上面
  frag.append(hubMainCard(tr));
  frag.append(hubLater(tr, D => {
    const wp = hubRatio(D.words, ptWordDone), gp = hubRatio(D.gram, g => ptGramDone(tr, g));
    const out = [];
    if (en) {
      const rp = D.reads.length ? hubRatio(D.reads, a => (S.enRead || {})[a.id] != null) : null, lp = D.listens.length ? hubRatio(D.listens, x => (S.enListen || {})[x.id] != null) : null;
      const base = [{ ic: enJa() ? '語' : '词', t: 'Words', href: `#en/words/${lv}`, p: wp, sub: `${lv} · ${hubPct(wp)}%`, done: wp >= 1 }, { ic: '文', t: 'Grammar', href: `#en/grammar/${lv}`, p: gp, sub: `${lv} · ${hubPct(gp)}%`, done: gp >= 1 },
        { ic: '読', t: 'Reading', href: `#en/read/${lv}`, p: rp, sub: rp == null ? enNat('会员内容', 'メンバー限定') : `${lv} · ${hubPct(rp)}%`, done: rp >= 1 }, { ic: '聴', t: 'Listening', href: `#en/listen/${lv}`, p: lp, sub: lp == null ? enNat('会员内容', 'メンバー限定') : `${lv} · ${hubPct(lp)}%`, done: lp >= 1 }];
      base.sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0));
      out.push(hubSection('Basics, reading & listening', 'g-base', base, 'tiles'));
      const course = { ic: '話', t: 'Scenario course', href: '#en/course', sub: enNat('住房、购物、看病、工作……生活和工作的场景', '住まい・買い物・病院・仕事…暮らしと仕事の場面') };
      const biz = { ic: '商', t: 'Business English', href: '#en/biz', sub: enNat('商务邮件和商务词汇', 'ビジネスメールとビジネス単語') };
      const nm = { ic: '見', t: 'English at a Glance', href: '#en/nm', sub: enNat('厨房、电脑、运动、医院，还有动物、花草、蔬菜水果，英语叫什么？', '台所・パソコン・スポーツ・病院、動物・花・野菜・果物、英語でなんて言う？') };
      const fix = { ic: '誤', t: 'Spot the Mistake', href: '#en/fix', sub: enNat('这句哪里错？冠词、时态、介词，为什么这样用', 'どこが違う？ 冠詞・時制・前置詞の「なぜ」'), tag: 'New' };
      const bz = { ic: '流', t: 'Buzzword Lab', href: '#en/bz', sub: enNat('打工人、内卷、躺平……英语怎么说', '中国のネット流行語を英語で') };
      out.push(hubSection('Scenes & topics', 'g-scene', ['B2', 'C1'].includes(lv) ? [biz, course, fix, nm, bz] : [course, fix, nm, biz, bz], 'names'));
      out.push(hubExams('en'));
      const st = (S.enPath || {})[lv] || {}, ns = D.words.length ? Math.min(Math.ceil(D.words.length / 10), Object.keys(st).length + 1) : 1;
      out.push(hubFold('More practice & games', [
        { ic: 'Aa', t: 'Letters & sounds', href: '#en/abc', sub: enNat('字母、音标和发音', 'アルファベットと発音記号') },
        { ic: '組', t: 'Word building', href: '#en/wb', sub: enNat('前缀、后缀、词根：un-、-ful、port……', '接頭辞・接尾辞・語根：un-・-ful・port など') },
        { ic: '変', t: 'Word forms', href: '#en/forms', sub: enNat('不规则动词、-ing、复数、比较级', '不規則動詞・-ing・複数形・比較級') },
        { ic: '写', t: 'Dictation', href: '#en/dictation', sub: enNat('听一句，写一句，自动比对', '1 文聞いて書き取る・自動で答え合わせ') },
        { ic: '通', t: 'Commute listening', href: '#commute', sub: enNat('不用看屏幕，自动连续播放', '画面を見ずに聞き流し') },
        { ic: '訳', t: 'Translation', href: '#en/trans', sub: enNat('中英互译，自己打分', '日本語⇄英語を訳して自己採点') },
        { ic: '関', t: 'Word path', href: `#en/path/${lv}`, sub: enNat('每关一组新词，3 条命，还有 60 秒冲刺和配对消除', '1 ステージ 1 セット、ライフ 3 つ。60 秒スプリントとペアマッチも'), tag: `Stage ${ns}` },
        { ic: '戦', t: 'Duel', href: '#duel', sub: enNat('和别人比单词速答', '単語のスピード対戦') }]));
      out.push(hubTools(tr, [['#en/dict', '🔍', 'Dictionary'], ['#fav', '★', 'Favorites'], ['#me/weak', '弱', 'Weak spots'], ['#buddy', '伴', 'Buddy']]));
      return out;
    }
    // 中文（界面是日语，英语母语时是英语）
    const tone = typeof qstatSum === 'function' ? ((qstatSum(60, 'zh').tone || [0])[0]) : 0, tp = Math.min(1, tone / 30);
    const base = [{ ic: 'pīn', t: J('ピンイン・声調', 'Pinyin & tones'), href: '#zh/pinyin', p: tp >= 1 ? null : tp, sub: tp >= 1 ? J('✓ マスター', '✓ Mastered') : `${J('声調', 'Tones')} · ${hubPct(tp)}%`, done: tp >= 1 },
      { ic: '词', t: J('単語帳', 'Words'), href: '#zh/words', p: wp, sub: `${lv} · ${hubPct(wp)}%`, done: wp >= 1 }, { ic: '文', t: J('文法', 'Grammar'), href: `#zh/grammar/${lv}`, p: gp, sub: `${lv} · ${hubPct(gp)}%`, done: gp >= 1 }];
    base.sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0));
    out.push(hubSection(J('基礎', 'Basics'), 'g-base', base, 'tiles'));
    const n = +lv.slice(3), st = (S.zhPath || {})[n] || {}, ns = Math.min(Math.ceil(D.words.length / 10) || 1, Object.keys(st).length + 1);
    const course = { ic: '话', t: J('場面別会話', 'Conversations by situation'), href: '#zh/course', sub: J('住まい・買い物・旅行・仕事…生活の場面', 'Housing, shopping, travel, work…') }, biz = { ic: '商', t: J('ビジネス中国語', 'Business Chinese'), href: '#zh/biz', sub: J('メール・WeChat・ビジネス単語', 'Email, WeChat, business words') },
      fix = { ic: '誤', t: J('間違い探し', 'Spot the Mistake'), href: '#zh/fix', sub: J('どこが違う？ 「了」「把」・量詞・語順の「なぜ」', 'What\'s wrong here? le, ba, measure words, word order, and why'), tag: J('NEW', 'New') };
    out.push(hubSection(J('場面・テーマ', 'Scenes & topics'), 'g-scene', n >= 4 ? [biz, course, fix] : [course, fix, biz], 'rows'));
    out.push(hubExams('zh'));
    out.push(hubFold(J('もっと練習・ゲーム', 'More practice & games'), [
      { ic: '関', t: J('学習ルート', 'Word path'), href: `#zh/path/${lv}`, sub: J('1 ステージ 1 セット、ライフ 3 つ', 'A set of words per stage, 3 lives'), tag: `${J('ステージ', 'Stage')} ${ns}` },
      { ic: '訳', t: J('翻訳トレーニング', 'Translation'), href: '#zh/trans', sub: J('日本語⇄中国語を訳して自己採点', 'Translate and grade yourself') },
      { ic: '戦', t: J('対戦', 'Duel'), href: '#duel', sub: J('同じ問題で早押しバトル', 'Race others on the same questions') }]));
    out.push(hubTools(tr, [['#zh/dict', '🔍', J('辞書', 'Dictionary')], ['#fav', '★', J('お気に入り', 'Favorites')], ['#me/weak', '弱', J('弱点ノート', 'Weak spots')], ['#buddy', '伴', J('学習仲間', 'Buddy')]]));
    return out;
  }));
  return frag;
}

// 日语「阅读 · 听力」、中文「読む・聴く」：本级的阅读、听力进度 + 下一篇推荐
function riHub(tr) {
  const T = (zh, ja) => ptT(tr, zh, ja), lv = ptCurLv(tr), hold = h('<section class="panel"><div class="skel" role="status"><i></i><i></i><i></i></div></section>');
  const build = (reads, rDone, lp, lsub, next, nextHref, nextTitle) => {
    const f = document.createDocumentFragment();
    if (next) f.append(h(`<a class="panel sh-next" href="${nextHref}"><span class="sh-c-ic" lang="ja">${T('读', '読')}</span><div class="sh-c-t"><div class="eyebrow">${T('下一篇推荐', '次のおすすめ')} · ${esc(lv)}</div><b lang="${tr === 'zh' ? 'zh-CN' : 'ja'}">${esc(nextTitle)}</b></div><span class="sh-go">›</span></a>`));
    const rp = reads ? rDone / reads : null;
    f.append(hubSection(T('阅读 · 听力', '読む・聴く'), 'g-base', [
      { ic: T('读', '読'), t: T('阅读', '読み物'), href: tr === 'ja' ? '#read' : '#zh/read', p: rp, sub: rp == null ? T('本级的文章是会员内容', 'このレベルはメンバー限定') : `${lv} · ${hubPct(rp)}%`, done: rp >= 1 },
      { ic: T('听', '聴'), t: T('听力', 'リスニング'), href: tr === 'ja' ? '#listen' : '#zh/listen', p: lp, sub: lsub, done: lp >= 1 }], 'tiles'));
    const more = h('<section class="panel sh-sec sh-more"></section>');
    hubSection(T('更多练习', 'もっと練習'), 'g-prac', [
      { ic: '写', t: T('听写', 'ディクテーション'), href: tr === 'ja' ? '#dictation' : '#zh/dictation', sub: T('听一句，写一句，自动比对', '1 文聞いて書き取る・自動で答え合わせ') },
      { ic: '通', t: T('通勤听力', '通勤リスニング'), href: '#commute', sub: T('不用看屏幕，自动连续播放', '画面を見ずに聞き流し') },
      ...(tr === 'ja' ? [{ ic: '劇', t: T('动漫·日剧台词', 'アニメ・ドラマのセリフ'), href: '#anime', sub: T('自然语速的口语', '自然な速さの話し言葉') }] : [])], 'rows', more);
    f.append(more);
    hold.replaceWith(f);
  };
  if (tr === 'ja') {
    loadScript('reading.js').then(() => (typeof readMember === 'function' ? readMember().catch(() => {}) : null)).then(() => {
      if (!hold.isConnected) return;
      const all = READING.filter(a => a.L === lv && a.p && a.p.length), done = all.filter(a => (S.read || {})[a.id]).length;
      const n = (S.listenHist || []).filter(e => e.L === lv && (e.lang || 'ja') === 'ja').length, nx = all.find(a => !(S.read || {})[a.id]);
      build(all.length, done, Math.min(1, n / 2), n ? T(`${lv} · 做过 ${n} 次听力测验`, `${lv} · 聴解テスト ${n} 回`) : T(`${lv} · 还没做过`, `${lv} · まだ受けていません`), nx, nx && `#read/${nx.id}`, nx && nx.title);
    }).catch(() => { if (hold.isConnected) hold.innerHTML = `<p class="muted">${T('暂时打不开，请检查网络后再试。', '読み込めませんでした。')}</p>`; });
  } else {
    Promise.all([zhRead().catch(() => []), zhListen().catch(() => [])]).then(([r, l]) => {
      if (!hold.isConnected) return;
      const all = r.filter(a => a.lv === lv), done = all.filter(a => (S.zhRead || {})[a.id]).length, ls = l.filter(x => x.lv === lv), ld = ls.filter(x => (S.zhLs || {})[x.id]).length;
      const nx = all.find(a => !(S.zhRead || {})[a.id]);
      build(all.length, done, ls.length ? ld / ls.length : null, ls.length ? `${lv} · ${hubPct(ld / ls.length)}%` : 'メンバー限定', nx, nx && `#zh/read/${nx.id}`, nx && (nx.title_ja || nx.title));
    });
  }
  return hold;
}

/* ---------- 长页面分组：顶上一排可以左右滑的按钮，一次只显示一组（一看就懂、热词翻译所） ----------
   groups: [{ id, label, el }]；key 记住这次打开时选的是哪一组（从词条返回时还在原来那组），def 第一次显示哪一组。返回那一排按钮。 */
function groupTabs(groups, key, def) {
  const K = 'grp:' + key; let cur = null; try { cur = sessionStorage.getItem(K); } catch { /* 隐私模式 */ }
  if (!groups.some(g => g.id === cur)) cur = groups.some(g => g.id === def) ? def : groups[0].id;
  const bar = h(`<div class="grp-tabs" role="group" aria-label="${tje('分类', 'カテゴリー', 'Categories')}">${groups.map(g => `<button type="button" class="chip" data-g="${esc(g.id)}">${esc(g.label)}</button>`).join('')}</div>`);
  const show = (id, tap) => { cur = id; groups.forEach(g => { g.el.hidden = g.id !== id; });
    bar.querySelectorAll('[data-g]').forEach(b => { const on = b.dataset.g === id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); if (on && bar.isConnected) bar.scrollTo({ left: b.offsetLeft - bar.clientWidth / 2 + b.offsetWidth / 2, behavior: tap ? 'smooth' : 'auto' }); });
    if (tap) try { sessionStorage.setItem(K, id); } catch { /* 隐私模式 */ } };
  bar.querySelectorAll('[data-g]').forEach(b => { b.onclick = () => show(b.dataset.g, true); });
  show(cur); setTimeout(() => show(cur), 0);
  return bar;
}
// 同样是一次只显示一组，换成下拉菜单（组太多、按钮排一大片的页面用：一看就懂）。参数和 groupTabs 一样
function groupSelect(groups, key, def) {
  const K = 'grp:' + key; let cur = null; try { cur = sessionStorage.getItem(K); } catch { /* 隐私模式 */ }
  if (!groups.some(g => g.id === cur)) cur = groups.some(g => g.id === def) ? def : groups[0].id;
  const bar = h(`<label class="pick grp-pick"><span class="pick-l">${tje('分类', 'カテゴリー', 'Category')}</span><select>${groups.map(g => `<option value="${esc(g.id)}">${esc(g.label)}</option>`).join('')}</select></label>`);
  const sel = bar.querySelector('select'), show = id => groups.forEach(g => { g.el.hidden = g.id !== id; });
  sel.value = cur; show(cur);
  sel.onchange = () => { show(sel.value); try { sessionStorage.setItem(K, sel.value); } catch { /* 隐私模式 */ } };
  return bar;
}
