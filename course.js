// 情景课程：校园生活、恋爱、打工、职场社交、留学生活，每个主题 12 课。
// 每课：场景和人物关系 → 语音对话（逐句播放 / 连续播放、假名、点词查词典、复制、跟读）→ 生词 → 句型 → 场合与语境 → 文化与为人处事 → 情景测验。
// 数据：lang/ja-course.json（目录）、lang/ja-course-<主题>.json（tools/build_course.py 生成，内容规范见 tools/course/SPEC.md）。
// 配音：audio/index-course.json（句子 id → mp3，tools/gen_audio.py course），没有的句子用浏览器朗读。
// 游客每个主题可以学第 1 课（guest.js）；带 vip 标记的课是将来的会员课，现在显示「即将开放」。
let COURSE_IDX = null, COURSE_AUD = null, COURSE_ALL = {};
const COURSE = {};
// 会员读完整版（member.js：服务器上的 member_content），其他人读网站上的样课版
const courseIdx = () => COURSE_IDX ? Promise.resolve(COURSE_IDX) : memberJson('ja', 'lang/ja-course.json').then(d => enApply('ja', 'ja-course.json', 'course', d)).then(d => (COURSE_IDX = d));   // 英语母语的用户换上英文（i18n.js enApply）
const courseTheme = id => COURSE[id] ? Promise.resolve(COURSE[id]) : memberJson('ja', `lang/ja-course-${id}.json`).then(d => enApply('ja', `ja-course-${id}.json`, 'course', d)).then(d => (COURSE[id] = d));
// 会员身份变了（登录、购买、到期）：重新加载
function courseReset() { COURSE_IDX = null; for (const k in COURSE) delete COURSE[k]; COURSE_AUD = null; COURSE_ALL = {}; }
// 会员课的录音：在服务器的私有存储里（member.js），打开这一课时取临时播放地址，填进 COURSE_AUD / COURSE_ALL
async function courseMemberAud(l) {
  if (!(typeof isMember === 'function' && isMember('ja')) || !l.lines || !COURSE_AUD || l.lines.every(x => COURSE_AUD[x.id])) return;
  const m = await memberData('ja', 'audio/ja-course.json');
  if (!m || !m.idx) return;
  const keys = [...l.lines.map(x => x.id), ...l.patterns.flatMap(pt => pt.eg.map(e => e[4]))].filter(k => m.idx[k]);
  const all = m.all && m.all[l.id];
  const url = await memberSign(keys.map(k => m.idx[k]).concat(all ? [all.f] : []));
  for (const k of keys) if (url[m.idx[k]]) COURSE_AUD[k] = url[m.idx[k]];
  if (all && url[all.f]) COURSE_ALL[l.id] = { f: url[all.f], t: all.t };
}
const courseAud = () => COURSE_AUD ? Promise.resolve(COURSE_AUD) : Promise.all([
  fetch(AUD + 'index-course.json').then(r => r.ok ? r.json() : {}).catch(() => ({})),
  fetch(AUD + 'index-course-all.json').then(r => r.ok ? r.json() : {}).catch(() => ({}))   // 每课整段对话一个文件 + 每句开始时间
]).then(([d, all]) => { COURSE_ALL = all; return (COURSE_AUD = d); });
const courseDone = id => (S.course || {})[id];
const COURSE_TYPE_IC = { 对话: '💬', 电话: '📞', LINE: '📱', 邮件: '✉️', 独白: '🎤' };
const courseNo = id => +id.split('-').pop();

function viewCourse(arg) {
  const [tid, lid] = (arg || '').split('/');
  const box = h('<section class="panel"><h2>情景课程</h2><div class="skel" aria-label="加载中" role="status"><i></i><i></i><i></i></div></section>');
  main.append(box);
  const fail = e => { box.innerHTML = `<h2>情景课程</h2><p class="muted">${/404/.test(e && e.message) ? '课程正在准备中，很快上线，敬请期待。' : '暂时打不开，请检查网络后再试。'}</p>`; };
  if (!tid) return Promise.all([courseIdx(), coPhotos()]).then(([list]) => box.replaceWith(courseHome(list))).catch(fail);
  if (!lid) return Promise.all([courseIdx(), courseTheme(tid), coPhotos()]).then(([, t]) => box.replaceWith(courseThemePage(t))).catch(fail);
  Promise.all([courseTheme(tid), courseAud(), coPhotos()]).then(async ([t]) => {
    const l = t.lessons.find(x => x.id === lid);
    if (!l) return box.replaceWith(courseThemePage(t));
    await courseMemberAud(l).catch(() => {});
    if (!box.isConnected) return;
    box.replaceWith(courseLesson(t, l));
  }).catch(fail);
}

