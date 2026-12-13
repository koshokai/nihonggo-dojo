// 英语学习路线（闯关）：每关一组新词 → 3 条命的测验 → 星星，过关解锁下一关。和中文的学习路线（zh.js zhPathPage）一样：
// 每个级别前 15 关免费，之后是英语会员（EN_STAGE_FREE）。路线：#en/path/<级别>
const EN_STAGE_FREE = 15, EN_STAGE_N = 10;
const enStageVip = i => i >= EN_STAGE_FREE && !(typeof isMember === 'function' && isMember('en'));
const enShort = x => enNat(x.zh, x.ja).split(/[；;、，,]/)[0];

function enPathPage(lvArg) {
  const lv = EN_LV.includes(lvArg) ? lvArg : enLevel();
  enSetLevel(lv);
  const p = h('<section class="panel"><div class="skel" role="status"><i></i><i></i><i></i></div></section>');
  main.append(p);
  enFetch(`en-${lv}`).then(rows => {
    if (!p.isConnected) return;
    const list = enItems(lv, rows).filter(x => x.zh && x.ja);
    const st = ((S.enPath = S.enPath || {})[lv] = S.enPath[lv] || {});
    const stages = Math.ceil(list.length / EN_STAGE_N), cur = Array.from({ length: stages }, (_, i) => i).find(i => !st[i]) ?? stages;
    const stars = Object.values(st).reduce((a, b) => a + b, 0);
    p.className = 'panel zh-path';
    p.innerHTML = `<div class="row between"><h2>Learning path</h2><a class="small" href="#en/ri">Back</a></div>
      ${enLvSeg(lv, 'path')}
      <p class="small muted">${enNat(`已过 ${Object.keys(st).length} 关 · ★ ${stars}　每关一组新词，3 条命，答错扣一条。`, `クリア ${Object.keys(st).length} · ★ ${stars}　1 ステージごとに新しい単語、ライフ 3 つ。`)}</p>
      <div class="zh-nodes">${Array.from({ length: stages }, (_, i) => {
        const done = st[i], open = i <= cur, words = list.slice(i * EN_STAGE_N, i * EN_STAGE_N + EN_STAGE_N);
        return `<button type="button" class="zh-node has-vip ${done ? 'done' : ''} ${i === cur ? 'cur' : ''}" data-st="${i}" ${open || enStageVip(i) ? '' : 'disabled'} style="--x:${[0, 34, 54, 34, 0, -34, -54, -34][i % 8]}px">${i >= EN_STAGE_FREE ? vipTag() : ''}
          <span class="zh-node-n">${done ? '★'.repeat(done) || '✓' : enStageVip(i) && open ? '🔒' : i + 1}</span>${i === cur ? `<span class="zh-node-here">${neko('happy', 'mini wave')}</span>` : ''}
          <span class="zh-node-w" lang="en">${esc(words.slice(0, 3).map(x => x.w).join(' · '))}</span></button>`;
      }).join('')}</div>`;
    p.prepend(enLangBar());
    p.querySelectorAll('[data-st]').forEach(b => { b.onclick = () => {
      const i = +b.dataset.st;
      if (typeof guestStage === 'function' && guestStage('en', i + 1)) return;   // 游客：前 3 关
      if (enStageVip(i)) return askSheet(enNat(`第 ${EN_STAGE_FREE + 1} 关以后是英语会员内容。前面的单词随时可以在单词卡里复习。`, `ステージ ${EN_STAGE_FREE + 1} 以降は英語メンバー向けです。ここまでの単語は復習カードでいつでも練習できます。`),
        [[false, enNat('以后再说', 'あとで')], [true, enNat('了解会员', 'メンバーについて'), 'pri']]).then(v => { if (v) location.hash = '#vip'; });
      enStage(lv, i, list);
    }; });
    const c = p.querySelector('.zh-node.cur'); if (c) setTimeout(() => c.scrollIntoView({ block: 'center', behavior: 'smooth' }), 100);
    p.before(enMiniPanel(lv, list));   // 路线很长（上百关），小游戏放在上面才看得到
  }).catch(() => { if (p.isConnected) p.innerHTML = `<h2>Learning path</h2>${enLoadFail()}`; });
}

