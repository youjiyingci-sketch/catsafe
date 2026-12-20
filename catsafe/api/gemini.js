// =============================================================
// Vercel サーバーレス関数: POST /api/gemini
// APIキーはブラウザに出さず、Vercel の環境変数 GEMINI_API_KEY に設定します。
// =============================================================
import { buildGeminiRequest, parseGeminiResponse } from '../shared/prompts.js';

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

  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify(request),
    });
    const data = await r.json();
    if (!r.ok) return res.status(502).json({ error: data?.error?.message || 'Gemini API エラー' });
    return res.status(200).json({ result: parseGeminiResponse(data), model });
  } catch (e) {
    return res.status(500).json({ error: e.message || 'AIの呼び出しに失敗しました' });
  }
}
