// 课程页面共用的小部件：照片、下拉菜单、分步（一屏一步）、翻页、一题一题答；以及外来语单词的原词。
// 照片：lang/course-photos.json（tools/build_course_photos.py 生成；都是 photos/ 里已有的照片，作者和授权一起带着）
// 外来语：lang/ja-loan.json（tools/build_loan.py 生成）

/* ---------- 照片 ---------- */
let CO_PH = null, CO_PH_P = null;
const coPhotos = () => CO_PH ? Promise.resolve(CO_PH) : (CO_PH_P = CO_PH_P || fetch('lang/course-photos.json').then(r => r.json()).then(d => (CO_PH = d)).catch(() => { CO_PH_P = null; return null; }));
const coImg = (k, cls = '') => k ? `<span class="co-ph ${cls}"><img src="photos/${esc(k)}.jpg" alt="" loading="lazy" decoding="async"></span>` : `<span class="co-ph ${cls}"></span>`;
const coLesPh = id => { const x = CO_PH && CO_PH.l[id]; return !x ? ['', ''] : Array.isArray(x) ? x : [x, x]; };   // 一课的 [封面, 会话场景]
// 照片出处：CC 授权要写明作者
function coCred(keys) {
  const ks = [...new Set(keys)].filter(k => k && CO_PH && CO_PH.p[k]); if (!ks.length) return '';
  const one = k => { const [by, lic, page] = CO_PH.p[k]; return `<a href="${esc(page)}" target="_blank" rel="noopener">${esc(by)}</a> (${esc(lic)})`; };
  return ks.length < 3 ? `<p class="co-cred">${tje('照片', '写真', 'Photo')}：${ks.map(one).join(' · ')}, Wikimedia Commons</p>`
    : `<details class="co-cred"><summary>${tje('照片来源', '写真の出典', 'Photo credits')}</summary><p>${ks.map(one).join(' · ')}, Wikimedia Commons</p></details>`;
}
document.addEventListener('error', e => { const t = e.target; if (t && t.tagName === 'IMG' && t.parentNode && t.parentNode.classList && t.parentNode.classList.contains('co-ph')) t.remove(); }, true);

/* ---------- 下拉菜单 ---------- */
const coSel = (label, opts, cur, attr = '') => `<label class="co-sel"><select aria-label="${esc(label)}" ${attr}>${opts.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(cur) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;

/* ---------- 进度条 + 上一步 / 下一步 ---------- */
const coSegs = (n, cur, done) => `<span class="co-segs" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i class="${i === cur ? 'n' : done(i) ? 'd' : ''}"></i>`).join('')}</span>`;
const coBar = (back, n, cur, done) => `<div class="co-bar">${back}${coSegs(n, cur, done)}<span class="small muted">${cur + 1}/${n}</span></div>`;
const coBack = (href, t) => `<a class="co-back" href="${esc(href)}" aria-label="${esc(t)}"></a>`;
const coTopH = () => { const t = document.querySelector('.top'); return (t ? t.offsetHeight : 0) + 6; };   // 顶栏高度：长页里的播放条停在它下面
const coFoot = inner => `<div class="co-foot"><div>${inner}</div></div>`;

// 把一页很长的课拆成一步一步：p 里每个 [data-cs="标题"] 是一步，一次只显示一步。
// 一步里有好几页时，那一段的 coPg = lesPages() 的控制器：下面的按钮先翻页，翻完再进下一步
function coSteps(p, { back, name }) {
  const ss = [...p.querySelectorAll('[data-cs]')], n = ss.length; let cur = 0, top = 0;
  const bar = h('<div></div>'), ft = h(coFoot('')), box = ft.firstElementChild;
  p.prepend(bar); p.append(ft);
  const moved = () => { if (typeof stopAllSound === 'function') stopAllSound(); p.dispatchEvent(new CustomEvent('co-step')); scrollTo(0, 0); };
  const foot = () => {
    const pg = ss[cur].coPg, more = pg && pg.cur() < pg.n - 1, less = pg && pg.cur() > 0, last = cur === n - 1 && !more;
    box.innerHTML = `${cur || less ? `<button class="btn ghost" type="button" data-pv>${tje('上一步', '前へ', 'Back')}</button>` : ''}${last ? `<a class="btn" href="${esc(back)}">${tje('回到目录', '一覧へ', 'Lesson list')}</a>` : `<button class="btn pri" type="button" data-nx>${more ? tje('继续', '次へ', 'Continue') : tje('下一步：', '次へ：', 'Next: ') + esc(ss[cur + 1].dataset.cs)}</button>`}`;
    const a = box.querySelector('[data-pv]'), b = box.querySelector('[data-nx]');
    if (a) a.onclick = () => { if (less) pg.go(pg.cur() - 1); else show(cur - 1); moved(); };
    if (b) b.onclick = () => { if (more) pg.go(pg.cur() + 1); else show(cur + 1); moved(); };
  };
  const show = i => {
    cur = i; top = Math.max(top, i);
    ss.forEach((s, k) => { s.hidden = k !== i; });
    bar.innerHTML = coBar(coBack(back, name || tje('返回', '戻る', 'Back')), n, i, k => k < top);
    foot();
  };
  ss.forEach(s => { if (s.coPg) s.coPg.on = foot; });
  show(0);
}

