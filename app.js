// studyhater — 자료(pack)를 골라 개념 아카이브와 문제풀이를 하는 앱.
// 자료 형식은 README의 'pack 형식'을 보세요. 앱은 자료 내용을 모르고, 자료만 바꾸면 어떤 과목에도 씁니다.
import { idb } from './idb.js';
import { cloud, hasCloud } from './cloud.js';

const APP_VERSION = '1.0.2';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { toast('기기 저장 공간이 부족합니다'); } };
function toast(t, ms = 1900) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), ms); }
let CF = 0; function confirmLite(m) { const n = Date.now(); if (n - CF < 2500) { CF = 0; return true; } CF = n; toast(m + ' (한 번 더 누르면 실행)', 2400); return false; }
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- 전역 설정 (모든 자료 공통) ----------
const SET = lsGet('sh:set', { theme: 'auto', fs: 16, mask: false });
const saveSet = () => lsSet('sh:set', SET);
function applySet() { const r = document.documentElement; if (SET.theme === 'auto') r.removeAttribute('data-theme'); else r.setAttribute('data-theme', SET.theme); r.style.setProperty('--fs', SET.fs + 'px'); }
applySet();

// ---------- 자료함 색인 (이 기기에 받은 자료) ----------
const LIB = lsGet('sh:lib', {});
const saveLib = () => lsSet('sh:lib', LIB);
function libEntry(pack) {
  const secs = pack.units.reduce((a, u) => a + u.sections.length, 0);
  return { id: pack.meta.id, title: pack.meta.title, subtitle: pack.meta.subtitle || '', examDate: pack.meta.examDate || '', version: pack.version || 0, counts: { secs, probs: (pack.problems || []).length } };
}
function validPack(p) {
  return p && typeof p === 'object' && p.meta && p.meta.id && /^[A-Za-z0-9_-]{1,80}$/.test(p.meta.id) && Array.isArray(p.units) && p.units.every(u => Array.isArray(u.sections));
}

// ---------- 현재 열린 자료 ----------
let D, M, P, SECS, SEC, UNIT, PROBS, PROB, TN, ST, PID = null;
function loadPack(data) {
  D = data; M = D.meta; PID = M.id; P = 'sh:' + M.id + ':';
  SECS = []; SEC = {}; UNIT = {};
  D.units.forEach(u => { UNIT[u.id] = u; u.sections.forEach(s => { s.u = u.id; s.tags = s.tags || []; s.subs = s.subs || []; s.idx = s.idx || []; SECS.push(s); SEC[s.id] = s; }); });
  PROBS = D.problems || []; PROB = {}; PROBS.forEach(p => { PROB[p.id] = p; });
  TN = M.tagNames || {};
  ST = { prog: normProg(lsGet(P + 'prog', null)), af: lsGet(P + 'af', 'all'), pfl: lsGet(P + 'pfl', { u: 'all', k: 'all', s: 'all', o: 'all' }) };
}
const H = p => '#/' + encodeURIComponent(PID) + (p ? '/' + p : '');

// ---------- 진도 기록: read/bm/pf는 {id: 1|0}, 바뀐 시각은 t['종류:id'], res는 항목마다 t ----------
function normProg(p) { p = p || {}; return { read: p.read || {}, bm: p.bm || {}, pf: p.pf || {}, res: p.res || {}, t: p.t || {} }; }
function mergeProg(a, b) {
  a = normProg(a); b = normProg(b); const o = normProg({});
  for (const k of ['read', 'bm', 'pf']) {
    const ids = new Set([...Object.keys(a[k]), ...Object.keys(b[k])]);
    for (const id of ids) { const ta = a.t[k + ':' + id] || 0, tb = b.t[k + ':' + id] || 0; const w = tb > ta ? b : a; if (id in w[k]) { o[k][id] = w[k][id]; o.t[k + ':' + id] = Math.max(ta, tb); } }
  }
  const rids = new Set([...Object.keys(a.res), ...Object.keys(b.res)]);
  for (const id of rids) { const x = a.res[id], y = b.res[id]; o.res[id] = !x ? y : !y ? x : (y.t || 0) > (x.t || 0) ? y : x; }
  return o;
}
let pushTm = 0;
function saveProg() {
  lsSet(P + 'prog', ST.prog);
  if (cloud.user && navigator.onLine) { clearTimeout(pushTm); const id = PID, prog = ST.prog; pushTm = setTimeout(() => cloud.putProgress(id, prog).catch(e => console.warn('기록 동기화 실패', e)), 2500); }
}
const isOn = (k, id) => !!(ST.prog[k] && ST.prog[k][id]);
function flag(k, id, on) { ST.prog[k][id] = on ? 1 : 0; ST.prog.t[k + ':' + id] = Date.now(); saveProg(); }
const toggle = (k, id) => { flag(k, id, !isOn(k, id)); return isOn(k, id); };
async function syncProg() {
  if (!cloud.user || !navigator.onLine || !PID) return;
  const id = PID;
  try { const remote = await cloud.getProgress(id); if (id !== PID) return; ST.prog = mergeProg(ST.prog, remote); lsSet(P + 'prog', ST.prog); await cloud.putProgress(id, ST.prog); } catch (e) { console.warn('기록 동기화 실패', e); }
}

// ---------- 라우터 ----------
function go(h) { if (location.hash === h) route(); else location.hash = h; }
addEventListener('hashchange', route);
$('#bk').onclick = () => { const parts = (location.hash || '#/').slice(2).split('/'); if (parts[1]) go(H('')); else go('#/'); };
$('#tabA').onclick = () => PID && go(H('a'));
$('#tabP').onclick = () => PID && go(H('p'));
$('#setb').onclick = () => go(PID ? H('set') : '#/set');
async function route() {
  const parts = (location.hash || '#/').slice(2).split('/');
  stopInk();
  const app = $('#app');
  if (!parts[0] || parts[0] === 'set') {
    PID = null; $('#tabs').hidden = true; $('#bk').hidden = !parts[0];
    if (parts[0] === 'set') settings(app, true); else library(app);
    scrollTo(0, 0); return;
  }
  const pid = decodeURIComponent(parts[0]);
  if (PID !== pid) {
    app.innerHTML = '<p class="empty">자료를 여는 중…</p>';
    const pack = await idb.get('packs', pid).catch(() => null);
    if (!pack) { toast('이 기기에 없는 자료입니다. 자료함에서 받아 주세요'); go('#/'); return; }
    loadPack(pack); syncProg();
  }
  const [a, b, c] = parts.slice(1);
  $('#tabs').hidden = false; $('#bk').hidden = false;
  $('#tabA').classList.toggle('on', a === 'a' || a === 's' || a === 'f');
  $('#tabP').classList.toggle('on', a === 'p' || a === 'q');
  app.innerHTML = '';
  if (a === 'a') archive(app); else if (a === 's') reader(app, b, c); else if (a === 'f') search(app, decodeURIComponent(b || ''));
  else if (a === 'p') plist(app); else if (a === 'q') player(app, b); else if (a === 'set') settings(app, false); else home(app);
  if (a !== 's' || !c) scrollTo(0, 0);
}

