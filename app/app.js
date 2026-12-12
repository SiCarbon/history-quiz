<script>
/* ============ 数据 ============ */
const DATA = /*__DATA__*/ null;
const ALL = DATA.questions;
const QMAP = {}; ALL.forEach(q => QMAP[q.id] = q);

/* ============ 本地存档 ============ */
const LS = 'hq_random_v1';
const store = {
  s: { rec: {}, wrong: [], fav: [], order: 'random' },
  load() { try { const o = JSON.parse(localStorage.getItem(LS)); if (o) this.s = Object.assign(this.s, o); } catch (e) {} },
  save() { try { localStorage.setItem(LS, JSON.stringify(this.s)); } catch (e) {} }
};
store.load();

/* ============ 状态 ============ */
const S = { list: [], idx: 0, ans: {}, t0: 0, mode: '', title: '', filter: { src: 'all', year: 'all', count: 20 } };
let timerH = null;

const $ = s => document.querySelector(s);
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const shuffle = a => { const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };

/* ============ 首页 ============ */
function poolOf(src, year) {
  return ALL.filter(q => {
    if (src === 'wrong') return store.s.wrong.includes(q.id);
    if (src === 'fav') return store.s.fav.includes(q.id);
    if (src === '教材') return q.src === '教材' && year === 'all';
    if (src === '浙江' || src === '山东') {
      if (q.src !== src) return false;
      return year === 'all' || String(q.year) === String(year);
    }
    return year === 'all' || String(q.year) === String(year);
  });
}

function renderHome() {
  const rec = store.s.rec;
  const done = Object.keys(rec).length;
  const right = Object.values(rec).reduce((s, r) => s + (r.r || 0), 0);
  const n = Object.values(rec).reduce((s, r) => s + (r.n || 0), 0);
  $('#stTotal').textContent = ALL.length;
  $('#stZt').textContent = ALL.filter(q => q.src !== '教材').length;
  $('#stDone').textContent = done;
  $('#stAcc').textContent = n ? pct(right, n) + '%' : '—';
  $('#nAll').textContent = ALL.length;
  $('#nZj').textContent = ALL.filter(q => q.src === '浙江').length;
  $('#nSd').textContent = ALL.filter(q => q.src === '山东').length;
  $('#nJc').textContent = ALL.filter(q => q.src === '教材').length;
  $('#nWrong').textContent = store.s.wrong.length;
  $('#nFav').textContent = store.s.fav.length;
  $('#wrongCnt').textContent = store.s.wrong.length + ' 题';
  $('#favCnt').textContent = store.s.fav.length + ' 题';
  document.querySelectorAll('#srcChips .chip').forEach(c => c.classList.toggle('on', c.dataset.src === S.filter.src));
  document.querySelectorAll('#cntChips .chip').forEach(c => c.classList.toggle('on', String(c.dataset.cnt) === String(S.filter.count)));
  document.querySelectorAll('#yearChips .chip').forEach(c => c.classList.toggle('on', c.dataset.year === S.filter.year));
  const isJc = S.filter.src === '教材' || S.filter.src === 'wrong' || S.filter.src === 'fav';
  $('#yearChips').style.opacity = isJc ? .45 : 1;
  $('#homeSub').textContent = '当前范围：' + srcName(S.filter.src) + (S.filter.year === 'all' ? '' : ' · ' + S.filter.year + '年') + ' · 共 ' + poolOf(S.filter.src, S.filter.year).length + ' 题';
}
function srcName(s) { return { all: '全部混合', '浙江': '浙江真题', '山东': '山东真题', '教材': '教材考点', wrong: '错题本', fav: '收藏夹' }[s] || s; }

/* ============ 开始 ============ */
function startPractice(pool, title, mode, useAll) {
  if (!pool.length) { alert('这个范围还没有题目'); return; }
  let list = shuffle(pool);
  const c = S.filter.count;
  if (!useAll && c !== 'all' && list.length > c) list = list.slice(0, c);
  S.list = list.map(q => q.id);
  S.idx = 0; S.ans = {}; S.t0 = Date.now(); S.mode = mode || ''; S.title = title || '';
  show('quiz'); renderQ(); startTimer();
}

function startTimer() {
  clearInterval(timerH);
  timerH = setInterval(() => {
    const s = Math.floor((Date.now() - S.t0) / 1000);
    $('#qTimer').textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }, 500);
}

