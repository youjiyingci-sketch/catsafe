// =============================================================
// ねこまもり メインスクリプト
//   ① 食べ物の危険性チェック  ② 症状チェック  （③病院検索 → hospital.js / ④記録 → records.js）
// =============================================================
import { FOODS, LEVELS } from './data/foods.js';
import { URGENCY } from './data/symptoms.js';
import { findFoods, getFood, matchSymptoms } from './lookup.js';
import { $, esc, listHtml, spinner, askAI } from './utils.js';
import { createStore } from './storage.js';
import { initRecords, getCurrentProfile } from './records.js';
import { initHospital, onHospitalTabShown } from './hospital.js';
import { t, getLang, foodName, initLangPicker, onLangChange } from './i18n.js';
import { initCatStrips, setMood, moodFromUrgency } from './mood.js';

const lvLabel  = (k) => ({ danger: t('lvDanger'), caution: t('lvCaution'), safe: t('lvSafe'), unknown: t('lvUnknown') }[k] || t('lvUnknown'));
const lvDesc   = (k) => ({ danger: t('lvDangerDesc'), caution: t('lvCautionDesc'), safe: t('lvSafeDesc'), unknown: t('lvUnknownDesc') }[k] || '');
const urgLabel = (k) => ({ emergency: t('urgEmergency'), soon: t('urgSoon'), watch: t('urgWatch') }[k] || t('urgWatch'));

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
function renderFoodChips() {
  const examples = t('foodExamples');
  $('foodChips').innerHTML = `<span class="chips-label">${esc(t('examplesLabel'))}</span>` +
    examples.map(f => `<button type="button" class="chip" data-food="${esc(f)}">${esc(f)}</button>`).join('');
}

function renderFoodDatalist() {
  $('foodList').innerHTML = FOODS.map(f => `<option value="${esc(foodName(f))}">`).join('');
}

function renderFoodDbList() {
  const groups = ['danger', 'caution', 'safe'].map(lv => {
    const items = FOODS.filter(f => f.level === lv);
    return `<div class="db-group lv-border-${lv}">
      <h4>${LEVELS[lv].icon} ${esc(lvLabel(lv))} (${items.length})</h4>
      <div class="db-items">${items.map(f => {
        const label = foodName(f);
        return `<button type="button" class="chip chip-${lv}" data-food="${esc(label)}">${esc(label)}</button>`;
      }).join('')}</div>
    </div>`;
  }).join('');
  $('foodDbList').innerHTML = groups;
}

