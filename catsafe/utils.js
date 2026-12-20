// =============================================================
// 共通ユーティリティ
// =============================================================
import { buildGeminiRequest, parseGeminiResponse } from './shared/prompts.js';
import { GEMINI_DEV_API_KEY, GEMINI_DEV_MODEL } from './config.js';
import { getLang } from './i18n.js';

export const $ = (id) => document.getElementById(id);

/** HTMLエスケープ（AIの回答や入力をそのまま表示しないため） */
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** 検索用に文字をそろえる（全角半角・カタカナ→ひらがな・空白除去） */
export function normalize(s) {
  return String(s ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u30a1-\u30f6]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0x60))
    .replace(/[\s・、。，．,.!?！？「」『』()（）]/g, '');
}

export function todayStr(d = new Date()) {
  const z = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}
export function nowTimeStr(d = new Date()) {
  const z = n => String(n).padStart(2, '0');
  return `${z(d.getHours())}:${z(d.getMinutes())}`;
}

let toastTimer;
export function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

export function listHtml(items, cls = '') {
  if (!items || !items.length) return '';
  return `<ul class="${cls}">${items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>`;
}

export function spinner(text) {
  return `<div class="loading"><span class="paw-spin">🐾</span>${esc(text)}</div>`;
}

const isLocalhost = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);

/**
 * Gemini に質問する。
 * 本番: /api/gemini（Vercel サーバーレス関数）経由。
 * ローカル: サーバーがなく、config.js に開発用キーがある場合のみ直接呼び出し。
 */
export async function askAI(mode, input, profile, dbInfo) {
  const lang = getLang();
  let serverError = null;
  try {
    const r = await fetch('/api/gemini', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode, input, profile, dbInfo, lang }),
    });
    const isJson = (r.headers.get('content-type') || '').includes('application/json');
    if (isJson) {
      const data = await r.json();
      if (r.ok && data.result) return data.result;
      serverError = data.error || `サーバーエラー (${r.status})`;
    } else {
      serverError = 'NO_BACKEND';
    }
  } catch {
    serverError = 'NO_BACKEND';
  }

  if (serverError === 'NO_BACKEND' && isLocalhost && GEMINI_DEV_API_KEY) {
    const req = buildGeminiRequest(mode, input, profile, dbInfo, lang);
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_DEV_MODEL)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_DEV_API_KEY },
      body: JSON.stringify(req),
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data?.error?.message || 'Gemini API エラー');
    return parseGeminiResponse(data);
  }
  if (serverError === 'NO_BACKEND') {
    throw new Error('AIサーバー（/api/gemini）に接続できません。Vercel で公開するか、ローカル確認時は config.js に開発用キーを設定してください。');
  }
  throw new Error(serverError);
}
