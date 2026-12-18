// =============================================================
// 設定ファイル
// =============================================================

// ① Firebase の設定
//   Firebase コンソール → プロジェクトの設定 → マイアプリ（ウェブ）→ 「SDK の設定と構成」の値を貼り付けます。
//   空のままだと、記録はこのブラウザ（localStorage）に保存されます。
export const FIREBASE_CONFIG = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
};

// ② ローカル開発用 Gemini APIキー（任意）
//   本番（Vercel）では api/gemini.js 経由で環境変数のキーを使うため、ここは空のままにしてください。
//   Live Server などでローカル確認するときだけ一時的に入れて使えます。
//   ⚠ キーを入れたまま GitHub や Vercel に公開しないでください！
//   （localhost / 127.0.0.1 で開いたときだけ使われます）
export const GEMINI_DEV_API_KEY = '';
export const GEMINI_DEV_MODEL = 'gemini-3.5-flash-lite';
