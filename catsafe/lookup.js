// =============================================================
// データベース検索（食べ物・症状）
// =============================================================
import { FOODS } from './data/foods.js';
import { SYMPTOMS, URGENCY } from './data/symptoms.js';
import { MULTILANG_FOOD_ALIASES } from './i18n.js';
import { normalize } from './utils.js';

// 検索用に正規化した語を事前に用意（日本語・英語・繁體中文の別名も統合）
const FOOD_INDEX = FOODS.map(f => ({
  food: f,
  terms: [...new Set([f.name, ...f.aliases, ...(MULTILANG_FOOD_ALIASES[f.id] || [])].map(normalize))].filter(Boolean),
  boost: (f.boostTerms || []).map(normalize),
}));

/** 食べ物を検索し、スコア順に返す */
export function findFoods(query) {
  const q = normalize(query);
  if (!q) return [];
  const results = [];
  for (const { food, terms, boost } of FOOD_INDEX) {
    let best = 0;
    for (const t of terms) {
      let s = 0;
      if (q === t) s = 100;
      else if (t.length >= 2 && q.includes(t)) s = 60 + t.length;
      else if (q.length >= 2 && t.includes(q)) s = 40 + q.length;
      if (s > best) best = s;
    }
    if (best > 0 && boost.some(b => q.includes(b))) best += 50;
    if (best > 0) results.push({ food, score: best });
  }
  return results.sort((a, b) => b.score - a.score);
}

export function getFood(id) {
  return FOODS.find(f => f.id === id);
}

/** 文章中に含まれる危険な食べ物を探す（食事記録の警告用） */
export function detectRiskyFoods(text) {
  const q = normalize(text);
  if (!q) return [];
  return FOOD_INDEX
    .filter(({ food, terms }) => food.level !== 'safe' && terms.some(t => t.length >= 2 && q.includes(t)))
    .map(x => x.food);
}

/** 症状を検索し、一致したキーワード数の多い順に返す */
export function matchSymptoms(text) {
  const q = normalize(text);
  if (!q) return [];
  return SYMPTOMS
    .map(s => {
      const hits = s.keywords.filter(k => q.includes(normalize(k)));
      return { symptom: s, score: hits.length };
    })
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score || URGENCY[b.symptom.urgency].order - URGENCY[a.symptom.urgency].order);
}