/* ---------- 翻页的小圆点（7 页以上写成 3 / 12） ---------- */
function coDots(host, n, go) {
  const few = n <= 7;
  const nav = h(`<div class="co-pg"><button type="button" class="ar l" aria-label="${tje('上一页', '前のページ', 'Previous page')}"></button>${few ? Array.from({ length: n }, (_, i) => `<button type="button" class="dot" data-pg="${i}" aria-label="${tje(`第 ${i + 1} 页`, `${i + 1} ページ`, `Page ${i + 1}`)}"></button>`).join('') : '<span class="small muted" data-no></span>'}<button type="button" class="ar" aria-label="${tje('下一页', '次のページ', 'Next page')}"></button></div>`);
  const [l, r] = nav.querySelectorAll('.ar'); let cur = 0;
  l.onclick = () => go(cur - 1); r.onclick = () => go(cur + 1);
  nav.querySelectorAll('[data-pg]').forEach((b, k) => { b.onclick = () => go(k); });
  host.append(nav);
  return { mark(i) { cur = i; l.disabled = !i; r.disabled = i === n - 1; if (few) nav.querySelectorAll('[data-pg]').forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-current', k === i); }); else nav.querySelector('[data-no]').textContent = `${i + 1} / ${n}`; } };
}

/* ---------- 理解题：一题一题答 ---------- */
// qs = [{ q, opts: [字], a }]；全部答完调用 done(答对数)。可选：lang 语言，qh / oh 题目和选项的 HTML（带注音），tr 答完才显示的翻译（HTML）
function coQa(box, qs, done) {
  let i = 0, ok = 0;
  const show = () => {
    const q = qs[i];
    box.innerHTML = `<p class="small muted">${tje(`第 ${i + 1} / ${qs.length} 题`, `${i + 1} / ${qs.length} 問`, `Question ${i + 1} / ${qs.length}`)}</p><div class="co-q"${q.lang ? ` lang="${q.lang}"` : ''}><b>${q.qh || esc(q.q)}</b>${q.opts.map((o, j) => `<button type="button" data-o="${j}">${q.oh ? q.oh[j] : esc(o)}</button>`).join('')}<div data-tr lang="${uiEn() ? 'en' : 'zh'}"></div><div data-nx></div></div>`;
    box.querySelectorAll('[data-o]').forEach(b => { b.onclick = () => {
      const right = +b.dataset.o === q.a; if (right) ok++;
      if (typeof buzz === 'function') buzz(right ? 12 : [30, 50, 30]);
      box.querySelectorAll('[data-o]').forEach(x => { x.disabled = true; if (+x.dataset.o === q.a) x.classList.add('right'); });
      if (!right) b.classList.add('wrong');
      if (q.tr) box.querySelector('[data-tr]').innerHTML = q.tr;
      const last = i === qs.length - 1, nx = box.querySelector('[data-nx]');
      if (last) { nx.innerHTML = `<p class="small"><b>${tje(`答对 ${ok} / ${qs.length}`, `正解 ${ok} / ${qs.length}`, `${ok} / ${qs.length} correct`)}</b></p>`; if (done) done(ok); return; }
      const n = h(`<button type="button" class="btn pri">${tje('下一题', '次の問題', 'Next')}</button>`); nx.append(n); n.onclick = () => { i++; show(); };
    }; });
  };
  show();
}

/* ---------- 外来语原词：コーヒー → coffee ---------- */
let LOAN = null, LOAN_P = null;
const LOAN_LG = { 葡: ['葡萄牙语', 'ポルトガル語', 'Portuguese'], 荷: ['荷兰语', 'オランダ語', 'Dutch'], 德: ['德语', 'ドイツ語', 'German'], 法: ['法语', 'フランス語', 'French'], 意: ['意大利语', 'イタリア語', 'Italian'], 拉: ['拉丁语', 'ラテン語', 'Latin'], 俄: ['俄语', 'ロシア語', 'Russian'], 西: ['西班牙语', 'スペイン語', 'Spanish'], 希: ['希腊语', 'ギリシャ語', 'Greek'], 泰: ['泰语', 'タイ語', 'Thai'], '*': ['和制英语', '和製英語', 'made in Japan'] };
const loanInner = w => {
  const x = LOAN && Object.hasOwn(LOAN, w) ? LOAN[w] : 0; if (!x) return '';
  const [o, lg, part, en] = Array.isArray(x) ? x : [x], EN = uiEn();
  if (EN && !lg) return '';   // 英语界面：原词就是英语的，释义里已经有了
  return `${part ? `<span lang="ja">${esc(part)}</span> ← ` : ''}<b lang="${lg && lg !== '*' ? 'x' : 'en'}">${esc(o)}</b>${lg ? `<small>${tje(...LOAN_LG[lg])}</small>` : ''}${en && !EN ? `<small>${tje('英语', '英語', 'English')} ${esc(en)}</small>` : ''}`;
};
// 返回一小段 HTML；数据还没到时先放个空位，到了再填上
function loanHTML(w, r) {
  if (r && !/[ァ-ヺー]{2}/.test(w || '')) w = r;   // 珈琲（コーヒー）：汉字写法的看读音
  if (!w || !/[ァ-ヺー]{2}/.test(w)) return '';
  if (LOAN) { const t = loanInner(w); return t ? `<span class="loan">${t}</span>` : ''; }
  if (!LOAN_P) LOAN_P = fetch('lang/ja-loan.json').then(r => r.json()).then(d => {
    LOAN = d; document.querySelectorAll('.loan[data-loan]').forEach(el => { const t = loanInner(el.dataset.loan); if (t) { el.innerHTML = t; el.removeAttribute('data-loan'); el.hidden = false; } else el.remove(); });
  }).catch(() => { LOAN_P = null; });
  return `<span class="loan" data-loan="${esc(w)}" hidden></span>`;
}

/* 一步一屏的页面：手机上把底部的栏目让出来，放「上一步 / 下一步」 */
{ const m = document.querySelector('main'), f = () => document.body.classList.toggle('co-on', !!m.querySelector('.co-foot')); if (m) new MutationObserver(f).observe(m, { childList: true }); }