/* ============ 渲染 ============ */
function renderQ() {
  const q = QMAP[S.list[S.idx]];
  $('#qCount').textContent = (S.idx + 1) + ' / ' + S.list.length;
  $('#qBar').style.width = (S.idx / S.list.length * 100) + '%';
  $('#qProg').textContent = '第 ' + (S.idx + 1) + ' 题 / 共 ' + S.list.length + ' 题';
  const tag = q.src === '教材'
    ? `<span class="tag">教材</span>${q.book}${q.lesson ? ' · ' + q.lesson : ''}`
    : `<span class="tag ${q.src === '浙江' ? 'zj' : 'sd'}">${q.src} ${q.year}</span>第 ${q.no} 题`;
  $('#qSrc').innerHTML = tag + (q.k ? `<span class="tag">${q.k}</span>` : '');
  $('#qStem').innerHTML = (q.m ? `<span class="mat">${q.m}</span>` : '') + q.q;

  const box = $('#qOpts'); box.innerHTML = '';
  const chosen = S.ans[q.id];
  q.o.forEach((t, i) => {
    const b = el('button', 'opt');
    b.innerHTML = `<span class="k">${'ABCD'[i]}</span><span>${t}</span>`;
    if (chosen !== undefined) {
      b.disabled = true;
      if (i === q.a) b.classList.add('right');
      else if (i === chosen) b.classList.add('wrong');
      else b.classList.add('dim');
    } else b.onclick = () => answer(i);
    box.appendChild(b);
  });

  const fb = $('#qFb');
  if (chosen !== undefined) {
    const ok = chosen === q.a;
    fb.className = 'fb show ' + (ok ? 'ok' : 'no');
    fb.innerHTML = `<div class="head">${ok ? '✓ 答对' : '✕ 答错，正确答案 ' + 'ABCD'[q.a]}</div><div>${q.e || ''}</div>
      <span class="ref">出处：${q.src === '教材' ? q.book + (q.lesson ? ' · ' + q.lesson : '') : q.paper + ' 第' + q.no + '题'}</span>`;
  } else { fb.className = 'fb'; fb.innerHTML = ''; }

  $('#btnPrev').disabled = S.idx === 0;
  $('#btnNext').textContent = S.idx === S.list.length - 1 ? '查看结果' : '下一题';
  const fav = store.s.fav.includes(q.id);
  $('#btnFavQ').classList.toggle('on', fav);
  $('#btnFavQ').textContent = fav ? '★' : '☆';
}

