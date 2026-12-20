// =============================================================
// ④ 猫の記録（プロフィール・食事・健康）
// =============================================================
import { $, esc, toast, todayStr, nowTimeStr } from './utils.js';
import { LEVELS } from './data/foods.js';
import { detectRiskyFoods } from './lookup.js';
import { t, onLangChange } from './i18n.js';

let store = null;
let cats = [];
let currentId = localStorage.getItem('catsafe_current_cat') || '';
let records = [];

const CAT_FIELDS = { name: 'catName', birthday: 'catBirthday', ageText: 'catAgeText', sex: 'catSex', neutered: 'catNeutered', weight: 'catWeight', breed: 'catBreed', notes: 'catNotes' };

export function currentCat() { return cats.find(c => c.id === currentId) || null; }

/** AIに渡すプロフィール */
export function getCurrentProfile() {
  const c = currentCat();
  if (!c) return null;
  const latestWeight = records.filter(r => r.type === 'health' && r.weight).sort(byDateDesc)[0]?.weight;
  return {
    name: c.name, age: ageString(c), sex: c.sex, neutered: c.neutered,
    weight: latestWeight || c.weight, breed: c.breed, notes: c.notes,
  };
}

function ageString(c) {
  if (c.birthday) {
    const b = new Date(c.birthday), n = new Date();
    let months = (n.getFullYear() - b.getFullYear()) * 12 + (n.getMonth() - b.getMonth());
    if (n.getDate() < b.getDate()) months--;
    if (months < 0) return '';
    return months < 12 ? `${months}ヶ月` : `${Math.floor(months / 12)}歳${months % 12 ? (months % 12) + 'ヶ月' : ''}`;
  }
  return c.ageText || '';
}

const byDateDesc = (a, b) => `${b.date} ${b.time || ''}`.localeCompare(`${a.date} ${a.time || ''}`) || (b.createdAt || 0) - (a.createdAt || 0);

// ---------------- 初期化 ----------------
export async function initRecords(s) {
  store = s;
  // サブタブ
  document.querySelectorAll('.subtab').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.subtab').forEach(x => x.classList.toggle('active', x === b));
    document.querySelectorAll('.subpanel').forEach(p => p.classList.toggle('active', p.id === `sub-${b.dataset.sub}`));
  }));

  $('mealDate').value = todayStr();
  $('mealTime').value = nowTimeStr();
  $('healthDate').value = todayStr();

  $('currentCat')?.addEventListener('change', e => selectCat(e.target.value));
  $('catForm').addEventListener('submit', saveCat);
  $('catNewBtn').addEventListener('click', () => { fillCatForm(null); $('catName').focus(); });
  $('catDeleteBtn').addEventListener('click', deleteCat);
  $('mealForm').addEventListener('submit', saveMeal);
  $('mealFood').addEventListener('input', updateMealWarning);
  $('healthForm').addEventListener('submit', saveHealth);
  $('healthForm').addEventListener('change', updateHealthWarning);
  $('historyFilter').addEventListener('change', renderHistory);
  $('historyList').addEventListener('click', async e => {
    const btn = e.target.closest('[data-del]');
    if (!btn || !confirm('この記録を削除しますか？')) return;
    try {
      await store.deleteRecord(btn.dataset.del);
      records = records.filter(r => r.id !== btn.dataset.del);
      renderAll();
      toast('削除しました');
    } catch (err) { toast('削除に失敗しました: ' + err.message); }
  });

  try {
    cats = await store.listCats();
  } catch (err) {
    cats = [];
    toast('猫の情報を読み込めませんでした: ' + err.message);
  }
  if (!cats.some(c => c.id === currentId)) currentId = cats[0]?.id || '';
  onLangChange(renderCatSelect);
  await selectCat(currentId);
}

async function selectCat(id) {
  currentId = id;
  localStorage.setItem('catsafe_current_cat', id);
  renderCatSelect();
  fillCatForm(currentCat());
  records = [];
  if (id) {
    try { records = await store.listRecords(id); }
    catch (err) { toast('記録を読み込めませんでした: ' + err.message); }
  }
  renderAll();
}

