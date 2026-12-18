// =============================================================
// ねこまもり メインスクリプト
//   ① 食べ物の危険性チェック  ② 症状チェック  （③病院検索 → hospital.js / ④記録 → records.js）
// =============================================================
import { FOODS, LEVELS } from './data/foods.js';
import { URGENCY, RED_FLAGS } from './data/symptoms.js';
import { findFoods, getFood, matchSymptoms } from './lookup.js';
import { $, esc, listHtml, spinner, askAI } from './utils.js';
import { createStore } from './storage.js';
import { initRecords, getCurrentProfile } from './records.js';
import { initHospital, onHospitalTabShown } from './hospital.js';

// ---------------- タブ切り替え ----------------
const TABS = ['food', 'symptom', 'hospital', 'records'];

function showTab(name) {
  if (!TABS.includes(name)) name = 'food';
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
  document.querySelectorAll('.panel').forEach(p => p.classList.toggle('active', p.id === `tab-${name}`));
  if (location.hash !== `#${name}`) history.replaceState(null, '', `#${name}`);
  if (name === 'hospital') onHospitalTabShown();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));
document.addEventListener('click', e => {
  const link = e.target.closest('[data-tab-link]');
  if (link) { e.preventDefault(); showTab(link.dataset.tabLink); }
});
window.addEventListener('hashchange', () => showTab(location.hash.slice(1)));

// =============================================================
// ① 食べ物の危険性チェック
// =============================================================
const FOOD_EXAMPLES = ['チョコレート', '玉ねぎ', 'ニンニク', 'ブドウ', '緑茶', '牛乳', 'もやし', 'ユリ', 'ささみ'];

function initFoodCheck() {
  // 例のボタン
  $('foodChips').insertAdjacentHTML('beforeend',
    FOOD_EXAMPLES.map(f => `<button type="button" class="chip" data-food="${esc(f)}">${esc(f)}</button>`).join(''));
  // 入力候補
  $('foodList').innerHTML = FOODS.map(f => `<option value="${esc(f.name)}">`).join('');
  // データベース一覧
  const groups = ['danger', 'caution', 'safe'].map(lv => {
    const items = FOODS.filter(f => f.level === lv);
    return `<div class="db-group lv-border-${lv}">
      <h4>${LEVELS[lv].icon} ${LEVELS[lv].label}（${items.length}）</h4>
      <div class="db-items">${items.map(f => `<button type="button" class="chip chip-${lv}" data-food="${esc(f.name)}">${esc(f.name)}</button>`).join('')}</div>
    </div>`;
  }).join('');
  $('foodDbList').innerHTML = groups;

  $('foodForm').addEventListener('submit', e => {
    e.preventDefault();
    checkFood($('foodInput').value);
  });
}

// 「食べ物」ボタン（どのタブからでも）
document.addEventListener('click', e => {
  const btn = e.target.closest('[data-food]');
  if (!btn) return;
  showTab('food');
  $('foodInput').value = btn.dataset.food;
  checkFood(btn.dataset.food);
});