// ---------- 자료함 ----------
let CLOUD_LIST = null, CLOUD_ERR = null, BUSY = '';
async function refreshCloud() {
  if (!cloud.user || !navigator.onLine) { CLOUD_LIST = null; return; }
  try { CLOUD_LIST = await cloud.listPacks(); CLOUD_ERR = null; } catch (e) { CLOUD_ERR = e.message || String(e); CLOUD_LIST = null; }
  if (!PID && !location.hash.slice(2)) library($('#app'));
}
function dday(date) { if (!date) return ''; const t = new Date(date + 'T00:00:00'), n = new Date(); n.setHours(0, 0, 0, 0); const d = Math.round((t - n) / 864e5); return d > 0 ? 'D-' + d : d === 0 ? 'D-DAY' : ''; }
function library(app) {
  $('#tt').textContent = 'studyhater';
  const ids = new Set([...Object.keys(LIB), ...(CLOUD_LIST || []).map(c => c.id)]);
  const rows = [...ids].map(id => {
    const L = LIB[id], C = (CLOUD_LIST || []).find(c => c.id === id);
    const info = L || { id, title: C.title, subtitle: C.subtitle, examDate: C.examDate, counts: C.counts || {} };
    const newer = C && L && (C.version || 0) > (L.version || 0);
    return { id, info, L, C, newer };
  }).sort((a, b) => (a.info.examDate || '9') < (b.info.examDate || '9') ? -1 : 1);
  const acct = !hasCloud ? '<p class="hint">로컬 모드: 자료와 기록이 이 기기에만 저장됩니다.</p>'
    : cloud.error ? `<p class="hint">${esc(cloud.error)}</p>`
    : !cloud.ready ? '<p class="hint">계정 확인 중…</p>'
    : cloud.user ? `<div class="row"><span>👤 ${esc(cloud.user.email)}</span><span style="flex:1"></span><button class="sec2" id="lo">로그아웃</button></div><p class="hint">${navigator.onLine ? (CLOUD_ERR ? '클라우드 목록을 못 불러왔습니다: ' + esc(CLOUD_ERR) : '자료와 풀이 기록이 계정에 동기화됩니다.') : '오프라인: 이 기기에 받은 자료만 열 수 있습니다.'}</p>`
    : `<form id="lf" class="login"><input type="email" id="le" placeholder="이메일 (Planerr와 같은 계정)" autocomplete="username" required><input type="password" id="lp" placeholder="비밀번호" autocomplete="current-password" required><button class="pri">로그인</button></form><p class="hint">로그인하면 올린 자료와 풀이 기록이 크롬북·아이패드·휴대폰에서 이어집니다. 로그인 없이도 이 기기에서 자료를 추가해 쓸 수 있습니다.</p>`;
  app.innerHTML = `<section class="hero"><h1>studyhater</h1><p>자료를 골라 개념을 펼쳐 보고 문제를 반복해서 풉니다.</p></section>
  <div class="card">${acct}</div>
  <h2 class="sec">내 자료</h2>
  ${rows.length ? rows.map(r => `<div class="pack card" data-id="${esc(r.id)}"><div class="row"><b style="font-size:1.08em">${esc(r.info.title)}</b>${dday(r.info.examDate) ? `<span class="tag star">${dday(r.info.examDate)}</span>` : ''}</div>
    <p class="hint" style="margin:2px 0 6px">${esc(r.info.subtitle || '')}</p>
    <div>${r.L ? '<span class="tag obj">기기에 저장됨</span>' : ''}${r.C ? '<span class="tag sa">클라우드</span>' : ''}${r.newer ? '<span class="tag var">새 버전 있음</span>' : ''}<span class="tag src">개념 ${r.info.counts?.secs ?? '?'}절 · 문제 ${r.info.counts?.probs ?? '?'}개</span></div>
    <div class="row" style="margin-top:10px"><button class="pri" data-act="open">${r.L && !r.newer ? '열기' : r.L ? '열기 (예전 판)' : '받아서 열기'}</button>${r.newer ? '<button class="sec2" data-act="get">새 버전 받기</button>' : ''}${r.L && cloud.user && !r.C ? '<button class="sec2" data-act="up">클라우드에 올리기</button>' : ''}${r.L ? '<button class="sec2" data-act="dl">기기에서 지우기</button>' : ''}${r.C ? '<button class="sec2" data-act="dc">클라우드에서 지우기</button>' : ''}</div></div>`).join('')
    : '<p class="empty">아직 자료가 없습니다. 아래에서 자료 파일(.json)을 추가하세요.</p>'}
  <div class="card"><b>자료 추가</b><p class="hint">자료 파일(.json)을 고르면 이 기기에 저장되고, 로그인 상태라면 계정에도 올라갑니다. 같은 id의 자료가 있으면 새 판으로 바뀝니다.</p>
  <label class="pri" style="display:inline-flex;align-items:center">자료 파일 고르기<input type="file" id="pf" accept=".json,application/json" hidden></label>
  <p class="hint" id="busy">${esc(BUSY)}</p></div>
  <p class="hint">studyhater v${APP_VERSION}</p>`;
  if ($('#lf')) $('#lf').onsubmit = e => { e.preventDefault(); cloud.login($('#le').value.trim(), $('#lp').value).then(() => toast('로그인했습니다')).catch(err => toast('로그인 실패: ' + (err.code || err.message))); };
  if ($('#lo')) $('#lo').onclick = () => { if (confirmLite('로그아웃할까요?')) cloud.logout(); };
  $('#pf').onchange = e => { const f = e.target.files[0]; if (f) addPackFile(f); e.target.value = ''; };
  $$('.pack', app).forEach(el => el.onclick = async e => {
    const b = e.target.closest('[data-act]'); if (!b) return; const id = el.dataset.id, act = b.dataset.act;
    if (act === 'open') { if (LIB[id]) go('#/' + encodeURIComponent(id)); else await fetchPack(id, true); }
    else if (act === 'get') await fetchPack(id, false);
    else if (act === 'up') { const pk = await idb.get('packs', id); if (pk) await uploadPack(pk); }
    else if (act === 'dl') { if (confirmLite('이 기기의 사본과 필기를 지울까요? (클라우드는 그대로)')) { await idb.del('packs', id); delete LIB[id]; saveLib(); toast('기기에서 지웠습니다'); library(app); } }
    else if (act === 'dc') { if (confirmLite('클라우드의 이 자료를 지울까요? (풀이 기록은 남음)')) { setBusy('클라우드에서 지우는 중…'); try { await cloud.deletePack(id); toast('클라우드에서 지웠습니다'); } catch (err) { toast('지우기 실패: ' + err.message); } setBusy(''); refreshCloud(); } }
  });
}
function setBusy(t) { BUSY = t; const b = $('#busy'); if (b) b.textContent = t; }
async function addPackFile(file) {
  let pack;
  try { pack = JSON.parse(await file.text()); } catch (e) { toast('JSON 파일을 읽지 못했습니다'); return; }
  if (!validPack(pack)) { toast('studyhater 자료 형식이 아닙니다'); return; }
  pack.version = Date.now();
  await idb.set('packs', pack.meta.id, pack); LIB[pack.meta.id] = libEntry(pack); saveLib();
  toast('이 기기에 추가했습니다: ' + pack.meta.title);
  if (cloud.user && navigator.onLine) await uploadPack(pack); else library($('#app'));
}
async function uploadPack(pack) {
  setBusy('계정에 올리는 중… 0%');
  try {
    const v = await cloud.uploadPack(pack, r => setBusy(`계정에 올리는 중… ${Math.round(r * 100)}%`));
    pack.version = v; await idb.set('packs', pack.meta.id, pack); LIB[pack.meta.id] = libEntry(pack); saveLib();
    toast('계정에 올렸습니다');
  } catch (e) { console.error(e); toast('올리기 실패: ' + (e.code || e.message), 3500); }
  setBusy(''); await refreshCloud(); if (!PID) library($('#app'));
}
async function fetchPack(id, open) {
  if (!cloud.user || !navigator.onLine) { toast('로그인한 온라인 상태에서 받을 수 있습니다'); return; }
  setBusy('자료 받는 중…');
  try {
    const pack = await cloud.downloadPack(id, r => setBusy(`자료 받는 중… ${Math.round(r * 100)}%`));
    await idb.set('packs', id, pack); LIB[id] = libEntry(pack); saveLib(); if (PID === id) PID = null;
    toast('이 기기에 저장했습니다. 이제 오프라인에서도 열립니다');
    setBusy(''); if (open) go('#/' + encodeURIComponent(id)); else library($('#app'));
  } catch (e) { console.error(e); setBusy(''); toast('받기 실패: ' + (e.code || e.message), 3500); }
}

