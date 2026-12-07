// 계정과 클라우드 저장(Firebase). Planerr와 같은 Firebase 프로젝트를 쓰지만
// 앱 인스턴스 이름(APP_NAME)을 달리해 로그인 상태·캐시가 Planerr와 섞이지 않습니다.
//
// 저장 구조 (users/{uid}/ 아래, Planerr가 쓰지 않는 컬렉션만 사용)
//   studyPacks/{자료 id}                 목록용 정보: title, subtitle, examDate, version, counts, metaJson, outlineJson
//   studyPacks/{자료 id}/secs/{절 id}     개념 절 본문: html, idx(검색용 텍스트, JSON 문자열)
//   studyPacks/{자료 id}/probs/{c0,c1…}   문제 묶음: json(문제 배열의 JSON 문자열, 1MB 제한 때문에 나눔)
//   studyPacks/{자료 id}/figs/{그림 키}   그림: k, src(data URI), w, h
//   studyProgress/{자료 id}               풀이 기록·읽음·북마크: json, t
import { firebaseConfig, APP_NAME } from './config.js';

export const hasCloud = !!(firebaseConfig && firebaseConfig.apiKey && firebaseConfig.projectId);
let fb = null, db = null, auth = null;
const subs = new Set();
const emit = () => subs.forEach(f => { try { f(); } catch (e) { console.error(e); } });

