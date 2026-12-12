// 单词的语法信息，给刚开始学的人看：词类标签（点开有说明）、常用变形 + 全部变形表、自他动词对、汉字拆解（点开看汉字卡）、音调说明、罗马字。
// 数据：verbinfo.js（tools/build_word_info.py 从 JMdict 生成：VERB_INFO、JITA、KANJI_SC）；变形规则在 conj.js（conjOne）。
// 词典 dict.json、dict-more 的词性第 4 项：动词写成「@代码」，用法标签写在「#」后面。
// 代码：1 一类（五段）2 二类（一段）k 三类（カ变）s 三类（サ变）n 名词＋する；t 他动词 i 自动词 b 自他两用；ai い形容词 an な形容词；#uk,hon… 用法
const verbCode = (w, r) => (typeof VERB_INFO !== 'undefined' && VERB_INFO[`${w}|${r}`]) || '';
const jmCode = p => { const [b, lab] = String(p || '').split('#'); const t = b[0] === '@' ? b.slice(1) : b === 'い形容词' ? 'ai' : b === 'な形容词' ? 'an' : ''; return t + (lab ? '#' + lab : ''); };
const jmPos = p => { const b = String(p || '').split('#')[0]; return b && b[0] !== '@' && b !== 'い形容词' && b !== 'な形容词' ? b : ''; };
const WLAB = {
  uk: ['通常写假名', '普通はかな書き', 'usually written in kana'], hon: ['尊敬语', '尊敬語', 'honorific'], hum: ['谦让语', '謙譲語', 'humble'], pol: ['礼貌语', '丁寧語', 'polite'],
  col: ['口语', '口語', 'colloquial'], sl: ['俚语', '俗語', 'slang'], arch: ['古语', '古語', 'archaic'], on: ['拟声拟态词', '擬音語・擬態語', 'onomatopoeia'],
  yoji: ['四字熟语', '四字熟語', 'four-character idiom'], id: ['惯用语', '慣用句', 'idiom'], prov: ['谚语', 'ことわざ', 'proverb'], abbr: ['略语', '略語', 'abbreviation'],
  lit: ['书面语', '書き言葉', 'formal / literary'], chn: ['儿语', '幼児語', "children's word"], vul: ['粗俗语', '卑語', 'vulgar'], der: ['贬义', '軽蔑語', 'derogatory'],
};
const wcType = code => String(code || '').split('#')[0];
const wcLabs = code => (String(code || '').split('#')[1] || '').split(',').filter(x => WLAB[x]);
// 标签（每个都能点，点开是说明）
function verbTag(code) {
  if (!code) return '';
  const typ = wcType(code), g = typ[0], t = typ.slice(1);
  const G = { 1: tje('一类动词（五段）', '五段動詞（1グループ）', 'Group 1 verb (godan)'), 2: tje('二类动词（一段）', '一段動詞（2グループ）', 'Group 2 verb (ichidan)'),
    k: tje('三类动词（カ变）', 'カ変動詞（3グループ）', 'Group 3 verb (kuru)'), s: tje('三类动词（サ变）', 'サ変動詞（3グループ）', 'Group 3 verb (suru)'), n: tje('可加する（三类）', 'する動詞（3グループ）', 'suru verb (Group 3)') }[g];
  const T = G && { t: tje('他动词', '他動詞', 'transitive'), i: tje('自动词', '自動詞', 'intransitive'), b: tje('自他动词', '自他動詞', 'transitive & intransitive') }[t];
  const A = { ai: tje('い形容词', 'い形容詞', 'い-adjective'), an: tje('な形容词', 'な形容詞', 'な-adjective') }[typ];
  const b = (key, cls, text) => `<button type="button" class="tag vtag ${cls}" data-wtip="${key}" aria-label="${esc(text)}：${tj('说明', '説明', 'what is this?')}">${esc(text)}<span class="vtag-q" aria-hidden="true">?</span></button>`;
  return (G ? b('g' + g, `vg-${g}`, G) + (T ? b('t' + t, `vt-${t}`, T) : '') : '')
    + (A ? b(typ, `va-${typ}`, A) : '')
    + wcLabs(code).map(x => b(x, `vl vl-${x}`, tje(...WLAB[x]))).join('');
}
// 标签说明（中文、英文；日语界面看中文）
const WTIP = {
  g1: ['一类动词（五段动词）', `词尾是「う段」假名：う・く・ぐ・す・つ・ぬ・ぶ・む・る。变形时词尾在「あ・い・う・え・お」五段之间变，所以叫五段动词。
    <p class="wt-eg" lang="ja">書く → 書<b>き</b>ます・書<b>か</b>ない・書<b>け</b>る・書<b>こ</b>う</p>
    <p><b>怎么认：</b>不是「る」结尾的都是一类；「る」结尾、る 前面是 あ・う・お 段的（分かる、作る、乗る）也是一类。</p>
    <p><b>小心：</b>帰る、入る、走る、知る、切る、要る、減る、喋る 看起来像二类，其实是一类：帰ります、帰らない。</p>
    <p><b>て形・た形：</b>う・つ・る → って，む・ぶ・ぬ → んで，く → いて，ぐ → いで，す → して。例外：行く → 行って。</p>`,
    'Group 1 verbs (godan)', `End in an u-sound kana: う・く・ぐ・す・つ・ぬ・ぶ・む・る. The last kana moves through the a-i-u-e-o row ("five steps").
    <p class="wt-eg" lang="ja">書く → 書<b>き</b>ます・書<b>か</b>ない・書<b>け</b>る・書<b>こ</b>う</p>
    <p><b>How to spot:</b> anything not ending in る is Group 1. る-verbs whose kana before る is an a / u / o sound (分かる, 作る, 乗る) are Group 1 too.</p>
    <p><b>Watch out:</b> 帰る, 入る, 走る, 知る, 切る, 要る, 減る, 喋る look like Group 2 but are Group 1: 帰ります, 帰らない.</p>
    <p><b>Te / ta form:</b> う・つ・る → って, む・ぶ・ぬ → んで, く → いて, ぐ → いで, す → して. Exception: 行く → 行って.</p>`],
  g2: ['二类动词（一段动词）', `词尾是「い段或え段假名 ＋ る」：見る（み・る）、食べる（たべ・る）。变形最简单：去掉「る」直接加。
    <p class="wt-eg" lang="ja">食べる → 食べます・食べない・食べて・食べた・食べられる</p>
    <p>可能形和被动形都是「〜られる」，口语里可能形常说成「〜れる」（食べれる，"去ら抜き"）。</p>`,
    'Group 2 verbs (ichidan)', `End in an i- or e-sound kana + る: 見る (mi-ru), 食べる (tabe-ru). The easiest group: drop る and add the ending.
    <p class="wt-eg" lang="ja">食べる → 食べます・食べない・食べて・食べた・食べられる</p>
    <p>Potential and passive are both 〜られる; in casual speech the potential is often shortened to 〜れる (食べれる).</p>`],
  gk: ['三类动词（カ变：来る）', `只有「来る（くる）」一个。汉字不变，读音变，要单独记：
    <p class="wt-eg" lang="ja">来る（くる）→ 来ます（きます）・来ない（こない）・来て（きて）・来た（きた）・来られる（こられる）・来い（こい）</p>`,
    'Group 3: 来る (kuru)', `Only 来る. The kanji stays, the reading changes — just memorise it:
    <p class="wt-eg" lang="ja">来る (kuru) → 来ます (kimasu)・来ない (konai)・来て (kite)・来た (kita)・来られる (korareru)・来い (koi)</p>`],
  gs: ['三类动词（サ变：する）', `「する」和「〜する」结尾的动词，变形不规则：
    <p class="wt-eg" lang="ja">する → します・しない・して・した・できる（可能）・される（被动）・させる（使役）</p>`,
    'Group 3: する (suru)', `する and verbs ending in 〜する are irregular:
    <p class="wt-eg" lang="ja">する → します・しない・して・した・できる (can)・される (passive)・させる (causative)</p>`],
  gn: ['名词 ＋ する', `这个词本身是名词，后面加「する」就成了动词，变形和する一样：
    <p class="wt-eg" lang="ja">勉強（学习）→ 勉強する → 勉強します・勉強しない・勉強できる</p>
    <p>也可以说「勉強をする」。很多两个汉字的名词（電話、運動、料理、旅行）都能这样用。</p>`,
    'Noun + する', `A noun that becomes a verb by adding する, then conjugates like する:
    <p class="wt-eg" lang="ja">勉強 (study) → 勉強する → 勉強します・勉強しない・勉強できる</p>
    <p>勉強をする also works. Many two-kanji nouns (電話, 運動, 料理, 旅行) work this way.</p>`],
  tt: ['他动词', `有动作对象，对象后面用「を」，表示"某人有意去做某事"。
    <p class="wt-eg" lang="ja">ドア<b>を</b>開ける（开门）・電気<b>を</b>消す（关灯）</p>
    <p>状态用「〜てある」：窓が開けてある（窗户被人打开着，有人有意这么做）。</p>
    <p>很多他动词都有对应的自动词（開ける／開く），成对记最有效。</p>`,
    'Transitive verbs', `Take a direct object marked with を — someone does something to something.
    <p class="wt-eg" lang="ja">ドア<b>を</b>開ける (open the door)・電気<b>を</b>消す (turn off the light)</p>
    <p>For a resulting state use 〜てある: 窓が開けてある (the window has been opened — on purpose, by someone).</p>
    <p>Many have an intransitive partner (開ける / 開く) — learn them as pairs.</p>`],
  ti: ['自动词', `没有动作对象，主语用「が」，表示"事情自己发生、状态自己变化"。
    <p class="wt-eg" lang="ja">ドア<b>が</b>開く（门开了）・電気<b>が</b>消える（灯灭了）</p>
    <p>状态用「〜ている」：ドアが開いている（门开着）。</p>
    <p>注意：表示移动的自动词，经过的地方也用「を」：道を歩く、橋を渡る、家を出る。</p>`,
    'Intransitive verbs', `No object; the subject takes が — something happens or changes by itself.
    <p class="wt-eg" lang="ja">ドア<b>が</b>開く (the door opens)・電気<b>が</b>消える (the light goes out)</p>
    <p>For a state use 〜ている: ドアが開いている (the door is open).</p>
    <p>Note: movement verbs mark the place you pass through with を even though they are intransitive: 道を歩く, 橋を渡る, 家を出る.</p>`],
  tb: ['自他动词', '这个动词既能当自动词用（〜が），也能当他动词用（〜を），看句子判断。例：窓が開く／窓を開く（ひらく）。',
    'Transitive & intransitive', 'This verb can be used both ways — with が (intransitive) or with を (transitive). Tell from the sentence, e.g. 窓が開く / 窓を開く (ひらく).'],
  ai: ['い形容词', `以「い」结尾，直接放在名词前面：高い山（高山）。
    <p class="wt-eg" lang="ja">高い → 高くない（否定）・高かった（过去）・高くて（连接）・高く（修饰动词）・高さ（高度）</p>
    <p><b>小心：</b>いい 变形用「よ」：よくない、よかった。きれい、きらい、ゆうめい 虽然以い结尾，其实是な形容词。</p>
    <p>礼貌说法直接加です：高いです、高くないです、高かったです（不能说"高いでした"）。</p>`,
    'い-adjectives', `End in い and go straight before a noun: 高い山 (a high mountain).
    <p class="wt-eg" lang="ja">高い → 高くない (not)・高かった (past)・高くて (and…)・高く (adverb)・高さ (height)</p>
    <p><b>Watch out:</b> いい uses よ: よくない, よかった. きれい, きらい, ゆうめい end in い but are な-adjectives.</p>
    <p>Polite: just add です — 高いです, 高くないです, 高かったです (never 高いでした).</p>`],
  an: ['な形容词', `放在名词前面要加「な」：静かな部屋（安静的房间）。
    <p class="wt-eg" lang="ja">静か → 静かだ・静かじゃない・静かだった・静かで（连接）・静かに（修饰动词）</p>
    <p>变形和名词一样用「だ／です」。很多な形容词也能当名词用（元気、自由、大切）。</p>`,
    'な-adjectives', `Need な before a noun: 静かな部屋 (a quiet room).
    <p class="wt-eg" lang="ja">静か → 静かだ・静かじゃない・静かだった・静かで (and…)・静かに (adverb)</p>
    <p>They conjugate with だ / です like nouns. Many can also be used as nouns (元気, 自由, 大切).</p>`],
  uk: ['通常写假名', '这个词有汉字写法，但平时一般只写假名（汉字很少见、很难，或显得生硬）。自己写的时候用假名更自然。',
    'Usually written in kana', 'The word has a kanji spelling, but it is normally written in kana — the kanji is rare, hard or looks stiff. Use kana when you write it.'],
  hon: ['尊敬语', '抬高对方的说法，用在客人、上司、长辈的动作上，<b>不能用在自己身上</b>。<p class="wt-eg" lang="ja">いらっしゃる（来・去・在）・召し上がる（吃・喝）・おっしゃる（说）・ご覧になる（看）</p>',
    'Honorific (sonkeigo)', 'Raises the other person: use it for what customers, bosses and elders do — <b>never for yourself</b>.<p class="wt-eg" lang="ja">いらっしゃる (come / go / be)・召し上がる (eat / drink)・おっしゃる (say)・ご覧になる (see)</p>'],
  hum: ['谦让语', '放低自己的说法，用在自己（或自己公司）的动作上，间接表示对对方的尊敬。<p class="wt-eg" lang="ja">参る（去・来）・申す（说）・いただく（吃・收到）・拝見する（看）</p>',
    'Humble (kenjougo)', 'Lowers yourself: use it for what you (or your company) do, to show respect to the listener.<p class="wt-eg" lang="ja">参る (go / come)・申す (say)・いただく (eat / receive)・拝見する (see)</p>'],
  pol: ['礼貌语', '客气、有礼貌的说法，什么场合都能用。例：ございます、です・ます。', 'Polite (teineigo)', 'A courteous form that fits any situation, e.g. ございます, です / ます.'],
  col: ['口语', '日常说话用的说法，正式文章、书面场合少用。', 'Colloquial', 'Everyday spoken Japanese; avoid it in formal writing.'],
  sl: ['俚语', '网络、年轻人或某个圈子里的说法。熟人之间可以用，正式场合别用。', 'Slang', 'Internet / youth / in-group language. Fine with friends, not in formal situations.'],
  arch: ['古语', '旧的说法，现在很少用，多见于古文、时代剧、小说或固定说法里。', 'Archaic', 'An old word — rare today except in classical texts, period dramas, novels or set phrases.'],
  on: ['拟声拟态词', '模仿声音（わんわん、ざあざあ）或状态、感觉（ぴかぴか、どきどき）的词。日语里特别多，口语很常用，常和「と」「する」一起用：どきどきする。',
    'Onomatopoeia', 'Words that imitate sounds (わんわん, ざあざあ) or describe states and feelings (ぴかぴか, どきどき). Very common in speech, often with と or する: どきどきする.'],
  yoji: ['四字熟语', '四个汉字组成的固定说法，类似中文成语，读音一般用音读。例：一石二鳥（一举两得）。', 'Four-character idiom (yojijukugo)', 'A fixed four-kanji expression, like a Chinese chengyu, e.g. 一石二鳥 (kill two birds with one stone).'],
  id: ['惯用语', '固定搭配，意思不能只看字面。例：顔が広い（交际广）。', 'Idiom', 'A set phrase whose meaning is not literal, e.g. 顔が広い (to know a lot of people).'],
  prov: ['谚语', '流传下来的固定说法，讲道理或生活经验。例：猿も木から落ちる（智者千虑，必有一失）。', 'Proverb', 'A traditional saying, e.g. 猿も木から落ちる (even monkeys fall from trees).'],
  abbr: ['略语', '较长说法的简称。例：コンビニ ＝ コンビニエンスストア。', 'Abbreviation', 'A shortened form, e.g. コンビニ = コンビニエンスストア.'],
  lit: ['书面语', '多用于文章、新闻、正式场合，日常说话里显得生硬。', 'Formal / literary', 'Mostly in writing, news and formal settings; sounds stiff in conversation.'],
  chn: ['儿语', '对小孩说或小孩说的话。', "Children's word", 'Used by or to small children.'],
  vul: ['粗俗语', '不礼貌、粗俗的说法，了解意思就好，最好别用。', 'Vulgar', 'Crude language — good to understand, better not to use.'],
  der: ['贬义', '带有看不起对方的意思，小心使用。', 'Derogatory', 'Looks down on someone; be careful with it.'],
};
// 通用的说明浮层（标签说明、汉字卡、音调说明都用它）
function infoSheet(title, html, cls = '') {
  const m = h(`<div class="ask-mask info-mask" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="ask-box info-box ${cls}">
    <div class="row between"><b class="info-t">${title}</b><button class="ws-x" type="button" data-x aria-label="${tj('关闭', '閉じる', 'Close')}">×</button></div>
    <div class="info-body">${html}</div></div></div>`);
  const close = () => { m.remove(); removeEventListener('keydown', esc_); removeEventListener('hashchange', close); };
  const esc_ = e => { if (e.key === 'Escape') close(); };
  addEventListener('hashchange', close);   // 换页面时一起关掉，不会盖在下一页上
  m.onclick = e => { if (e.target === m || e.target.closest('[data-x], a[href^="#"]')) close(); };
  addEventListener('keydown', esc_);
  document.body.append(m);
  m.querySelector('[data-x]').focus();
  return m;
}
function wtipSheet(key) {
  const t = WTIP[key]; if (!t) return;
  const EN = typeof uiEn === 'function' && uiEn();
  const quiz = /^g/.test(key) ? ['group', tj('动词分类练习 ›', '動詞グループの練習 ›', 'Practise verb groups ›')] : /^t/.test(key) ? ['jita', tj('自他动词练习 ›', '自動詞・他動詞の練習 ›', 'Practise verb pairs ›')] : null;
  infoSheet(esc(EN ? t[2] : t[0]), (EN ? t[3] : t[1]) + (quiz && (S.track || 'ja') === 'ja' ? `<p><a class="btn soft" href="#conj/${quiz[0]}">${quiz[1]}</a></p>` : ''));
}