// ---------- 공통 그리기 ----------
function tagHTML(t) { return `<span class="tag ${/^sa/.test(t) ? 'sa' : 'obj'}">${esc(TN[t] || t)}</span>`; }
function fig(el) {
  $$('img[data-fig]', el).forEach(i => { const f = D.figs && D.figs[i.dataset.fig]; if (f) { i.src = f.src; if (f.w) { i.width = f.w; i.height = f.h; } i.loading = 'lazy'; } else i.alt = '[그림 없음]'; });
  $$('img', el).forEach(i => i.onclick = () => zoom(i.src));
  $$('table', el).forEach(t => { if (t.parentNode.classList.contains('tw')) return; const w = document.createElement('div'); w.className = 'tw'; t.parentNode.insertBefore(w, t); w.appendChild(t); });
}
function zoom(src) { const z = document.createElement('div'); z.className = 'zoom fit'; z.innerHTML = `<button class="x">닫기 ✕</button><img src="${src}" alt="">`; document.body.appendChild(z); $('img', z).onclick = e => { e.stopPropagation(); z.classList.toggle('fit'); }; $('.x', z).onclick = () => z.remove(); z.onclick = e => { if (e.target === z) z.remove(); }; }
function stat(list) { let ok = 0, bad = 0, mid = 0; list.forEach(p => { const r = ST.prog.res[p.id]; if (!r) return; if (r.r === 'ok') ok++; else if (r.r === 'bad') bad++; else mid++; }); return { ok, bad, mid, done: ok + bad + mid }; }
const secLink = r => SEC[r] ? `<button class="lk" data-h="${H('s/' + r)}">${esc(UNIT[SEC[r].u].short)} ${SEC[r].n ?? ''}절</button>` : '';
const bindH = el => $$('[data-h]', el).forEach(b => b.onclick = () => go(b.dataset.h));

// ---------- 자료 첫 화면 ----------
function home(app) {
  $('#tt').textContent = M.title;
  const rd = SECS.filter(s => isOn('read', s.id)).length, st = stat(PROBS), wrong = PROBS.filter(p => ST.prog.res[p.id] && ST.prog.res[p.id].r !== 'ok').length, sc = M.scope;
  app.innerHTML = `<section class="hero"><h1>${esc(M.title)}</h1><p>${esc(M.subtitle || '')}</p>${dday(M.examDate) ? `<span class="dday">${dday(M.examDate)}</span>` : ''}</section>
  <div class="big2"><button class="bigb" data-h="${H('a')}"><i>📚</i><b>개념 아카이브</b><span>단원·절을 골라 필요한 부분만 펼쳐 보기</span></button><button class="bigb" data-h="${H('p')}"><i>✍️</i><b>문제풀이</b><span>${PROBS.length}문제 · 틀린 문제만 다시 풀기</span></button></div>
  <div class="card"><div class="stat"><div><small>읽은 절</small><b>${rd} / ${SECS.length}</b></div><div><small>푼 문제</small><b>${st.done} / ${PROBS.length}</b></div><div><small>다시 볼 문제</small><b>${wrong}</b></div></div><div class="meter"><i style="width:${SECS.length ? rd / SECS.length * 100 : 0}%"></i></div></div>
  ${sc ? `${sc.objective ? `<h2 class="sec">시험 범위 · 객관형</h2><div class="card">${sc.note ? `<p class="hint" style="margin:0 0 6px">${esc(sc.note)}</p>` : ''}<ul class="scope" style="margin:0;padding-left:1.2em">${sc.objective.map(o => `<li>${esc(o.t)} ${(o.refs || []).map(secLink).join('')}</li>`).join('')}</ul></div>` : ''}
  ${sc.written ? `<h2 class="sec">시험 범위 · 서답형 (단답 → 서술)</h2><div class="card">${sc.written.map(w => `<div class="pair"><span class="n">${w.n}</span><div><b>${esc(w.short)}</b> → ${esc(w.long)}<small>${(w.refs || []).map(secLink).join(' ')}</small></div></div>`).join('')}</div>` : ''}` : ''}`;
  bindH(app);
}

