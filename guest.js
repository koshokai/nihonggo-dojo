// 游客模式：不注册也能先体验入门内容，进度只存在这台设备上；更多内容注册（免费）后开放，会员内容另外要开通会员（注册提示里不能写「注册就能学全部」）。
// 开放：日语 N5 的单词 / 汉字 / 语法、假名、闯关前 3 关、每天 1 篇阅读、每天 1 道听力、词典；
//       英语 A1 的单词、语法、阅读（每天 1 篇）、听力、每个情景课程主题的第 1 课；中文的游客限制在 zh.js（zhGuest）。
// 需要注册：更高级别、模拟考、商务、动漫·日剧、翻译练习。登录后游客进度会合并到账号（见 cloud.js 的 cloudPull）。
const GUEST_KEY = 'nihongo-dojo:guest';
const GUEST_STAGES = 3;
const guestFlag = () => { try { return localStorage.getItem(GUEST_KEY) === '1'; } catch (e) { return false; } };
function setGuest(on) { try { if (on) localStorage.setItem(GUEST_KEY, '1'); else localStorage.removeItem(GUEST_KEY); } catch (e) { /* 无痕模式 */ } }
const isGuest = () => typeof CLOUD !== 'undefined' && CLOUD.requireLogin && !sbUser && guestFlag();
const guestDay = () => { const d = S.guestDay; return d && d.d === dkey() ? d : (S.guestDay = { d: dkey() }); };

// 这个页面游客能不能看：能看返回 null，不能看返回锁定说明
function guestLock(view, arg) {
  if (!isGuest()) return null;
  const sub = arg || '', tr = view === 'en' ? 'en' : 'ja';
  const lock = (what, extra) => ({ what, tr, extra });
  if (tr === 'ja') {
    if (['exam', 'biz', 'anime', 'trans', 'dictation'].includes(view)) return lock({ exam: tj('模拟考', '模擬試験', 'mock exams'), biz: tj('商务日语', 'ビジネス日本語', 'Business Japanese'), anime: tj('动漫·日剧名台词', 'アニメ・ドラマの名セリフ', 'anime & drama quotes'), trans: tj('翻译练习', '翻訳練習', 'translation practice'), dictation: tj('听写', 'ディクテーション', 'dictation') }[view]);
    if (['vocab', 'kanji', 'grammar', 'conj'].includes(view) && S.level !== 'N5') return lock(tj(`${S.level} 的内容`, `${S.level} のコンテンツ`, `${S.level} content`), { n5: true });
    if (view === 'listen') return guestDay().listen ? lock(tj('更多听力（今天的试听题已经做过了）', 'もっと多くのリスニング（今日のお試し問題は解答済みです）', 'more listening (you have done today\'s sample question)')) : lock(tj('听力练习', 'リスニング練習', 'listening practice'), { listen: true });
    if (view === 'read' && sub) return guestRead(sub, lock);
    return null;   // 情景课程：第 1 课都能学；第 2 课以后是会员内容，由课程页自己说明（注册了也不会解锁，不能写「注册后解锁」）
  }
  // 英语（en.js）：A1 的单词、语法、阅读、听力，学习路线前 3 关；其余的免费内容注册后开放（情景课程第 2 课以后是会员内容，课程页自己说明）
  const [s, a1] = sub.split('/');
  if (['exam', 'biz', 'trans', 'dictation'].includes(s)) return lock({ exam: tj('模拟考', '模擬試験'), biz: tj('商务英语', 'ビジネス英語', 'Business English'), trans: tj('翻译练习', '翻訳練習'), dictation: tj('听写', 'ディクテーション') }[s]);
  if (['words', 'grammar', 'listen', 'path'].includes(s) && a1 && a1 !== 'A1') return lock(tj(`${a1} 的内容`, `${a1} のコンテンツ`));
  if (s === 'read' && a1) {
    const lv = /^r-/.test(a1) ? a1.split('-')[1] : a1;
    if (lv !== 'A1') return lock(tj(`${lv} 的阅读`, `${lv} の読み物`));
    if (/^r-/.test(a1)) return guestRead('en|' + a1, lock);
  }
  return null;
}
// 阅读：每天可以完整读 1 篇
function guestRead(id, lock) {
  const d = guestDay();
  if (!d.read) { d.read = id; save(); return null; }
  return d.read === id ? null : lock(tj('更多文章（游客每天可以读 1 篇，今天已经读过了）', 'もっと多くの文章（ゲストは 1 日 1 本まで。今日はもう読みました）', 'more articles (guests can read 1 a day, and you have read today\'s)'));
}
// 闯关：前 3 关
function guestStage(where, n) {
  if (!isGuest() || n <= GUEST_STAGES && (where === 'ja' ? S.level === 'N5' : true)) return false;
  main.innerHTML = '';
  main.append(lockPanel({ what: tj(`第 ${GUEST_STAGES + 1} 关以后的关卡${where === 'ja' && S.level !== 'N5' ? `和 ${S.level}` : ''}`, `ステージ ${GUEST_STAGES + 1} 以降${where === 'ja' && S.level !== 'N5' ? `と ${S.level}` : ''}`, `stages from ${GUEST_STAGES + 1} on${where === 'ja' && S.level !== 'N5' ? ` and ${S.level}` : ''}`), tr: where }));
  return true;
}

