// =============================================================
// Gemini へのプロンプト（サーバー api/gemini.js とブラウザの両方で使用）
// =============================================================

const LANG_INSTRUCTION = {
  ja: '日本語で、飼い主にわかりやすく、やさしく答えてください。',
  en: 'Respond in clear, friendly, easy-to-understand English for cat owners.',
  'zh-TW': '請使用繁體中文（台灣常用說法），以溫和易懂的方式回答飼主。',
};

function systemPrompt(lang) {
  const langLine = LANG_INSTRUCTION[lang] || LANG_INSTRUCTION.ja;
  return `あなたは猫の健康と飼育に詳しいアシスタントです。${langLine}
重要なルール:
- あなたは獣医師ではありません。診断や薬の処方はせず、一般的な情報として答えてください。
- 命に関わる可能性がある場合は、迷わず「すぐに動物病院へ」と伝えてください。安全側に判断してください。
- 自宅で無理に吐かせる方法（塩・オキシドール等）や人間用の薬を勧めてはいけません。
- 確かでない情報は「はっきりわかっていない」と正直に書いてください。
- 「データベース情報」が与えられた場合、その危険度判定を絶対に変えず、それと矛盾しない説明をしてください。
- 出力は指定されたJSONのみ。Markdownやコードブロックは使わないでください。JSONのキー名はそのままにし、値の文章だけ指定言語で出力してください。`;
}

const FOOD_SCHEMA = `{
  "level": "danger | caution | safe | unknown のいずれか（danger=食べてはいけない, caution=条件によって危険, safe=一般的に問題が少ない）",
  "summary": "結論を1〜2文で",
  "reason": "危険性・安全性の理由（成分など）",
  "symptoms": ["起こりうる症状", "..."],
  "actions": ["飼い主が今すぐすべきこと", "..."],
  "seeVetIf": ["こんな場合は動物病院へ", "..."]
}`;

const SYMPTOM_SCHEMA = `{
  "urgency": "emergency | soon | watch のいずれか（emergency=すぐ病院, soon=早めに受診, watch=様子を見て判断）",
  "summary": "状況の要約と結論を2〜3文で",
  "possibleCauses": [{"name": "考えられる原因", "detail": "説明"}],
  "possibleFoods": ["心当たりとして確認すべき食べ物・植物・日用品", "..."],
  "homeCare": ["自宅でできること", "..."],
  "seeVetIf": ["こんな場合は動物病院へ", "..."],
  "checkPoints": ["飼い主に確認してほしいこと", "..."]
}`;

function profileText(profile) {
  if (!profile || !profile.name) return '（猫のプロフィール情報なし）';
  const parts = [`名前: ${profile.name}`];
  if (profile.age) parts.push(`年齢: ${profile.age}`);
  if (profile.sex) parts.push(`性別: ${profile.sex}`);
  if (profile.neutered) parts.push(`避妊・去勢: ${profile.neutered}`);
  if (profile.weight) parts.push(`体重: ${profile.weight}kg`);
  if (profile.breed) parts.push(`猫種: ${profile.breed}`);
  if (profile.notes) parts.push(`持病・メモ: ${profile.notes}`);
  return parts.join(' / ');
}

function clean(str, max) {
  return String(str || '').replace(/[\u0000-\u001f]/g, ' ').slice(0, max).trim();
}

/**
 * Gemini generateContent API のリクエストボディを作る
 * @param {'food'|'symptom'} mode
 */
export function buildGeminiRequest(mode, input, profile, dbInfo, lang = 'ja') {
  const text = clean(input, 500);
  if (!text) throw new Error('入力が空です');
  let user;
  if (mode === 'food') {
    user = `猫が次のものを食べてしまいました（または食べさせてよいか知りたい）: 「${text}」
猫の情報: ${profileText(profile)}
${dbInfo ? `データベース情報（信頼できる獣医療情報。この判定を優先）: ${clean(JSON.stringify(dbInfo), 1500)}` : 'データベースに登録がありません。一般的な獣医療情報に基づき、わからない場合は level を unknown とし、安全側に判断してください。'}
次のJSON形式で答えてください:
${FOOD_SCHEMA}`;
  } else if (mode === 'symptom') {
    user = `飼い主からの相談: 「${text}」
猫の情報: ${profileText(profile)}
${dbInfo ? `参考：症状データベースで一致した項目: ${clean(JSON.stringify(dbInfo), 1500)}` : ''}
何を食べた可能性があるか（心当たり）、考えられる原因、危険度、対処方法を、次のJSON形式で答えてください:
${SYMPTOM_SCHEMA}`;
  } else {
    throw new Error('不正なモードです');
  }
  return {
    systemInstruction: { parts: [{ text: systemPrompt(lang) }] },
    contents: [{ role: 'user', parts: [{ text: user }] }],
    generationConfig: { temperature: 0.3, responseMimeType: 'application/json' },
  };
}

/** Gemini のレスポンスから JSON を取り出す */
export function parseGeminiResponse(data) {
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const text = parts.filter(p => !p.thought).map(p => p.text || '').join('');
  if (!text) throw new Error('AIから回答を取得できませんでした');
  const cleaned = text.replace(/^```(?:json)?/i, '').replace(/```\s*$/, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const m = cleaned.match(/\{[\s\S]*\}/);
    if (m) return JSON.parse(m[0]);
    throw new Error('AIの回答形式が正しくありません');
  }
}
