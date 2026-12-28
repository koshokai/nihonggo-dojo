// 主线课程（日语）：一级分成一课一课，每课一个总览（#les/N3-01）+ 一屏一步：新词 /w、语法 /g、汉字 /k、会话 /d、听和读 /x、小测 /quiz，80% 过关。
// 地图按单元（每 5 课）分，照片在 lang/course-photos.json；翻页、播放条等小部件在 course-ui.js。
// 数据：lang/ja-lessons-<级别>.json（tools/curriculum/build_lessons.py 生成；词、语法、汉字用 app.js 里的 id，单词卡、语法测验、汉字卡都是现成的）。
// 会员：N5 全部免费；N4 起第 6 课以后是会员内容（LES_FREE）。
// 记录：S.les[课 id] = { s: 小测最好成绩（0–1）, at: 过关时间, st: { w: 1, g: 1, k: 1, d: 1, x: 1 } 各步完成 }
// 老用户：核心词大多已经在单词卡里背过（r > 0）、本课语法也学过的，算「已掌握」（不用从头来，也可以直接做小测过关）。
const LES_LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'];   // 已经做好的级别（做好一级就加进来）
const LES_FREE = { N5: 99, N4: 5, N3: 1, N2: 1, N1: 1 };   // 每级前几课免费（N3 以上第 1 课是试学）
const LES = {}, LES_P = {};
// 公开文件：免费的课是完整的，会员的课只有目录（lock）。会员再从服务器取完整版（memberData，私有仓库 dist/ja-lessons-N4.json）
const lesKey = L => L + (typeof isMember === 'function' && isMember('ja') ? '+' : '');
const lesLoad = L => {
  const k = lesKey(L);
  if (LES[k]) return Promise.resolve(LES[k]);
  if (LES_P[k]) return LES_P[k];
  const p = LES_P[k] = (typeof fetchJsonRetry === 'function' ? fetchJsonRetry(`lang/ja-lessons-${L}.json`) : fetch(`lang/ja-lessons-${L}.json`).then(r => r.json())).then(async d => {
    if (!d) throw new Error('no lessons');
    const need = d.lessons.some(l => l.lock) && k.endsWith('+') && typeof memberData === 'function';
    const full = need ? await memberData('ja', `ja-lessons-${L}.json`).catch(() => null) : null;
    // 会员版没取到：这次先用公开版（只有目录），但不记住，下次打开再取
    if (LES_P[k] === p) { if (need && !full) delete LES_P[k]; else LES[k] = full || d; }
    return full || d;
  }).catch(e => { if (LES_P[k] === p) delete LES_P[k]; throw e; });
  return p;
};
const lesReset = () => { for (const o of [LES, LES_P]) for (const k in o) delete o[k]; };   // 会员身份变了（member.js）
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
  Promise.all([lesLoad(L), coPhotos()]).then(([d]) => {
    if (!hold.isConnected) return;
    const parts = id.split('/');
    const rv = /-R(\d+)$/.exec(parts[0]);   // 每 5 课一个复习单元：#les/N5-R1
    const l = d.lessons.find(x => x.id === parts[0]);
    hold.replaceWith(rv ? lesReview(d, +rv[1], parts[1]) : l ? (parts[1] === 'quiz' ? lesQuiz(d, l) : lesPage(d, l, parts[1])) : lesMap(d));
  }).catch(() => { if (hold.isConnected) hold.innerHTML = `<p class="muted">${tje('暂时打不开，请检查网络后再试。', '読み込めませんでした。', 'Could not load. Please check your connection.')}</p>`; });
}