// 罗马字（黑本式，长音照假名写：こうこう → koukou；设置里打开才显示）
const ROMA_K = { あ: 'a', い: 'i', う: 'u', え: 'e', お: 'o', か: 'ka', き: 'ki', く: 'ku', け: 'ke', こ: 'ko', さ: 'sa', し: 'shi', す: 'su', せ: 'se', そ: 'so', た: 'ta', ち: 'chi', つ: 'tsu', て: 'te', と: 'to', な: 'na', に: 'ni', ぬ: 'nu', ね: 'ne', の: 'no', は: 'ha', ひ: 'hi', ふ: 'fu', へ: 'he', ほ: 'ho', ま: 'ma', み: 'mi', む: 'mu', め: 'me', も: 'mo', や: 'ya', ゆ: 'yu', よ: 'yo', ら: 'ra', り: 'ri', る: 'ru', れ: 're', ろ: 'ro', わ: 'wa', ゐ: 'i', ゑ: 'e', を: 'o', ん: 'n',
  が: 'ga', ぎ: 'gi', ぐ: 'gu', げ: 'ge', ご: 'go', ざ: 'za', じ: 'ji', ず: 'zu', ぜ: 'ze', ぞ: 'zo', だ: 'da', ぢ: 'ji', づ: 'zu', で: 'de', ど: 'do', ば: 'ba', び: 'bi', ぶ: 'bu', べ: 'be', ぼ: 'bo', ぱ: 'pa', ぴ: 'pi', ぷ: 'pu', ぺ: 'pe', ぽ: 'po', ゔ: 'vu',
  ぁ: 'a', ぃ: 'i', ぅ: 'u', ぇ: 'e', ぉ: 'o', ゃ: 'ya', ゅ: 'yu', ょ: 'yo', ゎ: 'wa' };