function renderCatSelect() {
  const sel = $('currentCat');
  if (!sel) return; // ヘッダーから猫の選択欄を削除したため、無ければ何もしない
  sel.innerHTML = cats.length
    ? cats.map(c => `<option value="${esc(c.id)}" ${c.id === currentId ? 'selected' : ''}>🐈 ${esc(c.name)}</option>`).join('')
    : `<option value="">${esc(t('noCatOption'))}</option>`;
}

function fillCatForm(c) {
  $('catId').value = c?.id || '';
  for (const [key, elId] of Object.entries(CAT_FIELDS)) $(elId).value = c?.[key] ?? '';
  $('catDeleteBtn').hidden = !c;
}

// ---------------- プロフィール ----------------
async function saveCat(e) {
  e.preventDefault();
  const data = { id: $('catId').value || undefined };
  for (const [key, elId] of Object.entries(CAT_FIELDS)) data[key] = $(elId).value.trim();
  if (!data.name) return;
  try {
    const saved = await store.saveCat(data);
    const i = cats.findIndex(c => c.id === saved.id);
    if (i >= 0) cats[i] = saved; else cats.push(saved);
    toast(`${saved.name} のプロフィールを保存しました`);
    await selectCat(saved.id);
  } catch (err) { toast('保存に失敗しました: ' + err.message); }
}

async function deleteCat() {
  const c = currentCat();
  if (!c || !confirm(`${c.name} のプロフィールとすべての記録を削除しますか？`)) return;
  try {
    await store.deleteCat(c.id);
    cats = cats.filter(x => x.id !== c.id);
    toast('削除しました');
    await selectCat(cats[0]?.id || '');
  } catch (err) { toast('削除に失敗しました: ' + err.message); }
}

function requireCat() {
  if (currentCat()) return true;
  toast('先に「プロフィール」で猫を登録してください');
  document.querySelector('.subtab[data-sub="profile"]').click();
  return false;
}

// ---------------- 食事記録 ----------------
function updateMealWarning() {
  const risky = detectRiskyFoods($('mealFood').value);
  $('mealWarning').innerHTML = risky.length ? `<div class="inline-warn ${risky.some(f => f.level === 'danger') ? 'danger' : ''}">
    ${risky.map(f => `${LEVELS[f.level].icon} <b>${esc(f.name)}</b> は「${LEVELS[f.level].label}」に分類されています。`).join('<br>')}
    <button type="button" class="btn btn-small" data-food="${esc(risky[0].name)}">詳しく見る</button>
  </div>` : '';
}

async function saveMeal(e) {
  e.preventDefault();
  if (!requireCat()) return;
  const rec = {
    catId: currentId, type: 'meal',
    date: $('mealDate').value, time: $('mealTime').value,
    kind: $('mealKind').value, food: $('mealFood').value.trim(),
    amount: $('mealAmount').value ? Number($('mealAmount').value) : null,
    eaten: $('mealEaten').value, memo: $('mealMemo').value.trim(),
  };
  try {
    records.push(await store.addRecord(rec));
    toast('食事を記録しました 🍚');
    $('mealFood').value = ''; $('mealAmount').value = ''; $('mealMemo').value = '';
    $('mealTime').value = nowTimeStr();
    $('mealWarning').innerHTML = '';
    renderAll();
  } catch (err) { toast('保存に失敗しました: ' + err.message); }
}

// ---------------- 健康記録 ----------------
function healthAlerts(r) {
  const emergency = [], soon = [];
  if (r.energy === 'ぐったり') emergency.push('ぐったりしている');
  if (r.urine === '出ない') emergency.push('おしっこが出ない（特にオスは命に関わります）');
  if (r.vomit === '2回以上') soon.push('何度も吐いている');
  if (r.appetite === '食べない') soon.push('食べない（24時間以上続く場合は受診を）');
  if (r.water === '飲まない') soon.push('水を飲まない');
  if (r.urine === '赤い・血尿') soon.push('尿が赤い');
  if (r.stool === '血が混じる') soon.push('便に血が混じる');
  if (r.stool === '下痢') soon.push('下痢');
  if (r.water === '多い' && r.urine === '多い') soon.push('多飲多尿（腎臓病・糖尿病などのサインのことがあります）');
  return { emergency, soon };
}

