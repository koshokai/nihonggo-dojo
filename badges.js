/* 成就印章（勋章）：分级，学得越久、越好，拿到的越多。
   - 每个系列一行：[id, 分类, 当前数值, 说明（中 / 日 / 英，# 换成目标数）, [[目标, 印面的字, 中文名, 日文名, 英文名, 颜色级别 1–4, 旧 id], …]]
   - 三种语言的学习都算进去（单词卡的 id：日语 v|…、中文 zh|…、英语 en|…）。S.badges = { id: 获得日期 }，id 不能改（改了已经拿到的会丢）。
   - 数值都是从学习记录里现算的，以前学过的也算，加了新勋章会自动补发。 */
const bgKeys = (...os) => os.reduce((n, o) => n + (o && typeof o === 'object' ? Object.keys(o).length : 0), 0);
const bgIs = (v, ...os) => os.reduce((n, o) => n + (o && typeof o === 'object' ? Object.values(o).filter(x => x === v).length : 0), 0);
const bgExams = () => allExams().filter(e => e.total > 0);
const BG_LES = { N5: 25, N4: 25, N3: 35, N2: 38, N1: 38 };   // 每级几课（主线课程）
const bgLes = L => Object.entries(S.les || {}).filter(([id, r]) => r && r.at && /^N[1-5]-\d+$/.test(id) && (!L || id.startsWith(L))).length;
// 单词、语法：一次数完（单词卡可能有几千张，一轮检查只数一遍）
function bgSrs() {
  const o = { ja: 0, zh: 0, en: 0, words: 0, deep: 0, gram: 0 };
  for (const [id, c] of Object.entries(S.srs || {})) {
    if (!c || !(c.r > 0 || c.i >= 21)) continue;
    if (id.startsWith('g|')) { if (c.r > 0) o.gram++; continue; }
    const t = /^(zh|en)\|/.test(id) ? id.slice(0, 2) : id.startsWith('v|') ? 'ja' : '';
    if (!t) continue;
    if (c.r > 0) { o[t]++; o.words++; }
    if (c.i >= 21) o.deep++;
  }
  o.gram += bgKeys(S.enGram, S.zhGr);
  return o;
}
let bgMemo = null;
const bgW = k => (bgMemo || bgSrs())[k];
const bgStars = () => { let n = 0; const add = o => { for (const v of Object.values(o || {})) { if (v && typeof v === 'object') add(v); else if (v > 0 && v <= 3) n += v; } }; add(S.stages); return n; };
// 用过几种学习内容（鼓励都试试）
const bgKinds = () => [bgLes(), readsDone(), bgKeys(S.course, S.enCourse, S.zhCourse), bgKeys(S.enListen, S.zhLs) + (S.listenHist || []).length, bgExams().length, bgKeys(S.wb, S.enWb), bgKeys(S.nm, S.enNm), bgKeys(S.bz), bgKeys(S.pr), bgKeys(S.hg), bgKeys(S.fix, S.enFix, S.zhFix), bgKeys((S.biz || {}).s), bgKeys((S.zhBiz || {}).m, S.enBizM), S.kanaRight > 0 ? 1 : 0, bgKeys(S.stages)].filter(n => n > 0).length;