export const cloud = {
  ready: !hasCloud, user: null, error: null,
  on(fn) { subs.add(fn); return () => subs.delete(fn); },

  async init() {
    if (!hasCloud) return;
    try {
      fb = await import('./vendor/firebase.js');
      const app = fb.initializeApp(firebaseConfig, APP_NAME);
      db = fb.initializeFirestore(app, { localCache: fb.memoryLocalCache() });
      auth = fb.getAuth(app);
      fb.onAuthStateChanged(auth, u => { this.user = u ? { uid: u.uid, email: u.email } : null; this.ready = true; emit(); });
    } catch (e) {
      console.error(e);
      this.error = '계정 기능을 불러오지 못했습니다. 처음 한 번은 인터넷에 연결된 상태로 열어 주세요.';
      this.ready = true; emit();
    }
  },
  login(email, pw) { return fb.signInWithEmailAndPassword(auth, email, pw); },
  logout() { return fb.signOut(auth); },

  _col(...p) { return fb.collection(db, 'users', this.user.uid, ...p); },
  _doc(...p) { return fb.doc(db, 'users', this.user.uid, ...p); },

  // 서버에서 한 번 읽기 (이 번들에는 getDocs가 없어 onSnapshot을 한 번만 받고 끊음)
  _once(ref, timeout = 20000) {
    return new Promise((res, rej) => {
      let unsub = () => {};
      const tm = setTimeout(() => { unsub(); rej(new Error('서버 응답이 없습니다(오프라인일 수 있음)')); }, timeout);
      unsub = fb.onSnapshot(ref, { includeMetadataChanges: true }, snap => {
        if (snap.metadata.fromCache) return;
        clearTimeout(tm); unsub(); res(snap);
      }, err => { clearTimeout(tm); rej(err); });
    });
  },
  async _docs(ref) { const s = await this._once(ref); const out = []; s.forEach(d => out.push({ id: d.id, ...d.data() })); return out; },

  async listPacks() { return this._docs(this._col('studyPacks')); },

  async uploadPack(pack, onProgress = () => {}) {
    const id = pack.meta.id, version = Date.now();
    const ops = [];
    pack.units.forEach(u => u.sections.forEach((s, i) =>
      ops.push([['studyPacks', id, 'secs', s.id], { html: s.html, idx: JSON.stringify(s.idx || []), u: u.id, o: i }])));
    const chunks = [];
    let cur = [], size = 0;
    for (const p of pack.problems || []) {
      const n = JSON.stringify(p).length * 3;
      if (cur.length && size + n > 600000) { chunks.push(cur); cur = []; size = 0; }
      cur.push(p); size += n;
    }
    if (cur.length) chunks.push(cur);
    chunks.forEach((c, i) => ops.push([['studyPacks', id, 'probs', 'c' + i], { json: JSON.stringify(c), o: i }]));
    for (const [k, f] of Object.entries(pack.figs || {}))
      ops.push([['studyPacks', id, 'figs', k.replace(/\//g, '__')], { k, src: f.src, w: f.w || 0, h: f.h || 0 }]);
    const outline = pack.units.map(u => ({ ...u, sections: u.sections.map(({ html, idx, ...rest }) => rest) }));
    // 목록용 문서는 마지막에 써서, 중간에 끊긴 업로드가 완성본처럼 보이지 않게 함
    ops.push([['studyPacks', id], {
      title: pack.meta.title || id, subtitle: pack.meta.subtitle || '', examDate: pack.meta.examDate || '', version,
      counts: { secs: outline.reduce((a, u) => a + u.sections.length, 0), probs: (pack.problems || []).length, probChunks: chunks.length, figs: Object.keys(pack.figs || {}).length },
      metaJson: JSON.stringify(pack.meta), outlineJson: JSON.stringify(outline),
    }]);
    let batch = fb.writeBatch(db), bytes = 0, count = 0, done = 0;
    const flush = async () => { if (!count) return; await batch.commit(); batch = fb.writeBatch(db); bytes = 0; count = 0; onProgress(done / ops.length); };
    for (const [path, data] of ops) {
      const n = JSON.stringify(data).length * 3;
      if (count && (bytes + n > 3500000 || count >= 300)) await flush();
      batch.set(this._doc(...path), data); bytes += n; count++; done++;
    }
    await flush();
    // 다시 올릴 때 문제 묶음 수가 줄면 예전 묶음(c3, c4…)이 남아 중복되므로 지운다
    try {
      const stale = (await this._docs(this._col('studyPacks', id, 'probs'))).filter(c => !(c.o < chunks.length));
      if (stale.length) { const b = fb.writeBatch(db); stale.forEach(c => b.delete(this._doc('studyPacks', id, 'probs', c.id))); await b.commit(); }
    } catch (e) { console.warn('예전 문제 묶음 정리 실패', e); }
    onProgress(1);
    return version;
  },

  async downloadPack(id, onProgress = () => {}) {
    const main = await this._once(this._doc('studyPacks', id));
    if (!main.exists()) throw new Error('클라우드에 이 자료가 없습니다');
    const m = main.data();
    onProgress(0.1);
    const [secs, probs, figs] = await Promise.all([
      this._docs(this._col('studyPacks', id, 'secs')),
      this._docs(this._col('studyPacks', id, 'probs')),
      this._docs(this._col('studyPacks', id, 'figs')),
    ]);
    onProgress(0.9);
    const S = {}; secs.forEach(s => { S[s.id] = s; });
    const units = JSON.parse(m.outlineJson).map(u => ({
      ...u, sections: u.sections.map(s => ({ ...s, html: (S[s.id] || {}).html || '<p>(이 절의 본문을 받지 못했습니다)</p>', idx: JSON.parse((S[s.id] || {}).idx || '[]') })),
    }));
    const nCh = (m.counts || {}).probChunks;
    const problems = probs.filter(c => nCh == null || c.o < nCh).sort((a, b) => a.o - b.o).flatMap(c => JSON.parse(c.json));
    const F = {}; figs.forEach(f => { F[f.k] = { src: f.src, w: f.w, h: f.h }; });
    if (problems.length !== (m.counts || {}).probs) console.warn('문제 수가 목록 정보와 다릅니다', problems.length, m.counts);
    return { format: 'studyhater-pack', v: 1, version: m.version, meta: JSON.parse(m.metaJson), units, problems, figs: F };
  },

  async deletePack(id) {
    const refs = [];
    for (const c of ['secs', 'probs', 'figs']) (await this._docs(this._col('studyPacks', id, c))).forEach(d => refs.push(this._doc('studyPacks', id, c, d.id)));
    refs.push(this._doc('studyPacks', id));
    for (let i = 0; i < refs.length; i += 400) {
      const b = fb.writeBatch(db); refs.slice(i, i + 400).forEach(r => b.delete(r)); await b.commit();
    }
  },

  async getProgress(id) {
    const s = await this._once(this._doc('studyProgress', id));
    return s.exists() ? JSON.parse(s.data().json || '{}') : null;
  },
  putProgress(id, prog) { return fb.setDoc(this._doc('studyProgress', id), { json: JSON.stringify(prog), t: Date.now() }); },
};
