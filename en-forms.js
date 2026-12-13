// 英语词形变化练习（Word forms，#en/forms）：和日语的「变形练习」对应。免费内容。
// 词表 lang/en-forms.json（tools/en/build_forms.py 生成）：
//   verbs [原形, 三单, -ing, 过去式, 过去分词, 不规则, 中文, 日语]、nouns [单数, 复数, 不规则, 中文, 日语]、adjs [原级, 比较级, 最高级, 类型, 中文, 日语]
// 练习：不规则动词（过去式、过去分词）、动词词尾（三单、-ing、-ed）、名词复数、比较级和最高级、混合。每次 10 题。设置 S.enForms = { kind }。
let EN_FORMS = null;
const enFormsLoad = () => EN_FORMS ? Promise.resolve(EN_FORMS) : fetch('lang/en-forms.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => (EN_FORMS = d));
const EF_KINDS = [['irr', 'Irregular verbs'], ['end', 'Verb endings'], ['pl', 'Plurals'], ['cmp', 'Comparatives'], ['all', 'Mixed']];
const efN = (zh, ja) => (typeof enNat === 'function' ? enNat(zh, ja) : zh);
// 常见的错法（当干扰项）：不双写、不去 e、直接加 s / ed / er……
const efDbl = b => (/[^aeiouwxy]$/.test(b) ? b + b.slice(-1) : b);
const efWrong = {
  past: b => [b.endsWith('e') ? b + 'd' : b + 'ed', efDbl(b) + 'ed', b.replace(/y$/, 'ied'), b + 't', b],
  ing: b => [b + 'ing', efDbl(b) + 'ing', b.replace(/e$/, '') + 'ing', b.replace(/ie$/, 'y') + 'ing', b + 'eing'],
  third: b => [b + 's', b + 'es', b.replace(/y$/, 'ies'), b.replace(/y$/, 'ys'), b],
  ed: b => [b + 'ed', b + 'd', efDbl(b) + 'ed', b.replace(/y$/, 'ied'), b.replace(/y$/, 'yed')],
  pl: b => [b + 's', b + 'es', b.replace(/y$/, 'ies'), b.replace(/fe?$/, 'ves'), b.replace(/y$/, 'ys'), b + 'en', b + 'ies', b],
  comp: b => [b + 'er', 'more ' + b, efDbl(b) + 'er', b.replace(/y$/, 'ier'), b.replace(/e$/, '') + 'er', 'more ' + b + 'er'],
  sup: b => [b + 'est', 'most ' + b, efDbl(b) + 'est', b.replace(/y$/, 'iest'), b.replace(/e$/, '') + 'est', 'most ' + b + 'est'],
};
const EF_ASK = {
  past: ['Past tense', '过去式', '過去形'], pp: ['Past participle', '过去分词', '過去分詞'], ing: ['-ing form', '现在分词（-ing）', '-ing 形'],
  third: ['He / she / it …', '第三人称单数', '三人称単数現在'], ed: ['Past tense', '过去式（-ed）', '過去形（-ed）'],
  pl: ['Plural', '复数', '複数形'], comp: ['Comparative', '比较级', '比較級'], sup: ['Superlative', '最高级', '最上級'],
};
// 一道题：{ base, right, ask, others（同一个词的其他形式，补干扰项用）, note（答案后面的一句说明）, gloss }
function efQuestions(d, kind) {
  const out = [];
  const verb = (v, ask) => {
    const [b, t, g, p, pp, irr, zh, ja] = v, right = { past: p, pp, ing: g, third: t, ed: p }[ask];
    out.push({ base: b, right, ask, wrongKey: ask === 'pp' ? 'past' : ask, others: [t, g, p, pp, b], gloss: efN(zh, ja),
      note: irr && (ask === 'past' || ask === 'pp') ? `${b} – ${p} – ${pp}` : `${b} → ${right}` });
  };
  if (kind === 'irr' || kind === 'all') for (const v of d.verbs.filter(v => v[5])) verb(v, Math.random() < .5 ? 'past' : 'pp');
  if (kind === 'end' || kind === 'all') for (const v of d.verbs.filter(v => !v[5])) verb(v, ['third', 'ing', 'ed'][Math.floor(Math.random() * 3)]);
  if (kind === 'end') for (const v of d.verbs.filter(v => v[5] && v[0] !== 'be')) verb(v, Math.random() < .5 ? 'third' : 'ing');
  if (kind === 'pl' || kind === 'all') for (const [s, p, , zh, ja] of d.nouns) out.push({ base: s, right: p, ask: 'pl', wrongKey: 'pl', others: [s], gloss: efN(zh, ja), note: `${s} → ${p}` });
  if (kind === 'cmp' || kind === 'all') for (const [b, c, s, , zh, ja] of d.adjs) {
    const ask = Math.random() < .5 ? 'comp' : 'sup';
    out.push({ base: b, right: ask === 'comp' ? c : s, ask, wrongKey: ask, others: [c, s, b], gloss: efN(zh, ja), note: `${b} – ${c} – ${s}` });
  }
  return out;
}
function efMakeQ(x) {
  const pool = [...new Set([...efWrong[x.wrongKey](x.base), ...x.others])].filter(o => o && o !== x.right && !x.right.split(' / ').includes(o));
  const opts = distract(x.right, pool);
  const [en, zh, ja] = EF_ASK[x.ask];
  return makeQ(null, 'grammar', opts, x.right, { optLang: 'en', say: x.right.split(' / ')[0], sayLang: 'en-US',
    prompt: `<div class="eyebrow">${en} · ${efN(zh, ja)}</div><div class="q-big" lang="en">${esc(x.base)}</div><div class="muted">${esc(x.gloss)}</div>`,
    explain: `<b lang="en">${esc(x.note)}</b>` });
}
function enFormsPage() {
  const o = S.enForms = Object.assign({ kind: 'irr' }, S.enForms);
  const box = h('<section class="panel"><h2>Word forms</h2><div class="skel" role="status"><i></i><i></i><i></i></div></section>');
  main.append(box);
  enFormsLoad().then(d => {
    if (!box.isConnected) return;
    const n = { irr: d.verbs.filter(v => v[5]).length, end: d.verbs.length - 1, pl: d.nouns.length, cmp: d.adjs.length, all: d.verbs.length + d.nouns.length + d.adjs.length }[o.kind];
    const p = h(`<section class="panel">
      <div class="row between"><h2>Word forms</h2><a class="small" href="#en/ri">← Learn</a></div>
      <p class="small muted">${efN('给出一个词和要变的形式，选出正确的写法。不规则动词、动词词尾（-s、-ing、-ed）、名词复数、比较级和最高级都能练，每次 10 题。',
        '単語と変える形が出るので、正しいつづりを選びます。不規則動詞、動詞の語尾（-s・-ing・-ed）、名詞の複数形、比較級・最上級を 10 問ずつ練習できます。')}</p>
      <div class="seg" role="group">${EF_KINDS.map(([k, t]) => `<button type="button" data-kind="${k}" class="${o.kind === k ? 'on' : ''}">${t}</button>`).join('')}</div>
      <div class="row between"><span class="small muted">${n} ${efN('个词', '語')}</span><button class="btn pri" type="button" data-go>Start · 10</button></div>
      <details class="gram-item"><summary><b>${efN('拼写规则速查', 'つづりのルール')}</b></summary>
        <div class="small conj-rules">
          <p><b>-s</b>：${efN('一般直接加 s；以 s、x、z、ch、sh、o 结尾加 es（watches、goes）；辅音 + y 变 ies（studies）。', 'ふつうは s。s・x・z・ch・sh・o で終わる語は es（watches・goes）。子音 + y は ies（studies）。')}</p>
          <p><b>-ing</b>：${efN('去掉词尾不发音的 e（make → making）；重读的「辅音 + 元音 + 辅音」结尾要双写（stop → stopping）；ie 变 y（die → dying）。', '語尾の e を取る（make → making）。強く読む「子音 + 母音 + 子音」は最後の字を重ねる（stop → stopping）。ie は y に（die → dying）。')}</p>
          <p><b>-ed</b>：${efN('以 e 结尾只加 d（liked）；辅音 + y 变 ied（studied）；双写规则和 -ing 一样（stopped）。', 'e で終わる語は d だけ（liked）。子音 + y は ied（studied）。重ねるルールは -ing と同じ（stopped）。')}</p>
          <p><b>Plurals</b>：${efN('和 -s 的规则一样（boxes、cities）；部分 f / fe 结尾变 ves（knife → knives）；man → men、child → children 等要单独记。', '-s と同じルール（boxes・cities）。f / fe で終わる語の一部は ves（knife → knives）。man → men、child → children などは覚えます。')}</p>
          <p><b>-er / -est</b>：${efN('短词加 er / est（taller）；以 e 结尾加 r / st（nicer）；双写（bigger）；辅音 + y 变 ier（happier）；长词用 more / most（more beautiful）；good – better – best 等不规则。', '短い語は er / est（taller）。e で終わる語は r / st（nicer）。字を重ねる語（bigger）。子音 + y は ier（happier）。長い語は more / most（more beautiful）。good – better – best などは不規則。')}</p>
        </div></details>
    </section>`);
    p.querySelectorAll('[data-kind]').forEach(b => { b.onclick = () => { o.kind = b.dataset.kind; save(); render(); }; });
    p.querySelector('[data-go]').onclick = () => {
      const qs = sample(efQuestions(d, o.kind), 10).map(efMakeQ);
      main.innerHTML = ''; const host = h('<div></div>'); main.append(host);
      runQuiz(host, qs, { title: 'Word forms', noRecord: true, xpEach: 5, act: ['s', 'en'], onDone: r => { if (!r) return render(); quizSummary(host, r, { title: 'Word forms', again: () => render() }); } });
    };
    box.replaceWith(p);
  }).catch(() => { if (box.isConnected) box.innerHTML = `<p class="muted">${efN('暂时打不开，请检查网络后再试。', '読み込めませんでした。')}</p>`; });
}