function kanaRoma(s) {
  const k = String(s || '').replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60)); let out = '';
  for (let i = 0; i < k.length; i++) {
    const c = k[i], n = k[i + 1];
    if (c === 'っ') { const nx = kanaRoma(k.slice(i + 1, i + 3)); out += nx ? (nx.startsWith('ch') ? 't' : nx[0]) : ''; continue; }
    if (c === 'ー') { const v = out.match(/[aiueo]$/); out += v ? v[0] : '-'; continue; }
    if (c === 'ん') { out += /^[aiueoy]/.test(ROMA_K[n] || '') ? "n'" : 'n'; continue; }
    let r = ROMA_K[c];
    if (r == null) { out += /[\s　]/.test(c) ? ' ' : /[、。・]/.test(c) ? '' : c; continue; }
    if ('ゃゅょ'.includes(n || '-') && /i$/.test(r)) { r = /^(shi|chi|ji)$/.test(r) ? r.slice(0, -1) + ROMA_K[n].slice(1) : r.slice(0, -1) + ROMA_K[n]; i++; }
    else if ('ぁぃぅぇぉ'.includes(n || '-') && /^(fu|vu|te|de|tsu|u|chi|shi|ji)$/.test(r)) { r = (r === 'te' || r === 'de' ? r[0] : r === 'u' ? 'w' : r.replace(/[iu]$/, '')) + ROMA_K[n]; if (r === 'wu') r = 'u'; i++; }
    out += r;
  }
  return out;
}
const romaOn = () => !!S.romaji && (S.track || 'ja') === 'ja';
const romaHTML = r => romaOn() && r && /[ぁ-ゟ゠-ヿ]/.test(r) ? `<span class="roma" lang="en">${esc(kanaRoma(r))}</span>` : '';

// 会员分层（vip.js 的会员说明一致）：N5、N4 的词免费看全部变形、听变形录音；N3 以上的词和词典里 JLPT 以外的词是会员内容
let WI_FREE = null;
const wiFreeWord = (w, r) => { if (!WI_FREE) { WI_FREE = new Set(); for (const L of ['N5', 'N4']) (VOCAB[L] || []).forEach(v => WI_FREE.add(`${v.w}|${v.r}`)); } return WI_FREE.has(`${w}|${r}`); };
const wiMember = () => typeof isMember === 'function' && isMember('ja');
const wiFull = (w, r) => wiMember() || wiFreeWord(w, r);
function wiUpsell(msg, daily) {   // daily：每天的免费次数用完了（按钮写「明天再来」）；其余是会员内容（「以后再说」）
  if (daily && typeof qUpsell === 'function') return qUpsell(msg);
  if (typeof askSheet === 'function') askSheet(msg, [[false, tje('以后再说', 'あとで', 'Not now')], [true, tje('了解会员', 'メンバーについて', 'About membership'), 'pri']]).then(v => { if (v) location.hash = '#vip'; });
}