function readHealthForm() {
  return {
    catId: currentId, type: 'health',
    date: $('healthDate').value,
    weight: $('healthWeight').value ? Number($('healthWeight').value) : null,
    energy: $('healthEnergy').value, appetite: $('healthAppetite').value,
    water: $('healthWater').value, stool: $('healthStool').value,
    urine: $('healthUrine').value, vomit: $('healthVomit').value,
    memo: $('healthMemo').value.trim(),
  };
}

function updateHealthWarning() {
  const { emergency, soon } = healthAlerts(readHealthForm());
  let html = '';
  if (emergency.length) html += `<div class="inline-warn danger">🚨 <b>すぐに動物病院へ連絡してください：</b>${emergency.map(esc).join('、')}
    <button type="button" class="btn btn-small btn-danger" data-tab-link="hospital">病院を探す</button></div>`;
  if (soon.length) html += `<div class="inline-warn">🏥 <b>早めの受診を検討してください：</b>${soon.map(esc).join('、')}
    <button type="button" class="btn btn-small" data-tab-link="symptom">症状チェック</button></div>`;
  $('healthWarning').innerHTML = html;
}

async function saveHealth(e) {
  e.preventDefault();
  if (!requireCat()) return;
  const rec = readHealthForm();
  try {
    records.push(await store.addRecord(rec));
    toast('健康状態を記録しました 💗');
    $('healthWeight').value = ''; $('healthMemo').value = '';
    renderAll();
  } catch (err) { toast('保存に失敗しました: ' + err.message); }
}

// ---------------- 表示 ----------------
function renderAll() {
  renderSummary();
  renderMealToday();
  renderHistory();
  renderWeightChart();
}