function checkFood(raw) {
  const query = raw.trim();
  const area = $('foodResult');
  if (!query) return;
  const matches = findFoods(query);
  const top = matches[0];

  // データベースで一致（スコア60以上）→ DB判定を表示（AIより優先）
  if (top && top.score >= 60) {
    const others = matches.slice(1, 5).filter(m => m.food.id !== top.food.id);
    area.innerHTML = foodCard(top.food, query) + alsoHtml(others) + `<div id="foodAi"></div>`;
    area.querySelector('[data-ai-more]')?.addEventListener('click', () => aiFood(query, top.food));
  } else {
    // 未登録 → AIの参考判定
    const maybe = matches.slice(0, 4);
    area.innerHTML = `
      <div class="card notice">
        <b>「${esc(query)}」はデータベースに登録がありません。</b><br>
        AI（Gemini）が一般的な獣医療情報をもとに参考判定します。
      </div>
      ${maybe.length ? `<div class="also">もしかして：${maybe.map(m => `<button type="button" class="chip chip-${m.food.level}" data-food="${esc(m.food.name)}">${esc(m.food.name)}</button>`).join('')}</div>` : ''}
      <div id="foodAi"></div>`;
    aiFood(query, null);
  }
  area.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function foodCard(f, query) {
  const lv = LEVELS[f.level];
  return `
  <article class="card result-card lv-${f.level}">
    <div class="result-head">
      <div class="level-badge">${lv.icon}<span>${lv.label}</span></div>
      <div>
        <h2>${esc(f.name)}</h2>
        <p class="level-desc">${esc(lv.desc)} <span class="src-badge">📚 獣医療データベース判定</span></p>
        ${f.name !== query ? `<p class="muted small">入力：「${esc(query)}」</p>` : ''}
      </div>
    </div>
    <div class="result-body">
      <section><h3>なぜ？</h3><p>${esc(f.reason)}</p></section>
      ${f.symptoms.length ? `<section><h3>起こりうる症状</h3>${listHtml(f.symptoms, 'tag-list')}</section>` : ''}
      ${f.onset ? `<section><h3>症状が出るまで</h3><p>${esc(f.onset)}</p></section>` : ''}
      <section class="action-box action-${f.level}"><h3>🐾 対処方法</h3><p>${esc(f.action)}</p></section>
      <div class="result-actions">
        ${f.level === 'danger' ? `<button type="button" class="btn btn-danger" data-tab-link="hospital">🏥 近くの動物病院を探す</button>` : ''}
        <button type="button" class="btn" data-ai-more>🤖 AIにもっと詳しく聞く</button>
        <button type="button" class="btn" data-tab-link="symptom">🩺 症状から調べる</button>
      </div>
    </div>
  </article>`;
}

function alsoHtml(others) {
  if (!others.length) return '';
  return `<div class="also">ほかの候補：${others.map(m =>
    `<button type="button" class="chip chip-${m.food.level}" data-food="${esc(m.food.name)}">${LEVELS[m.food.level].icon} ${esc(m.food.name)}</button>`).join('')}</div>`;
}

async function aiFood(query, dbFood) {
  const box = $('foodAi');
  if (!box) return;
  box.innerHTML = spinner('AIが考えています…');
  const dbInfo = dbFood ? { name: dbFood.name, level: dbFood.level, levelLabel: LEVELS[dbFood.level].label, reason: dbFood.reason, action: dbFood.action } : null;
  try {
    const r = await askAI('food', query, getCurrentProfile(), dbInfo);
    // DBに登録がある場合は、AIの判定ではなくDBの判定を必ず使う
    const level = dbFood ? dbFood.level : (LEVELS[r.level] ? r.level : 'unknown');
    const lv = LEVELS[level];
    box.innerHTML = `
    <article class="card result-card ai-card lv-${level}">
      <div class="result-head">
        ${dbFood ? '<div class="level-badge ai">🤖<span>AI解説</span></div>' : `<div class="level-badge">${lv.icon}<span>${lv.label}</span></div>`}
        <div>
          <h2>${dbFood ? 'AIによる補足説明' : esc(query)}</h2>
          <p class="level-desc">${dbFood ? '危険度はデータベースの判定を優先しています' : esc(lv.desc)} <span class="src-badge ai">🤖 AI参考情報</span></p>
        </div>
      </div>
      <div class="result-body">
        ${r.summary ? `<p class="summary">${esc(r.summary)}</p>` : ''}
        ${r.reason ? `<section><h3>理由</h3><p>${esc(r.reason)}</p></section>` : ''}
        ${r.symptoms?.length ? `<section><h3>起こりうる症状</h3>${listHtml(r.symptoms, 'tag-list')}</section>` : ''}
        ${r.actions?.length ? `<section class="action-box action-${level}"><h3>🐾 対処方法</h3>${listHtml(r.actions)}</section>` : ''}
        ${r.seeVetIf?.length ? `<section><h3>こんなときは動物病院へ</h3>${listHtml(r.seeVetIf)}</section>` : ''}
        <p class="disclaimer">※AIの回答は誤りを含む可能性があります。少しでも心配なときは動物病院に電話で相談してください。</p>
        ${!dbFood && level !== 'safe' ? `<div class="result-actions"><button type="button" class="btn btn-danger" data-tab-link="hospital">🏥 近くの動物病院を探す</button></div>` : ''}
      </div>
    </article>`;
  } catch (e) {
    box.innerHTML = `<div class="card error">
      <b>AIの回答を取得できませんでした。</b><p class="small">${esc(e.message)}</p>
      ${dbFood ? '' : `<p>データベースに無い物を食べてしまい、元気がない・吐く・よだれなどの様子があれば、動物病院へ電話で相談してください。食べた物のパッケージや残りを持っていくと診察がスムーズです。</p>`}
    </div>`;
  }
}

// =============================================================
// ② 猫の症状チェック
// =============================================================
const SYMPTOM_EXAMPLES = [
  '猫がずっと鳴いているのはなぜ？',
  '猫の鳴き声が枯れているけど大丈夫？',
  '猫が水をあまり飲まない。',
  '猫が吐いてしまった。',
  'トイレに何度も行くのにおしっこが出ない',
  'よだれが出て口を気にしている',
];

function initSymptomCheck() {
  $('symptomChips').insertAdjacentHTML('beforeend',
    SYMPTOM_EXAMPLES.map(s => `<button type="button" class="chip" data-symptom="${esc(s)}">${esc(s)}</button>`).join(''));
  $('symptomChips').addEventListener('click', e => {
    const b = e.target.closest('[data-symptom]');
    if (!b) return;
    $('symptomInput').value = b.dataset.symptom;
    checkSymptom(b.dataset.symptom);
  });
  $('symptomForm').addEventListener('submit', e => {
    e.preventDefault();
    checkSymptom($('symptomInput').value);
  });
}

function urgencyBanner(level, note) {
  const u = URGENCY[level];
  return `<div class="urgency-banner urg-${level}">
    <span class="urg-icon">${u.icon}</span>
    <div><b>${u.label}</b>${note ? `<span class="small">${esc(note)}</span>` : ''}</div>
    ${level !== 'watch' ? `<button type="button" class="btn btn-small ${level === 'emergency' ? 'btn-danger' : ''}" data-tab-link="hospital">病院を探す</button>` : ''}
  </div>`;
}

function foodChipsHtml(ids) {
  const foods = ids.map(getFood).filter(Boolean);
  if (!foods.length) return '';
  return `<section><h3>🍽️ 食べた物の心当たりを確認</h3><div class="db-items">${foods.map(f =>
    `<button type="button" class="chip chip-${f.level}" data-food="${esc(f.name)}">${LEVELS[f.level].icon} ${esc(f.name)}</button>`).join('')}</div></section>`;
}

function checkSymptom(raw) {
  const text = raw.trim();
  if (!text) return;
  const area = $('symptomResult');
  const matches = matchSymptoms(text).slice(0, 3);
  const dbLevel = matches.reduce((max, m) =>
    URGENCY[m.symptom.urgency].order > URGENCY[max].order ? m.symptom.urgency : max, 'watch');

  area.innerHTML = `
    <div id="urgencyTop">${matches.length ? urgencyBanner(dbLevel, '（データベースの目安）') : ''}</div>
    ${matches.map(({ symptom: s }) => `
      <article class="card result-card symptom-card urg-border-${s.urgency}">
        <div class="result-head">
          <div class="level-badge urg-${s.urgency}">${URGENCY[s.urgency].icon}<span>${URGENCY[s.urgency].label}</span></div>
          <div><h2>${esc(s.title)}</h2><p class="level-desc"><span class="src-badge">📚 症状データベース</span></p></div>
        </div>
        <div class="result-body">
          <section><h3>考えられる原因</h3>${listHtml(s.causes)}</section>
          ${foodChipsHtml(s.foods)}
          <section class="action-box"><h3>🐾 自宅でできること</h3>${listHtml(s.actions)}</section>
          <section><h3>こんなときは動物病院へ</h3>${listHtml(s.vetIf, 'vet-list')}</section>
        </div>
      </article>`).join('')}
    <div id="symptomAi">${spinner('AIが症状を分析しています…')}</div>
    <div class="card redflags">
      <h3>🚨 次のような様子があれば、すぐに動物病院へ</h3>
      ${listHtml(RED_FLAGS)}
    </div>`;
  area.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const profile = $('useProfile').checked ? getCurrentProfile() : null;
  const dbInfo = matches.length ? matches.map(m => ({ title: m.symptom.title, urgency: m.symptom.urgency })) : null;

  askAI('symptom', text, profile, dbInfo).then(r => {
    const aiLevel = URGENCY[r.urgency] ? r.urgency : 'soon';
    // 安全側：DBとAIのうち、より緊急度の高い方を採用
    const finalLevel = URGENCY[aiLevel].order >= URGENCY[dbLevel].order || !matches.length ? aiLevel : dbLevel;
    $('urgencyTop').innerHTML = urgencyBanner(finalLevel, matches.length ? '（データベースとAIのうち、より慎重な判定）' : '（AIの判定）');
    const causes = (r.possibleCauses || []).map(c => typeof c === 'string' ? c : `${c.name}${c.detail ? '：' + c.detail : ''}`);
    $('symptomAi').innerHTML = `
      <article class="card result-card ai-card">
        <div class="result-head">
          <div class="level-badge ai">🤖<span>AI分析</span></div>
          <div><h2>AIによる分析</h2><p class="level-desc"><span class="src-badge ai">🤖 Gemini 参考情報</span></p></div>
        </div>
        <div class="result-body">
          ${r.summary ? `<p class="summary">${esc(r.summary)}</p>` : ''}
          ${causes.length ? `<section><h3>考えられる原因</h3>${listHtml(causes)}</section>` : ''}
          ${r.possibleFoods?.length ? `<section><h3>🍽️ 食べた物の心当たり</h3><div class="db-items">${r.possibleFoods.map(f => {
            const hit = findFoods(f)[0];
            const lvCls = hit && hit.score >= 60 ? `chip-${hit.food.level}` : '';
            return `<button type="button" class="chip ${lvCls}" data-food="${esc(f)}">${esc(f)}</button>`;
          }).join('')}</div><p class="muted small">タップすると食べ物の危険性チェックができます</p></section>` : ''}
          ${r.homeCare?.length ? `<section class="action-box"><h3>🐾 自宅でできること</h3>${listHtml(r.homeCare)}</section>` : ''}
          ${r.seeVetIf?.length ? `<section><h3>こんなときは動物病院へ</h3>${listHtml(r.seeVetIf, 'vet-list')}</section>` : ''}
          ${r.checkPoints?.length ? `<section><h3>✅ 確認してほしいこと</h3>${listHtml(r.checkPoints)}</section>` : ''}
          <p class="disclaimer">※AIの回答は誤りを含む可能性があり、診断ではありません。心配なときは動物病院に相談してください。</p>
        </div>
      </article>`;
  }).catch(e => {
    $('symptomAi').innerHTML = `<div class="card error"><b>AIの分析を取得できませんでした。</b><p class="small">${esc(e.message)}</p>
      ${matches.length ? '<p>上のデータベースの情報を参考にしてください。</p>' : '<p>データベースに一致する症状が見つかりませんでした。言葉を変えて（例：「吐いた」「下痢」「食べない」）もう一度お試しいただくか、心配な場合は動物病院へご相談ください。</p>'}
    </div>`;
  });
}

// =============================================================
// 起動
// =============================================================
async function main() {
  initFoodCheck();
  initSymptomCheck();
  initHospital();
  showTab(location.hash.slice(1) || 'food');

  const store = await createStore();
  const badge = $('storageBadge');
  badge.textContent = store.kind === 'firebase' ? '☁️ Firebase' : '💾 ローカル';
  badge.classList.add(store.kind === 'firebase' ? 'badge-cloud' : 'badge-local');
  badge.title = store.label + (store.error ? `\n${store.error}` : '');
  $('storageNote').textContent = store.kind === 'firebase'
    ? '（記録は Firebase Firestore に保存されます）'
    : '（Firebase 未設定のため、このブラウザに保存されます）';
  await initRecords(store);
}

main();