// 变形：动词的类型（conj.js 用的 g 五段、i 一段、s サ变、k カ变）
const ARU_SP = /(くださ|いらっしゃ|おっしゃ|なさ|ござ)る$/;   // ます形是「〜います」的特殊五段（くださいます、いらっしゃいます）
const NO_VOL = /^(ある|わかる|できる|みえる|きこえる)$/;      // 不能"有意去做"的动词：没有可能形、命令形、被动、使役
function conjKind(w, r, code) {
  const typ = wcType(code); if (!typ || typeof conjOne !== 'function') return null;
  let W = w, R = r, K = { 1: 'g', 2: 'i', k: 'k', s: 's', n: 's' }[typ[0]];
  if (typ[0] === 'n') { W = w + 'する'; R = r + 'する'; }
  if (K === 's' && !R.endsWith('する') || K === 'k' && !R.endsWith('くる') || K === 'g' && !/[うくぐすつぬぶむる]$/.test(R) || K === 'i' && !R.endsWith('る')) K = '';
  return K ? { K, W, R } : null;
}
// 常用的 4 种（卡片上直接显示）
function conjForms(w, r, code) {
  const typ = wcType(code), c = conjKind(w, r, code);
  if (c) return [['masu', tje('ます形', 'ます形', 'polite (masu)')], ['te', tje('て形', 'て形', 'te-form')], ['nai', tje('ない形', 'ない形', 'negative (nai)')], ['ta', tje('た形', 'た形', 'past (ta)')]]
    .map(([f, n]) => { let x = conjOne(c.W, c.R, c.K, f); if (f === 'masu' && c.K === 'g' && ARU_SP.test(c.R)) x = x.map(s => s.replace(/ります$/, 'います')); return [n, x[0], x[1]]; });
  if (typ === 'ai' && /い$/.test(r)) return [['kunai', tje('否定', '否定', 'negative')], ['katta', tje('过去', '過去', 'past')], ['ku', tje('〜く（修饰动词）', '〜く（連用形）', 'adverb (〜く)')]].map(([f, n]) => { const x = conjOne(w, r, 'a', f); return [n, x[0], x[1]]; });
  if (typ === 'an') return [[tje('否定', '否定', 'negative'), 'じゃない'], [tje('过去', '過去', 'past'), 'だった'], [tje('修饰名词', '名詞の前', 'before a noun'), 'な']].map(([n, t]) => [n, w + t, r + t]);
  return null;
}
// 全部变形：[名称, 写法, 读音, 用法说明]
function conjAll(w, r, code) {
  const typ = wcType(code), c = conjKind(w, r, code);
  const add = (b, s) => [b[0] + s, b[1] + s];
  const N = (zh, ja, en) => tje(zh, ja, en);
  if (c) {
    const { K, W, R } = c, sp = K === 'g' && ARU_SP.test(R), nv = NO_VOL.test(R);
    const one = f => { let x = conjOne(W, R, K, f); if (f === 'masu' && sp) x = x.map(s => s.replace(/ります$/, 'います')); return x; };
    const masu = one('masu'), stemM = masu.map(s => s.slice(0, -2)), nai = one('nai'), stemN = nai.map(s => s.slice(0, -2)), ta = one('ta');
    const imp = K === 'g' ? (sp ? stemM : [W.slice(0, -1) + G_ROW[R.slice(-1)][2], R.slice(0, -1) + G_ROW[R.slice(-1)][2]])
      : K === 'i' ? add(stemM, 'ろ') : K === 's' ? [W.slice(0, -2) + 'しろ', R.slice(0, -2) + 'しろ'] : [W.endsWith('来る') ? W.slice(0, -1) + 'い' : W.slice(0, -2) + 'こい', R.slice(0, -2) + 'こい'];
    const pas = K === 'g' ? add(stemN, 'れる') : K === 'i' ? add(stemM, 'られる') : K === 's' ? [W.slice(0, -2) + 'される', R.slice(0, -2) + 'される'] : add(stemN, 'られる');
    const cau = K === 'g' ? add(stemN, 'せる') : K === 'i' ? add(stemM, 'させる') : K === 's' ? [W.slice(0, -2) + 'させる', R.slice(0, -2) + 'させる'] : add(stemN, 'させる');
    return [
      [N('辞书形', '辞書形', 'dictionary form'), [W, R], N('原形，简体的现在、将来', '基本の形（普通体の現在・未来）', 'plain present / future')],
      [N('ます形', 'ます形', 'polite'), masu, N('礼貌的现在、将来', '丁寧な現在・未来', 'polite present / future')],
      [N('ません', 'ません', 'polite negative'), add(stemM, 'ません'), N('礼貌的否定', '丁寧な否定', "polite: don't / won't")],
      [N('ました', 'ました', 'polite past'), add(stemM, 'ました'), N('礼貌的过去', '丁寧な過去', 'polite: did')],
      [N('ませんでした', 'ませんでした', 'polite past negative'), add(stemM, 'ませんでした'), N('礼貌的过去否定', '丁寧な過去の否定', "polite: didn't")],
      nv || sp ? null : [N('ましょう', 'ましょう', "let's"), add(stemM, 'ましょう'), N('一起……吧（邀请、提议）', '誘い・申し出', "let's … / shall I …")],
      nv || sp ? null : [N('たい形', 'たい形', 'want to'), add(stemM, 'たい'), N('想……（说别人用〜たがる）', '願望（他人は〜たがる）', 'want to … (for others: 〜たがる)')],
      [N('て形', 'て形', 'te-form'), one('te'), N('连接动作；〜てください 请…；〜ている 正在…／…着', '動作をつなぐ・〜てください・〜ている', 'joins actions; 〜てください please…; 〜ている is …ing')],
      [N('た形', 'た形', 'past'), ta, N('简体的过去；〜たことがある 做过…', '普通体の過去・〜たことがある', 'plain past; 〜たことがある have done')],
      [N('ない形', 'ない形', 'negative'), nai, N('简体的否定；〜ないでください 请不要…', '普通体の否定・〜ないでください', "plain negative; 〜ないでください please don't")],
      [N('なかった', 'なかった形', 'past negative'), one('nakatta'), N('简体的过去否定', '普通体の過去の否定', "plain: didn't")],
      nv ? null : [N('可能形', '可能形', 'potential'), sp ? null : one('pot'), N('能…、会…（对象常用が）', 'できる（対象は「が」が多い）', 'can … (object often takes が)')],
      nv || sp ? null : [N('意向形', '意向形', 'volitional'), one('vol'), N('简体的"…吧"；〜ようと思う 打算…', '「〜しよう」・〜ようと思う', "plain let's; 〜ようと思う I'm thinking of …")],
      [N('ば形', '仮定形（ば）', 'conditional (ba)'), one('ba'), N('如果…就…', 'もし〜なら', 'if …')],
      [N('たら', 'たら形', 'conditional (tara)'), add(ta, 'ら'), N('如果…、…之后（口语最常用）', 'もし〜／〜したあとで', 'if … / when … (most common in speech)')],
      nv ? null : [N('命令形', '命令形', 'imperative'), imp, N('命令（很不客气，多见于口号、标语、比赛加油）', '命令（強い言い方）', 'command (very blunt; signs, slogans, cheering)')],
      nv || sp ? null : [N('禁止形', '禁止形', 'prohibitive'), add([W, R], 'な'), N('不许…（很不客气）', '禁止（強い言い方）', "don't! (very blunt)")],
      nv || sp ? null : [N('受身形', '受身形', 'passive'), pas, N('被…（〜に〜られる）', '受け身（〜に〜られる）', 'be …ed (by 〜に)')],
      nv || sp ? null : [N('使役形', '使役形', 'causative'), cau, N('让／叫（某人）…', '人に〜させる', 'make / let someone …')],
    ].filter(x => x && x[1]);
  }
  if (typ === 'ai' && /い$/.test(r)) {
    const a = f => conjOne(w, r, 'a', f), ku = a('ku'), stem = ku.map(s => s.slice(0, -1)), katta = a('katta'), kunai = a('kunai');
    return [
      [N('原形', '基本形', 'plain'), [w, r], N('直接修饰名词：高い山', '名詞の前にそのまま：高い山', 'goes straight before a noun: 高い山')],
      [N('です', 'です', 'polite'), add([w, r], 'です'), N('礼貌说法', '丁寧', 'polite')],
      [N('否定', '否定', 'negative'), kunai, N('不…', '〜くない', 'not …')],
      [N('否定（礼貌）', '否定（丁寧）', 'polite negative'), add(kunai, 'です'), N('也说〜くありません', '〜くありません とも言う', 'also 〜くありません')],
      [N('过去', '過去', 'past'), katta, N('（以前）很…', '〜かった', 'was …')],
      [N('过去（礼貌）', '過去（丁寧）', 'polite past'), add(katta, 'です'), N('不能说〜いでした', '〜いでした は×', 'never 〜いでした')],
      [N('过去否定', '過去の否定', 'past negative'), a('kunakatta'), N('（以前）不…', '〜くなかった', "wasn't …")],
      [N('て形', 'て形', 'te-form'), a('kute'), N('连接：又…又…，因为…', 'つなぐ：〜くて', 'joins: … and …; because …')],
      [N('副词', '連用形（〜く）', 'adverb'), ku, N('修饰动词：早く起きる', '動詞の前：早く起きる', 'before a verb: 早く起きる (get up early)')],
      [N('〜くなる', '〜くなる', 'become'), add(ku, 'なる'), N('变得…', '変化', 'become …')],
      [N('ば形', '仮定形（ば）', 'conditional'), a('kereba'), N('如果…', 'もし〜なら', 'if …')],
      [N('たら', 'たら', 'conditional (tara)'), add(katta, 'ら'), N('如果…', 'もし〜なら', 'if …')],
      [N('〜そう', '〜そう', 'looks …'), add(stem, r === 'ない' || w === '無い' ? 'さそう' : 'そう'), N('看起来…（いい→よさそう）', '見た目から（いい→よさそう）', 'looks … (いい → よさそう)')],
      [N('名词化', '名詞化（〜さ）', 'noun'), add(stem, 'さ'), N('…的程度：高さ（高度）', '程度：高さ', 'degree: 高さ (height)')],
    ];
  }
  if (typ === 'an') {
    const a = s => [w + s, r + s];
    return [
      [N('原形', '基本形', 'plain'), a('だ'), N('简体句尾', '普通体', 'plain sentence ending')],
      [N('です', 'です', 'polite'), a('です'), N('礼貌说法', '丁寧', 'polite')],
      [N('修饰名词', '名詞の前', 'before a noun'), a('な'), N('静かな部屋', '静かな部屋', '静かな部屋 (a quiet room)')],
      [N('否定', '否定', 'negative'), a('じゃない'), N('书面说〜ではない', '書き言葉は〜ではない', 'written: 〜ではない')],
      [N('否定（礼貌）', '否定（丁寧）', 'polite negative'), a('じゃありません'), N('也说〜じゃないです、〜ではありません', '〜じゃないです・〜ではありません', 'also 〜じゃないです / 〜ではありません')],
      [N('过去', '過去', 'past'), a('だった'), N('（以前）很…', '〜だった', 'was …')],
      [N('过去（礼貌）', '過去（丁寧）', 'polite past'), a('でした'), N('礼貌的过去', '丁寧な過去', 'polite past')],
      [N('过去否定', '過去の否定', 'past negative'), a('じゃなかった'), N('（以前）不…', '〜じゃなかった', "wasn't …")],
      [N('て形', 'て形', 'te-form'), a('で'), N('连接：又…又…，因为…', 'つなぐ：〜で', 'joins: … and …; because …')],
      [N('副词', '連用形（〜に）', 'adverb'), a('に'), N('修饰动词：静かに話す', '動詞の前：静かに話す', 'before a verb: 静かに話す (speak quietly)')],
      [N('〜になる', '〜になる', 'become'), a('になる'), N('变得…', '変化', 'become …')],
      [N('なら', 'なら', 'conditional'), a('なら'), N('如果…', 'もし〜なら', 'if …')],
      [N('〜そう', '〜そう', 'looks …'), a('そう'), N('看起来…', '見た目から', 'looks …')],
    ];
  }
  return null;
}
function conjHTML(w, r, code, full) {
  const F = conjForms(w, r, code); if (!F) return '';
  const ok = wiFull(w, r), A = full && ok ? conjAll(w, r, code) : null;
  const lockAll = full && !ok && conjAll(w, r, code);
  return `<div class="wconj" aria-label="${tj('常用变形', '主な活用', 'Common forms')}">${F.map(([n, W, R]) => `<span class="wc"${ok ? ` data-cr="${esc(R)}"` : ''}><small>${esc(n)}</small><b class="furi" lang="ja">${jrWord(W, R)}</b>${romaHTML(R)}</span>`).join('')}</div>`
    + (A ? `<details class="wconj-all"><summary>${tj(`全部变形（${A.length} 种）`, `すべての活用（${A.length}）`, `All ${A.length} forms`)}</summary>
      <table class="wconj-t"><tbody>${A.map(([n, [W, R], note]) => `<tr><th>${esc(n)}</th><td><b class="furi" lang="ja">${jrWord(W, R)}</b>${romaHTML(R)}<span class="wct-n">${esc(note)}</span></td><td class="wct-s" data-cr="${esc(R)}"></td></tr>`).join('')}</tbody></table>
      ${(S.track || 'ja') === 'ja' && /^[12ksn]/.test(wcType(code)) ? `<a class="small" href="#conj">${tj('去做变形练习 ›', '活用の練習へ ›', 'Practise conjugation ›')}</a>` : ''}</details>`
      : lockAll ? `<button type="button" class="wconj-lock" data-wi-vip="conj">${typeof vipTag === 'function' ? vipTag('inl') : '🔒'} ${tj(`全部变形（${lockAll.length} 种）和变形录音`, `すべての活用（${lockAll.length}）と音声`, `All ${lockAll.length} forms with audio`)}</button>`
      : !full && !ok ? `<button type="button" class="wconj-lock" data-wi-vip="conj">${typeof vipTag === 'function' ? vipTag('inl') : '🔒'} ${tj('变形录音', '活用の音声', 'Audio for these forms')}</button>` : '');
}
// 变形的录音：主站 ja/index-conj.json（变形练习那一批）+ 词典录音仓库的 index-conj2.json（其余形式）。页面上出现变形时才加载，有录音的形式才加朗读按钮
// index-conj2.c.json（词典录音仓库）：h = 公开的（N5、N4 的词），m = 会员的（私有存储 member-audio/ja/conj/，会员播放时要临时地址）。
// 两个都是文件名前 8 位连在一起；文件名 = sha1(读音) 前 16 位
let CONJ_AUDIO_P = null, CONJ2 = null, CONJ2M = null;
const hashSet = s => { const o = new Set(); for (let i = 0; i < (s || '').length; i += 8) o.add(s.slice(i, i + 8)); return o; };
const conjAudioIdx = () => CONJ_AUDIO_P || (CONJ_AUDIO_P = Promise.all([
  typeof audioIdx === 'function' ? audioIdx('conj').catch(() => {}) : null,
  fetch(`${AUD2}index-conj2.c.json`).then(r => (r.ok ? r.json() : null)).then(d => { if (d) { CONJ2 = hashSet(d.h); CONJ2M = hashSet(d.m); } }).catch(() => {})]));