function initFoodCheck() {
  renderFoodChips();
  renderFoodDatalist();
  renderFoodDbList();
  onLangChange(() => {
    renderFoodChips();
    renderFoodDatalist();
    renderFoodDbList();
    // 言語を切り替えたら古い言語の結果カードは消して見やすくリセット
    $('foodResult').innerHTML = '';
    setMood('default');
  });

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

  // データベースで一致（スコア60以上）→ DB判定を優先表示しつつ、AIにも自動で質問する
  if (top && top.score >= 60) {
    setMood(top.food.level); // 背景の猫と色を危険度に合わせる
    const others = matches.slice(1, 5).filter(m => m.food.id !== top.food.id);
    area.innerHTML = foodCard(top.food, query) + alsoHtml(others) + `<div id="foodAi"></div>`;
    aiFood(query, top.food);
  } else {
    // 未登録 → AIの参考判定（結果が出るまでは通常の猫を表示）
    setMood('default');
    const maybe = matches.slice(0, 4);
    area.innerHTML = `
      <div class="card notice">
        <b>${esc(t('aiNotFoundTitle', query))}</b><br>
        ${esc(t('aiNotFoundSub'))}
      </div>
      ${maybe.length ? `<div class="also">${maybe.map(m => {
        const label = foodName(m.food);
        return `<button type="button" class="chip chip-${m.food.level}" data-food="${esc(label)}">${esc(label)}</button>`;
      }).join('')}</div>` : ''}
      <div id="foodAi"></div>`;
    aiFood(query, null);
  }
  area.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function foodCard(f, query) {
  const lv = LEVELS[f.level];
  const label = foodName(f);
  const isJa = getLang() === 'ja';
  // 日本語以外は、DBの危険度判定を優先表示しつつ詳細文章は選択言語のAIカードに任せる（日本語が混ざらないように）
  const bodyHtml = isJa
    ? `
      <section><h3>${esc(t('secWhy'))}</h3><p>${esc(f.reason)}</p></section>
      ${f.symptoms.length ? `<section><h3>${esc(t('secSymptoms'))}</h3>${listHtml(f.symptoms, 'tag-list')}</section>` : ''}
      ${f.onset ? `<section><h3>${esc(t('secOnset'))}</h3><p>${esc(f.onset)}</p></section>` : ''}
      <section class="action-box action-${f.level}"><h3>${esc(t('secAction'))}</h3><p>${esc(f.action)}</p></section>`
    : `<section class="action-box action-${f.level}"><p>${esc(t('dbRuleNote'))}</p></section>`;

  return `
  <article class="card result-card lv-${f.level}">
    <div class="result-head">
      <div class="level-badge">${lv.icon}<span>${esc(lvLabel(f.level))}</span></div>
      <div>
        <h2>${esc(label)}</h2>
        <p class="level-desc">${esc(lvDesc(f.level))} <span class="src-badge">${esc(t('dbBadge'))}</span></p>
        ${label.toLowerCase() !== query.toLowerCase() ? `<p class="muted small">「${esc(query)}」</p>` : ''}
      </div>
    </div>
    <div class="result-body">
      ${bodyHtml}
      <div class="result-actions">
        ${f.level === 'danger' ? `<button type="button" class="btn btn-danger" data-tab-link="hospital">${esc(t('btnFindHospital'))}</button>` : ''}
        <button type="button" class="btn" data-tab-link="symptom">${esc(t('btnCheckSymptom'))}</button>
      </div>
    </div>
  </article>`;
}

function alsoHtml(others) {
  if (!others.length) return '';
  return `<div class="also">${others.map(m => {
    const label = foodName(m.food);
    return `<button type="button" class="chip chip-${m.food.level}" data-food="${esc(label)}">${LEVELS[m.food.level].icon} ${esc(label)}</button>`;
  }).join('')}</div>`;
}

async function aiFood(query, dbFood) {
  const box = $('foodAi');
  if (!box) return;
  box.innerHTML = spinner(t('aiThinking'));
  const dbInfo = dbFood ? { name: foodName(dbFood), level: dbFood.level, levelLabel: lvLabel(dbFood.level), reason: dbFood.reason, action: dbFood.action } : null;
  try {
    const r = await askAI('food', query, getCurrentProfile(), dbInfo);
    // DBに登録がある場合は、AIの判定ではなくDBの判定を必ず使う
    const level = dbFood ? dbFood.level : (LEVELS[r.level] ? r.level : 'unknown');
    const lv = LEVELS[level];
    if (!dbFood) setMood(level); // DBに無い食べ物は AI の判定で背景を切り替える
    box.innerHTML = `
    <article class="card result-card ai-card lv-${level}">
      <div class="result-head">
        ${dbFood ? '<div class="level-badge ai">🤖<span>AI</span></div>' : `<div class="level-badge">${lv.icon}<span>${esc(lvLabel(level))}</span></div>`}
        <div>
          <h2>${dbFood ? esc(t('aiSupTitle')) : esc(query)}</h2>
          <p class="level-desc">${dbFood ? esc(t('aiSupDesc')) : esc(lvDesc(level))} <span class="src-badge ai">${esc(t('aiBadge'))}</span></p>
        </div>
      </div>
      <div class="result-body">
        ${r.summary ? `<p class="summary">${esc(r.summary)}</p>` : ''}
        ${r.reason ? `<section><h3>${esc(t('secReason'))}</h3><p>${esc(r.reason)}</p></section>` : ''}
        ${r.symptoms?.length ? `<section><h3>${esc(t('secSymptoms'))}</h3>${listHtml(r.symptoms, 'tag-list')}</section>` : ''}
        ${r.actions?.length ? `<section class="action-box action-${level}"><h3>${esc(t('secAction'))}</h3>${listHtml(r.actions)}</section>` : ''}
        ${r.seeVetIf?.length ? `<section><h3>${esc(t('secVet'))}</h3>${listHtml(r.seeVetIf)}</section>` : ''}
        <p class="disclaimer">${esc(t('aiDisclaimer'))}</p>
        ${!dbFood && level !== 'safe' ? `<div class="result-actions"><button type="button" class="btn btn-danger" data-tab-link="hospital">${esc(t('btnFindHospital'))}</button></div>` : ''}
      </div>
    </article>`;
  } catch (e) {
    box.innerHTML = `<div class="card error">
      <b>${esc(t('aiErrorTitle'))}</b><p class="small">${esc(e.message)}</p>
    </div>`;
  }
}

// =============================================================
// ② 猫の症状チェック
// =============================================================
function renderSymptomChips() {
  const examples = t('symptomExamples');
  $('symptomChips').innerHTML = `<span class="chips-label">${esc(t('symptomExamplesLabel'))}</span>` +
    examples.map(s => `<button type="button" class="chip" data-symptom="${esc(s)}">${esc(s)}</button>`).join('');
}

function initSymptomCheck() {
  renderSymptomChips();
  onLangChange(() => {
    renderSymptomChips();
    $('symptomResult').innerHTML = '';
  });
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
    <div><b>${esc(urgLabel(level))}</b>${note ? `<span class="small">${esc(note)}</span>` : ''}</div>
    ${level !== 'watch' ? `<button type="button" class="btn btn-small ${level === 'emergency' ? 'btn-danger' : ''}" data-tab-link="hospital">${esc(t('emergencyBtn'))}</button>` : ''}
  </div>`;
}

function foodChipsHtml(ids) {
  const foods = ids.map(getFood).filter(Boolean);
  if (!foods.length) return '';
  return `<section><h3>${esc(t('secFoods'))}</h3><div class="db-items">${foods.map(f => {
    const label = foodName(f);
    return `<button type="button" class="chip chip-${f.level}" data-food="${esc(label)}">${LEVELS[f.level].icon} ${esc(label)}</button>`;
  }).join('')}</div></section>`;
}

function checkSymptom(raw) {
  const text = raw.trim();
  if (!text) return;
  const area = $('symptomResult');
  const matches = matchSymptoms(text).slice(0, 3);
  const dbLevel = matches.reduce((max, m) =>
    URGENCY[m.symptom.urgency].order > URGENCY[max].order ? m.symptom.urgency : max, 'watch');
  const isJa = getLang() === 'ja';

  area.innerHTML = `
    <div id="urgencyTop">${matches.length ? urgencyBanner(dbLevel, '') : ''}</div>
    ${isJa ? matches.map(({ symptom: s }) => `
      <article class="card result-card symptom-card urg-border-${s.urgency}">
        <div class="result-head">
          <div class="level-badge urg-${s.urgency}">${URGENCY[s.urgency].icon}<span>${esc(urgLabel(s.urgency))}</span></div>
          <div><h2>${esc(s.title)}</h2><p class="level-desc"><span class="src-badge">${esc(t('dbBadge'))}</span></p></div>
        </div>
        <div class="result-body">
          <section><h3>${esc(t('secCauses'))}</h3>${listHtml(s.causes)}</section>
          ${foodChipsHtml(s.foods)}
          <section class="action-box"><h3>${esc(t('secHomeCare'))}</h3>${listHtml(s.actions)}</section>
          <section><h3>${esc(t('secVet'))}</h3>${listHtml(s.vetIf, 'vet-list')}</section>
        </div>
      </article>`).join('') : ''}
    <div id="symptomAi">${spinner(t('aiAnalyzing'))}</div>
    <div class="card redflags">
      <h3>${esc(t('redFlagsTitle'))}</h3>
      ${listHtml(t('redFlags'))}
    </div>`;
  area.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const profile = $('useProfile').checked ? getCurrentProfile() : null;
  setMood(matches.length ? moodFromUrgency(dbLevel) : 'default'); // 背景の猫と色を緊急度に合わせる
  const dbInfo = matches.length ? matches.map(m => ({ title: m.symptom.title, urgency: m.symptom.urgency })) : null;

  askAI('symptom', text, profile, dbInfo).then(r => {
    const aiLevel = URGENCY[r.urgency] ? r.urgency : 'soon';
    // 安全側：DBとAIのうち、より緊急度の高い方を採用
    const finalLevel = URGENCY[aiLevel].order >= URGENCY[dbLevel].order || !matches.length ? aiLevel : dbLevel;
    $('urgencyTop').innerHTML = urgencyBanner(finalLevel, '');
    setMood(moodFromUrgency(finalLevel));
    const causes = (r.possibleCauses || []).map(c => typeof c === 'string' ? c : `${c.name}${c.detail ? ': ' + c.detail : ''}`);
    $('symptomAi').innerHTML = `
      <article class="card result-card ai-card">
        <div class="result-head">
          <div class="level-badge ai">🤖<span>AI</span></div>
          <div><h2>${esc(t('aiSummaryTitle'))}</h2><p class="level-desc"><span class="src-badge ai">${esc(t('aiBadge'))}</span></p></div>
        </div>
        <div class="result-body">
          ${r.summary ? `<p class="summary">${esc(r.summary)}</p>` : ''}
          ${causes.length ? `<section><h3>${esc(t('secCauses'))}</h3>${listHtml(causes)}</section>` : ''}
          ${r.possibleFoods?.length ? `<section><h3>${esc(t('secFoods'))}</h3><div class="db-items">${r.possibleFoods.map(f => {
            const hit = findFoods(f)[0];
            const lvCls = hit && hit.score >= 60 ? `chip-${hit.food.level}` : '';
            return `<button type="button" class="chip ${lvCls}" data-food="${esc(f)}">${esc(f)}</button>`;
          }).join('')}</div></section>` : ''}
          ${r.homeCare?.length ? `<section class="action-box"><h3>${esc(t('secHomeCare'))}</h3>${listHtml(r.homeCare)}</section>` : ''}
          ${r.seeVetIf?.length ? `<section><h3>${esc(t('secVet'))}</h3>${listHtml(r.seeVetIf, 'vet-list')}</section>` : ''}
          ${r.checkPoints?.length ? `<section><h3>${esc(t('secCheckPoints'))}</h3>${listHtml(r.checkPoints)}</section>` : ''}
          <p class="disclaimer">${esc(t('aiDisclaimer'))}</p>
        </div>
      </article>`;
  }).catch(e => {
    $('symptomAi').innerHTML = `<div class="card error"><b>${esc(t('aiErrorTitle'))}</b><p class="small">${esc(e.message)}</p></div>`;
  });
}

// =============================================================
// 起動
// =============================================================
async function main() {
  initCatStrips();
  initLangPicker();
  initFoodCheck();
  initSymptomCheck();
  initHospital();
  showTab(location.hash.slice(1) || 'food');

  const store = await createStore();
  const updateStorageUI = () => {
    const badge = $('storageBadge');
    badge.textContent = store.kind === 'firebase' ? t('storageCloud') : t('storageLocal');
    badge.className = `badge ${store.kind === 'firebase' ? 'badge-cloud' : 'badge-local'}`;
    badge.title = store.label + (store.error ? `\n${store.error}` : '');
    $('storageNote').textContent = store.kind === 'firebase' ? t('storageNoteCloud') : t('storageNoteLocal');
  };
  updateStorageUI();
  onLangChange(updateStorageUI);
  await initRecords(store);
}

main();