const BG_CATS = [
  ['days', '坚持', '継続', 'Consistency'], ['xp', '经验', '経験値', 'XP'], ['word', '单词', '単語', 'Words'], ['gram', '语法和改错', '文法・誤用', 'Grammar & fixes'],
  ['les', '课程', 'コース', 'Courses'], ['read', '阅读和听力', '読解・聴解', 'Reading & listening'], ['exam', '考试', '試験', 'Exams'], ['fun', '兴趣和游戏', '趣味・ゲーム', 'Topics & games']
];
const BG_SERIES = [
  ['xp0', 'xp', () => S.xp, ['获得第一份经验', '初めて経験値を獲得', 'Earn your first XP'], [[1, '始', '第一步', 'はじめの一歩', 'First step', 1, 'first']]],
  ['s', 'days', () => S.best, ['连续学习 # 天', '# 日連続で学習', 'Study # days in a row'], [
    [3, '三', '三日连续', '三日連続', '3-day streak', 1, 's3'], [7, '七', '一周不断', '一週間皆勤', 'Week streak', 1, 's7'], [14, '双', '两周不断', '二週間皆勤', 'Two-week streak', 1], [30, '卅', '月之坚持', 'ひと月の継続', 'Month streak', 2, 's30'],
    [60, '芽', '两月如一', 'ふた月の継続', 'Two-month streak', 2], [100, '百', '百日筑基', '百日修行', '100-day streak', 3], [180, '半', '半年之约', '半年の約束', 'Half-year streak', 3], [365, '年', '一年无间', '一年皆勤', 'Year streak', 4], [730, '永', '两年不倦', '二年皆勤', 'Two-year streak', 4], [1000, '千', '千日修行', '千日修行', '1000-day streak', 4]]],
  ['d', 'days', () => Object.values(S.days || {}).filter(x => x > 0).length, ['累计学习 # 天（断了也算）', '通算 # 日学習（連続でなくても OK）', 'Study on # days in total'], [
    [10, '日', '十天有约', '通算十日', '10 study days', 1], [50, '旬', '五十天', '通算五十日', '50 study days', 2], [150, '季', '一百五十天', '通算百五十日', '150 study days', 3], [300, '歳', '三百天', '通算三百日', '300 study days', 3], [600, '久', '六百天', '通算六百日', '600 study days', 4]]],
  ['goal', 'days', () => bgKeys(S.goalDays), ['累计 # 天达成每日目标', '1日の目標を通算 # 日達成', 'Reach your daily goal on # days'], [
    [7, '勤', '勤勉', '勤勉', 'Diligent', 1, 'goal7'], [30, '励', '说到做到', '有言実行', 'True to your word', 2], [100, '志', '百日达标', '目標達成百日', '100 goals', 3], [300, '貫', '初心不改', '初志貫徹', 'Unwavering', 4]]],
  ['xp', 'xp', () => S.xp, ['累计 # 经验', '累計 # XP', 'Earn # XP in total'], [
    [1000, '力', '小有积累', '力をためて', '1,000 XP', 1], [5000, '進', '稳步前进', '着実に前進', '5,000 XP', 1], [10000, '万', '破万', '一万突破', '10,000 XP', 2], [30000, '躍', '飞跃', '飛躍', '30,000 XP', 2], [50000, '翔', '展翅', '飛翔', '50,000 XP', 3], [100000, '龍', '十万经验', '十万突破', '100,000 XP', 3], [200000, '鳳', '凤凰', '鳳凰', '200,000 XP', 4], [500000, '神', '学神', '学びの神', '500,000 XP', 4]]],
  ['w', 'word', () => bgW('words'), ['学过 # 个单词', '# 語を学習', 'Learn # words'], [
    [50, '語', '五十词', '五十語', '50 words', 1, 'w50'], [200, '辞', '二百词', '二百語', '200 words', 1, 'w200'], [500, '典', '五百词', '五百語', '500 words', 1], [1000, '彙', '一千词', '千語', '1,000 words', 2], [2000, '海', '两千词', '二千語', '2,000 words', 2], [3000, '森', '三千词', '三千語', '3,000 words', 3], [5000, '林', '五千词', '五千語', '5,000 words', 3], [8000, '宙', '八千词', '八千語', '8,000 words', 4]]],
  ['m', 'word', () => bgW('deep'), ['掌握 # 个单词（复习间隔 ≥ 21 天）', '# 語をマスター（復習間隔 21 日以上）', 'Master # words (review interval of 21+ days)'], [
    [50, '極', '牢记于心', 'しっかり定着', 'Locked in', 1, 'm50'], [200, '定', '过目不忘', '記憶の達人', 'Sharp memory', 2], [500, '固', '五百词掌握', '五百語マスター', '500 mastered', 2], [1000, '匠', '一千词掌握', '千語マスター', '1,000 mastered', 3], [2000, '師', '两千词掌握', '二千語マスター', '2,000 mastered', 3], [5000, '聖', '五千词掌握', '五千語マスター', '5,000 mastered', 4]]],
  ['kn', 'word', () => S.kanaRight, ['假名测验累计答对 # 次', 'かなクイズで通算 # 問正解', 'Answer # kana questions correctly'], [
    [100, '仮', '假名达人', 'かなの達人', 'Kana master', 1, 'kana'], [500, '名', '假名不假思索', 'かなは即答', 'Kana reflex', 2]]],
  ['g', 'gram', () => bgW('gram'), ['学过 # 个语法', '文法を # 個学習', 'Learn # grammar points'], [
    [10, '文', '语法入门', '文法の入口', 'Grammar starter', 1], [50, '法', '五十个语法', '文法五十', '50 grammar points', 1], [100, '則', '一百个语法', '文法百', '100 grammar points', 2], [200, '律', '两百个语法', '文法二百', '200 grammar points', 3], [400, '規', '四百个语法', '文法四百', '400 grammar points', 4]]],
  ['fx', 'gram', () => S.fixed, ['订正 # 道错题', '間違えた問題を # 問克服', 'Fix # missed questions'], [
    [20, '改', '知错能改', '過ちを改む', 'Learn from mistakes', 1, 'fix'], [100, '正', '一百道订正', '克服百問', '100 fixed', 2], [300, '直', '三百道订正', '克服三百問', '300 fixed', 3], [1000, '磨', '千锤百炼', '百戦錬磨', '1,000 fixed', 4]]],
  ['fp', 'gram', () => bgIs(1, S.fix, S.enFix, S.zhFix), ['改错练习答对 # 题', '誤用ドリルで # 問正解', 'Get # error-correction questions right'], [
    [30, '眼', '火眼金睛', '間違い探しの目', 'Sharp eye', 1], [150, '鑑', '一百五十题', '誤用百五十問', '150 corrections', 2], [500, '審', '五百题', '誤用五百問', '500 corrections', 3]]],
  ['l', 'les', () => bgLes(), ['主线课程通过 # 课', 'メインコースを # 課合格', 'Pass # main-course lessons'], [
    [1, '一', '第一课', '第一課', 'Lesson one', 1], [10, '歩', '十课', '十課合格', '10 lessons', 1], [30, '道', '三十课', '三十課合格', '30 lessons', 2], [60, '峠', '六十课', '六十課合格', '60 lessons', 3], [100, '岳', '一百课', '百課合格', '100 lessons', 3], [161, '峰', '主线全通', '全課制覇', 'Every lesson', 4]]],
  ...Object.keys(BG_LES).map((L, i) => [`l${L}`, 'les', () => bgLes(L), [`${L} 主线课程全部通过（# 课）`, `${L} メインコース全 # 課に合格`, `Pass all # ${L} main-course lessons`], [[BG_LES[L], '桜藤菊松鶴'[i], `${L} 修了`, `${L} 修了`, `${L} complete`, [1, 2, 2, 3, 4][i]]]]),
  ['c', 'les', () => bgKeys(S.course, S.enCourse, S.zhCourse), ['学完 # 节情景课', '場面別レッスンを # 課修了', 'Finish # scene lessons'], [
    [5, '話', '开口说', '話してみよう', 'Speaking up', 1], [30, '談', '三十节情景课', '場面三十', '30 scenes', 2], [100, '論', '一百节情景课', '場面百', '100 scenes', 3], [200, '弁', '什么场合都不怕', 'どんな場面でも', 'Ready for anything', 4]]],
  ['b', 'les', () => bgKeys((S.biz || {}).s), ['完成 # 个商务场景', 'ビジネス場面を # つ完了', 'Complete # business scenes'], [
    [5, '商', '职场新人', '新社会人', 'New at work', 1, 'biz5'], [20, '職', '职场骨干', '頼れる中堅', 'Work regular', 2]]],
  ['st', 'les', () => ptPassN(), ['通过 # 次阶段测试', 'ステージテストに # 回合格', 'Pass # stage tests'], [
    [5, '段', '稳扎稳打', '一歩ずつ', 'Steady progress', 1, 'stage'], [15, '階', '十五次过关', 'ステージ十五', '15 stages', 2], [30, '塔', '三十次过关', 'ステージ三十', '30 stages', 3]]],
  ['gr', 'les', () => ptPassN('grad'), ['通过 # 个级别的毕业测试', '# つの級の卒業テストに合格', 'Pass # graduation tests'], [
    [1, '業', '顺利毕业', '卒業', 'Graduate', 2, 'grad'], [3, '士', '三级毕业', '三度の卒業', 'Triple graduate', 3], [5, '博', '五级毕业', '五度の卒業', 'Five-time graduate', 4]]],
  ['r', 'read', () => readsDone(), ['读完 # 篇阅读', '読み物を # 本読了', 'Finish # readings'], [
    [5, '読', '小书虫', '本の虫', 'Bookworm', 1, 'r5'], [30, '書', '博览群书', '博覧強記', 'Avid reader', 1, 'r30'], [100, '巻', '一百篇', '読了百本', '100 readings', 2], [200, '章', '两百篇', '読了二百本', '200 readings', 3], [500, '蔵', '五百篇', '読了五百本', '500 readings', 4]]],
  ['li', 'read', () => bgKeys(S.enListen, S.zhLs) + (S.listenHist || []).reduce((n, e) => n + (+(e || {}).total || 0), 0), ['做 # 道听力题', '聴解問題を # 問', 'Answer # listening questions'], [
    [10, '耳', '竖起耳朵', '耳をすませて', 'All ears', 1], [50, '聴', '五十道听力', '聴解五十問', '50 listening', 1], [200, '響', '两百道听力', '聴解二百問', '200 listening', 2], [500, '音', '五百道听力', '聴解五百問', '500 listening', 3]]],
  ['ep', 'exam', () => bgExams().filter(e => e.score / e.total >= .6).length, ['模拟考合格 # 次（≥ 60%）', '模擬試験に # 回合格（60% 以上）', 'Pass # mock exams (60% or more)'], [
    [1, '合', '合格', '合格', 'Pass', 1, 'pass'], [5, '格', '五次合格', '五回合格', '5 passes', 2], [20, '常', '合格常客', '合格の常連', 'Regular passer', 3]]],
  ['eh', 'exam', () => bgExams().filter(e => e.score / e.total >= .9).length, ['模拟考拿到 90% 以上 # 次', '模擬試験で 90% 以上を # 回', 'Score 90% or more on # mock exams'], [
    [1, '優', '优等生', '優等生', 'Honor student', 2], [5, '秀', '五次高分', '高得点五回', '5 high scores', 3], [20, '冠', '高分常客', '高得点の常連', 'Top scorer', 4]]],
  ['ef', 'exam', () => bgExams().filter(e => e.score === e.total).length, ['模拟考拿到满分 # 次', '模擬試験で満点を # 回', 'Get a perfect score on # mock exams'], [
    [1, '満', '满分', '満点', 'Perfect score', 2, 'full'], [5, '全', '五次满分', '満点五回', '5 perfect scores', 4]]],
  ...['N5', 'N4', 'N3', 'N2', 'N1'].map((L, i) => [`e${L}`, 'exam', () => bgExams().some(e => e.L === L && e.score / e.total >= .6) ? 1 : 0, [`${L} 模拟考合格`, `${L} 模擬試験に合格`, `Pass an ${L} mock exam`], [[1, '若竹中準王'[i], `${L} 合格`, `${L} 合格`, `${L} pass`, [1, 1, 2, 3, 4][i]]]]),
  ['top', 'exam', () => bgExams().some(e => ['N1', 'HSK6', 'C1'].includes(e.L) && e.score / e.total >= .6) ? 1 : 0, ['最高级别模拟考合格（N1 / HSK6 / C1）', '最上級の模擬試験に合格（N1・HSK6・C1）', 'Pass the top-level mock exam (N1 / HSK6 / C1)'], [[1, '頂', '登顶', '頂点へ', 'Summit', 4, 'n1']]],
  ['k', 'fun', () => bgKinds(), ['用过 # 种学习内容', '# 種類のコンテンツを体験', 'Try # kinds of content'], [
    [5, '探', '好奇心', '好奇心', 'Curious', 1], [10, '旅', '样样都学', '何でも挑戦', 'Explorer', 3]]],
  ['tp', 'fun', () => bgIs(2, S.wb, S.enWb, S.nm, S.enNm, S.bz, S.pr, S.hg), ['趣味专题小测通过 # 个（构词、名字、热词、方言……）', '趣味コーナーのクイズに # 個合格', 'Pass # topic quizzes (word building, names, buzzwords, dialects…)'], [
    [5, '趣', '有意思', 'おもしろい', 'Fun facts', 1], [30, '雑', '杂学家', '雑学王', 'Trivia fan', 2], [100, '覧', '专题通', '趣味の達人', 'Topic expert', 3], [300, '識', '百科全书', '生き字引', 'Walking encyclopedia', 4]]],
  ['hg', 'fun', () => bgIs(2, S.hg), ['# 个地区的方言小测 80 分以上', '# 地域の方言クイズで 80 点以上', 'Score 80+ on # regional dialect quizzes'], [
    [3, '訛', '方言爱好者', '方言好き', 'Dialect fan', 1], [11, '国', '走遍日本', '全国制覇', 'All over Japan', 3]]],
  ['ga', 'fun', () => bgStars(), ['单词闯关拿到 # 颗星', '単語ステージで星を # 個', 'Collect # stars in word stages'], [
    [10, '星', '摘星', '星あつめ', 'Star collector', 1], [60, '銀', '满天星', '満天の星', 'Starry sky', 2], [200, '河', '银河', '天の川', 'Milky Way', 4]]],
  ['du', 'fun', () => (S.duelRec || {}).w, ['单词对战赢 # 场', '単語バトルで # 勝', 'Win # word duels'], [
    [1, '勝', '首胜', '初勝利', 'First win', 1], [10, '武', '十胜', '十勝', '10 wins', 2], [50, '覇', '五十胜', '五十勝', '50 wins', 4]]],
  ['lg', 'fun', () => ['ja', 'zh', 'en'].filter(t => bgW(t) >= 100).length, ['# 门语言各学过 100 个单词', '# か国語でそれぞれ 100 語を学習', 'Learn 100 words in each of # languages'], [
    [2, '両', '双语', 'バイリンガル', 'Bilingual', 3], [3, '鼎', '三语', 'トリリンガル', 'Trilingual', 4]]]
];
const BADGES = BG_SERIES.flatMap(([sid, cat, val, d, tiers]) => tiers.map(([n, ch, zh, ja, en, t, old]) => {
  const f = s => s.replace('#', n.toLocaleString('en-US'));
  return { id: old || `${sid}-${n}`, cat, ch, name: zh, desc: f(d[0]), ja: [ja, f(d[1])], en: [en, f(d[2])], t, n, val: () => +val() || 0, test() { return this.val() >= n; } };
}));
const bgName = b => tje(b.name, b.ja[0], b.en[0]), bgDesc = b => tje(b.desc, b.ja[1], b.en[1]);
function bgRun(f) { bgMemo = bgSrs(); try { return f(); } finally { bgMemo = null; } }

