// =============================================================
// データ保存（Firebase Firestore / 未設定時は localStorage）
// 保存場所: users/{端末ID}/cats/{猫ID}, users/{端末ID}/records/{記録ID}
// =============================================================
import { FIREBASE_CONFIG } from './config.js';

const FIREBASE_VERSION = '10.12.2';

function getDeviceId() {
  let id = localStorage.getItem('catsafe_device_id');
  if (!id) {
    id = (crypto.randomUUID ? crypto.randomUUID() : 'dev-' + Date.now() + '-' + Math.random().toString(36).slice(2));
    localStorage.setItem('catsafe_device_id', id);
  }
  return id;
}

// ---------- localStorage 版 ----------
class LocalStore {
  constructor() { this.kind = 'local'; this.label = 'このブラウザに保存'; }
  _get(key) { try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; } }
  _set(key, v) { localStorage.setItem(key, JSON.stringify(v)); }
  _id() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  async listCats() { return this._get('catsafe_cats'); }
  async saveCat(cat) {
    const cats = this._get('catsafe_cats');
    const data = { ...cat, updatedAt: Date.now() };
    if (data.id) {
      const i = cats.findIndex(c => c.id === data.id);
      if (i >= 0) cats[i] = data; else cats.push(data);
    } else {
      data.id = this._id(); cats.push(data);
    }
    this._set('catsafe_cats', cats);
    return data;
  }
  async deleteCat(id) {
    this._set('catsafe_cats', this._get('catsafe_cats').filter(c => c.id !== id));
    this._set('catsafe_records', this._get('catsafe_records').filter(r => r.catId !== id));
  }
  async listRecords(catId) { return this._get('catsafe_records').filter(r => r.catId === catId); }
  async addRecord(rec) {
    const list = this._get('catsafe_records');
    const data = { ...rec, id: this._id(), createdAt: Date.now() };
    list.push(data);
    this._set('catsafe_records', list);
    return data;
  }
  async deleteRecord(id) { this._set('catsafe_records', this._get('catsafe_records').filter(r => r.id !== id)); }
}

// ---------- Firestore 版 ----------
class FirestoreStore {
  async init() {
    const base = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}`;
    const { initializeApp } = await import(`${base}/firebase-app.js`);
    const fs = await import(`${base}/firebase-firestore.js`);
    this.fs = fs;
    const app = initializeApp(FIREBASE_CONFIG);
    this.db = fs.getFirestore(app);
    this.uid = getDeviceId();
    this.kind = 'firebase';
    this.label = 'Firebase に保存';
    // 接続確認（ルール未設定などのエラーを早めに検出）
    await fs.getDocs(fs.query(this._col('cats'), fs.limit(1)));
    return this;
  }
  _col(name) { return this.fs.collection(this.db, 'users', this.uid, name); }

  async listCats() {
    const snap = await this.fs.getDocs(this._col('cats'));
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  }
  async saveCat(cat) {
    const { id, ...rest } = cat;
    const data = { ...rest, updatedAt: Date.now() };
    if (id) {
      await this.fs.setDoc(this.fs.doc(this._col('cats'), id), data);
      return { id, ...data };
    }
    const ref = await this.fs.addDoc(this._col('cats'), data);
    return { id: ref.id, ...data };
  }
  async deleteCat(id) {
    const recs = await this.listRecords(id);
    await Promise.all(recs.map(r => this.deleteRecord(r.id)));
    await this.fs.deleteDoc(this.fs.doc(this._col('cats'), id));
  }
  async listRecords(catId) {
    const q = this.fs.query(this._col('records'), this.fs.where('catId', '==', catId));
    const snap = await this.fs.getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  }
  async addRecord(rec) {
    const data = { ...rec, createdAt: Date.now() };
    const ref = await this.fs.addDoc(this._col('records'), data);
    return { id: ref.id, ...data };
  }
  async deleteRecord(id) { await this.fs.deleteDoc(this.fs.doc(this._col('records'), id)); }
}

export async function createStore() {
  const configured = FIREBASE_CONFIG && FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId;
  if (configured) {
    try {
      return await new FirestoreStore().init();
    } catch (e) {
      console.warn('Firebase に接続できなかったため localStorage を使います:', e);
      const s = new LocalStore();
      s.label = 'このブラウザに保存（Firebase接続失敗）';
      s.error = e.message;
      return s;
    }
  }
  return new LocalStore();
}