/* ---------- 课程地图：接着学 + 按单元（每 5 课）分 ---------- */
// 单元名：每个单元一张照片（lang/course-photos.json 的 u），一次只展开一个单元
const LES_UNITS = {
  N5: [['认识新朋友', 'Meeting people'], ['每天的生活', 'Everyday life'], ['喜欢的事和旅行', 'Likes and trips'], ['规矩和周末', 'Rules and weekends'], ['越来越好', 'Getting better']],
  N4: [['计划和四季', 'Plans and seasons'], ['出门和准备', 'Going out'], ['购物和家里', 'Shopping and home'], ['身体和变化', 'Health and change'], ['敬语和爱好', 'Politeness and hobbies']],
  N3: [['新的一年', 'A new year'], ['每天的日子', 'Day to day'], ['玩和心情', 'Fun and feelings'], ['毕业和求职', 'Graduation and jobs'], ['职场与社会', 'Work and society'], ['社会与人', 'People and society'], ['回头看日本', 'Looking back at Japan']],
  N2: [['初入职场', 'Starting work'], ['出差和商谈', 'Trips and talks'], ['合同与市场', 'Deals and markets'], ['节日与自然', 'Festivals and nature'], ['学问与手艺', 'Study and craft'], ['问题与选择', 'Problems and choices'], ['语言与历史', 'Language and history'], ['祝福与告别', 'Wishes and farewells']],
  N1: [['职场新阶段', 'A new stage at work'], ['经济与消费', 'Economy and spending'], ['法律与政治', 'Law and politics'], ['世界与科学', 'World and science'], ['身心与人生', 'Body, mind and life'], ['文学与传统', 'Literature and tradition'], ['媒体与议论', 'Media and debate'], ['正式场合', 'Formal occasions']],
};
const LES_COUNT = { N5: 25, N4: 25, N3: 35, N2: 38, N1: 38 };
const lesNo = n => tje(`第 ${n} 课`, `第 ${n} 課`, `Lesson ${n}`);
const lesVip = ok => ok ? '' : (typeof vipTag === 'function' ? vipTag('inl') : '');
function lesMap(d) {
  const next = lesNext(d), done = d.lessons.filter(lesDone).length, units = [];
  for (let i = 0; i < d.lessons.length; i += LES_RV) units.push(d.lessons.slice(i, i + LES_RV));
  const uPh = i => ((CO_PH && CO_PH.u[d.lv]) || [])[i];
  const f = h(`<div class="co-page"><div class="co-top"><h2>${tje('主线课程', 'メインコース', 'Main course')}</h2>${coSel(tje('级别', 'レベル', 'Level'), LES_LEVELS.map(x => [x, tje(`${x} · ${LES_COUNT[x]} 课`, `${x} · 全 ${LES_COUNT[x]} 課`, `${x} · ${LES_COUNT[x]} lessons`)]), d.lv, 'data-lv')}</div></div>`);
  f.querySelector('[data-lv]').onchange = e => go(`les/${e.target.value}`);
  if (!LES_LEVELS.includes(S.level)) f.append(h(`<p class="small muted">${tje(`你现在的级别是 ${S.level}。主线课程目前只有 ${LES_LEVELS.join('、')}，其他级别正在制作；可以先在这里打好基础。`, '', `Your level is ${S.level}. The main course currently covers ${LES_LEVELS.join(', ')}; other levels are on the way.`)}</p>`));
  if (next) {
    const ks = lesKeys(next), st = ((S.les || {})[next.id] || {}).st || {}, cur = lesCur(next);
    f.append(h(`<a class="co-hero" href="#les/${next.id}">${coImg(coLesPh(next.id)[0])}<span class="co-in"><span class="small muted">${done ? tje('接着学', '続きから', 'Up next') : tje('从这里开始', 'ここから', 'Start here')} · ${lesNo(next.n)}</span><b class="co-h" lang="ja">${esc(next.ja)}</b><span class="small muted">${esc(lesL(next.zh, next.en))}</span>
      <span class="co-row">${lesOpen(next) ? coSegs(ks.length, ks.indexOf(cur), i => lesStDone(next, ks[i], st)) : lesVip(false)}<span class="btn pri">${Object.keys(st).length ? tje('继续', '続き', 'Continue') : tje('开始', 'はじめる', 'Start')}</span></span></span></a>`));
  } else f.append(h(`<section class="panel"><p><b>${tje(`${d.lv} 的课程全部完成了！`, '', `You finished every ${d.lv} lesson!`)}</b></p><a class="btn pri" href="#path/${d.lv}">${tje('去做毕业测试', '', 'Take the graduation test')}</a></section>`));
  f.append(h(`<div class="co-sec"><b>${tje('全部课程', '全レッスン', 'All lessons')}</b><span class="small muted">${tje(`${units.length} 个单元 · 已完成 ${done} / ${d.lessons.length} 课`, `全 ${units.length} ユニット · ${done} / ${d.lessons.length} 課 修了`, `${units.length} units · ${done} / ${d.lessons.length} done`)}</span></div>`));
  const grid = h('<div class="co-grid co-units"></div>'); f.append(grid);
  const cover = units.findIndex(u => u.includes(next)); let open = Math.max(0, cover);
  const row = l => {
    const rec = (S.les || {})[l.id], p = lesPassed(l.id), known = !p && lesKnown(l), now = l === next;
    return `<a class="co-le ${p || known ? 'done' : now ? 'now' : ''}" href="#les/${l.id}"><span class="n">${p || known ? '✓' : l.n}</span><span class="t"><b lang="ja">${esc(l.ja)}</b><span class="small muted">${esc(lesL(l.zh, l.en))}</span></span><span class="r">${known ? `<span class="tag">${tje('已掌握', '習得済み', 'Known')}</span>` : rec && rec.s ? `<span class="tag">${Math.round(rec.s * 100)}%</span>` : ''}${lesVip(lesOpen(l))}</span></a>`;
  };
  const review = (u, i) => {   // 每 5 课后面一个复习单元（最后不满 5 课的单元没有）
    if (u.length < LES_RV) return '';
    const rid = `${d.lv}-R${i + 1}`, rr = (S.les || {})[rid];
    return `<a class="co-le rv ${rr && rr.at ? 'done' : ''}" href="#les/${rid}"><span class="n">${rr && rr.at ? '✓' : '↻'}</span><span class="t"><b>${tje('单元复习', 'ユニット復習', 'Unit review')}</b><span class="small muted">${tje(`第 ${u[0].n}–${u[4].n} 课混在一起练`, '', `Lessons ${u[0].n}–${u[4].n} mixed together`)}</span></span><span class="r">${rr && rr.s ? `<span class="tag">${Math.round(rr.s * 100)}%</span>` : ''}${lesVip(u.every(lesOpen))}</span></a>`;
  };
  const paint = () => {
    grid.innerHTML = units.map((u, i) => {
      const n = u.filter(lesDone).length, a = u[0].n, b = u[u.length - 1].n, nm = (LES_UNITS[d.lv] || [])[i] || ['', ''];
      return `<section class="co-unit ${i === open ? 'on' : ''}"><button type="button" class="hd" data-un="${i}" aria-expanded="${i === open}">${coImg(uPh(i))}<span class="t"><b>${esc(lesL(nm[0], nm[1]))}</b><span class="small muted">${tje(`第 ${a}–${b} 课`, `第 ${a}–${b} 課`, `Lessons ${a}–${b}`)}${n ? ` · ${n === u.length ? '✓' : `${n}/${u.length}`}` : ''}</span></span></button>${i === open ? `<div class="ls">${u.map(row).join('')}${review(u, i)}</div>` : ''}</section>`;
    }).join('');
    grid.querySelectorAll('[data-un]').forEach(b => { b.onclick = () => { const i = +b.dataset.un; open = open === i ? -1 : i; paint(); const o = grid.querySelector(`[data-un="${i}"]`); o.focus({ preventScroll: true }); o.closest('.co-unit').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }; });
  };
  paint();
  f.append(h(coCred(units.map((_, i) => uPh(i)).concat(next ? [coLesPh(next.id)[0]] : [])) || '<span></span>'));
  return f;
}

/* ---------- 一课：总览 + 一屏一步 ---------- */
const lesWord = id => { const v = ITEMS[id]; return v ? `<div class="co-w"><div><span class="jp furi" lang="ja">${jrWord(v.w, v.r)}</span><span class="zh small muted">${esc(uiEn() ? v.en || v.m : v.m)}</span>${loanHTML(v.w, v.r)}</div>${speakBtn(v.r)}</div>` : ''; };
const lesJp = ([s, kana, furi]) => { const a = s.indexOf('['), plain = s.replace(/[[\]]/g, ''), b = a < 0 ? -1 : s.indexOf(']') - 1; return furi ? furiHTML(plain, furi, a, b) : esc(plain); };
// 会员版没取到（断网、服务器一时没回应）：说清楚不是会员的问题，给一个重试按钮
function lesMissed(head, what) {
  const p = h(`<section class="panel les-page">${head}<p class="muted">${what}${tje('，可能是网络不稳定。你的会员没有问题，点一下再试。', '', ' — the connection may be unstable. Your membership is fine; tap to try again.')}</p><button class="btn pri" type="button" data-retry>${tje('再试一次', 'もう一度', 'Try again')}</button></section>`);
  p.querySelector('[data-retry]').onclick = () => { lesReset(); render(); };
  return p;
}
// 这一课有哪几步（最后一课没有新词、语法、汉字）
const lesKeys = l => l.lock || !l.dialog ? ['w', 'g', 'k', 'd', 'x', 'q'] : ['w', 'g', 'k', 'd', 'x', 'q'].filter(k => k === 'w' ? l.core.length : k === 'g' ? l.g.length : k === 'k' ? l.k.length : k === 'x' ? l.read || l.mono : 1);
const lesStDone = (l, k, st) => k === 'q' ? lesPassed(l.id) : !!st[k];
const lesCur = l => { const st = ((S.les || {})[l.id] || {}).st || {}, ks = lesKeys(l); return ks.find(k => !lesStDone(l, k, st)) || 'q'; };
const LES_ST = { w: ['词', '新词', '新しい言葉', 'New words'], g: ['文', '语法', '文法', 'Grammar'], k: ['字', '汉字', '漢字', 'Kanji'], d: ['话', '会话', '会話', 'Dialogue'], x: ['听', '听和读', '聞く・読む', 'Listen & read'], q: ['测', '小测', '確認テスト', 'Lesson test'] };
const lesStT = k => tje(LES_ST[k][1], LES_ST[k][2], LES_ST[k][3]);
const lesCover = (ph, back, small, ja, zh) => `<div class="co-cover">${coImg(ph)}${coBack(back, tje('课程地图', 'コース一覧', 'Course map'))}<div class="x"><span>${esc(small)}</span><h2 lang="ja">${esc(ja)}</h2><span>${esc(zh)}</span></div></div>`;