// 'pub'：公开录音（已记进 AUDIO_IDX）；'mem'：会员录音（要先取临时地址）；''：没有
function conjAudioFile(r) {
  if (AUDIO_IDX[r] || (typeof HUMAN_JA !== 'undefined' && HUMAN_JA[r])) return 'pub';
  if (!CONJ2 || typeof sha1hex !== 'function') return '';
  const h = sha1hex(r);
  if (CONJ2.has(h.slice(0, 8))) { AUDIO_IDX[r] = 'ja-c/' + h.slice(0, 16) + '.mp3'; return 'pub'; }   // 记进录音目录，speak() 按读音就能找到
  return CONJ2M && CONJ2M.has(h.slice(0, 8)) && wiMember() ? 'mem' : '';
}
function conjAudioPass() {
  const els = document.querySelectorAll('[data-cr]:not([data-ca])'); if (!els.length) return;
  conjAudioIdx().then(async () => {
    const list = [...document.querySelectorAll('[data-cr]:not([data-ca])')], mem = {};
    list.forEach(el => { el.dataset.ca = '1'; const k = conjAudioFile(el.dataset.cr); el.dataset.ck = k; if (k === 'mem') mem[el.dataset.cr] = `ja/conj/${sha1hex(el.dataset.cr).slice(0, 16)}.mp3`; });
    if (Object.keys(mem).length && typeof memberSign === 'function') {   // 会员：一次要到这一页全部的临时地址，点的时候马上能放（iPhone 要求点击当下开始播放）
      const u = await memberSign(Object.values(mem)).catch(() => ({}));
      for (const [r, p] of Object.entries(mem)) if (u[p]) AUDIO_IDX[r] = u[p]; else delete mem[r];
    }
    list.forEach(el => { if (el.dataset.ck === 'pub' || (el.dataset.ck === 'mem' && mem[el.dataset.cr])) el.insertAdjacentHTML('beforeend', speakBtn(el.dataset.cr, tj('朗读', '読み上げ', 'Play'))); });
  });
}
let conjPassT = 0;
if (typeof MutationObserver !== 'undefined') new MutationObserver(() => { if (!conjPassT) conjPassT = setTimeout(() => { conjPassT = 0; conjAudioPass(); }, 60); }).observe(document.documentElement, { childList: true, subtree: true });   // 只在网页里（tools/conj_forms.js 用 Node 读这个文件）
// 自他动词对（tools/jita_pairs.txt 手工整理 + 按构词规律从 JMdict 找）：開ける（他）↔ 開く（自）
function jitaHTML(w, r) {
  const P = typeof JITA !== 'undefined' && JITA[`${w}|${r}`]; if (!P) return '';
  const me = jrWord(w, r);
  return `<div class="wpair">${P.map(([W, R, t]) => {
    const other = `<button class="link-btn" type="button" data-dict-q="${esc(W)}" lang="ja"><span class="furi">${jrWord(W, R)}</span></button>`;
    const [vi, vt] = t === 't' ? [`<span class="furi" lang="ja">${me}</span>`, other] : [other, `<span class="furi" lang="ja">${me}</span>`];
    return `<div class="wp-row"><span class="wp-h">${tj('自他成对', '自他のペア', 'Verb pair')}</span><span class="wp-p"><span class="wp-l">${tj('自', '自', 'intr.')}</span>〜<b>が</b> ${vi}</span><span class="wp-p"><span class="wp-l t">${tj('他', '他', 'tr.')}</span>〜<b>を</b> ${vt}</span></div>`;
  }).join('')}</div>`;
}
// 汉字拆解：单词里的每个汉字（kanji.js 的 KANJI_DATA）：音读・训读、意思（中文用户另外显示简体字）；点一下打开汉字卡
let KJ_INFO = null;
const kjInfo = k => {
  if (typeof KANJI_DATA === 'undefined') return null;
  if (!KJ_INFO) { KJ_INFO = {}; Object.entries(KANJI_DATA).forEach(([L, rows]) => rows.forEach(([c, on, kun, en, strokes]) => { if (!KJ_INFO[c]) KJ_INFO[c] = { L, on, kun, en, strokes }; })); }
  return KJ_INFO[k] || null;
};
const kjMeaning = k => { const x = kjInfo(k), EN = typeof uiEn === 'function' && uiEn(); if (!x) return ''; return EN || !KANJI_ZH[k] ? x.en : KANJI_ZH[k]; };
const kjSimp = k => !(typeof uiEn === 'function' && uiEn()) && typeof KANJI_SC !== 'undefined' && KANJI_SC[k] || '';
function kanjiPartsHTML(w) {
  if (!w) return '';
  const ks = [...new Set([...w].filter(c => kjInfo(c)))];
  if (!ks.length) return '';
  const few = (s, n) => { const seen = new Set(); return String(s || '').split(/[・、]/).filter(x => x && !seen.has(x.split('(')[0]) && seen.add(x.split('(')[0])).slice(0, n).join('・'); };   // 读音太多时只留前几个（ひら(く)・ひら(き)… 同一词干只留一个）
  return `<div class="kparts">${ks.map(k => {
    const x = kjInfo(k), sc = kjSimp(k);
    return `<button class="kpart" type="button" data-kw="${esc(k)}" aria-label="${esc(k)}：${tj('汉字详情', '漢字の詳細', 'kanji details')}"><b lang="ja">${esc(k)}</b><span class="kp-r" lang="ja">${esc([few(x.on, 2), few(x.kun, 2)].filter(Boolean).join(' / '))}</span><span class="kp-m">${sc ? `<span class="kp-sc">${tj('简体', '簡体字')} <b lang="zh-CN">${esc(sc)}</b></span>` : ''}${esc(String(kjMeaning(k) || '').split(/[;；,，]/).slice(0, 2).join(', '))}</span></button>`;
  }).join('')}</div>`;
}
// 汉字卡：大字笔顺动画、级别、笔画、全部读音、意思、简体字、用到这个字的单词（点了查词典）、写一写
function kanjiSheet(k) {
  const x = kjInfo(k); if (!x) { if (typeof writePad === 'function') writePad(k); return; }
  const words = (typeof wordsWith === 'function' ? wordsWith(k) : []).slice(0, 8), sc = kjSimp(k);
  const m = infoSheet(`<span lang="ja">${esc(k)}</span> <span class="tag lv">${x.L}</span>`, `
    <div class="kjs-top"><div class="kjs-big" lang="ja" data-kv>${esc(k)}</div>
      <dl class="kv kjs-kv">
        <dt>${tj('音读', '音読み', 'On')}</dt><dd lang="ja">${esc(x.on || '—')}</dd>
        <dt>${tj('训读', '訓読み', 'Kun')}</dt><dd lang="ja">${esc(x.kun || '—')}</dd>
        <dt>${tj('意思', '意味', 'Meaning')}</dt><dd>${esc(kjMeaning(k))}</dd>
        ${sc ? `<dt>${tj('简体', '簡体字')}</dt><dd lang="zh-CN">${esc(sc)}</dd>` : ''}
        <dt>${tj('笔画', '画数', 'Strokes')}</dt><dd>${esc(x.strokes || '')}</dd>
      </dl></div>
    <p class="small muted">${tj('音读是从古汉语传来的读法，多用在汉字词里（片假名表示）；训读是日语固有的读法，多用在单独一个字或带送假名的词里（平假名，括号里是送假名）。', '音読みは中国から伝わった読み方（カタカナ）、訓読みは日本語の読み方（ひらがな、括弧は送りがな）。', 'On readings came from Chinese and are used mostly in kanji compounds (shown in katakana); kun readings are native Japanese, used for words written with one kanji plus kana (hiragana; kana in brackets is okurigana).')}</p>
    ${words.length ? `<div class="eyebrow">${tj('用到这个字的单词', 'この漢字を使う単語', 'Words with this kanji')}</div><div class="kj-words">${words.map(v => `<button type="button" class="kw" data-dict-q="${esc(v.w)}"><b lang="ja" class="furi">${jrWord(v.w, v.r)}</b><span lang="ja">${esc(v.r)}</span><small>${esc(v.m)} · ${v.L}</small></button>`).join('')}</div>` : ''}
    <div class="row"><button class="btn" type="button" data-replay>▶ ${tj('看笔顺', '書き順', 'Stroke order')}</button>${typeof writePad === 'function' ? `<button class="btn soft" type="button" data-write>✍ ${tj('写一写', '書いてみる', 'Write it')}</button>` : ''}</div>`, 'kj-sheet');
  const kv = m.querySelector('[data-kv]');
  const play = () => { if (typeof strokeInto === 'function') strokeInto(kv, k); };
  play();
  m.querySelector('[data-replay]').onclick = () => { kv.textContent = k; play(); };
  const wb = m.querySelector('[data-write]'); if (wb) wb.onclick = () => { m.remove(); writePad(k, { write: true }); };
}
// 音调说明：点读音上的音调线
function pitchSheet(el) {
  const n = +((el.querySelector('.pitch-n') || {}).textContent || 0), moras = el.querySelectorAll(':scope > span:not(.pitch-n)').length;
  const type = n === 0 ? 'flat' : n === 1 ? 'head' : n === moras ? 'tail' : 'mid';
  const T = {
    flat: [tj('平板型（0）', '平板型（0）', 'Flat (heiban, 0)'), tj('第 1 拍低，从第 2 拍开始高，一直不降；后面接助词（が・を）也保持高。', '1拍目が低く、2拍目から高いまま下がらない。助詞も高いまま。', 'First mora low, then high to the end with no drop — a following particle stays high too.'), 'さくら（桜）・がっこう（学校）'],
    head: [tj('头高型（1）', '頭高型（1）', 'Head-high (atamadaka, 1)'), tj('第 1 拍高，第 2 拍开始降低。', '1拍目だけ高く、2拍目から下がる。', 'First mora high, drops from the second.'), 'ねこ（猫）・てんき（天気）'],
    mid: [tj(`中高型（${n}）`, `中高型（${n}）`, `Middle-high (nakadaka, ${n})`), tj(`第 1 拍低，第 2 拍升高，第 ${n} 拍之后降下来。`, `1拍目が低く、2拍目で上がり、${n}拍目のあとで下がる。`, `Low first, rises on the second mora, drops after mora ${n}.`), 'たまご（卵）・おかし（お菓子）'],
    tail: [tj(`尾高型（${n}）`, `尾高型（${n}）`, `Tail-high (odaka, ${n})`), tj('单词本身和平板型一样（低→高），但后面接助词时，助词变低。', '単語の中は平板型と同じだが、あとに続く助詞が下がる。', 'Sounds like flat inside the word, but a following particle drops low.'), 'はな（花）が・やま（山）が'],
  }[type];
  infoSheet(tj('音调', 'アクセント', 'Pitch accent'), `
    <div class="pitch-big" lang="ja">${el.outerHTML}</div>
    <p><b>${T[0]}</b>：${T[1]}<br><span class="small muted" lang="ja">${tj('例', '例', 'e.g.')}：${T[2]}</span></p>
    <p class="small">${tj('日语的音调是"高低"，不是"轻重"。每个拍（一个假名，拗音算一拍）不是高就是低，第 1 拍和第 2 拍一定一高一低。上面的横线表示高，折角是从这里降下来，数字表示"第几拍之后降"（0 是不降）。', '日本語のアクセントは高低アクセント。線が高い拍、折れ目が下がる所、数字は何拍目のあとで下がるか（0 は下がらない）。', 'Japanese accent is about high and low, not stress. Each mora (one kana; ゃゅょ join the one before) is high or low, and the first two morae always differ. The line above marks high morae, the corner is where it drops, and the number says after which mora it drops (0 = no drop).')}</p>
    <p class="small">${tj('同音词可以靠音调区分：', '同じ読みでもアクセントで区別：', 'Same sounds, different words:')}<span lang="ja"> はし（箸 1）・はし（橋 2）・はし（端 0）</span></p>
    <p class="small muted">${tj('音调数据：Kanjium（东京标准音），方言、个人习惯会有不同。', 'アクセント：Kanjium（東京の標準）。方言や個人差があります。', 'Pitch data: Kanjium (standard Tokyo); dialects and speakers vary.')}</p>
    ${(S.track || 'ja') === 'ja' ? `<p><a class="btn soft" href="#conj/pitch">${tj('音调练习 ›', 'アクセントの練習 ›', 'Practise pitch accent ›')}</a></p>` : ''}`);
}
// 单词的完整语法信息块：标签、变形（full：带全部变形表）、自他对、汉字拆解。mini（单词卡背面、点词弹窗）：标签、常用变形、自他对
function wordInfoHTML(w, r, code, mini) {
  const tags = code ? verbTag(code) : '';
  const body = (tags ? `<div class="vtags">${tags}</div>` : '') + conjHTML(w, r, code, !mini) + jitaHTML(w, r) + (mini ? '' : kanjiPartsHTML(w));
  // 第一次看到完整信息块时提示一次：这些都能点
  const hint = body && !mini && !(S.tips || {}).winfo ? `<div class="winfo-hint"><span>💡 ${tj('标签、汉字、读音上的音调线都可以点：点开有说明、笔顺和练习。', 'タグ・漢字・アクセントの線はタップできます。説明や書き順、練習が開きます。', 'Tags, kanji and the pitch line above the reading are all tappable — for explanations, stroke order and practice.')}</span><button type="button" class="link-btn" data-winfo-ok>${tj('知道了', 'OK', 'Got it')}</button></div>` : '';
  return body ? `<div class="winfo">${hint}${body}</div>` : '';
}
// 三种练习（从变形练习页、标签说明、音调说明进来：#conj/group、#conj/jita、#conj/pitch）
const WQ_TITLE = { group: ['动词分类练习', '動詞グループの練習', 'Verb group practice'], jita: ['自他动词练习', '自動詞・他動詞の練習', 'Verb pair practice'], pitch: ['音调练习', 'アクセントの練習', 'Pitch accent practice'] };
function wqQuestions(kind) {
  const Ls = LEVELS.slice(0, LEVELS.indexOf(S.level) + 1), pool = Ls.flatMap(L => VOCAB[L]).filter(v => v.q), cur = new Set(VOCAB[S.level].map(v => v.id));
  const pick = (arr, n) => { const a = sample(arr.filter(v => cur.has((v.v || v).id)), n), b = sample(arr.filter(v => !cur.has((v.v || v).id)), n); return [...a, ...b].slice(0, n); };   // 先出当前级别的
  const head = (t, v) => `<div class="eyebrow">${t}</div><div class="q-big" lang="ja">${esc(v.w)}</div><div class="muted"><span lang="ja">${esc(v.r)}</span> · ${esc(v.m)}</div>`;
  if (kind === 'group') {
    const G = { 1: tje('一类（五段）', '五段（1グループ）', 'Group 1 (godan)'), 2: tje('二类（一段）', '一段（2グループ）', 'Group 2 (ichidan)'), 3: tje('三类（する・来る）', 'サ変・カ変（3グループ）', 'Group 3 (suru / kuru)') };
    const verbs = pool.map(v => ({ v, c: wcType(verbCode(v.w, v.r)) })).filter(x => /^[12ks]/.test(x.c) && conjForms(x.v.w, x.v.r, x.c));
    const ru = verbs.filter(x => x.v.r.endsWith('る')), other = verbs.filter(x => !x.v.r.endsWith('る'));   // 「る」结尾的最容易分错，多出一些
    return shuffle([...pick(ru, 7), ...pick(other, 3)]).map(({ v, c }) => {
      const g = c[0] === '1' ? 1 : c[0] === '2' ? 2 : 3, masu = conjForms(v.w, v.r, c)[0];
      const why = g === 1 && v.r.endsWith('る') && /[いきぎしじちぢにひびぴみりえけげせぜてでねへべぺめれ]る$/.test(v.r)
        ? tje('以「い段／え段＋る」结尾，看起来像二类，其实是一类——这种要单独记。', '「い段・え段＋る」で終わりますが、五段動詞です。例外として覚えましょう。', 'It ends in an i/e-sound + る and looks like Group 2, but it is Group 1 — one to memorise.')
        : g === 1 ? tje('词尾在五段里变化：ます形把词尾变成い段。', '語尾が五段に活用します。ます形は語尾がい段になります。', 'The last kana changes row: for the ます form it moves to the i-row.')
        : g === 2 ? tje('去掉「る」直接加ます。', '「る」を取って「ます」を付けます。', 'Drop る and add ます.') : tje('不规则变化，要单独记。', '不規則に活用します。', 'Irregular — memorise it.');
      return makeQ(null, 'conj', [1, 2, 3].filter(x => x !== g).map(x => G[x]), G[g], { say: v.r, prompt: head(tje('这是哪一类动词？', 'どのグループの動詞？', 'Which verb group is this?'), v),
        explain: `<span lang="ja">${esc(v.w)}</span> → <b lang="ja">${esc(masu[1])}</b>　${esc(G[g])}<br><span class="small">${why}</span>` });
    });
  }
  if (kind === 'jita') {
    const by = new Map(pool.map(v => [`${v.w}|${v.r}`, v])), LB = { i: tje('自动词（〜が）', '自動詞（〜が）', 'Intransitive (〜が)'), t: tje('他动词（〜を）', '他動詞（〜を）', 'Transitive (〜を)') };
    const pairs = [];
    for (const [k, list] of Object.entries(typeof JITA !== 'undefined' ? JITA : {})) { const v = by.get(k); if (v) for (const [W, R, t] of list) pairs.push({ v, role: t === 't' ? 'i' : 't', other: [W, R] }); }   // t：对应的是他动词 → 这个词自己是自动词
    const show = (w, r) => w === r ? w : `${w}（${r}）`;
    return shuffle(pick(pairs, 10)).map((p, n) => {
      const { v, role, other } = p, vi = role === 'i' ? [v.w, v.r] : other, vt = role === 't' ? [v.w, v.r] : other;
      const explain = `<span lang="ja">〜<b>が</b> ${esc(vi[0])}</span>（${tje('自', '自', 'intr.')}）　<span lang="ja">〜<b>を</b> ${esc(vt[0])}</span>（${tje('他', '他', 'tr.')}）<br><span class="small">${tje('自动词说"事情自己发生"，他动词说"某人去做"。', '自動詞は「自然にそうなる」、他動詞は「だれかがそうする」。', 'Intransitive: it happens by itself. Transitive: someone does it.')}</span>`;
      if (n % 2) return makeQ(null, 'conj', [LB[role === 'i' ? 't' : 'i']], LB[role], { say: v.r, prompt: head(tje('自动词还是他动词？', '自動詞？他動詞？', 'Intransitive or transitive?'), v), explain });
      const d = sample(pairs.filter(x => x.v.id !== v.id && x.other[0] !== v.w), 1)[0];
      const wrong = [show(...other), ...(d ? [show(d.v.w, d.v.r), show(...d.other)] : [])];
      return makeQ(null, 'conj', distract(show(v.w, v.r), wrong), show(v.w, v.r), { optLang: 'ja', say: v.r,
        prompt: `<div class="eyebrow">${role === 't' ? tje('哪个是他动词（〜を）？', '他動詞（〜を）はどれ？', 'Which is the transitive verb (〜を)?') : tje('哪个是自动词（〜が）？', '自動詞（〜が）はどれ？', 'Which is the intransitive verb (〜が)?')}</div><div class="q-big q-mean">${esc(v.m)}</div>`, explain });
    });
  }
  // 音调：按 Kanjium（东京标准音）的型来选
  const T = { flat: tje('平板型（不降）', '平板型', 'Flat — no drop'), head: tje('头高型（第 1 拍后降）', '頭高型', 'Head-high — drops after mora 1'), mid: tje('中高型（中间降）', '中高型', 'Middle-high — drops in the middle'), tail: tje('尾高型（词尾后降）', '尾高型', 'Tail-high — drops after the last mora') };
  const words = pool.filter(v => typeof ACCENT !== 'undefined' && ACCENT && ACCENT[`${v.w}|${v.r}`] != null && !/[^ぁ-んァ-ンー]/.test(v.r)).map(v => ({ v, n: ACCENT[`${v.w}|${v.r}`], m: morae(v.r).length })).filter(x => x.m >= 2 && x.m <= 5 && x.n <= x.m);
  const typeOf = x => x.n === 0 ? 'flat' : x.n === 1 ? 'head' : x.n === x.m ? 'tail' : 'mid';
  // 平板型的词最多：四种型尽量都出到
  const byT = { flat: [], head: [], mid: [], tail: [] }; words.forEach(x => byT[typeOf(x)].push(x));
  return shuffle([...pick(byT.flat, 3), ...pick(byT.head, 3), ...pick(byT.mid, 2), ...pick(byT.tail, 2)]).map(x => {
    const t = typeOf(x), opts = ['flat', 'head', ...(x.m >= 3 ? ['mid'] : []), 'tail'].filter(k => k !== t).map(k => T[k]);
    return makeQ(null, 'conj', opts, T[t], { prompt: head(tje('这个词的音调是哪一型？', 'この単語のアクセントは？', 'Which pitch pattern does this word have?'), x.v),
      explain: `<span class="pitch-big" style="font-size:26px;padding:0;text-align:left;display:inline-block" lang="ja">${pitchHTML(x.v.w, x.v.r)}</span>　${esc(T[t])}` });
  });
}
const WQ_FREE_RUNS = 3;   // 免费：N5、N4 级别，每种练习每天 3 轮
function wqAllowed(kind) {
  if (wiMember()) return true;
  if (!['N5', 'N4'].includes(S.level)) { wiUpsell(tje(`${S.level} 的这项练习是会员内容。N5、N4 可以免费练（每种每天 ${WQ_FREE_RUNS} 次）。`, `${S.level} のこの練習はメンバー限定です。N5・N4 は無料で練習できます（各 1 日 ${WQ_FREE_RUNS} 回）。`, `${S.level} practice is for members. N5 and N4 are free (${WQ_FREE_RUNS} rounds a day each).`)); return false; }
  const d = S.wqDay && S.wqDay.d === dkey() ? S.wqDay : (S.wqDay = { d: dkey(), n: {} });
  if ((d.n[kind] || 0) >= WQ_FREE_RUNS) { wiUpsell(tje(`今天免费的 ${WQ_FREE_RUNS} 次已经练完了，明天会重新开放。会员可以不限次数练习。`, `今日の無料の ${WQ_FREE_RUNS} 回は終わりました。明日また練習できます。メンバーは回数無制限です。`, `You've used today's ${WQ_FREE_RUNS} free rounds. Come back tomorrow — members practise without limits.`), true); return false; }
  d.n[kind] = (d.n[kind] || 0) + 1; save();
  return true;
}
function wqStart(kind) {
  const title = tje(...WQ_TITLE[kind]);
  const qs = wqQuestions(kind);
  if (qs.length >= 4 && !wqAllowed(kind)) return false;
  if (qs.length < 4) { toast(kind === 'pitch' && !(typeof ACCENT !== 'undefined' && ACCENT) ? tje('音调数据还在加载，请稍后再试', 'アクセントのデータを読み込み中です。少し待ってからもう一度', 'Pitch data is still loading — try again in a moment') : tje('这个级别的题目还不够，换个级别试试', 'このレベルの問題が足りません。レベルを変えてみてください', 'Not enough questions at this level — try another level')); return false; }
  main.innerHTML = ''; const host = h('<div></div>'); main.append(host);
  runQuiz(host, qs, { title: `${title} · ${S.level}`, noRecord: true, xpEach: 5, onDone: r => { if (!r) { location.hash = '#conj'; return; } quizSummary(host, r, { title, again: () => wqStart(kind) }); } });
  return true;
}
// 变形练习页下面的入口
const wqEntryHTML = () => `<section class="panel"><h2>${tje('更多练习', 'ほかの練習', 'More practice')}</h2>
  <p class="small muted">${tje('把词典里看到的知识练熟：动词属于哪一类、自动词和他动词怎么分、单词的音调是哪一型。每次 10 题。', '辞書で見た知識を定着させましょう：動詞のグループ、自動詞と他動詞、アクセントの型。各 10 問。', 'Drill what you see in the dictionary: which group a verb belongs to, transitive vs. intransitive, and pitch patterns. 10 questions each.')}${wiMember() ? '' : `<br>${typeof vipTag === 'function' ? vipTag('inl') : ''} ${tje(`N5、N4 免费（每种每天 ${WQ_FREE_RUNS} 次），N3 以上和不限次数是会员内容。`, `N5・N4 は無料（各 1 日 ${WQ_FREE_RUNS} 回）、N3 以上と回数無制限はメンバー限定。`, `Free for N5 and N4 (${WQ_FREE_RUNS} rounds a day each); N3+ and unlimited practice for members.`)}`}</p>
  <div class="row"><a class="btn" href="#conj/group">${tje(...WQ_TITLE.group)}</a><a class="btn" href="#conj/jita">${tje(...WQ_TITLE.jita)}</a><a class="btn" href="#conj/pitch">${tje(...WQ_TITLE.pitch)}</a></div></section>`;