// 主题卡片上的一行短说明（完整介绍在主题页里）
const COURSE_SHORT = {
  kurashi: ['超市、药妆店、邮局', 'スーパー・薬局・郵便局', 'Shops, post office'], sumai: ['看房、签约、搬家', '内見・契約・引っ越し', 'Viewing, lease, moving'], okane: ['ATM、报税、保险', 'ATM・税金・保険', 'ATM, tax, insurance'],
  digital: ['网购、快递、防诈骗', '通販・宅配・詐欺対策', 'Online shopping, scams'], gourmet: ['点菜、订座、结账', '注文・予約・会計', 'Ordering, booking, paying'], kenko: ['药局、看病、报警', '薬局・病院・警察', 'Pharmacy, doctor, police'],
  travel: ['问路、住宿、台风停运', '道案内・宿・運休', 'Directions, inns, delays'], menkyo: ['集合、学车、考驾照', '合宿・教習・試験', 'Driving camp and test'], shumi: ['健身、球会、语言交换', 'ジム・サークル・交流', 'Gym, clubs, exchange'],
  love: ['认识、约会、求婚', '出会い・デート・求婚', 'Meeting, dating, proposing'], kosodate: ['母子手册、保育园、入学', '母子手帳・保育園・入学', 'Nursery, school, teachers'], gyoji: ['拜年、婚礼、扫墓', '初詣・結婚式・お墓参り', 'New Year, weddings'], bunka: ['茶室、寄席、能乐', '茶室・寄席・能', 'Tea, rakugo, Noh'],
  campus: ['朋友、老师、社团', '友達・先生・サークル', 'Friends, teachers, clubs'], office: ['入职、报联商、聚餐', '入社・報連相・飲み会', 'First job, reporting'], biz: ['电话、拜访、谈判', '電話・訪問・交渉', 'Calls, visits, deals'],
  ryugaku: ['落地、区役所、入管', '入国・区役所・入管', 'Arrival, city hall, visa'], baito: ['面试、接客、辞职', '面接・接客・退職', 'Interview, serving, leaving'], shushoku: ['简历、面试、谈内定', '履歴書・面接・内定', 'CV, interviews, offers'],
  pro: ['带部下、预算、危机', '部下・予算・危機対応', 'Leading, budgets, crises'], gakujutsu: ['组会、发表、答辩', 'ゼミ・発表・審査', 'Seminars, talks, defence'], toron: ['读书会、辩论、演讲', '読書会・討論・スピーチ', 'Debates, speeches'],
};
let courseCat = -1;   // 现在看的分类：看过一个主题以后，回来还是那一类
function courseHome(list) {
  const gs = topicSplit(list, 'ja');
  if (!gs.some(g => g.i === courseCat)) courseCat = gs[0].i;
  const p = h(`<div class="co-page"><div class="co-top"><h2>情景课程</h2>${coSel(tje('分类', '分類', 'Category'), gs.map(g => [g.i, g.name]), courseCat, 'data-ccat')}</div>
    <p class="small muted co-lead">${tje('在日本的真实场景里，日本人怎么说、为什么这样说。每课一段语音对话。', '日本での実際の場面で、どう言うか、なぜそう言うか。毎回、音声つきの会話で学びます。', 'What people in Japan really say in real situations, and why. Every lesson has a voiced dialogue.')}</p>
    <div class="co-grid" data-cards></div></div>`);
  const paint = () => {
    const ts = gs.find(g => g.i === courseCat).ts, ph = t => (CO_PH && CO_PH.t[t.id]) || '';
    p.querySelector('[data-cards]').innerHTML = ts.map(t => {
      const n = t.lessons.filter(l => courseDone(l.id)).length, s = COURSE_SHORT[t.id];
      return `<a class="co-cc" href="#course/${esc(t.id)}">${coImg(ph(t))}<span class="t"><b>${esc(t.title)}</b><span class="small muted">${esc(s ? tje(...s) : t.intro)}</span><span class="lv">${esc(topicLv(t))}${n ? ` · ${tje(`已学 ${n} 课`, `${n} 課 学習済み`, `${n} done`)}` : ''}</span></span></a>`;
    }).join('');
    p.querySelectorAll('.co-cred').forEach(x => x.remove()); const c = coCred(ts.map(ph)); if (c) p.append(h(c));
  };
  p.querySelector('[data-ccat]').onchange = e => { courseCat = +e.target.value; paint(); };
  paint();
  return p;
}