// ---------- 개념 아카이브 ----------
const AF = [['all', '전체'], ['star', '★ 필수'], ['obj', '객관형'], ['sa', '서답형'], ['bm', '북마크'], ['unread', '안 읽음']];
function secPass(s, f) { if (f === 'star') return s.star; if (f === 'obj') return s.tags.includes('obj'); if (f === 'sa') return s.tags.some(t => /^sa/.test(t)); if (f === 'bm') return isOn('bm', s.id); if (f === 'unread') return !isOn('read', s.id); return true; }
const pgOf = t => (t.match(/\(([^()]*쪽)\)\s*$/) || [, ''])[1], noPg = t => t.replace(/\s*\([^()]*쪽\)\s*$/, '');
function archive(app) {
  $('#tt').textContent = '개념 아카이브';
  app.innerHTML = `<form class="search" id="sf"><input id="sq" type="search" placeholder="개념 검색" enterkeyhint="search"><button class="pri">검색</button></form>
  <div class="chips" id="afc">${AF.map(f => `<button class="chip${ST.af === f[0] ? ' on' : ''}" data-f="${f[0]}">${f[1]}</button>`).join('')}</div><div id="al"></div>`;
  $('#sf').onsubmit = e => { e.preventDefault(); const q = $('#sq').value.trim(); if (q) go(H('f/' + encodeURIComponent(q))); };
  $('#afc').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; ST.af = b.dataset.f; lsSet(P + 'af', ST.af); archive(app); };
  const al = $('#al'); let any = 0;
  D.units.forEach(u => {
    const ss = u.sections.filter(s => secPass(s, ST.af)); if (!ss.length) return; any = 1;
    const rd = u.sections.filter(s => isOn('read', s.id)).length;
    const d = document.createElement('details'); d.className = 'unit'; d.open = lsGet(P + 'open-' + u.id, true); d.ontoggle = () => lsSet(P + 'open-' + u.id, d.open);
    d.innerHTML = `<summary>${esc(u.short)} · ${esc(u.title)} <small>${rd}/${u.sections.length}</small></summary>` + ss.map(s => `<div class="srow"><button class="rd${isOn('read', s.id) ? ' on' : ''}" data-r="${s.id}" aria-label="읽음 표시">${isOn('read', s.id) ? '✓' : ''}</button><button class="go" data-s="${s.id}"><b>${esc(noPg(s.title))}</b><span class="pg">${esc(pgOf(s.title))}</span><br>${s.star ? '<span class="tag star">★ 필수</span>' : ''}${s.tags.map(tagHTML).join('')}${isOn('bm', s.id) ? '<span class="tag src">🔖</span>' : ''}</button>${s.subs.length ? `<button class="ex" data-x="${s.id}" aria-label="소제목 펼치기">☰</button>` : ''}</div><ul class="subl" id="sl-${s.id}" hidden>${s.subs.map(h => `<li><button data-s="${s.id}" data-h3="${h.id}">${esc(h.title)}</button></li>`).join('')}</ul>`).join('');
    al.appendChild(d);
  });
  if (!any) al.innerHTML = '<p class="empty">이 조건에 맞는 절이 없습니다.</p>';
  al.onclick = e => {
    const r = e.target.closest('[data-r]'); if (r) { const on = toggle('read', r.dataset.r); r.classList.toggle('on', on); r.textContent = on ? '✓' : ''; return; }
    const x = e.target.closest('[data-x]'); if (x) { const l = $('#sl-' + x.dataset.x); l.hidden = !l.hidden; return; }
    const s = e.target.closest('[data-s]'); if (s) go(H('s/' + s.dataset.s + (s.dataset.h3 ? '/' + s.dataset.h3 : '')));
  };
}
function reader(app, id, h3) {
  const s = SEC[id]; if (!s) { app.innerHTML = '<p class="empty">없는 절입니다.</p>'; return; }
  const u = UNIT[s.u]; $('#tt').textContent = u.short + ' · ' + u.title;
  const i = SECS.indexOf(s), pv = SECS[i - 1], nx = SECS[i + 1], rel = PROBS.filter(p => p.sec === id || (p.secs || []).includes(id));
  app.innerHTML = `<article class="doc"><h1 class="st">${esc(s.title)}</h1><div>${s.star ? '<span class="tag star">★ 필수</span>' : ''}${s.tags.map(tagHTML).join('')}</div>
  ${s.subs.length ? `<nav class="toc">${s.subs.map(h => `<button data-j="${h.id}">${esc(h.title)}</button>`).join('')}</nav>` : ''}<div id="body">${s.html}</div></article>
  <div class="nav2"><button id="mkb">${SET.mask ? '🙈 빈칸 가림' : '👁 빈칸 보임'}</button><button id="rdb">${isOn('read', id) ? '✓ 읽음' : '읽음 표시'}</button><button id="bmb">${isOn('bm', id) ? '🔖 북마크됨' : '북마크'}</button></div>
  ${rel.length ? `<div class="nav2"><button class="pri" id="rpb">이 절 관련 문제 ${rel.length}개 풀기</button></div>` : ''}
  <div class="nav2">${pv ? `<button data-h="${H('s/' + pv.id)}">← ${esc(UNIT[pv.u].short)} ${pv.n ?? ''}</button>` : ''}${nx ? `<button data-h="${H('s/' + nx.id)}">${esc(UNIT[nx.u].short)} ${nx.n ?? ''} →</button>` : ''}</div>`;
  fig(app); bindH(app);
  document.body.classList.toggle('mask', !!SET.mask);
  $$('[data-j]', app).forEach(b => b.onclick = () => { const t = document.getElementById(b.dataset.j); if (t) t.scrollIntoView({ behavior: 'smooth' }); });
  $('#mkb').onclick = e => { SET.mask = !SET.mask; saveSet(); document.body.classList.toggle('mask', SET.mask); $$('#body strong.rv').forEach(x => x.classList.remove('rv')); e.target.textContent = SET.mask ? '🙈 빈칸 가림' : '👁 빈칸 보임'; toast(SET.mask ? '굵은 글씨(빈칸 정답)를 가렸습니다. 누르면 보입니다' : '빈칸을 모두 보여 줍니다'); };
  $('#body').addEventListener('click', e => { const b = e.target.closest('strong'); if (b && SET.mask) b.classList.toggle('rv'); });
  $('#rdb').onclick = e => { e.target.textContent = toggle('read', id) ? '✓ 읽음' : '읽음 표시'; };
  $('#bmb').onclick = e => { e.target.textContent = toggle('bm', id) ? '🔖 북마크됨' : '북마크'; };
  if (rel.length) $('#rpb').onclick = () => startQueue(rel.map(p => p.id));
  if (h3) requestAnimationFrame(() => { const t = document.getElementById(h3); if (t) t.scrollIntoView(); });
}
function search(app, q) {
  $('#tt').textContent = '검색';
  app.innerHTML = `<form class="search" id="sf"><input id="sq" type="search" value="${esc(q)}" enterkeyhint="search"><button class="pri">검색</button></form><div id="sr"></div>`;
  $('#sf').onsubmit = e => { e.preventDefault(); const v = $('#sq').value.trim(); if (v) go(H('f/' + encodeURIComponent(v))); };
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean), out = [];
  SECS.forEach(s => s.idx.forEach(c => { const t = c.t.toLowerCase(); if (terms.every(w => t.includes(w))) { const sub = c.h ? s.subs.find(x => x.id === c.h) : null; const p = t.indexOf(terms[0]); out.push({ s, c, sub, snip: c.t.slice(Math.max(0, p - 40), p + 90) }); } }));
  PROBS.forEach(p => { const t = ((p.title || '') + ' ' + (p.stem || '')).replace(/<[^>]+>/g, ' ').toLowerCase(); if (terms.every(w => t.includes(w))) out.push({ p }); });
  const hl = s => { let h = esc(s); terms.forEach(w => { h = h.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), m => `<mark>${m}</mark>`); }); return h; };
  $('#sr').innerHTML = `<p class="hint">결과 ${out.length}개</p>` + (out.length ? '<div class="card" style="padding:4px 14px">' + out.slice(0, 80).map(o => o.p ? `<div class="res" data-q="${o.p.id}"><b>✍️ ${esc(o.p.title || o.p.id)}</b><small>${esc(UNIT[o.p.unit]?.short || '')} 문제</small></div>` : `<div class="res" data-s="${o.s.id}" data-h3="${o.c.h}"><b>${esc(UNIT[o.s.u].short)} · ${esc(o.s.title)}${o.sub ? ' › ' + esc(o.sub.title) : ''}</b><small>…${hl(o.snip)}…</small></div>`).join('') + '</div>' : '<p class="empty">찾는 내용이 없습니다.</p>');
  $('#sr').onclick = e => { const r = e.target.closest('.res'); if (!r) return; if (r.dataset.q) startQueue([r.dataset.q]); else go(H('s/' + r.dataset.s + (r.dataset.h3 ? '/' + r.dataset.h3 : ''))); };
}