function enStage(lv, i, list) {
  const words = list.slice(i * EN_STAGE_N, i * EN_STAGE_N + EN_STAGE_N);
  const qs = shuffle(words).map(x => {
    const others = sample(list.filter(y => y.w !== x.w && enShort(y) !== enShort(x)), 3);
    return Math.random() < .55
      ? makeQ(x, 'meaning', others.map(enShort), enShort(x), { prompt: `<div class="eyebrow">What does this word mean?</div><div class="q-big" lang="en">${esc(x.w)}</div><div class="small muted">${esc(x.ipa || '')}</div>`, say: x.w, sayLang: 'en-US', explain: `<b lang="en">${esc(x.w)}</b> ${esc(enNat(x.zh, x.ja))}` })
      : makeQ(x, 'word', others.map(y => y.w), x.w, { prompt: `<div class="eyebrow">${enNat('用英语怎么说？', '英語で言うと？')}</div><div class="q-big">${esc(enShort(x))}</div>`, optLang: 'en', say: x.w, sayLang: 'en-US', explain: `<b lang="en">${esc(x.w)}</b> ${esc(enNat(x.zh, x.ja))}` });
  });
  main.innerHTML = ''; const host = h('<div></div>'); main.append(host);
  runQuiz(host, qs, { title: `${lv} Stage ${i + 1}`, hearts: 3, noRecord: true, xpEach: 5, act: ['s', 'en'], onDone: r => {
    if (!r) return go(`en/path/${lv}`);
    r.res.forEach(x => { if (!x.ok && x.q.id) S.srs[x.q.id] = Object.assign({ i: 0, e: 2.5, r: 0 }, S.srs[x.q.id], { due: Date.now() }); });
    const stars = r.failed ? 0 : Math.max(1, r.hearts);
    const st = ((S.enPath = S.enPath || {})[lv] = S.enPath[lv] || {});
    if (stars) { st[i] = Math.max(st[i] || 0, stars); celebrate(); }
    save();
    const more = i + 1 < Math.ceil(list.length / EN_STAGE_N) && !enStageVip(i + 1);
    host.innerHTML = `<section class="panel"><div class="welcome-hi">${neko(stars ? (stars === 3 ? 'cheer' : 'happy') : 'sad', 'big')}<div class="bubble"><b>${stars ? `Stage clear! ${'★'.repeat(stars)}` : 'Out of lives'}</b><span>${stars ? enNat('答错的单词已经加入复习卡。', '間違えた単語は復習カードに入りました。') : enNat('再挑战一次吧，答错的单词已经加入复习卡。', 'もう一度挑戦しましょう。間違えた単語は復習カードに入っています。')}</span></div></div>
      <div class="row"><button class="btn pri" type="button" data-next>${stars ? (more ? 'Next stage' : 'Back to the path') : 'Try again'}</button><a class="btn" href="#en/path/${lv}">${'Back to the path'}</a></div></section>`;
    host.querySelector('[data-next]').onclick = () => stars ? (more ? enStage(lv, i + 1, list) : go(`en/path/${lv}`)) : enStage(lv, i, list);
  } });
}

/* 小游戏（和日语闯关页一样）：60 秒冲刺、配对消除。用整个级别的单词（单词表本身是公开的），成绩记在 S.games.enSprint / enMatch[级别] */
function enMiniPanel(lv, list) {
  S.games = S.games || {};
  const best = k => (S.games[k] || {})[lv];
  const m = h(`<section class="panel">
    <h2>Mini games · ${lv}</h2>
    <div class="grid2">
      <button type="button" class="mini-card" data-g="sprint"><span class="mini-ic">⚡</span><b>60-second sprint</b><span class="small muted">${enNat('一分钟内答对越多越好，答错扣 3 秒', '1 分間でできるだけ多く正解。間違えると 3 秒減ります')}</span><span class="small">${enNat('最好成绩', 'ベスト')}: ${best('enSprint') != null ? best('enSprint') : '—'}</span></button>
      <button type="button" class="mini-card" data-g="match"><span class="mini-ic">⇄</span><b>Match pairs</b><span class="small muted">${enNat('把单词和意思连起来，3 轮共 18 对', '単語と意味をつなげる。3 ラウンド 18 組')}</span><span class="small">${enNat('最快用时', 'ベストタイム')}: ${best('enMatch') != null ? fmtSec(best('enMatch')) : '—'}</span></button>
    </div>
  </section>`);
  m.querySelector('[data-g="sprint"]').onclick = () => enSprint(lv, list);
  m.querySelector('[data-g="match"]').onclick = () => enMatch(lv, list);
  return m;
}