const courseCover = (t, small, title, sub, back, bt) => `<div class="co-cover">${coImg((CO_PH && CO_PH.t[t.id]) || '')}${coBack(back, bt)}<div class="x"><span>${small}</span><h2>${esc(title)}</h2><span>${sub}</span></div></div>`;
function courseThemePage(t) {
  courseCat = topicCatOf(t, 'ja');
  const nxt = t.lessons.find(l => !courseDone(l.id)), n = t.lessons.filter(l => courseDone(l.id)).length;
  const p = h(`<section class="co-page">
    ${courseCover(t, '情景课程', t.title, `${topicLv(t)}${n ? ` · ${tje(`已学 ${n} / ${t.lessons.length} 课`, `${n} / ${t.lessons.length} 課`, `${n} / ${t.lessons.length} done`)}` : ''}`, '#course', tje('全部主题', 'すべてのテーマ', 'All themes'))}
    <p class="small muted co-lead">${esc(t.intro)}</p>
    <div class="co-card">${t.lessons.map(l => {
      const d = courseDone(l.id);
      return `<a class="co-le ${d ? 'done' : l === nxt ? 'now' : ''}" href="#course/${esc(t.id)}/${esc(l.id)}">
        <span class="n">${d ? '✓' : courseNo(l.id)}</span>
        <span class="t"><b>${esc(l.title)}</b><span class="small muted">${COURSE_TYPE_IC[l.type] || ''} ${esc(l.type)} · ${esc(l.lv)}</span></span>
        <span class="r">${l.soon ? '<span class="tag">即将开放</span>' : l.vip ? vipTag('inl') : l.id.endsWith('-01') && t.lessons.length === 1 ? '<span class="tag done">样课</span>' : ''}</span></a>`;
    }).join('')}</div>
    ${t.lessons.filter(l => !l.vip).length === 1 && !(typeof isMember === 'function' && isMember('ja')) ? `<a class="panel wk-more" href="#vip"><div class="wk-more-t">✨ ${tj('这个主题后面还有更多课', 'このテーマにはまだ続きがあります')}</div><div class="small">${tj('同一个主人公的故事继续展开，难度一步步提高。', '同じ主人公の物語が続き、少しずつレベルアップしていきます。')}</div><div class="wk-more-go">${tj('加入会员即可学习', 'メンバーになると学べます')} ›</div></a>` : ''}${coCred([(CO_PH && CO_PH.t[t.id]) || ''])}</section>`);
  return p;
}

// 一句日语：汉字头上标假名，实词可以点开查词典（分词和假名位置由 build_course.py 对齐好）
function courseJP(x) {
  if (!x.toks) return furiHTML(x.jp, x.furi);
  const notes = (x.furi || '').split(',').map(s => s.match(/^(\d+)\.(\d+)(.*)$/)).filter(Boolean).map(m => [+m[1], +m[2], m[3]]);
  let pos = 0;
  return x.toks.map(t => {
    const s = pos, e = pos + t[0].length; pos = e;
    const f = notes.filter(([a, n]) => a >= s && a + n <= e).map(([a, n, r]) => `${a - s}.${n}${r}`).join(',');
    const inner = furiHTML(t[0], f);
    return t.length > 1 && /[぀-ヿ㐀-鿿]/.test(t[0]) ? `<span class="wd" data-f="${esc(t.slice(1).concat(t[0]).join('|'))}">${inner}</span>` : inner;
  }).join('');
}