// 词表按词性筛选
const POS_FREE = ['all'];   // 词性筛选是会员功能
const POS_FILTERS = [['all', '全部词性', 'すべての品詞', 'All types'], ['v', '动词', '動詞', 'Verbs'], ['v1', '一类动词（五段）', '五段動詞', 'Group 1 verbs'], ['v2', '二类动词（一段）', '一段動詞', 'Group 2 verbs'], ['v3', '三类动词', 'カ変・サ変動詞', 'Group 3 verbs'], ['vn', '名词＋する', '名詞＋する', 'Noun + suru'],
  ['vt', '他动词', '他動詞', 'Transitive'], ['vi', '自动词', '自動詞', 'Intransitive'], ['pair', '有自他对的动词', '自他ペアのある動詞', 'Verbs with a pair'], ['ai', 'い形容词', 'い形容詞', 'い-adjectives'], ['an', 'な形容词', 'な形容詞', 'な-adjectives'],
  ['keigo', '敬语（尊敬・谦让・礼貌）', '敬語', 'Keigo'], ['uk', '通常写假名', '普通はかな書き', 'Usually kana'], ['on', '拟声拟态词', '擬音語・擬態語', 'Onomatopoeia']];
function posMatch(v, f) {
  if (!f || f === 'all') return true;
  const c = verbCode(v.w, v.r), t = wcType(c), labs = wcLabs(c);
  switch (f) {
    case 'v': return /^[12ks]/.test(t);
    case 'v1': return t[0] === '1';
    case 'v2': return t[0] === '2';
    case 'v3': return t[0] === 'k' || t[0] === 's';
    case 'vn': return t[0] === 'n';
    case 'vt': return /^[12ksn][tb]/.test(t);
    case 'vi': return /^[12ksn][ib]/.test(t);
    case 'pair': return typeof JITA !== 'undefined' && !!JITA[`${v.w}|${v.r}`];
    case 'ai': case 'an': return t === f;
    case 'keigo': return labs.some(x => x === 'hon' || x === 'hum' || x === 'pol');
    default: return labs.includes(f);
  }
}

