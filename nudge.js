/* 「再学一个单词吧」：首页问候卡里的一行小提示 + 学完一组的结束页。只和昨天的自己比，不和别人比。
   - 比的是当天的记录：新单词 S.newLog、经验 S.days（三种语言合在一起）。真的比昨天多了才说「超越」，每天只庆祝一次（S.beat = 日期）。
   - 昨天没学的不算「超越」，只说欢迎开始；不说责备的话。 */
function nudgeStat() {
  const y = new Date(); y.setDate(y.getDate() - 1);
  const t = dkey(), k = dkey(y), tn = S.newLog[t] || 0, yn = S.newLog[k] || 0, tx = S.days[t] || 0, yx = S.days[k] || 0;
  return { tn, yn, tx, yx, word: yn > 0 && tn > yn, xp: yx > 0 && tx > yx };
}
const nudgeBeat = (s = nudgeStat()) => s.word || s.xp;
const nudgeTitle = () => tje('你超越了昨天的自己！', '昨日の自分を超えた！', 'You beat yesterday’s you!');
const nudgeFact = (s = nudgeStat()) => s.word ? tje(`今天 ${s.tn} 个新单词，昨天 ${s.yn} 个`, `新しい単語：今日 ${s.tn} 語、昨日 ${s.yn} 語`, `New words: ${s.tn} today, ${s.yn} yesterday`)
  : tje(`今天 ${s.tx} 经验，昨天 ${s.yx}`, `今日 ${s.tx} XP、昨日 ${s.yx} XP`, `${s.tx} XP today, ${s.yx} yesterday`);