// 整课共用一个播放器：手机浏览器（尤其 iPhone）每次新建播放器都要重新缓冲，句子之间会卡；同一个播放器换音源就顺了
let courseAudioEl = null, courseSeq = 0;
const coursePlayer = () => courseAudioEl || (courseAudioEl = Object.assign(new Audio(), { preload: 'auto' }));
function courseStop() {
  if (courseAudioEl) { courseAudioEl.pause(); courseAudioEl.onended = courseAudioEl.ontimeupdate = courseAudioEl.onerror = null; }
  stopSpeech();
}
function coursePlay(x, onend) {
  courseStop();
  const file = S.voiceSrc !== 'tts' && COURSE_AUD && COURSE_AUD[x.id];
  if (!file) return speak(x.kana || x.jp, { onend });
  const a = coursePlayer(), fb = () => { a.onerror = null; speak(x.kana || x.jp, { onend }); };
  a.src = audUrl(file);
  a.playbackRate = playRate();
  a.onended = () => { if (onend) onend(); };
  a.onerror = fb;
  a.play().catch(fb);
}
const copyText = (text, msg = '已复制') => (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => toast(msg), () => toast('复制失败，可以长按文字手动复制'));

function courseLesson(t, l) {
  if (l.soon || l.vip) {
    return h(`<section class="panel lock-panel"><a class="an-back" href="#course/${esc(t.id)}">← ${esc(t.title)}</a><div class="lock-ic" aria-hidden="true">✨</div>
      <h2>${esc(l.title)}</h2><p class="muted">${l.soon ? tj('这一课正在准备中，即将开放，敬请期待。先学学每个主题的第 1 课样课吧。', 'この課は準備中です。まずは各テーマの第 1 課を試してみてください。') : tj('这一课是会员内容，加入会员即可学习。', 'この課はメンバー向けです。メンバーになると学べます。')}</p>${l.soon ? '' : `<a class="btn pri" href="#vip">${tj('了解会员', 'メンバーについて')}</a>`}</section>`);
  }
  const who = Object.fromEntries(l.who.map(w => [w.k, w]));
  const idx = t.lessons.indexOf(l), next = t.lessons[idx + 1];
  courseCat = topicCatOf(t, 'ja');
  const keyset = new Map(l.words.map(([w, r, zh]) => [w, [w, r, zh]]));
  // 跟读、长按朗读等走通用 speak()：把这一课的配音也登记进去（按原文和假名都能找到）
  if (COURSE_AUD && typeof AUDIO_IDX !== 'undefined' && l.lines) {
    for (const x of l.lines) { const f = COURSE_AUD[x.id]; if (f) { AUDIO_IDX[x.jp] = AUDIO_IDX[x.jp] || f; if (x.kana) AUDIO_IDX[x.kana] = AUDIO_IDX[x.kana] || f; } }
    for (const pt of l.patterns) for (const [jp, kana, , , id] of pt.eg) { const f = COURSE_AUD[id]; if (f) { AUDIO_IDX[jp] = AUDIO_IDX[jp] || f; AUDIO_IDX[kana] = AUDIO_IDX[kana] || f; } }
  }
  const p = h(`<article class="co-page course-lesson">
    <section data-cs="${tz('场景', 'Scene')}">
    ${courseCover(t, `${esc(t.title)} · ${lesNo(idx + 1)}`, l.title, `${esc(l.lv)} · ${esc(l.type)}`, `#course/${t.id}`, t.title).replace(/<a class="co-back".*?<\/a>/, '')}
    <section class="cl-box"><p>${jrNote(l.scene)}</p>
      <div class="cl-who">${l.who.map(w => `<div class="cl-person"><span class="cl-av v-${esc(w.v)}">${esc(w.k)}</span><div><b lang="ja">${esc(w.name)}</b><div class="small muted">${esc(w.role)}</div></div></div>`).join('')}</div>
      <p class="small cl-rel"><b>${tz('人物关系：', 'Relationship: ')}</b>${jrNote(l.relation)}</p></section></section>

    <section data-cs="${tz('对话', 'Dialogue')}"><h2>对话</h2>
    <div class="cl-ctrl">
      <button class="btn pri" type="button" data-all>${SPEAK_SVG}<span>连续播放</span></button>
      <label class="small"><input type="checkbox" data-kana checked> 假名</label>
      <label class="small"><input type="checkbox" data-zh checked> ${tz('中文', 'English')}</label>
      <button class="btn ghost small" type="button" data-copyall>复制全文</button>
    </div>
    <p class="small muted" data-tip="course">点日语原文或 🔊 听这一句，点有下划线的词看释义和词典；「为什么这样说」里有讲解。</p>
    <div class="cl-lines">${l.lines.map((x, i) => {
      const w = who[x.k] || {};
      return `<div class="cl-line" data-i="${i}">
        <span class="cl-av v-${esc(w.v || 'F')}" title="${esc(w.name || '')}" lang="ja">${esc(x.k)}</span>
        <div class="cl-b">
          <div class="cl-name small muted" lang="ja">${esc(w.name || x.k)}</div>
          <div class="cl-jp furi" lang="ja">${courseJP(x)}</div>
          <div class="cl-zh small">${esc(x.zh)}</div>
          ${x.note ? `<details class="cl-note"><summary class="small">为什么这样说</summary><p class="small">${jrNote(x.note)}</p></details>` : ''}
          <div class="cl-acts"><button class="speak" type="button" data-cl-say="${i}" aria-label="播放这一句">${SPEAK_SVG}</button>${shadowBtn(x.jp, x.kana || '', x.zh)}<button class="speak" type="button" data-copy="${i}" aria-label="复制这一句" title="复制">⧉</button>${typeof reportBtn === 'function' ? reportBtn(x.jp, x.zh) : ''}</div>
        </div></div>`;
    }).join('')}</div></section>

    <section data-cs="${tz('生词', 'Words')}"><h2>生词</h2>
    <div class="cl-words">${l.words.map(([w, r, zh, use]) => {
      const v = wordIndex().get(w);
      return `<div class="cl-word"><div class="row"><b lang="ja" class="cl-w furi" data-w="${esc(w)}" role="button" tabindex="0">${jrWord(w, r)}</b><span lang="ja" class="muted">${esc(r)}</span>${speakBtn(r === w ? w : r)}
        ${v && v.q ? `<button class="chip-btn" type="button" data-add="${esc(v.id)}">${S.srs[v.id] ? '已在单词卡' : '+ 单词卡'}</button>` : ''}</div>
        <div>${esc(zh)}${loanHTML(w, r)}</div><div class="small muted">${jrNote(use)}</div></div>`;
    }).join('')}</div></section>

    <section data-cs="${tz('句型', 'Patterns')}"><h2>句型</h2><div class="cl-pats">
    ${l.patterns.map(pt => `<section class="cl-pat"><div class="row"><b lang="ja">${esc(pt.p)}</b><span>${esc(pt.m)}</span></div>
      <div class="small"><b>接续：</b><span lang="ja" class="furi">${jrNote(pt.how)}</span></div>
      <p class="small">${jrNote(pt.why)}</p>
      ${pt.eg.map(([jp, kana, zh, f, id]) => `<div class="ex"><div style="flex:1;min-width:0"><div class="jp furi" lang="ja">${furiHTML(jp, f)}</div><div class="small muted">${esc(zh)}</div></div><button class="speak" type="button" data-egsay="${esc(id)}" data-kana="${esc(kana)}" data-jp="${esc(jp)}" aria-label="朗读例句">${SPEAK_SVG}</button><button class="speak" type="button" data-copytext="${esc(jp)}" aria-label="复制" title="复制">⧉</button></div>`).join('')}
    </section>`).join('')}</div></section>

    <section data-cs="${tz('场合与文化', 'Usage and culture')}"><h2>场合与语境</h2>
    <div class="cl-ctx">
      <div class="cl-ctx-i ok"><b>这样用</b><p class="small">${jrNote(l.context.ok)}</p></div>
      <div class="cl-ctx-i ng"><b>别这样用</b><p class="small">${jrNote(l.context.ng)}</p></div>
      <div class="cl-ctx-i feel"><b>对方的心情</b><p class="small">${jrNote(l.context.feel)}</p></div>
    </div>

    <h3>文化与为人处事</h3>
    <div class="cl-culture">${jrNote(l.culture).replace(/\n/g, '<br>')}</div></section>

    <section data-cs="${tz('测验', 'Quiz')}"><h2>情景测验</h2>
    <div class="cl-quiz co-card co-pad"></div>
    <div class="row cl-next">${next ? `<a class="btn pri" href="#course/${esc(t.id)}/${esc(next.id)}">${tz("下一课：", "Next: ")}${esc(next.title)} →</a>` : `<a class="btn pri" href="#course">${tz("这个主题学完了，看看其他主题", "Theme finished: see the others")} →</a>`}</div>${coCred([(CO_PH && CO_PH.t[t.id]) || ''])}</section>
  </article>`);
  // 一屏一步：对话每页最多 5 句、生词每页 4 个、句型一页一个
  const half = [...p.querySelectorAll('.cl-line')], pagesOf = (box, items, per, opt) => { const pgs = lesChunk(items, per).map(x => { const d = h('<div class="cl-pg"></div>'); d.append(...x); return d; }); return lesPages(box, pgs, opt); };
  const linePg = pagesOf(p.querySelector('.cl-lines'), half, Math.ceil(half.length / Math.ceil(half.length / 5)));
  const wordPg = pagesOf(p.querySelector('.cl-words'), [...p.querySelectorAll('.cl-word')], 4);
  const patPg = pagesOf(p.querySelector('.cl-pats'), [...p.querySelectorAll('.cl-pat')], 1, { tabs: l.patterns.map(x => `<span lang="ja">${esc(x.p)}</span>`) });
  for (const [sel, c] of [['.cl-lines', linePg], ['.cl-words', wordPg], ['.cl-pats', patPg]]) p.querySelector(sel).closest('[data-cs]').coPg = c;
  coSteps(p, { back: `#course/${t.id}`, name: t.title });
  p.addEventListener('co-step', () => { ++courseSeq; courseStop(); allOff(); });

  // 对话：播放、连续播放、复制、显示开关
  const lineEl = i => p.querySelector(`.cl-line[data-i="${i}"]`);
  const mark = i => { p.querySelectorAll('.cl-line.on').forEach(x => x.classList.remove('on')); const el = lineEl(i); if (el) { el.classList.add('on'); linePg.reveal(el); } };
  const playOne = i => { const seq = ++courseSeq; mark(i); coursePlay(l.lines[i], () => { if (seq === courseSeq) mark(-1); }); };
  p.querySelectorAll('[data-cl-say]').forEach(b => { b.onclick = e => { e.stopPropagation(); playOne(+b.dataset.clSay); }; });
  // 只有点日语原文（没有下划线的部分）才播放这一句；点空白处、中文、按钮都不播
  p.querySelectorAll('.cl-line .cl-jp').forEach(el => {
    el.onclick = e => { if (e.target.closest('.wd')) return; playOne(+el.closest('.cl-line').dataset.i); };
  });
  const allBtn = p.querySelector('[data-all]');
  const allOff = () => { mark(-1); allBtn.classList.remove('on'); allBtn.querySelector('span').textContent = '连续播放'; };
  const follow = i => { const el = lineEl(i); if (el) el.scrollIntoView({ block: 'nearest', behavior: reduceMotion() ? 'auto' : 'smooth' }); };
  allBtn.onclick = () => {
    if (allBtn.classList.contains('on')) { ++courseSeq; courseStop(); allOff(); return; }
    const seq = ++courseSeq;
    allBtn.classList.add('on'); allBtn.querySelector('span').textContent = '停止';
    const whole = S.voiceSrc !== 'tts' && COURSE_ALL[l.id];
    if (whole) {
      // 整段对话一个文件，一口气播完；按每句的开始时间高亮当前这一句
      courseStop();
      const a = coursePlayer();
      let cur = -1;
      a.src = audUrl(whole.f);
      a.playbackRate = playRate();
      a.ontimeupdate = () => {
        if (seq !== courseSeq || !p.isConnected) { courseStop(); return; }
        let i = 0; while (i + 1 < whole.t.length && a.currentTime >= whole.t[i + 1] - 0.05) i++;
        if (i !== cur) { cur = i; mark(i); follow(i); }
      };
      a.onended = () => { if (seq === courseSeq) allOff(); };
      a.onerror = () => { if (seq === courseSeq) allOff(); };
      a.play().catch(() => allOff());
      return;
    }
    // 还没有整段文件时一句一句放（下一句提前加载）
    const go = i => {
      if (seq !== courseSeq || !p.isConnected) return;
      if (i >= l.lines.length) return allOff();
      mark(i); follow(i);
      const nx = l.lines[i + 1] && COURSE_AUD && COURSE_AUD[l.lines[i + 1].id];
      if (nx && !/^https?:/.test(nx)) fetch(audUrl(nx)).catch(() => {});
      coursePlay(l.lines[i], () => setTimeout(() => go(i + 1), 300));
    };
    go(0);
  };
  p.querySelectorAll('[data-copy]').forEach(b => { b.onclick = e => { e.stopPropagation(); const x = l.lines[+b.dataset.copy]; copyText(`${x.jp}\n${x.zh}`, '已复制这一句'); }; });
  p.querySelectorAll('[data-copytext]').forEach(b => { b.onclick = () => copyText(b.dataset.copytext); });
  p.querySelector('[data-copyall]').onclick = () => copyText(`${l.title}\n\n` + l.lines.map(x => `${(who[x.k] || {}).name || x.k}：${x.jp}\n（${x.zh}）`).join('\n'), '已复制整段对话');
  p.querySelector('[data-kana]').onchange = e => p.classList.toggle('hide-kana', !e.target.checked);
  p.querySelector('[data-zh]').onchange = e => p.classList.toggle('hide-zh', !e.target.checked);
  p.querySelectorAll('[data-egsay]').forEach(b => { b.onclick = () => coursePlay({ id: b.dataset.egsay, jp: b.dataset.jp, kana: b.dataset.kana }); });

  // 点词查词典（和阅读文章同一个释义面板，「查看详情」进内置词典）
  const art = { title: l.title, w: l.words.map(([w, r, zh]) => [w, r, zh]) };
  p.querySelectorAll('.cl-lines .wd').forEach(el => {
    el.onclick = e => { e.stopPropagation(); if (!glossOK()) return; const hit = lookupWord(el.dataset.f.split('|'), keyset); const [ws, wr] = wdText(el); showSheet(ws.replace(/\s+/g, ''), hit, art, wr.replace(/\s+/g, '')); el.classList.add('on'); };
  });
  p.querySelectorAll('.cl-w').forEach(el => {
    el.onclick = e => { e.stopPropagation(); if (!glossOK()) return; const w = el.dataset.w; showSheet(w, lookupWord([w], keyset), art); };
  });
  p.querySelectorAll('[data-add]').forEach(b => {
    b.onclick = () => { const id = b.dataset.add; if (S.srs[id]) return; S.srs[id] = { i: 0, e: 2.5, r: 0, due: Date.now() }; save(); b.textContent = '已加入'; toast('已加入单词卡，今天就会复习'); };
  });

  courseQuiz(p.querySelector('.cl-quiz'), l);
  return p;
}

// 情景测验：选完马上看解释，全部做完记为学过这一课
function courseQuiz(box, l) {
  let i = 0, right = 0;
  const show = () => {
    if (i >= l.quiz.length) {
      const prev = courseDone(l.id);
      (S.course = S.course || {})[l.id] = { t: Date.now(), s: Math.max(right, prev ? prev.s : 0), n: l.quiz.length };
      if (typeof actLog === 'function') actLog('c', 'ja');   // 学习方案：今天上了一课情景会话
      if (!prev) addXP(20 + right * 5); else save();
      box.innerHTML = `<div class="cl-result"><b>答对 ${right} / ${l.quiz.length}</b><span class="small muted">${prev ? '这一课已经学过了，复习得很好。' : `这一课学完了，+${20 + right * 5} 经验。`}</span><button class="btn" type="button">再做一次</button></div>`;
      box.querySelector('button').onclick = () => { i = 0; right = 0; show(); };
      return;
    }
    const q = l.quiz[i];
    box.innerHTML = `<div class="small muted">${i + 1} / ${l.quiz.length}</div><p class="cl-q">${esc(q.q)}</p>
      <div class="an-opts">${shuffle(q.opts.map((o, k) => [o, k])).map(([o, k]) => `<button class="btn" type="button" data-k="${k}"><span lang="ja">${esc(o)}</span></button>`).join('')}</div><div data-why role="status" aria-live="polite"></div>`;
    box.querySelectorAll('[data-k]').forEach(b => {
      b.onclick = () => {
        const ok = +b.dataset.k === q.a;
        if (ok) right++;
        buzz(ok ? 12 : [30, 50, 30]);
        box.querySelectorAll('[data-k]').forEach(x => { x.disabled = true; if (+x.dataset.k === q.a) x.classList.add('pri'); });
        if (!ok) b.classList.add('danger');
        box.querySelector('[data-why]').innerHTML = `<div class="feedback ${ok ? 'ok' : 'no'}"><div class="fb-t"><b>${ok ? '答对了' : '再想想'}</b><div class="small">${jrNote(q.why)}</div></div></div>
          <div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn pri" type="button" data-nx>${i + 1 < l.quiz.length ? '下一题' : '看结果'}</button></div>`;
        const nx = box.querySelector('[data-nx]');
        nx.onclick = () => { i++; show(); };
        requestAnimationFrame(() => nx.scrollIntoView({ block: 'nearest', behavior: reduceMotion() ? 'auto' : 'smooth' }));
      };
    });
  };
  show();
}