// ---------- 문제풀이 ----------
const KIND = { mc: '객관형', set: '서답형 세트', ex: '풀이형' };
function pPass(p, f) {
  if (f.u !== 'all' && p.unit !== f.u) return false; if (f.k !== 'all' && p.type !== f.k) return false;
  const r = ST.prog.res[p.id];
  if (f.s === 'new' && r) return false; if (f.s === 'wrong' && !(r && r.r !== 'ok')) return false; if (f.s === 'ok' && !(r && r.r === 'ok')) return false; if (f.s === 'fav' && !isOn('pf', p.id)) return false;
  if (f.o === 'book' && p.src === '변형') return false; if (f.o === 'var' && p.src !== '변형') return false; if (f.o === 'star' && !(p.tags || []).length) return false;
  return true;
}
function plist(app) {
  $('#tt').textContent = '문제풀이'; const f = ST.pfl;
  if (!PROBS.length) { app.innerHTML = '<p class="empty">이 자료에는 문제가 없습니다.</p>'; return; }
  const opt = (k, arr) => `<select class="sel" data-k="${k}">${arr.map(a => `<option value="${a[0]}"${f[k] === a[0] ? ' selected' : ''}>${a[1]}</option>`).join('')}</select>`;
  const list = PROBS.filter(p => pPass(p, f)), st = stat(list);
  app.innerHTML = `<div class="card"><div class="filters">${opt('u', [['all', '전체 단원'], ...D.units.map(u => [u.id, u.short])])}${opt('k', [['all', '모든 유형'], ['mc', '객관형'], ['set', '서답형 세트'], ['ex', '풀이형']])}${opt('s', [['all', '모든 상태'], ['new', '안 푼 문제'], ['wrong', '다시 볼 문제'], ['ok', '맞은 문제'], ['fav', '★ 즐겨찾기']])}${opt('o', [['all', '모든 출처'], ['book', '교재 원문'], ['var', '변형'], ['star', '시험 범위(★)']])}</div>
  <div class="stat" style="margin-top:10px"><div><small>문제</small><b>${list.length}</b></div><div><small>맞음</small><b style="color:var(--ok)">${st.ok}</b></div><div><small>틀림·부분</small><b style="color:var(--bad)">${st.bad + st.mid}</b></div></div>
  <div class="row" style="margin-top:10px"><button class="pri" id="pa" ${list.length ? '' : 'disabled'}>순서대로 풀기</button><button class="sec2" id="pb" ${list.length ? '' : 'disabled'}>섞어서 풀기</button></div></div>
  <div class="card" style="padding:0">${list.length ? list.map(p => { const r = ST.prog.res[p.id]; return `<div class="prow" data-q="${p.id}"><span class="dot ${r ? r.r : ''}"></span><div class="tx"><div><b>${esc(p.title || p.id)}</b></div><small>${esc(UNIT[p.unit]?.short || '')} · ${KIND[p.type] || ''} · ${esc(p.src || '')}${isOn('pf', p.id) ? ' · ★' : ''}</small> ${(p.tags || []).map(tagHTML).join('')}</div></div>`; }).join('') : '<p class="empty" style="margin:12px">조건에 맞는 문제가 없습니다.</p>'}</div>`;
  $$('select', app).forEach(s => s.onchange = () => { f[s.dataset.k] = s.value; lsSet(P + 'pfl', f); plist(app); });
  if (list.length) { $('#pa').onclick = () => startQueue(list.map(p => p.id)); $('#pb').onclick = () => startQueue(shuffle(list.map(p => p.id))); }
  $$('.prow', app).forEach(r => r.onclick = () => { const ids = list.map(p => p.id); startQueue(ids, ids.indexOf(r.dataset.q)); });
}
function startQueue(ids, at = 0) { try { sessionStorage.setItem(P + 'q', JSON.stringify(ids)); } catch (e) { /* 무시 */ } window.QUEUE = ids; go(H('q/' + encodeURIComponent(ids[Math.max(0, at)]))); }
function queue() { if (window.QUEUE) return window.QUEUE; try { return JSON.parse(sessionStorage.getItem(P + 'q')) || []; } catch (e) { return []; } }
function record(id, r, extra) { const o = { ...(ST.prog.res[id] || { n: 0 }) }; o.n = (o.n || 0) + 1; o.r = r; o.t = Date.now(); if (extra) Object.assign(o, extra); ST.prog.res[id] = o; saveProg(); }
const CIR = '①②③④⑤⑥⑦⑧';
const figsHTML = p => (p.figs || []).length ? `<div class="figs">${p.figs.map(k => `<img data-fig="${esc(k)}" alt="" style="--w:${(p.figw && p.figw[k]) || '90%'}">`).join('')}</div>` : '';
function player(app, rawId) {
  const id = decodeURIComponent(rawId || ''), p = PROB[id]; if (!p) { app.innerHTML = '<p class="empty">없는 문제입니다.</p>'; return; }
  let Q = queue(); if (!Q.includes(id)) Q = [id]; const i = Q.indexOf(id);
  $('#tt').textContent = `${i + 1} / ${Q.length} · ${KIND[p.type] || ''}`;
  const secs = [p.sec, ...(p.secs || [])].filter(x => SEC[x]);
  app.innerHTML = `<div class="pvw" id="pvw"><div class="pq"><div class="card"><div class="qhead"><span class="tag src">${esc(UNIT[p.unit]?.short || '')}</span><span class="tag ${p.src === '변형' ? 'var' : 'src'}">${esc(p.src || '')}</span>${(p.tags || []).map(tagHTML).join('')}<span style="flex:1"></span><button class="ib${isOn('pf', id) ? ' on' : ''}" id="pfv" aria-label="즐겨찾기">${isOn('pf', id) ? '★' : '☆'}</button></div>
  ${p.title ? `<b>${esc(p.title)}</b>` : ''}<div class="stem">${p.stem || ''}</div>${figsHTML(p)}<div id="pbody"></div></div>
  ${secs.length ? `<div class="row" style="margin:10px 0">${secs.map(s => `<button class="sec2" data-h="${H('s/' + s)}">📚 ${esc(UNIT[SEC[s].u].short)} ${SEC[s].n ?? ''}절 개념</button>`).join('')}</div>` : ''}
  <div class="nav2"><button id="pv" ${i > 0 ? '' : 'disabled'}>← 이전</button><button id="pl">목록</button><button class="pri" id="nx">${i < Q.length - 1 ? '다음 →' : '끝'}</button></div></div>
  <div class="pink"><button class="sec2" id="inkb" style="width:100%">✏️ 필기 열기</button><div id="inkh"></div></div></div>`;
  const B = $('#pbody'); if (p.type === 'mc') mc(B, p); else parts(B, p);
  fig(app); bindH(app);
  $('#pfv').onclick = e => { const on = toggle('pf', id); e.target.textContent = on ? '★' : '☆'; e.target.classList.toggle('on', on); };
  $('#pv').onclick = () => go(H('q/' + encodeURIComponent(Q[i - 1]))); $('#pl').onclick = () => go(H('p'));
  $('#nx').onclick = () => { if (i < Q.length - 1) go(H('q/' + encodeURIComponent(Q[i + 1]))); else { toast('세트 끝! 목록으로 이동합니다'); go(H('p')); } };
  $('#inkb').onclick = () => { if (INK) { stopInk(); lsSet('sh:inkopen', false); $('#inkh').innerHTML = ''; $('#inkb').textContent = '✏️ 필기 열기'; } else { openInk($('#inkh'), id); $('#inkb').textContent = '✏️ 필기 닫기'; } };
  if (lsGet('sh:inkopen', false)) { openInk($('#inkh'), id); $('#inkb').textContent = '✏️ 필기 닫기'; }
  document.onkeydown = e => {
    if (e.target.matches('input,textarea,select')) return;
    if (e.key === 'ArrowRight') $('#nx').click(); else if (e.key === 'ArrowLeft' && i > 0) $('#pv').click();
    else if (p.type === 'mc' && /^[1-5]$/.test(e.key)) { const c = $$('.ch', B)[+e.key - 1]; if (c && !c.disabled) c.click(); }
    else if (e.key === 'Enter') { const g = $('#grade', B); if (g && !g.disabled) g.click(); }
  };
}
function mc(B, p) {
  let pick = -1; const done = ST.prog.res[p.id];
  B.innerHTML = `${p.box ? `<div class="box">${p.box.map(s => `<div class="st"><b>${s.l}.</b><span>${s.t}</span><span class="ox" data-ox></span></div>`).join('')}</div>` : ''}
  <div class="chs">${p.choices.map((c, j) => `<button class="ch" data-j="${j}"><span class="no">${CIR[j]}</span><span>${c}</span></button>`).join('')}</div>
  <div class="row"><button class="pri" id="grade" disabled>채점하기</button>${done ? `<span class="hint">이전 기록: ${done.r === 'ok' ? '맞음' : '틀림'} · ${done.n}회 풀이</span>` : ''}</div><div id="out"></div>`;
  const cs = $$('.ch', B);
  cs.forEach(c => c.onclick = () => { pick = +c.dataset.j; cs.forEach(x => x.classList.toggle('pick', x === c)); $('#grade', B).disabled = false; });
  $('#grade', B).onclick = () => {
    if (pick < 0) return; const ok = pick === p.ans;
    cs.forEach((c, j) => { c.disabled = true; c.classList.remove('pick'); if (j === p.ans) c.classList.add('ok'); else if (j === pick) c.classList.add('bad'); });
    record(p.id, ok ? 'ok' : 'bad', { pick }); $('#grade', B).disabled = true;
    if (p.box) $$('.box .st', B).forEach((r, k) => { const s = p.box[k], o = $('[data-ox]', r); o.textContent = s.ok ? '○' : '×'; o.style.color = s.ok ? 'var(--ok)' : 'var(--bad)'; });
    $('#out', B).innerHTML = `<div class="verdict ${ok ? 'ok' : 'bad'}">${ok ? '정답입니다!' : '오답 · 정답은 ' + CIR[p.ans]}</div><div class="sol"><h4>해설</h4>${p.box ? p.box.map(s => `<p><b>${s.l}. ${s.ok ? '<span style="color:var(--ok)">○</span>' : '<span style="color:var(--bad)">×</span>'}</b> ${s.why || ''}</p>`).join('') : ''}${p.sol || ''}</div><div class="row"><button class="sec2" id="retry">다시 풀기</button></div>`;
    fig($('#out', B)); $('#retry', B).onclick = () => mc(B, p);
  };
}
function parts(B, p) {
  const PS = p.type === 'ex' ? [{ label: '풀이', q: '', a: p.a, sol: p.sol }] : (p.parts || []);
  const prev = (ST.prog.res[p.id] && ST.prog.res[p.id].g) || [], g = [], shown = new Set(); let open = 0;
  function draw() {
    B.innerHTML = PS.map((q, k) => `<div class="part${k > open ? ' lock' : ''}">${PS.length > 1 || q.label !== '풀이' ? `<div class="pl">${esc(q.label || '')}${q.pts ? ` <span class="hint">[${q.pts}점]</span>` : ''}</div>` : ''}${q.q ? `<div class="stem">${q.q}</div>` : ''}
    ${k > open ? '<p class="hint">앞 문항의 답을 확인하면 열립니다.</p>' : !shown.has(k) ? `<div class="row" style="margin-top:8px"><button class="pri" data-show="${k}">모범답안 보기</button>${prev[k] ? `<span class="hint">이전 자가채점: ${({ ok: '맞음', mid: '부분', bad: '틀림' })[prev[k]]}</span>` : ''}</div>`
      : `<div class="sol"><h4>모범답안</h4>${q.a || ''}${q.sol ? `<h4 style="margin-top:10px">해설</h4>${q.sol}` : ''}</div><div class="sg"><button class="g-ok${g[k] === 'ok' ? ' on' : ''}" data-g="ok" data-k="${k}">맞음</button><button class="g-mid${g[k] === 'mid' ? ' on' : ''}" data-g="mid" data-k="${k}">부분</button><button class="g-bad${g[k] === 'bad' ? ' on' : ''}" data-g="bad" data-k="${k}">틀림</button></div>`}</div>`).join('');
    fig(B);
    $$('[data-show]', B).forEach(b => b.onclick = () => { shown.add(+b.dataset.show); draw(); });
    $$('[data-g]', B).forEach(b => b.onclick = () => {
      const k = +b.dataset.k; g[k] = b.dataset.g; if (k === open && open < PS.length - 1) open++;
      if (g.filter(x => x).length === PS.length) record(p.id, g.includes('bad') ? 'bad' : g.includes('mid') ? 'mid' : 'ok', { g: g.slice() });
      draw();
    });
  }
  draw();
}