function lesPage(d, l, stepKey) {
  const i = d.lessons.indexOf(l), prev = d.lessons[i - 1], next = d.lessons[i + 1], rec = lesRec(l.id), [ph] = coLesPh(l.id);
  const goal = `<p class="co-goal"><span class="small muted">${tje('学完这一课，你能', 'この課でできるようになること', 'After this lesson you can')}</span><b>${esc(lesL(l.goal_zh, l.goal_en))}</b></p>`;
  const head = lesCover(ph, `#les/${d.lv}`, lesNo(l.n), l.ja, lesL(l.zh, l.en)) + goal;
  if (lesOpen(l) && !l.dialog) return lesMissed(head, tje('这一课的内容没有取到', '', 'We couldn\'t load this lesson'));
  if (!lesOpen(l)) return h(`<section class="co-page les-page">${head}<div class="panel wb-locked"><p><b>${tje(`${d.lv} 第 ${LES_FREE[d.lv] + 1} 课以后是会员内容`, '', `Lessons from ${LES_FREE[d.lv] + 1} on are for members`)}</b></p><a class="btn pri" href="#vip">${tje('了解会员', 'メンバーについて', 'About membership')}</a></div>${coCred([ph])}</section>`);
  if (prev && !lesDone(prev) && !rec.at && !rec.peek) {   // 跳着学：提醒一下（可以直接测试过关）
    const p = h(`<section class="co-page les-page">${head}<div class="panel">
      <p>${tje(`建议先学完第 ${prev.n} 课「`, '', `We suggest finishing lesson ${prev.n} first (`)}<span lang="ja">${esc(prev.ja)}</span>${tje('」。这一课会用到前面学过的词和语法。', '', '). This lesson builds on the words and grammar before it.')}</p>
      <div class="row"><a class="btn pri" href="#les/${prev.id}">${tje(`去第 ${prev.n} 课`, '', `Go to lesson ${prev.n}`)}</a><a class="btn" href="#les/${l.id}/quiz">${tje('已经会了，直接测试', '', 'I know this — test me')}</a><button class="btn ghost" type="button" data-peek>${tje('先看看这一课', '', 'Just look')}</button></div></div>${coCred([ph])}</section>`);
    p.querySelector('[data-peek]').onclick = () => { rec.peek = 1; save(); render(); };
    return p;
  }
  const ks = lesKeys(l);
  if (stepKey && stepKey !== 'q' && ks.includes(stepKey)) return lesStep(d, l, stepKey);
  /* 总览 */
  const cur = lesCur(l), st = rec.st = rec.st || {};
  const gx = l.g.flatMap(id => l.gx[id] || []).sort((a, b) => a[0].length - b[0].length)[0];   // 挑一句最短的语法例句当「你能说」
  const eg = gx || (([, ja, kana, furi, zh, en]) => [ja, kana, furi, zh, en])(l.dialog.lines.slice().sort((a, b) => a[1].length - b[1].length)[0]);
  const due = typeof dueList === 'function' ? dueList(['N5', 'N4']).filter(v => d.lessons.slice(0, i).some(x => x.core.includes(v.id) || x.more.includes(v.id))) : [];
  const g0 = ITEMS[l.g[0]];
  const sub = { w: tje(`${l.core.length} 个词`, `${l.core.length} 語`, `${l.core.length} words`), g: tje(`${l.g.length} 个句型`, `${l.g.length} 文型`, `${l.g.length} pattern${l.g.length > 1 ? 's' : ''}`), k: tje(`${l.k.length} 个字`, `${l.k.length} 字`, `${l.k.length} kanji`), d: tje(`${l.dialog.lines.length} 句对话`, `${l.dialog.lines.length} 文`, `${l.dialog.lines.length} lines`), x: [l.mono && tje('听力', '聴解', 'Listening'), l.read && tje('短文', '読解', 'Reading')].filter(Boolean).join(' · '), q: rec.s ? tje(`最好 ${Math.round(rec.s * 100)}%`, `最高 ${Math.round(rec.s * 100)}%`, `Best ${Math.round(rec.s * 100)}%`) : tje('10 题左右', '10 問ほど', 'About 10') };
  const href = k => `#les/${l.id}/${k === 'q' ? 'quiz' : k}`;
  const p = h(`<section class="co-page les-page">${head}
    <div class="co-can"><div><div class="jp furi" lang="ja">${lesJp(eg)}</div><div class="small muted">${esc(uiEn() ? eg[4] : eg[3])}</div></div>${speakBtn(eg[1])}</div>
    <div class="co-grid co-sts">${ks.map(k => { const dn = lesStDone(l, k, st); return `<a class="co-st ${dn ? 'd' : k === cur ? 'n' : ''}" href="${href(k)}" data-step="${k}"><i lang="zh">${dn ? '✓' : LES_ST[k][0]}</i><span><b>${lesStT(k)}</b><span class="small muted">${esc(sub[k])}</span></span></a>`; }).join('')}</div>
    <a class="btn pri co-go" href="${href(cur)}">${Object.keys(st).length ? tje('继续', '続き', 'Continue') : tje('开始', 'はじめる', 'Start')}${uiEn() ? ': ' : '：'}${lesStT(cur)}</a>
    ${due.length ? `<button class="btn ghost co-go" type="button" data-rev>${tje(`先复习前面的 ${due.length} 个词`, `前の課の ${due.length} 語を復習`, `Review ${due.length} earlier words first`)}</button>` : ''}
    <div class="row between wb-nav">${prev ? `<a class="btn ghost" href="#les/${prev.id}">← ${prev.n}</a>` : '<span></span>'}${next ? `<a class="btn ghost" href="#les/${next.id}">${next.n} <span lang="ja">${esc(next.ja)}</span> →</a>` : ''}</div>
    ${coCred([ph])}</section>`);
  if (!lesFree(l) && typeof memberAudioKeys === 'function') memberAudioKeys('ja', 'ja-lessons', [eg[1]]).catch(() => {});
  if (typeof audioIdx === 'function') audioIdx('reading').catch(() => {});
  const rev = p.querySelector('[data-rev]');
  if (rev) rev.onclick = () => lesCards(due.map(v => v.id), tje('复习', '復習', 'Review'));
  return p;
}
const lesCards = (ids, t) => { stopAllSound(); main.innerHTML = ''; scrollTo(0, 0); const host = h('<div></div>'); main.append(host); startCards(host, ids, t, () => { render(); scrollTo(0, 0); }); };

// 一步 = 一屏；一步里有好几页的（新词每页 5 个、每个句型一页……），下面的按钮先翻页，翻完再进下一步
function lesStep(d, l, k) {
  const ks = lesKeys(l), n = ks.indexOf(k), rec = lesRec(l.id), st = rec.st = rec.st || {}, home = `#les/${l.id}`;
  const p = h(`<section class="co-page les-page co-step">${coBar(coBack(home, tje('回到这一课', '課に戻る', 'Back to the lesson')), ks.length, n, i => lesStDone(l, ks[i], st))}<div class="co-top"><h2>${lesStT(k)}</h2><span data-side></span></div><div data-body></div>${coFoot('')}</section>`);
  const body = p.querySelector('[data-body]'), side = p.querySelector('[data-side]'), foot = p.querySelector('.co-foot > div');
  const mark = () => { st[k] = 1; save(); };
  let pg = null;   // 当前翻页的控制器
  const nx = ks[n + 1], pv = ks[n - 1], hrefOf = x => `${home}/${x === 'q' ? 'quiz' : x}`;
  const paintFoot = () => {
    const more = pg && pg.cur() < pg.n - 1, less = pg && pg.cur() > 0;
    foot.innerHTML = `<button class="btn ghost" type="button" data-pv>${tje('上一步', '前へ', 'Back')}</button><button class="btn pri" type="button" data-nx>${more ? esc((pg.names || [])[pg.cur() + 1] || tje('继续', '次へ', 'Continue')) : `${tje('下一步：', '次へ：', 'Next: ')}${lesStT(nx)}`}</button>`;
    foot.querySelector('[data-pv]').onclick = () => { if (less) { pg.go(pg.cur() - 1); stopAllSound(); scrollTo(0, 0); } else go(pv ? hrefOf(pv) : home); };
    foot.querySelector('[data-nx]').onclick = () => { if (more) { pg.go(pg.cur() + 1); stopAllSound(); scrollTo(0, 0); } else { mark(); go(hrefOf(nx)); } };
  };
  const use = x => { pg = x; if (pg) pg.on = paintFoot; paintFoot(); };
  LES_BODY[k]({ l, p, body, side, mark, use });
  if (!pg) paintFoot();
  // 录音：课程目录、阅读目录（语法例句、短文）先下载；会员的课取临时播放地址。每个角色用自己的声音，没有的用默认声音
  const swap = () => p.querySelectorAll('[data-v]').forEach(r => { if (AUDIO_IDX[r.dataset.v]) r.querySelector('[data-say]').dataset.say = r.dataset.v; });
  if (typeof audioIdx === 'function') { audioIdx('lessons').then(swap).catch(() => {}); audioIdx('reading').catch(() => {}); }
  if (!lesFree(l) && typeof memberAudioKeys === 'function') memberAudioKeys('ja', 'ja-lessons', [...p.querySelectorAll('[data-v]')].map(r => r.dataset.v).concat([...p.querySelectorAll('[data-say]')].map(b => b.dataset.say))).then(swap).catch(() => {});
  return p;
}
// 点一句看翻译（按钮、会话气泡里的除外）
const lesTap = box => box.addEventListener('click', e => { const s = e.target.closest('[data-tap]'); if (s && !e.target.closest('button,a,details,.wd')) s.classList.toggle('show'); });
const lesSent = ([ja, kana, furi, zh, en], v) => `<div class="co-e" data-tap ${v ? `data-v="v${v}:${esc(kana)}"` : ''}><div><div class="jp furi" lang="ja">${lesJp([ja, kana, furi])}</div><div class="small muted les-tr">${esc(uiEn() ? en : zh)}</div></div>${speakBtn(kana)}</div>`;
// 理解题用日语问（带注音），答完才给翻译；手机里存的旧会员数据还没有日语，就照旧用中文 / 英文
const lesJa = x => lesJp([x.ja, x.kana, x.furi]);
const lesQTr = q => `<p class="small muted les-qtr">${esc(lesL(q.q.zh, q.q.en))}<br>→ ${esc(lesL(q.opts[q.a].zh, q.opts[q.a].en))}</p>`;
const lesQs = qs => (qs || []).map(q => q.q.ja ? { q: q.q.ja, opts: q.opts.map(o => o.ja), a: q.a, lang: 'ja', qh: lesJa(q.q), oh: q.opts.map(lesJa), tr: lesQTr(q) } : { q: lesL(q.q.zh, q.q.en), opts: q.opts.map(o => lesL(o.zh, o.en)), a: q.a });
// 小测里的理解题：eb = 题目上面那行小字
const lesQItem = (q, eb) => { const x = lesQs([q])[0]; return { id: null, kind: 'listen', options: x.opts, optHTML: x.oh, optLang: x.lang, answer: q.a, prompt: `<div class="eyebrow">${eb}</div><div${x.lang ? ' lang="ja"' : ''}>${x.qh || esc(x.q)}</div>`, explain: x.tr || '' }; };
const lesTrBtn = () => `<button class="co-link" type="button" data-tr>${tje('全部翻译', '全訳', 'Translate all')}</button>`;
const lesTrBind = (b, box) => { b.onclick = () => { const on = box.classList.toggle('tr-on'); b.textContent = on ? tje('隐藏翻译', '訳を隠す', 'Hide translation') : tje('全部翻译', '全訳', 'Translate all'); }; };
// 播放条：一句接一句放，再点一下停
const lesPlayHTML = right => `<div class="co-play"><button type="button" class="pb" data-pb aria-label="${tje('播放全部', 'すべて再生', 'Play all')}"></button><span class="trk"><i></i></span>${right || ''}</div>`;
function lesPlayer(p, box, rows, show = r => r.scrollIntoView({ block: 'nearest', behavior: 'smooth' })) {
  const b = box.querySelector('[data-pb]'), bar = box.querySelector('.trk i'); let run = 0, on = false;
  const end = () => { on = false; b.classList.remove('on'); b.setAttribute('aria-label', tje('播放全部', 'すべて再生', 'Play all')); rows.forEach(r => r.classList.remove('on')); };
  const stop = () => { if (on) { run++; end(); bar.style.width = 0; } };
  b.onclick = () => {
    if (on) { stop(); stopAllSound(); return; }
    stopAllSound(); const my = ++run; let k = 0; on = true; b.classList.add('on'); b.setAttribute('aria-label', tje('停止', '停止', 'Stop'));
    if (typeof audioPrime === 'function') audioPrime();
    const one = () => {
      if (my !== run) return;
      rows.forEach(r => r.classList.remove('on'));
      if (!p.isConnected) return end();
      bar.style.width = `${k / rows.length * 100}%`;
      if (k >= rows.length) return end();
      const r = rows[k++]; r.classList.add('on'); show(r);
      speak(r.querySelector('[data-say]').dataset.say, { onend: () => setTimeout(one, 350) });
    };
    one();
  };
  return stop;
}
// 几页内容（div）一次显示一页；tabs = 用标签切换，否则用小圆点
function lesPages(host, pages, { tabs, names, onGo } = {}) {
  let cur = 0; const c = { n: pages.length, cur: () => cur, names, on: null };
  const nav = pages.length < 2 ? null : tabs ? h(`<div class="co-tabs" role="tablist">${tabs.map((t, i) => `<button type="button" role="tab" data-i="${i}">${t}</button>`).join('')}</div>`) : null;
  const dots = !tabs && pages.length > 1 ? h('<div></div>') : null;
  let pager = null;
  c.go = i => {
    cur = Math.max(0, Math.min(pages.length - 1, i));
    pages.forEach((x, k) => { x.hidden = k !== cur; });
    if (nav) nav.querySelectorAll('button').forEach((b, k) => { b.classList.toggle('on', k === cur); b.setAttribute('aria-selected', k === cur); });
    if (pager) pager.mark(cur);
    if (onGo) onGo(cur);
    if (c.on) c.on();
  };
  c.reveal = el => { const k = pages.findIndex(x => x.contains(el)); if (k >= 0 && k !== cur) c.go(k); };
  if (nav) { host.append(nav); nav.querySelectorAll('button').forEach((b, k) => { b.onclick = () => { stopAllSound(); c.go(k); }; }); }
  host.append(...pages);
  if (dots) { host.append(dots); pager = coDots(dots, pages.length, i => { stopAllSound(); c.go(i); }); }
  c.go(0);
  return c;
}
const lesChunk = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

const LES_BODY = {
  w({ l, p, body, side, mark, use }) {
    const mk = ids => { const box = h('<div></div>'); const c = lesPages(box, lesChunk(ids.filter(id => ITEMS[id]), 5).map(x => h(`<div class="co-card">${x.map(lesWord).join('')}</div>`))); return [box, c]; };
    const [core, cc] = mk(l.core), [more, cm] = l.more.length ? mk(l.more) : [null, null];
    side.innerHTML = `<button class="co-link" type="button" data-hz>${uiEn() ? 'Hide meanings' : tje('遮住中文', '訳を隠す', '')}</button>`;
    side.firstElementChild.onclick = e => { const on = body.classList.toggle('hide-zh'); e.target.textContent = uiEn() ? (on ? 'Show meanings' : 'Hide meanings') : on ? tje('显示中文', '訳を表示', '') : tje('遮住中文', '訳を隠す', ''); };
    body.append(core); if (more) { more.hidden = true; body.append(more); }
    body.addEventListener('click', e => { const w = e.target.closest('.co-w'); if (w && body.classList.contains('hide-zh') && !e.target.closest('button')) w.classList.toggle('show'); });
    const row = h(`<div class="co-2"><button class="btn" type="button" data-cards>${tje(`单词卡 ${l.core.length} 张`, `カード ${l.core.length} 枚`, `Flashcards (${l.core.length})`)}</button>${more ? '<button class="btn" type="button" data-more></button>' : ''}</div>`);
    body.append(row);
    row.querySelector('[data-cards]').onclick = () => { mark(); lesCards(l.core.filter(id => ITEMS[id] && ITEMS[id].q), `${l.n}. ${l.ja}`); };
    const mb = row.querySelector('[data-more]'), lab = () => { mb.textContent = more.hidden ? tje(`补充词 ${l.more.length} 个`, `補足 ${l.more.length} 語`, `${l.more.length} extra words`) : tje('回到新词', '新しい言葉へ', 'Back to new words'); };
    if (mb) { lab(); mb.onclick = () => { more.hidden = !more.hidden; core.hidden = !more.hidden; lab(); p.querySelector('h2').textContent = more.hidden ? lesStT('w') : tje('补充词', '補足の言葉', 'Extra words'); use(more.hidden ? cc : cm); scrollTo(0, 0); }; }
    use(cc);
  },
  g({ l, body, use }) {
    const gs = l.g.map(id => ITEMS[id]).filter(Boolean);
    use(lesPages(body, gs.map(g => h(`<div class="co-card"><div class="co-gt"><b lang="ja">${esc(g.p)}</b><span class="muted">${esc(g.m)}</span>${g.how ? `<span class="fx">${jrNote(g.how)}</span>` : ''}</div>${(l.gx[g.id] || []).map(r => `<div class="co-e show"><div><div class="jp furi" lang="ja">${lesJp(r)}</div><div class="small muted les-tr">${esc(uiEn() ? r[4] : r[3])}</div></div>${speakBtn(r[1])}</div>`).join('')}</div>`)),
      { tabs: gs.map(g => `<span lang="ja">${esc(g.p)}</span>`), names: gs.map(g => tje('下一个：', '次：', 'Next: ') + g.p) }));
  },
  k({ l, body, side, use }) {
    side.innerHTML = `<span class="small muted">${tje('点一个字，看笔顺', '字をタップすると筆順', 'Tap for stroke order')}</span>`;
    use(lesPages(body, lesChunk(l.k, 9).map(x => h(`<div class="co-kj">${x.map(c => `<button type="button" data-kj="${esc(c)}" lang="ja">${esc(c)}</button>`).join('')}</div>`))));
    body.addEventListener('click', e => { const b = e.target.closest('[data-kj]'); if (b) { b.classList.add('seen'); kanjiSheet(b.dataset.kj); } });
  },
  d({ l, p, body, side }) {
    const vs = l.dialog.voices || {}, who = [...new Set(l.dialog.lines.map(x => x[0]))], ph = coLesPh(l.id)[1];
    const rows = l.dialog.lines.map(([sp, ja, kana, furi, zh, en]) => h(`<div class="les-line ${who.indexOf(sp) % 2 ? 'r' : ''}" data-v="v${vs[sp] || 8}:${esc(kana)}"><span class="les-sp" lang="ja">${esc(sp)}</span><div class="les-bubble" data-tap><div class="jp furi" lang="ja">${lesJp([ja, kana, furi])}</div><div class="small muted les-tr">${esc(uiEn() ? en : zh)}</div></div>${speakBtn(kana)}</div>`));
    // 会话、短文、理解题放在同一个长页里，一直往下看（不翻页）
    const talk = h('<div class="les-dialog"></div>'), parts = [talk]; talk.append(...rows);
    if (l.text) parts.push(h(`<div class="co-card"><div class="co-gt"><b class="s" lang="ja">${esc(l.text.title.ja)}</b><span class="small muted">${esc(lesL(l.text.title.zh, l.text.title.en))} · ${tje('点一句看翻译', '文をタップすると訳', 'Tap a sentence to translate')}</span></div>${l.text.p.map(x => lesSent(x)).join('')}</div>`));
    const qs = lesQs(l.qa); if (qs.length) { const q = h(`<div><p class="co-lead"><b>${tje('听懂了吗？', 'わかりましたか', 'Did you follow?')}</b></p><div class="co-card"></div></div>`); coQa(q.querySelector('.co-card'), qs); parts.push(q); }
    side.innerHTML = coSel(tje('练习方式', '練習モード', 'Practice mode'), [['', tje('看对话', '会話を見る', 'Read along')], ...who.map(w => [`role:${w}`, tje(`我来演 ${w}`, `${w}の役`, `Play ${w}`)]), ['shadow', tje('跟读', 'シャドーイング', 'Shadowing')], ['dict', tje('听写关键词', '聞き取り', 'Catch the word')]], '');
    const top = h(`<div class="co-ltop">${ph || l.dialog.scene_zh ? `<div class="co-sc">${coImg(ph)}<span class="small muted">${esc(lesL(l.dialog.scene_zh, l.dialog.scene_en))}</span></div>` : ''}${lesPlayHTML(lesTrBtn())}</div>`), out = h('<div class="co-out" data-prac-out hidden></div>'), wrap = h('<div class="co-long"></div>');
    wrap.append(...parts); top.querySelector('.co-play').style.setProperty('--ct', coTopH() + 'px'); body.append(top, out, wrap); lesTap(wrap); lesTrBind(top.querySelector('[data-tr]'), wrap);
    const show = r => r.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const stop = lesPlayer(p, top, rows, show), prac = lesPractice(p, l, rows, out, show);
    side.querySelector('select').onchange = e => {
      const v = e.target.value; stop(); prac.stop(); stopAllSound(); out.hidden = !v; out.innerHTML = '';
      top.querySelector('.co-play').hidden = !!v; wrap.hidden = v === 'dict';
      if (v.startsWith('role:')) prac.role(v.slice(5)); else if (v === 'shadow') prac.shadow(); else if (v === 'dict') prac.dict();
      scrollTo(0, 0);
    };
  },
  x({ l, p, body, use }) {
    const pages = [], tabs = [], names = []; const ph = coLesPh(l.id)[1], stops = [];
    if (l.mono) {
      const m = h(`<div><div class="co-card">${coImg(ph, 'wide')}<div class="co-pad"><b>${tje('先别看文字，听完再答题', 'まず文字を見ずに聞こう', 'Listen first, no text')}</b><p class="small muted">${esc(lesL(l.mono.scene_zh, l.mono.scene_en))}</p>${lesPlayHTML(`<button class="co-link" type="button" data-mshow>${tje('看原文', '本文', 'Show text')}</button>`)}</div><div data-mt hidden>${l.mono.p.map(x => lesSent(x, l.mono.voice)).join('')}</div></div><div class="co-card" data-mq></div></div>`);
      const t = m.querySelector('[data-mt]'), rows = [...t.children]; lesTap(t);
      stops.push(lesPlayer(p, m, rows, r => { if (!t.hidden) r.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }));
      m.querySelector('[data-mshow]').onclick = e => { t.hidden = !t.hidden; e.target.textContent = t.hidden ? tje('看原文', '本文', 'Show text') : tje('收起原文', '本文を隠す', 'Hide text'); };
      coQa(m.querySelector('[data-mq]'), lesQs(l.mono.qa)); pages.push(m); tabs.push(tje('听力', '聴解', 'Listening')); names.push('');
    }
    if (l.read) {
      const r = h(`<div><div class="co-card"><div class="co-gt"><b class="s" lang="ja">${esc(l.read.title.ja)}</b><span class="small muted">${esc(lesL(l.read.title.zh, l.read.title.en))} · ${tje('点一句看翻译', '文をタップすると訳', 'Tap a sentence to translate')}</span>${lesPlayHTML(lesTrBtn())}</div><div data-rt>${l.read.p.map(x => lesSent(x)).join('')}</div></div></div>`), t = r.querySelector('[data-rt]');
      lesTap(t); lesTrBind(r.querySelector('[data-tr]'), t); stops.push(lesPlayer(p, r, [...t.children]));
      pages.push(r); tabs.push(tje('阅读', '読解', 'Reading')); names.push(tje('去读短文', '短文を読む', 'Read the text'));
      const q = h('<div><div class="co-card"></div></div>'); coQa(q.firstElementChild, lesQs(l.read.qa));
      pages.push(q); tabs.push(tje('阅读题', '読解問題', 'Questions')); names.push(tje('回答问题', '問題に答える', 'Answer questions'));
    }
    use(lesPages(body, pages, { tabs, names, onGo: () => stops.forEach(s => s()) }));
  },
};

/* ---------- 开口练习：角色扮演、跟读、听写关键词（用会话现成的录音） ---------- */
function lesPractice(p, l, rows, out, show) {
  const say = r => r.querySelector('[data-say]').dataset.say;
  let run = 0;   // 换模式或离开页面就停
  const stop = () => { run++; rows.forEach(r => { r.classList.remove('on', 'mine', 'hid'); r.querySelectorAll('.les-go').forEach(x => x.remove()); }); };
  const play = (key, rate) => new Promise(res => { const t0 = Date.now(); speak(key, { rate, onend: () => res(Date.now() - t0) }); });
  const wait = ms => new Promise(res => setTimeout(res, ms));
  const btn = (t, cls = 'btn pri') => h(`<button type="button" class="${cls}">${t}</button>`);
  const tap = b => new Promise(res => { b.onclick = () => res(); });
  const intro = (t, f, extra) => { stop(); out.innerHTML = `<p class="small">${t}</p>`; if (extra) out.append(extra); const b = btn(tje('开始', 'はじめる', 'Start')); out.append(b); b.onclick = () => { if (typeof audioPrime === 'function') audioPrime(); b.remove(); f(); }; };
  // 角色扮演：轮到你的那句先只显示意思，你说完点一下再放原声
  const role = me => {
    intro(tje('轮到你的时候，看着意思用日语说出来，说完点「听原声」对一对。', '自分の番になったら、意味を見て日本語で言ってみよう。', 'When it\'s your turn, say the line in Japanese from the meaning, then tap “Hear it” to compare.'), async () => {
      const my = run;
      for (const r of rows) {
        if (my !== run || !p.isConnected) return;
        r.classList.add('on'); show(r);
        if (r.classList.contains('mine')) {
          const b = btn(tje('说完了，听原声', '言えた！お手本を聞く', 'Done — hear it'));
          b.classList.add('les-go'); r.querySelector('.les-bubble').append(b); await tap(b); b.remove(); if (my !== run) return;
          r.classList.remove('hid');
        }
        await play(say(r)); await wait(350);
        r.classList.remove('on');
      }
      if (my === run) { rows.forEach(r => r.classList.remove('mine', 'hid')); out.innerHTML = `<p class="small">✓ ${tje('演完了！换个角色再来一遍更好。', 'おつかれさま！', 'Done! Try the other role too.')}</p>`; scrollTo({ top: 0, behavior: 'smooth' }); }
    });
    rows.forEach(r => { if (r.querySelector('.les-sp').textContent === me) r.classList.add('mine', 'hid'); });
  };
  // 跟读：慢速放一句，留出和这句一样长的时间跟着说，再放下一句
  const shadow = () => {
    const sp = h(`<div class="chips">${[[0.6, tje('慢', 'ゆっくり', 'Slow')], [0.8, tje('稍慢', 'ややゆっくり', 'Medium')], [1, tje('正常', 'ふつう', 'Normal')]].map(([v, t]) => `<button type="button" class="chip${v === (S.lesRate || 0.6) ? ' on' : ''}" data-r="${v}">${t}</button>`).join('')}</div>`);
    sp.querySelectorAll('[data-r]').forEach(c => { c.onclick = () => { S.lesRate = +c.dataset.r; save(); sp.querySelectorAll('[data-r]').forEach(x => x.classList.toggle('on', x === c)); }; });
    intro(tje('每句放完以后有一段空白，跟着说一遍。', '1 文ごとに間があるので、続けて言ってみよう。', 'After each line there is a pause: say it yourself.'), async () => {
      const my = run, halt = btn(tje('停止', '停止', 'Stop'), 'btn ghost'); out.append(halt); halt.onclick = () => { stop(); stopAllSound(); shadow(); };
      for (const r of rows) {
        if (my !== run || !p.isConnected) return;
        r.classList.add('on'); show(r);
        const ms = await play(say(r), S.lesRate || 0.6);
        if (my !== run) return;
        await wait(Math.min(9000, Math.max(1200, ms * 1.1)));
        r.classList.remove('on');
      }
      if (my === run) { out.innerHTML = `<p class="small">✓ ${tje('跟读完了。多来几遍，慢慢换成正常速度。', 'おつかれさま！', 'Done. Repeat a few times and work up to normal speed.')}</p>`; scrollTo({ top: 0, behavior: 'smooth' }); }
    }, sp);
  };
  // 听写关键词：放一句，句子里本课的一个新词挖空，从四个里选
  const dict = () => {
    stop();
    const words = l.core.concat(l.more).map(id => ITEMS[id]).filter(v => v && v.w && !/[～〜~]/.test(v.w));
    const items = [];
    l.dialog.lines.forEach(([, ja], k) => {
      const plain = ja.replace(/[[\]]/g, '');
      const w = words.filter(v => plain.includes(v.w)).sort((a, b) => b.w.length - a.w.length)[0];
      if (w) items.push({ k, plain, w });
    });
    if (!items.length) { out.innerHTML = `<p class="small muted">${tje('这段会话没有适合听写的词。', '', 'No suitable words in this dialogue.')}</p>`; return; }
    let i = 0, ok = 0;
    const one = () => {
      if (i >= items.length) { out.innerHTML = `<p class="small">✓ ${tje(`听写完了：${ok} / ${items.length}`, '', `Done: ${ok} / ${items.length}`)}</p>`; return; }
      const it = items[i], r = rows[it.k];
      const others = shuffle(words.filter(v => v.w !== it.w.w)).slice(0, 3);
      const opts = shuffle([it.w, ...others]);
      const blank = esc(it.plain).replace(esc(it.w.w), '<span class="les-blank">＿＿</span>');
      const box = h(`<div class="wb-q"><div class="small muted">${i + 1} / ${items.length}</div><div class="jp" lang="ja">${blank}</div><div class="row"><button type="button" class="btn ghost" data-again>🔊 ${tje('再听一遍', 'もう一度', 'Again')}</button></div><div class="wb-opts">${opts.map((v, j) => `<button type="button" class="chip-btn" data-o="${j}" lang="ja">${esc(v.w)}</button>`).join('')}</div></div>`);
      out.innerHTML = ''; out.append(box);
      const hear = () => speak(say(r));
      box.querySelector('[data-again]').onclick = hear; hear();
      box.querySelectorAll('[data-o]').forEach(b => { b.onclick = () => {
        if (box.classList.contains('ans')) return; box.classList.add('ans');
        const right = opts[+b.dataset.o] === it.w; if (right) ok++;
        box.querySelectorAll('[data-o]').forEach(x => { x.disabled = true; if (opts[+x.dataset.o] === it.w) x.classList.add('right'); });
        if (!right) b.classList.add('wrong');
        const nx = btn(i + 1 < items.length ? tje('下一句', '次へ', 'Next') : tje('完成', '完了', 'Finish')); box.append(nx); nx.onclick = () => { i++; one(); };
      }; });
    };
    intro(tje('听一句，选出空格里的词。', '聞いて、空欄の言葉を選ぼう。', 'Listen and pick the missing word.'), one);
  };
  return { stop, role, shadow, dict };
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
  for (const q of [...(l.qa || []), ...((l.read || {}).qa || []), ...((l.mono || {}).qa || [])]) {   // 会话、短文、独白的理解题
    qs.push(lesQItem(q, tje('会话', '会話', 'Dialogue')));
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
    if (pass) lesNextSteps(host, l);
  } }), 0);
  return host;
}

