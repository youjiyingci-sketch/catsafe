// =============================================================
// Vercel サーバーレス関数: POST /api/gemini
// APIキーはブラウザに出さず、Vercel の環境変数 GEMINI_API_KEY に設定します。
// 混雑時（503 high demand 等）は自動でリトライ・予備モデルへ切り替えます。
// =============================================================
import { buildGeminiRequest, parseGeminiResponse } from '../shared/prompts.js';

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function callModel(model, apiKey, request) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify(request),
  });
  const data = await r.json();
  return { ok: r.ok, status: r.status, data };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'POST のみ対応しています' });
  }
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(500).json({ error: 'サーバーに GEMINI_API_KEY が設定されていません' });

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body || '{}'); } catch { body = {}; }
  }
  const { mode, input, profile, dbInfo, lang } = body || {};

  let request;
  try {
    request = buildGeminiRequest(mode, input, profile, dbInfo, lang);
  } catch (e) {
    return res.status(400).json({ error: e.message });
  }

  // 主モデルが混雑（503/429）のときは、少し待って再試行 → 予備モデルへ自動切り替え
  const primary = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  const candidates = [...new Set([primary, 'gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-2.5-flash-lite'])];
  let lastError = 'Gemini API エラー';

  try {
    for (let i = 0; i < candidates.length; i++) {
      const model = candidates[i];
      for (let attempt = 0; attempt < (i === 0 ? 2 : 1); attempt++) {
        if (attempt > 0) await sleep(900);
        const { ok, status, data } = await callModel(model, apiKey, request);
        if (ok) {
          return res.status(200).json({ result: parseGeminiResponse(data), model });
        }
        lastError = data?.error?.message || `Gemini API エラー (${status})`;
        const retryable = status === 503 || status === 429 || /high demand|overloaded|temporarily/i.test(lastError);
        if (!retryable) {
          // 存在しないモデル等の場合は次の予備モデルへ、認証エラー等は即終了
          if (status === 404 || /no longer available|not found/i.test(lastError)) break;
          return res.status(502).json({ error: lastError });
        }
      }
    }
    return res.status(503).json({ error: lastError });
  } catch (e) {
    return res.status(500).json({ error: e.message || 'AIの呼び出しに失敗しました' });
  }
}