function enSprint(lv, list) {
  let score = 0, combo = 0, end = Date.now() + 60000, q = null, over = false;
  main.innerHTML = '';
  const box = h(`<section class="panel quiz">
    <div class="row between"><h2>60-second sprint · ${lv}</h2><button class="btn ghost" type="button" data-exit>Quit</button></div>
    <div class="progress-top"><b class="timer" data-time>60</b><div class="bar"><i data-bar style="width:100%"></i></div><span>Score <b data-score>0</b></span></div>
    <div data-stage></div>
  </section>`);
  main.append(box);
  const stage = box.querySelector('[data-stage]');
  const nextQ = () => {
    const x = sample(list, 1)[0], others = sample(list.filter(y => y.w !== x.w && enShort(y) !== enShort(x)), 3);
    const toWord = Math.random() < .5;
    const right = toWord ? x.w : enShort(x), options = shuffle([right, ...others.map(y => toWord ? y.w : enShort(y))]);
    q = { x, options, answer: options.indexOf(right), toWord };
    stage.innerHTML = `<div class="q-prompt">${toWord ? `<div class="eyebrow">${enNat('用英语怎么说？', '英語で言うと？')}</div><div class="q-big" lang="${enJa() ? 'ja' : 'zh-CN'}">${esc(enShort(x))}</div>` : `<div class="eyebrow">What does this word mean?</div><div class="q-big" lang="en">${esc(x.w)}</div>`}</div>
      <div class="opts">${options.map((o, j) => `<button class="opt" type="button" data-o="${j}"><span class="k">${j + 1}</span><span lang="${toWord ? 'en' : enJa() ? 'ja' : 'zh-CN'}">${esc(o)}</span></button>`).join('')}</div>`;
    stage.querySelectorAll('[data-o]').forEach(b => { b.onclick = () => pick(+b.dataset.o, b); });
  };
  const pick = (j, b) => {
    if (over || !stage.querySelector('[data-o]') || stage.querySelector('.opt.wrong')) return;
    if (j === q.answer) { score++; combo++; popFrom(b); box.querySelector('[data-score]').textContent = score; if (combo % 5 === 0) end += 3000; nextQ(); }
    else {
      combo = 0; end -= 3000; b.classList.add('wrong'); stage.querySelectorAll('[data-o]')[q.answer].classList.add('right');
      const id = q.x.id; S.srs[id] = Object.assign({ i: 0, e: 2.5, r: 0 }, S.srs[id], { due: Date.now() });   // 答错的词进复习卡
      setTimeout(() => { if (!over) nextQ(); }, 500);
    }
  };
  keyHandler = e => { if ('1234'.includes(e.key) && q) { const b = stage.querySelectorAll('[data-o]')[+e.key - 1]; if (b) pick(+e.key - 1, b); } };
  clearInterval(examTimer);
  examTimer = setInterval(() => {
    if (!box.isConnected) return clearInterval(examTimer);
    const left = Math.max(0, end - Date.now());
    box.querySelector('[data-time]').textContent = Math.ceil(left / 1000);
    box.querySelector('[data-bar]').style.width = Math.min(100, left / 600) + '%';
    if (!left) finish();
  }, 100);
  focusMode(true);
  box.querySelector('[data-exit]').onclick = () => { over = true; clearInterval(examTimer); keyHandler = null; go(`en/path/${lv}`); };
  const finish = () => {
    over = true; clearInterval(examTimer); keyHandler = null;
    const g = (S.games = S.games || {}).enSprint = S.games.enSprint || {};
    const prev = g[lv], record = prev == null || score > prev;
    if (record) g[lv] = score;
    addXP(score * 2); save();
    stage.innerHTML = `<div class="welcome-hi">${neko(record ? 'wow' : 'happy', 'big')}<div class="bubble"><b>${score} ${score === 1 ? 'point' : 'points'}!</b><span>${record ? enNat('新纪录！', '新記録！') : enNat(`最好成绩是 ${prev}。`, `ベストは ${prev} です。`)}${enNat(`获得 ${score * 2} 经验。每连对 5 题加 3 秒。`, `${score * 2} XP 獲得。5 問連続正解で 3 秒プラス。`)}</span></div></div>
      <div class="row" style="justify-content:center"><button class="btn pri big" type="button" data-again>Play again</button><button class="btn ghost" type="button" data-map>Back</button></div>`;
    if (record && score) celebrate();
    stage.querySelector('[data-again]').onclick = () => enSprint(lv, list);
    stage.querySelector('[data-map]').onclick = () => go(`en/path/${lv}`);
  };
  nextQ();
}