function checkBadges() {
  const nw = bgRun(() => BADGES.filter(b => !S.badges[b.id] && b.test()));
  if (!nw.length) return;
  nw.forEach(b => { S.badges[b.id] = dkey(); });
  const b = nw.reduce((x, y) => y.t >= x.t ? y : x);
  toast(nw.length < 3 ? nw.map(x => tje(`获得印章「${x.ch}・${x.name}」`, `スタンプ獲得「${x.ch}・${x.ja[0]}」`, `New stamp: ${x.ch} · ${x.en[0]}`)).join(' ')
    : tje(`一次拿到 ${nw.length} 枚印章：「${b.ch}・${b.name}」等`, `スタンプを ${nw.length} 個獲得：「${b.ch}・${b.ja[0]}」など`, `${nw.length} new stamps: ${b.ch} · ${b.en[0]} and more`));
  celebrate();
}

/* ---------- 显示 ---------- */
const bgGot = () => BADGES.map((b, i) => [b, i]).filter(([b]) => S.badges[b.id]).sort((x, y) => String(S.badges[y[0].id]).localeCompare(String(S.badges[x[0].id])) || y[0].t - x[0].t || y[1] - x[1]).map(x => x[0]);   // 最近拿到的在前
// 每个系列只看下一枚，按完成比例排
function bgNext() {
  const seen = new Set();
  return bgRun(() => BADGES.filter(b => { if (S.badges[b.id]) return false; const k = BG_SERIES.findIndex(s => s[4].some(t => (t[6] || `${s[0]}-${t[0]}`) === b.id)); if (seen.has(k)) return false; seen.add(k); return true; })
    .map(b => ({ b, v: Math.min(b.val(), b.n) }))).sort((x, y) => y.v / y.b.n - x.v / x.b.n);
}
const bgStamp = (b, v) => { const got = S.badges[b.id]; return `<div class="stamp t${b.t} ${got ? 'got' : ''}"><div class="stamp-in" lang="ja" data-noen>${b.ch}</div><b>${esc(bgName(b))}</b><span>${esc(bgDesc(b))}</span>${got || v == null || b.n < 2 ? '' : `<span class="stamp-p"><i style="width:${Math.round(v / b.n * 100)}%"></i></span><small>${v.toLocaleString('en-US')} / ${b.n.toLocaleString('en-US')}</small>`}</div>`; };
// 首页折叠区：最近 3 枚 + 最接近的 3 枚
function homeStamps() {
  const got = bgGot();
  return h(`<section class="panel"><div class="row between"><h2>${tje('成就印章', 'スタンプ', 'Stamps')} <small class="muted">${got.length} / ${BADGES.length}</small></h2><a class="small" href="#me/stamps">${tje('查看全部', 'すべて見る', 'See all')}</a></div>
    <div class="stamps">${got.slice(0, 3).map(b => bgStamp(b)).join('')}${bgNext().slice(0, 3).map(x => bgStamp(x.b, x.v)).join('')}</div></section>`);
}
// 「我的 → 成就印章」：总数、快拿到的、最近 12 枚或按分类看（下拉菜单）
let bgCat = 'got';
function stampsPage() {
  checkBadges();
  const got = bgGot(), next = bgNext().filter(x => x.v > 0).slice(0, 3);
  if (!got.length && bgCat === 'got') bgCat = 'days';
  const n = c => { const l = BADGES.filter(b => b.cat === c); return `${l.filter(b => S.badges[b.id]).length} / ${l.length}`; };
  const p = h(`<section class="panel stamps-pg"><div class="row between"><h2>${tje('成就印章', 'スタンプ', 'Stamps')}</h2><b class="stamps-n">${got.length}<small> / ${BADGES.length}</small></b></div>
    <div class="stamp-p big"><i style="width:${Math.round(got.length / BADGES.length * 100)}%"></i></div>
    ${next.length ? `<h3>${tje('快拿到了', 'もうすぐ', 'Almost there')}</h3><div class="stamps">${next.map(x => bgStamp(x.b, x.v)).join('')}</div>` : ''}
    <div class="stamps-sel">${coSel(tje('分类', 'カテゴリー', 'Category'), [['got', tje('最近拿到的', '最近獲得したもの', 'Recently earned')], ...BG_CATS.map(c => [c[0], `${tje(c[1], c[2], c[3])}（${n(c[0])}）`])], bgCat, 'data-cat')}</div>
    <div class="stamps" data-list></div></section>`);
  const list = p.querySelector('[data-list]'), draw = () => { list.innerHTML = bgCat === 'got' ? bgGot().slice(0, 12).map(b => bgStamp(b)).join('') : bgRun(() => BADGES.filter(b => b.cat === bgCat).map(b => bgStamp(b, Math.min(b.val(), b.n))).join('')); };
  p.querySelector('[data-cat]').onchange = e => { bgCat = e.target.value; draw(); };
  draw();
  return p;
}
