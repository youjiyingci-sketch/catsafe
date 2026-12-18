# 🐱 ねこまもり

猫の食事・健康状態を記録しながら、AI（Gemini）で食べ物の危険性や症状を確認できるウェブサイトです。

## 機能

| 機能 | 内容 |
|---|---|
| ① 食べ物の危険性チェック | 食べた物を入力すると「危険／注意／比較的安全」と理由・症状・対処方法を表示。**獣医療情報をもとにしたデータベース（`data/foods.js`）を優先**し、未登録の物だけ Gemini が参考判定します。 |
| ② 症状チェック | 症状を入力すると、考えられる原因・食べた物の心当たり・緊急度・対処方法を表示（症状DB `data/symptoms.js` + Gemini）。DB と AI のうち**より慎重な緊急度**を表示します。 |
| ③ 病院検索 | 現在地（または住所・駅名）から近くの動物病院を地図と一覧で表示。営業時間・営業中判定・電話番号・住所・経路リンク。（OpenStreetMap / Overpass API、APIキー不要） |
| ④ 猫の記録 | プロフィール（複数匹OK）、食事記録、健康記録、体重グラフ、履歴。Firebase Firestore に保存（未設定時はブラウザに保存）。 |

## ファイル構成

```
catsafe/
├─ cat.html            ページ本体
├─ cat.css             デザイン
├─ cat.js              メイン（タブ・食べ物チェック・症状チェック）
├─ hospital.js         病院検索
├─ records.js          猫の記録
├─ storage.js          保存処理（Firestore / localStorage）
├─ lookup.js           データベース検索
├─ utils.js            共通処理・AI呼び出し
├─ config.js           Firebase 設定（ここに貼り付け）
├─ data/foods.js       食べ物の危険度データベース
├─ data/symptoms.js    症状データベース
├─ shared/prompts.js   Gemini へのプロンプト
├─ api/gemini.js       Vercel サーバーレス関数（APIキーを隠す）
├─ firestore.rules     Firestore セキュリティルール例
└─ vercel.json / package.json
```

## ローカルで確認する

ES モジュールを使っているため、**cat.html をダブルクリックで開くと動きません**。
VS Code の拡張機能「Live Server」で `cat.html` を右クリック →「Open with Live Server」で開いてください。

- 食べ物チェック（DB）・病院検索・記録はそのまま動きます。
- AI 機能をローカルで試すときは、`config.js` の `GEMINI_DEV_API_KEY` に一時的にキーを入れてください（localhost のときだけ使われます）。**キーを入れたまま公開しないでください。**
  もしくは `npm i -g vercel` → `vercel dev` で、本番と同じ `/api/gemini` を使って確認できます。

## Gemini API キー

1. [Google AI Studio](https://aistudio.google.com/apikey) で API キーを作成
2. Vercel のプロジェクト → Settings → Environment Variables に追加
   - `GEMINI_API_KEY` = 取得したキー
   - （任意）`GEMINI_MODEL` = 使うモデル名（既定: `gemini-3.5-flash-lite`）

## Firebase Firestore の設定

1. [Firebase コンソール](https://console.firebase.google.com/) でプロジェクト作成
2. 「Firestore Database」を作成
3. プロジェクトの設定 → マイアプリ →「ウェブアプリを追加」→ 表示された `firebaseConfig` の値を `config.js` の `FIREBASE_CONFIG` に貼り付け
4. Firestore の「ルール」に `firestore.rules` の内容を貼り付けて公開

設定するとヘッダーのバッジが「☁️ Firebase」になります。

## Vercel で公開する

1. この `catsafe` フォルダを GitHub にプッシュ（`config.js` に Gemini のキーが入っていないことを確認）
2. [Vercel](https://vercel.com/) →「Add New Project」→ リポジトリを選択
   - フォルダを含むリポジトリの場合は **Root Directory を `catsafe`** に設定
3. 環境変数 `GEMINI_API_KEY` を設定して Deploy
4. 公開URLのトップ（`/`）で `cat.html` が表示されます

## 注意

- このサイトの情報は一般的な参考情報で、獣医師の診断の代わりにはなりません。
- 病院の営業時間・電話番号は OpenStreetMap の登録情報です。受診前に必ず電話で確認してください。
- 危険度データの参考：ASPCA Animal Poison Control Center、環境省「飼い主のためのペットフード・ガイドライン」ほか。