// 过关以后的「接下来」：把这一课的词放进复习、用同级的读物和情景会话巩固（把其他板块挂到主线上）
function lesNextSteps(host, l) {
  const ids = l.core.filter(id => ITEMS[id] && ITEMS[id].q), lv = String(l.id).split('-')[0];
  const box = h(`<section class="panel les-next"><h3>${tje('接下来可以做', '', 'What to do next')}</h3><div class="sh-list">
    <a class="sh-row" href="#" data-srs><span class="sh-ic" lang="ja">復</span><span class="sh-row-t"><b>${tje(`把这一课的 ${ids.length} 个词放进复习`, '', `Add this lesson's ${ids.length} words to review`)}</b><span class="small muted">${tje('明天开始按间隔复习，忘不了', '', 'Spaced review from tomorrow, so they stick')}</span></span><span class="sh-go">›</span></a>
    <a class="sh-row" href="#read"><span class="sh-ic" lang="ja">読</span><span class="sh-row-t"><b>${tje(`读一篇 ${lv} 的文章`, '', `Read a ${lv} article`)}</b><span class="small muted">${tje('在真实的文章里再见到学过的词和语法', '', 'Meet the words and grammar again in real text')}</span></span><span class="sh-go">›</span></a>
    <a class="sh-row" href="#course"><span class="sh-ic" lang="ja">课</span><span class="sh-row-t"><b>${tje('用情景会话练一练', '', 'Practise in a real-life scene')}</b><span class="small muted">${tje('生活、职场、旅行……真实场景的会话', '', 'Daily life, work, travel… real conversations')}</span></span><span class="sh-go">›</span></a>
  </div></section>`);
  box.querySelector('[data-srs]').onclick = e => {
    e.preventDefault(); S.srs = S.srs || {};
    const day = Date.now() + 864e5; let n = 0;
    ids.forEach(id => { if (!S.srs[id]) { S.srs[id] = { i: 0, e: 2.5, r: 0, due: day }; n++; } });
    save(); const b = e.currentTarget; b.querySelector('b').textContent = tje(`已加入 ${n} 个（其余的已经在复习里）`, '', `Added ${n} (the rest were already in review)`); b.removeAttribute('data-srs'); b.onclick = ev => ev.preventDefault();
  };
  host.append(box);
}

/* ---------- 复习单元：每 5 课一个，把这 5 课的词、语法、会话混在一起练（不另写内容，用课里现成的） ---------- */
const LES_RV = 5;
const lesRvLessons = (d, k) => d.lessons.slice((k - 1) * LES_RV, k * LES_RV);
function lesReview(d, k, part) {
  const quiz = part === 'quiz', ph = ((CO_PH && CO_PH.u[d.lv]) || [])[k - 1], nm = (LES_UNITS[d.lv] || [])[k - 1] || ['', ''];
  const ls = lesRvLessons(d, k), rid = `${d.lv}-R${k}`;
  if (!ls.length) { location.replace(`#les/${d.lv}`); return h('<div></div>'); }
  const t = tje(`复习 ${k}：第 ${ls[0].n}–${ls[ls.length - 1].n} 课`, `復習 ${k}：第 ${ls[0].n}–${ls[ls.length - 1].n} 課`, `Review ${k}: lessons ${ls[0].n}–${ls[ls.length - 1].n}`);
  const cover = lesCover(ph, `#les/${d.lv}`, t, tje('单元复习', 'ユニット復習', 'Unit review'), lesL(nm[0], nm[1])).replace('<h2 lang="ja">', '<h2>');
  const miss = () => lesMissed(cover, tje('这几课的内容没有取到', '', 'We couldn\'t load these lessons'));
  if (ls.every(lesOpen) && ls.some(l => !l.dialog)) return miss();
  if (!ls.every(lesOpen)) return h(`<section class="co-page les-page">${cover}<div class="panel wb-locked"><p><b>${tje('这几课里有会员内容，复习单元需要先解锁', '', 'Some of these lessons are for members, so this review is locked')}</b></p><a class="btn pri" href="#vip">${tje('了解会员', 'メンバーについて', 'About membership')}</a></div></section>`);
  const rec = lesRec(rid);
  const core = [...new Set(ls.flatMap(l => l.core))].filter(id => ITEMS[id] && ITEMS[id].q);
  const gs = ls.flatMap(l => l.g.map(id => [l, ITEMS[id]])).filter(x => x[1]);
  if (quiz) {
    const qs = [];
    for (const v of shuffle(core.map(id => ITEMS[id])).slice(0, 8)) qs.push(qVocab(v, sample(['reading', 'meaning', 'word'], 1)[0]));
    for (const [l, g] of shuffle(gs).slice(0, 6)) { const rows = l.gx[g.id] || [], r = rows.length ? sample(rows, 1)[0] : null; qs.push(qGrammar(g, r ? gramEg([r[0], r[1], uiEn() ? r[4] : r[3], r[2]]) : undefined)); }
    for (const l of shuffle(ls.filter(l => (l.qa || []).length)).slice(0, 3)) { const q = sample(l.qa, 1)[0]; qs.push(lesQItem(q, `${tje('会话', '会話', 'Dialogue')} · ${l.n}. <span lang="ja">${esc(l.ja)}</span>`)); }
    const host = h('<div></div>');
    setTimeout(() => runQuiz(host, shuffle(qs), { title: t, xpEach: 10, act: ['g', 'ja'], onDone: r => {
      if (!r) { location.hash = `#les/${rid}`; return; }
      const score = r.score / r.total, pass = score >= 0.8;
      rec.s = Math.max(rec.s || 0, score); if (pass && !rec.at) rec.at = Date.now();
      save();
      const next = d.lessons[k * LES_RV];
      quizSummary(host, r, { title: t, again: () => { main.innerHTML = ''; viewLes(`${rid}/quiz`); },
        extraHTML: pass ? `<p class="les-pass">🎉 ${tje('复习过关！', '合格！', 'Review passed!')} ${next ? `<a class="btn pri" href="#les/${next.id}">${tje(`下一课：${next.n}. `, '', `Next: ${next.n}. `)}<span lang="ja">${esc(next.ja)}</span></a>` : ''}</p>`
          : `<p class="small muted">${tje('错的题对应的课再看一看，然后再来。', '', 'Look back at the lessons you missed, then try again.')} <a href="#les/${rid}">${tje('回到复习', '', 'Back to the review')}</a></p>` });
    } }), 0);
    return host;
  }
  if (part === 'g') {   // 语法一览：每页 3 个句型
    const p = h(`<section class="co-page les-page co-step"><div class="co-top">${coBack(`#les/${rid}`, tje('返回', '戻る', 'Back'))}<h2>${tje('语法一览', '文法まとめ', 'Grammar at a glance')}</h2></div><div data-body></div></section>`);
    lesPages(p.querySelector('[data-body]'), lesChunk(gs, 3).map(x => h(`<div class="co-card">${x.map(([l, g]) => { const r = (l.gx[g.id] || [])[0]; return `<div class="co-gt"><b class="s" lang="ja">${esc(g.p)}</b><span class="small muted">${esc(g.m)} · <a href="#les/${l.id}">${lesNo(l.n)}</a></span></div>${r ? `<div class="co-e show"><div><div class="jp furi" lang="ja">${lesJp(r)}</div><div class="small muted les-tr">${esc(uiEn() ? r[4] : r[3])}</div></div>${speakBtn(r[1])}</div>` : ''}`; }).join('')}</div>`)));
    if (typeof audioIdx === 'function') audioIdx('reading').catch(() => {});
    if (!ls.every(lesFree) && typeof memberAudioKeys === 'function') memberAudioKeys('ja', 'ja-lessons', [...p.querySelectorAll('[data-say]')].map(b => b.dataset.say)).catch(() => {});
    return p;
  }
  const tile = (ic, a, b, attr) => `<a class="co-st" ${attr}><i lang="zh">${ic}</i><span><b>${a}</b><span class="small muted">${b}</span></span></a>`;
  const p = h(`<section class="co-page les-page">${cover}
    <p class="co-goal"><b>${tje('把这 5 课学过的东西混在一起练一遍', 'この 5 課で学んだことをまとめて練習', 'Mix together everything from these five lessons')}</b></p>
    <div class="co-grid co-sts">
      ${tile('词', tje('单词卡', '単語カード', 'Flashcards'), tje(`${core.length} 张，打乱顺序`, `${core.length} 枚`, `${core.length} cards, shuffled`), 'href="#" data-rvcards')}
      ${tile('文', tje('语法一览', '文法まとめ', 'Grammar'), tje(`${gs.length} 个句型`, `${gs.length} 文型`, `${gs.length} patterns`), `href="#les/${rid}/g"`)}</div>
    <p class="small muted">${tje('综合测试：单词、语法、会话混在一起，约 15 题，答对 80% 过关。', '', 'Mixed test: words, grammar and dialogue, about 15 questions. 80% to pass.')}${rec.s ? ` ${tje('最好成绩', '最高', 'Best')}：${Math.round(rec.s * 100)}%` : ''}</p>
    <a class="btn pri co-go" href="#les/${rid}/quiz">${rec.at ? tje('再测一次', 'もう一度', 'Take it again') : tje('开始综合测试', 'テスト開始', 'Start the test')}</a>${coCred([ph])}</section>`);
  p.querySelector('[data-rvcards]').onclick = e => { e.preventDefault(); e.stopPropagation(); lesCards(shuffle(core), t); };
  return p;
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