// ---------- 필기 (문제별, 이 기기에만 저장) ----------
let INK = null;
function openInk(host, pid) {
  lsSet('sh:inkopen', true); const key = PID + '|' + pid;
  $('#pvw')?.classList.add('on'); $('#app').classList.add('split');
  host.innerHTML = `<div class="ink" id="ink"><div class="itb"><button data-t="pen" class="on" title="펜">✒️</button><button data-c="#17202f"><span class="cl" style="background:#17202f"></span></button><button data-c="#1f5fd1"><span class="cl" style="background:#1f5fd1"></span></button><button data-c="#d23b2b"><span class="cl" style="background:#d23b2b"></span></button><input type="range" min="1" max="12" value="3" id="iw" aria-label="굵기"><button data-t="er" title="지우개">🧽</button><button id="iu" title="실행 취소">↶</button><button id="ic" title="전체 지우기">🗑</button><button id="if" title="크게">⛶</button><button id="ix" title="손가락 필기">☝️</button></div><div class="cvw" id="cvw"><canvas id="cv"></canvas></div></div><p class="hint">펜·마우스로 쓰면 문제별로 이 기기에 자동 저장됩니다. 손가락으로 쓰려면 ☝️를 켜세요. 화면 이동은 필기 칸 바깥을 밀면 됩니다.</p>`;
  const cv = $('#cv'), wrap = $('#cvw'), cx = cv.getContext('2d');
  let S = [], cur = null, tool = 'pen', col = '#17202f', w = 3, finger = lsGet('sh:finger', false), dpr = 1, tm = 0;
  $('#ix').classList.toggle('on', finger);
  function size() { const r = wrap.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); cv.width = r.width * dpr; cv.height = r.height * dpr; redraw(); }
  function seg(s) {
    if (!s.p.length) return; cx.lineCap = 'round'; cx.lineJoin = 'round'; cx.globalCompositeOperation = s.er ? 'destination-out' : 'source-over'; cx.strokeStyle = s.c;
    for (let k = 1; k < s.p.length; k++) { const a = s.p[k - 1], b = s.p[k]; cx.lineWidth = s.w * (s.er ? 4 : 1) * (0.55 + 0.9 * (b[2] || 0.5)) * dpr; cx.beginPath(); cx.moveTo(a[0] * cv.width, a[1] * cv.width); cx.lineTo(b[0] * cv.width, b[1] * cv.width); cx.stroke(); }
    if (s.p.length === 1) { const a = s.p[0]; cx.fillStyle = s.c; cx.beginPath(); cx.arc(a[0] * cv.width, a[1] * cv.width, s.w * dpr * 0.6, 0, 7); cx.fill(); }
    cx.globalCompositeOperation = 'source-over';
  }
  function redraw() { cx.clearRect(0, 0, cv.width, cv.height); S.forEach(seg); }
  const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.width, e.pressure || 0.5]; };
  const persist = () => { clearTimeout(tm); tm = setTimeout(() => idb.set('ink', key, { s: S }).catch(() => {}), 400); };
  cv.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !finger) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); cur = { c: col, w, er: tool === 'er', p: [pt(e)] }; S.push(cur); seg(cur); });
  cv.addEventListener('pointermove', e => { if (!cur) return; e.preventDefault(); const ev = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; ev.forEach(x => cur.p.push(pt(x))); seg({ ...cur, p: cur.p.slice(-ev.length - 1) }); });
  const up = () => { if (cur) { cur = null; persist(); } }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  $$('.itb [data-t]').forEach(b => b.onclick = () => { tool = b.dataset.t; $$('.itb [data-t]').forEach(x => x.classList.toggle('on', x === b)); });
  $$('.itb [data-c]').forEach(b => b.onclick = () => { col = b.dataset.c; tool = 'pen'; $$('.itb [data-t]').forEach(x => x.classList.toggle('on', x.dataset.t === 'pen')); });
  $('#iw').oninput = e => { w = +e.target.value; };
  $('#iu').onclick = () => { S.pop(); redraw(); persist(); };
  $('#ic').onclick = () => { if (confirmLite('이 문제의 필기를 모두 지울까요?')) { S = []; redraw(); persist(); } };
  $('#if').onclick = () => { $('#ink').classList.toggle('full'); document.body.style.overflow = $('#ink').classList.contains('full') ? 'hidden' : ''; requestAnimationFrame(size); };
  $('#ix').onclick = () => { finger = !finger; lsSet('sh:finger', finger); $('#ix').classList.toggle('on', finger); toast(finger ? '손가락 필기 켜짐' : '손가락 필기 꺼짐 (펜·마우스만)'); };
  const ro = new ResizeObserver(size); ro.observe(wrap);
  idb.get('ink', key).then(v => { if (v && v.s) { S = v.s; redraw(); } }).catch(() => {});
  INK = { stop: () => { ro.disconnect(); clearTimeout(tm); idb.set('ink', key, { s: S }).catch(() => {}); document.body.style.overflow = ''; } };
}
function stopInk() { if (INK) { INK.stop(); INK = null; } document.onkeydown = null; $('#pvw')?.classList.remove('on'); $('#app')?.classList.remove('split'); }