const NUDGE_START = [
  ['学一个单词，今天就算开始了。', '1 語だけ。それで今日が始まるよ。', 'Just one word, and today has begun.'],
  ['不用很多，先学一个单词吧。', 'たくさんじゃなくていい。まず 1 語。', 'No need for a lot. Start with one word.'],
  ['一个单词，不到一分钟。', '1 語なら、1 分もかからないよ。', 'One word takes less than a minute.'],
  ['今天的你，会比昨天多认识一个词。', '今日は昨日より 1 語多く知っている自分に。', 'Know one more word than you did yesterday.']
];
const NUDGE_LINES = [
  ['昨天的你，也会为今天的你高兴。', '昨日の自分も、きっと喜んでるよ。', 'Yesterday’s you would be proud.'],
  ['每天多一点点，就会走得很远。', '毎日ちょっとずつ。それが遠くまで行くコツ。', 'A little more each day takes you far.'],
  ['不用和别人比，赢过昨天就很好。', '人と比べなくていい。昨日に勝てたら十分。', 'No need to compare with others. Beating yesterday is plenty.']
];
const nudgePick = l => { const x = l[new Date().getDate() % l.length]; return tje(x[0], x[1], x[2]); };
// 现在该说的一句话
function nudgeText() {
  const s = nudgeStat();
  if (nudgeBeat(s)) return `${nudgeTitle()} ${nudgeFact(s)}`;
  if (!s.tx) return nudgePick(NUDGE_START);
  const n = s.yn - s.tn + 1;
  if (s.yn > 0) return n === 1 ? tje('再学 1 个单词，就超过昨天的自己了。', 'あと 1 語で、昨日の自分を超えるよ。', 'One more word and you beat yesterday.')
    : tje(`再学一个单词吧，还差 ${n} 个就超过昨天了。`, `もう 1 語どう？ あと ${n} 語で昨日を超えるよ。`, `One more word? ${n} to go to beat yesterday.`);
  if (s.yx > 0) return tje(`再学一个单词吧，还差 ${s.yx - s.tx + 1} 经验就超过昨天了。`, `もう 1 語どう？ あと ${s.yx - s.tx + 1} XP で昨日を超えるよ。`, `One more word? ${s.yx - s.tx + 1} XP to go to beat yesterday.`);
  return tje('今天已经开始了，真好。再学一个单词吧。', '今日も始められたね。もう 1 語どう？', 'You’ve started today. Nice! One more word?');
}
// 当前语言、当前级别的下一个新单词，没有就给 null
function nudgeNext() {
  const tr = S.track || 'ja', first = l => l.find(x => !S.srs[x.id]) || null;
  if (tr === 'ja') return Promise.resolve(newList(S.level)[0] || null);
  if (tr === 'en') return enFetch(`en-${enLevel()}`).then(r => first(enItems(enLevel(), r)));
  if (tr === 'zh') return zhHsk(+String(zhLevel()).replace(/\D/g, '') || 1).then(first);
  return Promise.resolve(null);
}
function nudgeGo() {
  const tr = S.track || 'ja', title = tje('再学一个单词', 'もう 1 語', 'One more word');
  nudgeNext().then(x => {
    if (!x) return toast(tje('这一级的单词都学过了，可以换个级别', 'この級の単語はすべて学習済みです。次の級へどうぞ', 'You’ve learned every word at this level. Try the next one!'));
    if (tr === 'en') return enCards([x], title);
    if (tr === 'zh') return langCards([zhCard(x)], title, 'zh');
    const host = h('<div></div>'); main.innerHTML = ''; main.append(host);
    startCards(host, [x.id], title, () => go('home'));
  }).catch(() => toast(tje('加载失败，请检查网络后再试', '読み込めませんでした。通信環境をご確認ください', 'Couldn’t load. Please check your connection.')));
}
const nudgeBtn = () => { const b = h(`<button class="btn small nudge-b" type="button">${(S.newLog[dkey()] || 0) ? tje('再学 1 个', 'もう 1 語', '1 more') : tje('学 1 个', '1 語学ぶ', 'Learn 1')}</button>`); b.onclick = nudgeGo; return b; };
// 首页问候卡里的一行。五十音还没认的新人先不劝背单词；隔了几天没来时由「欢迎回来」说话
function nudgeRow() {
  const tr = S.track || 'ja';
  if (!['ja', 'en', 'zh'].includes(tr) || homeWelcomeBack()) return null;
  if (tr === 'ja' && (!newList(S.level).length || (S.level === 'N5' && (S.kanaRight || 0) < 80 && !VOCAB.N5.some(learned)))) return null;
  const el = h(`<div class="hi-nudge${nudgeBeat() ? ' beat' : ''}"><span>${esc(nudgeText())}</span></div>`);
  el.append(nudgeBtn());
  return el;
}
// 学完一组的结束页：一句话 + 「再学 1 个」
function nudgeEnd(stage) {
  const card = stage.querySelector('.card'), row = stage.querySelector('[data-back]').parentElement;
  card.insertBefore(h(`<p class="nudge-end${nudgeBeat() ? ' beat' : ''}">${esc(nudgeText())}</p>`), card.contains(row) ? row : null);
  // 就是这一组让今天超过了昨天：当场庆祝，回首页不再弹一次
  if (fxQueue.some(o => o.beat)) { fxQueue = fxQueue.filter(o => !o.beat); celebrate(); }
  const b = nudgeBtn(); b.classList.remove('small');
  nudgeNext().then(x => { if (x && row.isConnected) row.prepend(b); }).catch(() => {});
}
// 加经验之后调用（addXP）：今天第一次超过昨天，这一轮结束后小猫出来说一句
function nudgeCheck(n) {
  if (S.beat === dkey() || !nudgeBeat()) return;
  S.beat = dkey();
  fxMilestone({ beat: true, get title() { return nudgeTitle(); }, get sub() { return nudgeFact(); }, xp: n, line: nudgePick(NUDGE_LINES), badge: '↑', mood: 'happy' });
}
// 撤销上一张以后又没超过昨天：庆祝也收回
function nudgeUndo() {
  if (S.beat !== dkey() || nudgeBeat()) return;
  delete S.beat; fxQueue = fxQueue.filter(o => !o.beat);
}