function answer(i) {
  const q = QMAP[S.list[S.idx]];
  if (S.ans[q.id] !== undefined) return;
  S.ans[q.id] = i;
  const ok = i === q.a;
  const r = store.s.rec[q.id] || { r: 0, n: 0 };
  r.r += ok ? 1 : 0; r.n += 1; r.t = Date.now();
  store.s.rec[q.id] = r;
  if (ok) { if (S.mode === 'wrong') store.s.wrong = store.s.wrong.filter(x => x !== q.id); }
  else { if (!store.s.wrong.includes(q.id)) store.s.wrong.push(q.id); }
  store.save();
  renderQ();
  setTimeout(() => { const f = $('#qFb'); if (f && window.innerWidth < 700) f.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, 80);
}

/* ============ 结果 ============ */
function showResult() {
  clearInterval(timerH);
  const ids = S.list;
  const right = ids.filter(id => S.ans[id] === QMAP[id].a).length;
  const wrong = ids.length - right;
  const acc = pct(right, ids.length);
  const sec = Math.floor((Date.now() - S.t0) / 1000);
  $('#rScore').textContent = acc + '%';
  $('#rRing').style.setProperty('--p', acc);
  $('#rRight').textContent = right;
  $('#rWrong').textContent = wrong;
  $('#rTime').textContent = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
  $('#rTitle').textContent = acc >= 90 ? '很稳，保持手感' : acc >= 75 ? '不错，错题再抠一遍' : acc >= 60 ? '有漏洞，回教材补' : '这一组要先回教材';
  $('#rSub').textContent = S.title || '';
  const box = $('#rList'); box.innerHTML = '';
  const bad = ids.filter(id => S.ans[id] !== QMAP[id].a);
  if (!bad.length) box.innerHTML = '<div class="empty">全对，这组没有错题。</div>';
  bad.forEach(id => box.appendChild(itemCard(QMAP[id], S.ans[id])));
  $('#btnRetryWrong').disabled = !bad.length;
  show('result');
}

function itemCard(q, myAns) {
  const box = el('div', 'item');
  const ok = myAns === q.a;
  const tag = q.src === '教材' ? `<span class="tag">教材</span>${q.book}${q.lesson ? ' · ' + q.lesson : ''}` : `<span class="tag ${q.src === '浙江' ? 'zj' : 'sd'}">${q.src}${q.year}</span>第${q.no}题`;
  box.innerHTML = `<div class="it-q">${q.m ? '<span style="color:#8b8377">' + q.m + '</span><br>' : ''}${q.q}</div>
    <div class="it-meta">${tag}<span class="tag ${ok ? 'ok' : (myAns === undefined ? '' : 'no')}">${myAns === undefined ? '共 ' + q.o.length + ' 个选项' : ok ? '答对' : '你选 ' + 'ABCD'[myAns]}</span><span>正确 ${'ABCD'[q.a]}</span></div>
    <div class="it-body"><b>${'ABCD'[q.a]}.</b> ${q.o[q.a]}<br>${q.e || ''}</div>`;
  box.onclick = () => box.classList.toggle('open');
  return box;
}

/* ============ 列表 ============ */
function showList(mode) {
  const ids = (mode === 'wrong' ? store.s.wrong : store.s.fav).slice().reverse();
  $('#listTitle').textContent = mode === 'wrong' ? '错题本' : '收藏夹';
  $('#listCount').textContent = ids.length + ' 题';
  const box = $('#listBody'); box.innerHTML = '';
  if (!ids.length) box.innerHTML = `<div class="empty">${mode === 'wrong' ? '还没有错题' : '还没有收藏题目'}</div>`;
  ids.forEach(id => {
    const q = QMAP[id]; if (!q) return;
    const card = itemCard(q, undefined);
    const meta = card.querySelector('.it-meta');
    meta.querySelectorAll('span:not(.tag)').forEach(s => s.remove());
    meta.querySelector('.tag:last-of-type').textContent = '正确答案 ' + 'ABCD'[q.a];
    box.appendChild(card);
  });
  $('#btnListPractice').onclick = () => startPractice(ids.map(i => QMAP[i]).filter(Boolean), mode === 'wrong' ? '错题重练' : '收藏重练', mode === 'wrong' ? 'wrong' : '', true);
  $('#btnListClear').onclick = () => {
    if (!confirm(mode === 'wrong' ? '清空全部错题？' : '清空全部收藏？')) return;
    if (mode === 'wrong') store.s.wrong = []; else store.s.fav = [];
    store.save(); showList(mode);
  };
  show('listView');
}

/* ============ 页面 ============ */
function show(id) { ['home', 'quiz', 'result', 'listView'].forEach(x => $('#' + x).classList.toggle('hidden', x !== id)); window.scrollTo(0, 0); }

/* ============ 事件 ============ */
document.querySelectorAll('#srcChips .chip').forEach(c => c.onclick = () => { S.filter.src = c.dataset.src; if (['教材', 'wrong', 'fav'].includes(S.filter.src)) S.filter.year = 'all'; renderHome(); });
document.querySelectorAll('#yearChips .chip').forEach(c => c.onclick = () => { if (['教材', 'wrong', 'fav'].includes(S.filter.src)) return; S.filter.year = c.dataset.year; renderHome(); });
document.querySelectorAll('#cntChips .chip').forEach(c => c.onclick = () => { S.filter.count = c.dataset.cnt === 'all' ? 'all' : +c.dataset.cnt; renderHome(); });

$('#btnStart').onclick = () => {
  const pool = poolOf(S.filter.src, S.filter.year);
  startPractice(pool, srcName(S.filter.src) + (S.filter.year === 'all' ? '' : ' ' + S.filter.year), S.filter.src === 'wrong' ? 'wrong' : '');
};
$('#goWrong').onclick = () => showList('wrong');
$('#goFav').onclick = () => showList('fav');
$('#btnWrong').onclick = () => showList('wrong');
$('#btnFav').onclick = () => showList('fav');
$('#btnBack3').onclick = () => { renderHome(); show('home'); };
$('#btnHome2').onclick = () => { renderHome(); show('home'); };
$('#btnQuit').onclick = () => { if (confirm('退出本组练习？已答记录会保留。')) { clearInterval(timerH); renderHome(); show('home'); } };
$('#btnPrev').onclick = () => { if (S.idx > 0) { S.idx--; renderQ(); } };
$('#btnNext').onclick = () => {
  if (S.ans[S.list[S.idx]] === undefined) { alert('先选一个答案'); return; }
  if (S.idx < S.list.length - 1) { S.idx++; renderQ(); } else showResult();
};
$('#btnFavQ').onclick = () => {
  const id = S.list[S.idx];
  if (store.s.fav.includes(id)) store.s.fav = store.s.fav.filter(x => x !== id); else store.s.fav.push(id);
  store.save(); renderQ();
};
$('#btnAgain').onclick = () => { const pool = poolOf(S.filter.src, S.filter.year); startPractice(pool, S.title, S.mode); };
$('#btnRetryWrong').onclick = () => {
  const bad = S.list.filter(id => S.ans[id] !== QMAP[id].a);
  startPractice(bad.map(i => QMAP[i]), '本轮错题', 'wrong', true);
};
$('#btnSet').onclick = () => { $('#maskSet').classList.remove('hidden'); syncSet(); };
$('#btnSetClose').onclick = () => $('#maskSet').classList.add('hidden');
$('#maskSet').onclick = e => { if (e.target.id === 'maskSet') $('#maskSet').classList.add('hidden'); };
$('#setOrder').onclick = () => { store.s.order = store.s.order === 'random' ? 'seq' : 'random'; store.save(); syncSet(); };
function syncSet() { $('#setOrder').textContent = (store.s.order === 'random' ? '随机' : '按题库顺序') + ' ›'; }
$('#btnReset').onclick = () => {
  if (!confirm('清除全部做题记录、错题和收藏？不可恢复。')) return;
  store.s = { rec: {}, wrong: [], fav: [], order: store.s.order }; store.save(); renderHome(); $('#maskSet').classList.add('hidden');
};

document.addEventListener('keydown', e => {
  if ($('#quiz').classList.contains('hidden')) return;
  const k = e.key.toUpperCase();
  if ('ABCD'.includes(k)) { const q = QMAP[S.list[S.idx]]; if (S.ans[q.id] === undefined) answer('ABCD'.indexOf(k)); }
  else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#btnNext').click(); }
});

renderHome();
</script>
</body>
</html>