// ---------- 설정 ----------
function settings(app, global) {
  $('#tt').textContent = '설정';
  app.innerHTML = `<div class="card"><b>화면 테마</b><div class="chips">${[['auto', '기기 설정'], ['light', '밝게'], ['dark', '어둡게']].map(t => `<button class="chip${SET.theme === t[0] ? ' on' : ''}" data-th="${t[0]}">${t[1]}</button>`).join('')}</div>
  <b>글자 크기</b><div class="chips">${[14, 15, 16, 17, 18, 20].map(s => `<button class="chip${SET.fs === s ? ' on' : ''}" data-fs="${s}">${s}</button>`).join('')}</div></div>
  ${!global ? `<div class="card"><b>${esc(M.title)} 기록</b><p class="hint">${cloud.user ? '읽음·북마크·풀이 기록은 계정에 동기화됩니다. 필기는 이 기기에만 있습니다.' : '로그인하지 않아 기록이 이 기기에만 저장됩니다. 다른 기기로 옮기려면 내보내기 → 가져오기를 쓰세요.'}</p>
  <div class="row"><button class="sec2" id="ex">기록 내보내기</button><label class="sec2" style="display:inline-flex;align-items:center">기록 가져오기<input type="file" id="im" accept=".json" hidden></label></div>
  <div class="row" style="margin-top:8px"><button class="sec2" id="r1">읽음·북마크 초기화</button><button class="sec2" id="r2">문제 기록 초기화</button></div></div>` : ''}
  <div class="card"><b>필기</b><div class="row" style="margin-top:6px"><button class="sec2" id="r3">이 기기의 필기 전체 삭제</button></div></div>
  <p class="hint">studyhater v${APP_VERSION}</p>`;
  $$('[data-th]', app).forEach(b => b.onclick = () => { SET.theme = b.dataset.th; saveSet(); applySet(); settings(app, global); });
  $$('[data-fs]', app).forEach(b => b.onclick = () => { SET.fs = +b.dataset.fs; saveSet(); applySet(); settings(app, global); });
  $('#r3').onclick = () => { if (confirmLite('이 기기의 모든 필기를 지울까요?')) idb.clear('ink').then(() => toast('필기를 지웠습니다')); };
  if (global) return;
  $('#ex').onclick = () => { const blob = new Blob([JSON.stringify({ id: M.id, prog: ST.prog })], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = M.id + '-기록.json'; a.click(); };
  $('#im').onchange = e => { const f = e.target.files[0]; if (!f) return; f.text().then(t => { const o = JSON.parse(t); if (o.id !== M.id) { toast('다른 자료의 기록입니다'); return; } ST.prog = mergeProg(ST.prog, o.prog); saveProg(); toast('기록을 합쳤습니다'); }).catch(() => toast('파일을 읽지 못했습니다')); };
  $('#r1').onclick = () => { if (confirmLite('읽음·북마크를 초기화할까요?')) { SECS.forEach(s => { if (isOn('read', s.id)) flag('read', s.id, false); if (isOn('bm', s.id)) flag('bm', s.id, false); }); toast('초기화했습니다'); } };
  $('#r2').onclick = () => { if (confirmLite('문제 기록을 초기화할까요?')) { ST.prog.res = {}; saveProg(); toast('초기화했습니다'); } };
}

// ---------- 시작 ----------
cloud.on(() => { if (cloud.user) refreshCloud(); else CLOUD_LIST = null; if (!PID) library($('#app')); else if (cloud.user) syncProg(); });
addEventListener('online', () => { refreshCloud(); if (PID) syncProg(); });
cloud.init();
route();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(err => console.warn('서비스 워커 등록 실패', err)));
}