function renderSummary() {
  const c = currentCat();
  if (!c) {
    $('catSummary').innerHTML = `<div class="card empty-cat">🐾 まだ猫が登録されていません。上のフォームから名前を入れて「保存する」を押してください。<br><span class="small muted">登録すると、症状チェックのAIが年齢や持病を考慮して回答します。</span></div>`;
    return;
  }
  const health = records.filter(r => r.type === 'health').sort(byDateDesc);
  const latestW = health.find(r => r.weight);
  const weekAgo = todayStr(new Date(Date.now() - 7 * 864e5));
  const recentAlerts = health.filter(r => r.date >= weekAgo).flatMap(r => {
    const a = healthAlerts(r);
    return [...a.emergency, ...a.soon].map(t => `${r.date.slice(5)}：${t}`);
  });
  $('catSummary').innerHTML = `
    <div class="card cat-card">
      <div class="cat-avatar">🐈</div>
      <div class="cat-info">
        <h3>${esc(c.name)}</h3>
        <p>${[ageString(c), c.sex, c.neutered ? `避妊・去勢${c.neutered}` : '', c.breed].filter(Boolean).map(esc).join(' ・ ') || '<span class="muted">詳細未入力</span>'}</p>
        <p>⚖️ 体重：<b>${latestW ? `${latestW.weight}kg` : c.weight ? `${esc(c.weight)}kg` : '未記録'}</b>${latestW ? `<span class="muted small">（${esc(latestW.date)}）</span>` : ''}</p>
        ${c.notes ? `<p>📝 ${esc(c.notes)}</p>` : ''}
        <p class="small muted">記録数：食事 ${records.filter(r => r.type === 'meal').length}件 / 健康 ${health.length}件</p>
      </div>
    </div>
    ${recentAlerts.length ? `<div class="card inline-warn"><b>⚠️ この1週間の気になる記録</b><ul>${recentAlerts.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}`;
}

function renderMealToday() {
  const today = todayStr();
  const meals = records.filter(r => r.type === 'meal' && r.date === today).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  const total = meals.reduce((s, r) => s + (r.amount || 0), 0);
  $('mealToday').innerHTML = `<h3>🍚 今日の食事 ${meals.length ? `<span class="muted small">合計 ${total}g（${meals.length}回）</span>` : ''}</h3>
    ${meals.length ? `<ul class="today-list">${meals.map(r => `<li><span class="time">${esc(r.time || '--:--')}</span> ${esc(r.food)} ${r.amount ? `<b>${r.amount}g</b>` : ''} <span class="muted small">${esc(r.kind)}・${esc(r.eaten)}</span></li>`).join('')}</ul>`
      : '<p class="muted">今日の食事はまだ記録されていません。</p>'}`;
}

function renderHistory() {
  const filter = $('historyFilter').value;
  const list = records.filter(r => filter === 'all' || r.type === filter).sort(byDateDesc);
  if (!list.length) {
    $('historyList').innerHTML = '<li class="muted empty">記録がありません。</li>';
    return;
  }
  $('historyList').innerHTML = list.map(r => {
    let body;
    if (r.type === 'meal') {
      body = `<span class="rec-type meal">食事</span> <b>${esc(r.food)}</b> ${r.amount ? `${r.amount}g` : ''} <span class="muted small">${esc(r.kind)}・${esc(r.eaten)}</span>`;
    } else {
      const a = healthAlerts(r);
      const flag = a.emergency.length ? '<span class="rec-flag danger">要受診</span>' : a.soon.length ? '<span class="rec-flag">注意</span>' : '';
      body = `<span class="rec-type health">健康</span> ${flag} ${r.weight ? `<b>${r.weight}kg</b> ` : ''}
        <span class="small">元気:${esc(r.energy)} / 食欲:${esc(r.appetite)} / 水:${esc(r.water)} / 便:${esc(r.stool)} / 尿:${esc(r.urine)} / 嘔吐:${esc(r.vomit)}</span>`;
    }
    return `<li>
      <div class="rec-date">${esc(r.date)}${r.time ? `<br><span class="small">${esc(r.time)}</span>` : ''}</div>
      <div class="rec-body">${body}${r.memo ? `<div class="small muted">📝 ${esc(r.memo)}</div>` : ''}</div>
      <button class="icon-btn" data-del="${esc(r.id)}" title="削除">🗑️</button>
    </li>`;
  }).join('');
}

function renderWeightChart() {
  const pts = records.filter(r => r.type === 'health' && r.weight)
    .sort((a, b) => a.date.localeCompare(b.date) || (a.createdAt || 0) - (b.createdAt || 0))
    .slice(-30);
  const el = $('weightChart');
  if (pts.length < 2) {
    el.innerHTML = '<p class="muted">健康記録で体重を2回以上記録すると、グラフが表示されます。</p>';
    return;
  }
  const W = 600, H = 220, P = { l: 44, r: 16, t: 16, b: 34 };
  const ws = pts.map(p => p.weight);
  let min = Math.min(...ws), max = Math.max(...ws);
  const pad = Math.max(0.1, (max - min) * 0.2);
  min = Math.max(0, min - pad); max += pad;
  const x = i => P.l + (i * (W - P.l - P.r)) / (pts.length - 1);
  const y = w => P.t + (1 - (w - min) / (max - min)) * (H - P.t - P.b);
  const ticks = [0, 0.5, 1].map(f => min + (max - min) * f);
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.weight).toFixed(1)}`).join(' ');
  const area = `${path} L${x(pts.length - 1).toFixed(1)},${H - P.b} L${P.l},${H - P.b} Z`;
  const labelEvery = Math.ceil(pts.length / 6);
  const first = ws[0], last = ws[ws.length - 1];
  const diffPct = ((last - first) / first) * 100;

  el.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="体重グラフ">
      ${ticks.map(t => `<line x1="${P.l}" x2="${W - P.r}" y1="${y(t)}" y2="${y(t)}" class="grid"/><text x="${P.l - 6}" y="${y(t) + 4}" text-anchor="end" class="axis">${t.toFixed(1)}</text>`).join('')}
      <path d="${area}" class="area"/>
      <path d="${path}" class="line"/>
      ${pts.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.weight)}" r="4" class="dot"><title>${esc(p.date)}：${p.weight}kg</title></circle>
        ${i % labelEvery === 0 || i === pts.length - 1 ? `<text x="${x(i)}" y="${H - 12}" text-anchor="middle" class="axis">${esc(p.date.slice(5))}</text>` : ''}`).join('')}
    </svg>
    <p class="small ${Math.abs(diffPct) >= 10 ? 'warn-text' : 'muted'}">
      期間中の変化：${first}kg → ${last}kg（${diffPct >= 0 ? '+' : ''}${diffPct.toFixed(1)}%）
      ${Math.abs(diffPct) >= 10 ? '　⚠️ 10%以上の体重変化は病気のサインのことがあります。動物病院に相談しましょう。' : ''}
    </p>`;
}