document.addEventListener('click', e => {
  const vb = e.target.closest('[data-wi-vip]'); if (vb) { e.preventDefault(); wiUpsell(vb.dataset.wiVip === 'audio'
    ? tje('这个词的录音是会员内容。会员可以听词典里 8,000 多个次常用词的录音。', 'この単語の音声はメンバー限定です。メンバーは辞書の 8,000 語以上の音声を聞けます。', 'Audio for this word is for members. Members can hear 8,000+ more dictionary words.')
    : vb.dataset.wiVip === 'pos' ? tje('按词性筛选单词是会员功能。', '品詞での絞り込みはメンバー限定です。', 'Filtering words by type is a member feature.')
    : tje('N5、N4 的词可以免费看全部变形、听变形录音；N3 以上的词和词典里的其他词是会员内容。', 'N5・N4 の単語はすべての活用と音声を無料で見られます。N3 以上と辞書のその他の単語はメンバー限定です。', 'All forms and audio are free for N5 and N4 words; N3+ and other dictionary words are for members.')); return; }
  const okb = e.target.closest('[data-winfo-ok]'); if (okb) { e.preventDefault(); S.tips = Object.assign({}, S.tips, { winfo: 1 }); save(); document.querySelectorAll('.winfo-hint').forEach(x => x.remove()); return; }
  const tip = e.target.closest('[data-wtip]'); if (tip) { e.preventDefault(); e.stopPropagation(); wtipSheet(tip.dataset.wtip); return; }
  const k = e.target.closest('[data-kw]'); if (k) { e.preventDefault(); kanjiSheet(k.dataset.kw); return; }
  const q = e.target.closest('[data-dict-q]'); if (q && typeof openDict === 'function') { e.preventDefault(); document.querySelectorAll('.info-mask').forEach(x => x.remove()); if (typeof closeSheet === 'function') closeSheet(); openDict(q.dataset.dictQ); return; }
  const p = e.target.closest('.pitch'); if (p && !p.closest('.card, .pitch-big, button, a')) { e.preventDefault(); pitchSheet(p); }
}, true);