// 注册后（免费）能用什么：只写真正免费的，会员内容单独说明。日语、英语共用一个格式，三种界面语言
const LOCK_FREE = {
  ja: [['各级别的单词、汉字和语法，N5、N4 和大部分 N3 的阅读', '各レベルの単語・漢字・文法、N5・N4 と N3 の大部分の読み物', 'Words, kanji and grammar at every level, plus N5, N4 and most N3 reading'],
    ['N5、N4 模拟考，每天 5 题听力，商务日语样课，每周精选的动漫·日剧台词，翻译练习', 'N5・N4 の模擬試験、1 日 5 問のリスニング、ビジネス日本語のサンプル、毎週おすすめのアニメ・ドラマのセリフ、翻訳練習', 'N5 and N4 mock exams, 5 listening questions a day, Business Japanese samples, weekly anime & drama picks and translation practice']],
  en: [['各级别的单词，每个级别的一部分语法、阅读和听力', '各レベルの単語と、文法・読み物・リスニングの一部', 'Words at every level, plus part of the grammar, reading and listening'],
    ['A1、A2 模拟考，商务英语样课，翻译练习', 'A1・A2 の模擬試験、ビジネス英語のサンプル、翻訳練習', 'A1 and A2 mock exams, Business English samples and translation practice']]
};
function lockPanel(lk) {
  const free = LOCK_FREE[lk.tr] || LOCK_FREE.ja, li = t => `<li>${esc(t)}</li>`;
  const p = h(`<section class="panel lock-panel">
    <div class="lock-ic" aria-hidden="true">🔒</div>
    <h2>${tj(`注册后解锁${esc(lk.what)}`, `${esc(lk.what)}は無料登録で利用できます`, `Sign up free for ${esc(lk.what)}`)}</h2>
    <p class="muted">${tj('你现在是游客模式，可以先体验入门内容。免费注册一个账号，就能用全部免费内容：', 'いまはゲストモードで、入門コンテンツをお試しいただけます。無料でアカウントを作成すると、無料コンテンツがすべて使えます。', 'You are in guest mode, which covers the basics. A free account gives you all the free content:')}</p>
    <ul class="lock-list">
      ${free.map(t => li(tj(...t))).join('')}
      ${li(tj('学习进度云端同步，换手机、换浏览器都不丢', '学習の進み具合をクラウドに保存。機種変更やブラウザを変えても消えません', 'Progress saved to the cloud, so it follows you to a new phone or browser'))}
      ${li(tj('学习提醒，到点提醒你今天还没学', '学習リマインダー：まだ学習していない日に通知でお知らせ', 'Study reminders on days you haven\'t studied yet'))}
    </ul>
    <div class="row"><button class="btn pri big" type="button" data-signup>${tj('免费注册', '無料で登録', 'Sign up free')}</button><button class="btn" type="button" data-login>${tj('已有账号，登录', 'アカウントをお持ちの方はログイン', 'I have an account')}</button></div>
    ${lk.extra && lk.extra.listen ? `<div class="row"><button class="btn ghost" type="button" data-try>${tj('先试听今天的 1 道题', '今日のお試し問題を 1 問解く', 'Try today\'s sample question')}</button></div>` : ''}
    ${lk.extra && lk.extra.n5 ? `<div class="row"><button class="btn ghost" type="button" data-back>${tj('回到入门级别继续学', '入門レベルに戻って続ける', 'Back to the beginner level')}</button></div>` : ''}
    <p class="small muted">${tj('注册不收费；标着 VIP 的是会员内容。游客期间的进度会在登录后合并到账号里。', '登録は無料です。VIP マークのついたコンテンツはメンバー向けです。ゲスト中の学習記録はログイン後にアカウントへ引き継がれます。', 'Signing up is free. Content marked VIP is for members. Your guest progress is added to your account when you sign in.')}</p>
  </section>`);
  return lockPanelWire(p, lk);
}
function lockPanelWire(p, lk) {
  p.querySelector('[data-signup]').onclick = e => { e.stopPropagation(); authScreen('signup'); };
  p.querySelector('[data-login]').onclick = e => { e.stopPropagation(); authScreen('login'); };
  const back = p.querySelector('[data-back]');
  if (back) back.onclick = () => {
    if (lk.extra.n5) { S.level = 'N5'; save(); }
    render();
  };
  const tr = p.querySelector('[data-try]');
  if (tr) tr.onclick = () => guestListenOne(lk.tr);
  return p;
}
// 每天 1 道试听题
function guestListenOne(tr) {
  const d = guestDay(); d.listen = 1; save();
  const go = (qs, L) => runListen(qs, L, { title: tj('今日试听', '今日のお試し'), again: () => render() });
  if (tr === 'ja') {
    if (typeof LISTEN !== 'undefined') return go(sample(LISTEN.N5, 1), 'N5');
    const s = document.createElement('script'); s.src = 'listening.js';
    s.onload = () => ovlReady('en/ja-listen.json').then(() => go(sample(LISTEN.N5, 1), 'N5')); document.body.append(s);
    return;
  }
  const lv = LV_NAMES[tr][0];
  l2Fetch(tr, 'listen').then(list => go(sample(list.filter(x => x.lv === lv), 1), lv)).catch(() => toast(tj('加载失败，请检查网络', '読み込みに失敗しました。ネットワークを確認してください')));
}

// 首页顶部提示
function guestBanner(anchor) {
  if (!isGuest() || !anchor.isConnected) return;
  // 一行小横条，不占地方
  const b = h(`<section class="guest-bar"><span class="gb-t"><b>${tj('游客模式', 'ゲストモード')}</b><span class="small muted">${tj(' · 进度只存在这台设备上', ' · 記録はこの端末だけに保存')}</span></span>
    <button class="btn pri small" type="button" data-s>${tj('注册', '登録')}</button><button class="btn ghost small" type="button" data-l>${tj('登录', 'ログイン')}</button></section>`);
  b.querySelector('[data-s]').onclick = e => { e.stopPropagation(); authScreen('signup'); };
  b.querySelector('[data-l]').onclick = e => { e.stopPropagation(); authScreen('login'); };
  anchor.after(b);
}
// 入口方块上的小锁
const guestLockedHref = href => isGuest() && /#((ko|en)\/)?(exam|biz|anime|quotes|trans|dictation)$/.test(href);