function enMatch(lv, list) {
  let round = 0, t0 = Date.now(), sel = null, left = 0, misses = 0;
  main.innerHTML = '';
  const box = h(`<section class="panel">
    <div class="row between"><h2>Match pairs · ${lv}</h2><button class="btn ghost" type="button" data-exit>Quit</button></div>
    <div class="progress-top"><span>Round <b data-round>1</b> / 3</span><div class="bar"><i data-bar style="width:0"></i></div><b class="timer" data-time>0:00</b></div>
    <div class="match" data-board></div>
  </section>`);
  main.append(box);
  const board = box.querySelector('[data-board]');
  clearInterval(examTimer);
  examTimer = setInterval(() => { if (!box.isConnected) return clearInterval(examTimer); box.querySelector('[data-time]').textContent = fmtSec(Math.floor((Date.now() - t0) / 1000)); }, 500);
  focusMode(true);
  box.querySelector('[data-exit]').onclick = () => { clearInterval(examTimer); go(`en/path/${lv}`); };
  const deal = () => {
    // 同一轮里单词和意思都不能重复，否则分不清
    const words = [], seen = new Set();
    for (const x of shuffle(list)) { const m = enShort(x); if (!seen.has(m) && !seen.has(x.w)) { seen.add(m); seen.add(x.w); words.push(x); } if (words.length === 6) break; }
    left = words.length;
    board.innerHTML = `<div class="match-col">${shuffle(words).map(x => `<button type="button" class="tile" data-id="${esc(x.id)}" data-w="${esc(x.w)}" data-side="a" lang="en">${esc(x.w)}</button>`).join('')}</div>
      <div class="match-col">${shuffle(words).map(x => `<button type="button" class="tile" data-id="${esc(x.id)}" data-side="b" lang="${enJa() ? 'ja' : 'zh-CN'}">${esc(enShort(x))}</button>`).join('')}</div>`;
    board.querySelectorAll('.tile').forEach(t => { t.onclick = () => tap(t); });
    box.querySelector('[data-round]').textContent = round + 1;
  };
  const tap = t => {
    if (t.classList.contains('gone')) return;
    if (!sel || sel.dataset.side === t.dataset.side) {
      if (sel) sel.classList.remove('sel');
      sel = t; t.classList.add('sel');
      if (t.dataset.side === 'a') speakLang(t.dataset.w, 'en-US');
      return;
    }
    if (sel.dataset.id === t.dataset.id) {
      [sel, t].forEach(x => { x.classList.remove('sel'); x.classList.add('gone'); x.disabled = true; });
      popFrom(t); left--;
      box.querySelector('[data-bar]').style.width = ((round * 6 + 6 - left) / 18 * 100) + '%';
      if (!left) { round++; if (round < 3) setTimeout(deal, 400); else finish(); }
    } else {
      misses++;
      [sel, t].forEach(x => { x.classList.add('miss'); setTimeout(() => x.classList.remove('miss', 'sel'), 400); });
    }
    sel = null;
  };
  const finish = () => {
    clearInterval(examTimer);
    const sec = Math.floor((Date.now() - t0) / 1000) + misses * 2;
    const g = (S.games = S.games || {}).enMatch = S.games.enMatch || {};
    const prev = g[lv], record = prev == null || sec < prev;
    if (record) g[lv] = sec;
    addXP(30); save();
    board.innerHTML = `<div class="welcome-hi" style="grid-column:1/-1">${neko(record ? 'wow' : 'happy', 'big')}<div class="bubble"><b>${fmtSec(sec)}</b><span>${misses ? enNat(`含配错 ${misses} 次的罚时（每次 2 秒）。`, `ミス ${misses} 回分のペナルティ（1 回 2 秒）を含みます。`) : enNat('一次都没配错！', 'ノーミス！')}${record ? enNat('新纪录！', '新記録！') : enNat(`最快是 ${fmtSec(prev)}。`, `ベストは ${fmtSec(prev)} です。`)}${enNat('获得 30 经验。', '30 XP 獲得。')}</span></div></div>
      <div class="row" style="grid-column:1/-1;justify-content:center"><button class="btn pri big" type="button" data-again>Play again</button><button class="btn ghost" type="button" data-map>Back</button></div>`;
    if (record) celebrate();
    board.querySelector('[data-again]').onclick = () => enMatch(lv, list);
    board.querySelector('[data-map]').onclick = () => go(`en/path/${lv}`);
  };
  deal();
}
