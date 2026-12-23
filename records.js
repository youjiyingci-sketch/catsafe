// =============================================================
// ④ 猫の記録（プロフィール・食事・健康）— 3言語完全対応
// =============================================================
import { $, esc, toast, todayStr, nowTimeStr } from './utils.js';
import { LEVELS } from './data/foods.js';
import { detectRiskyFoods } from './lookup.js';
import { t, trOpt, foodName, onLangChange } from './i18n.js';

let store = null;
let cats = [];
let currentId = localStorage.getItem('catsafe_current_cat') || '';
let records = [];

const CAT_FIELDS = { name: 'catName', birthday: 'catBirthday', ageText: 'catAgeText', sex: 'catSex', neutered: 'catNeutered', weight: 'catWeight', breed: 'catBreed', notes: 'catNotes' };
const lvLabel = (k) => ({ danger: t('lvDanger'), caution: t('lvCaution'), safe: t('lvSafe'), unknown: t('lvUnknown') }[k] || t('lvUnknown'));

export function currentCat() { return cats.find(c => c.id === currentId) || null; }

/** AIに渡すプロフィール */
export function getCurrentProfile() {
  const c = currentCat();
  if (!c) return null;
  const latestWeight = records.filter(r => r.type === 'health' && r.weight).sort(byDateDesc)[0]?.weight;
  return {
    name: c.name, age: ageString(c), sex: trOpt(c.sex), neutered: trOpt(c.neutered),
    weight: latestWeight || c.weight, breed: c.breed, notes: c.notes,
  };
}

function ageString(c) {
  if (c.birthday) {
    const b = new Date(c.birthday), n = new Date();
    let months = (n.getFullYear() - b.getFullYear()) * 12 + (n.getMonth() - b.getMonth());
    if (n.getDate() < b.getDate()) months--;
    if (months < 0) return '';
    return months < 12 ? t('recAgeMonths', months) : t('recAgeYears', Math.floor(months / 12), months % 12);
  }
  return c.ageText || '';
}

const byDateDesc = (a, b) => `${b.date} ${b.time || ''}`.localeCompare(`${a.date} ${a.time || ''}`) || (b.createdAt || 0) - (a.createdAt || 0);

// ---------------- 初期化 ----------------
export async function initRecords(s) {
  store = s;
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
    if (!btn || !confirm(t('recConfirmDelete'))) return;
    try {
      await store.deleteRecord(btn.dataset.del);
      records = records.filter(r => r.id !== btn.dataset.del);
      renderAll();
      toast(t('recDeleted'));
    } catch (err) { toast(t('recDelFail') + err.message); }
  });

  try {
    cats = await store.listCats();
  } catch (err) {
    cats = [];
    toast(t('recLoadFail') + err.message);
  }
  if (!cats.some(c => c.id === currentId)) currentId = cats[0]?.id || '';
  onLangChange(() => {
    renderCatSelect();
    renderAll();
    updateMealWarning();
    updateHealthWarning();
  });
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
    catch (err) { toast(t('recLoadFail') + err.message); }
  }
  renderAll();
}

function renderCatSelect() {
  const sel = $('currentCat');
  if (!sel) return;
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
    toast(t('recSavedCat', saved.name));
    await selectCat(saved.id);
  } catch (err) { toast(t('recSaveFail') + err.message); }
}

async function deleteCat() {
  const c = currentCat();
  if (!c || !confirm(t('recConfirmDeleteCat', c.name))) return;
  try {
    await store.deleteCat(c.id);
    cats = cats.filter(x => x.id !== c.id);
    toast(t('recDeleted'));
    await selectCat(cats[0]?.id || '');
  } catch (err) { toast(t('recDelFail') + err.message); }
}

function requireCat() {
  if (currentCat()) return true;
  toast(t('recNeedCatFirst'));
  document.querySelector('.subtab[data-sub="profile"]').click();
  return false;
}

// ---------------- 食事記録 ----------------
function updateMealWarning() {
  const risky = detectRiskyFoods($('mealFood').value);
  $('mealWarning').innerHTML = risky.length ? `<div class="inline-warn ${risky.some(f => f.level === 'danger') ? 'danger' : ''}">
    ${risky.map(f => `${LEVELS[f.level].icon} ${t('recMealRisk', esc(foodName(f)), esc(lvLabel(f.level)))}`).join('<br>')}
    <button type="button" class="btn btn-small" data-food="${esc(foodName(risky[0]))}">${esc(t('recBtnDetails'))}</button>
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
    toast(t('recSavedMeal'));
    $('mealFood').value = ''; $('mealAmount').value = ''; $('mealMemo').value = '';
    $('mealTime').value = nowTimeStr();
    $('mealWarning').innerHTML = '';
    renderAll();
  } catch (err) { toast(t('recSaveFail') + err.message); }
}

// ---------------- 健康記録 ----------------
function healthAlerts(r) {
  const emergency = [], soon = [];
  if (r.energy === 'ぐったり') emergency.push(t('recAlertEnergyWeak'));
  if (r.urine === '出ない') emergency.push(t('recAlertNoUrine'));
  if (r.vomit === '2回以上') soon.push(t('recAlertVomit2'));
  if (r.appetite === '食べない') soon.push(t('recAlertNoEat'));
  if (r.water === '飲まない') soon.push(t('recAlertNoWater'));
  if (r.urine === '赤い・血尿') soon.push(t('recAlertBloodUrine'));
  if (r.stool === '血が混じる') soon.push(t('recAlertBloodStool'));
  if (r.stool === '下痢') soon.push(t('recAlertDiarrhea'));
  if (r.water === '多い' && r.urine === '多い') soon.push(t('recAlertPolyuria'));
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
  if (emergency.length) html += `<div class="inline-warn danger"><b>${esc(t('recAlertEmergHead'))}</b>${emergency.map(esc).join(' / ')}
    <button type="button" class="btn btn-small btn-danger" data-tab-link="hospital">${esc(t('emergencyBtn'))}</button></div>`;
  if (soon.length) html += `<div class="inline-warn"><b>${esc(t('recAlertSoonHead'))}</b>${soon.map(esc).join(' / ')}
    <button type="button" class="btn btn-small" data-tab-link="symptom">${esc(t('tabSymptom'))}</button></div>`;
  $('healthWarning').innerHTML = html;
}

async function saveHealth(e) {
  e.preventDefault();
  if (!requireCat()) return;
  const rec = readHealthForm();
  try {
    records.push(await store.addRecord(rec));
    toast(t('recSavedHealth'));
    $('healthWeight').value = ''; $('healthMemo').value = '';
    renderAll();
  } catch (err) { toast(t('recSaveFail') + err.message); }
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
    $('catSummary').innerHTML = `<div class="card empty-cat">${esc(t('recNoCat'))}<br><span class="small muted">${esc(t('recNoCatSub'))}</span></div>`;
    return;
  }
  const health = records.filter(r => r.type === 'health').sort(byDateDesc);
  const latestW = health.find(r => r.weight);
  const weekAgo = todayStr(new Date(Date.now() - 7 * 864e5));
  const recentAlerts = health.filter(r => r.date >= weekAgo).flatMap(r => {
    const a = healthAlerts(r);
    return [...a.emergency, ...a.soon].map(msg => `${r.date.slice(5)}: ${msg}`);
  });
  const meta = [ageString(c), trOpt(c.sex), c.neutered ? `${t('recNeuteredPrefix')}${trOpt(c.neutered)}` : '', c.breed].filter(Boolean);
  $('catSummary').innerHTML = `
    <div class="card cat-card">
      <div class="cat-avatar">🐈</div>
      <div class="cat-info">
        <h3>${esc(c.name)}</h3>
        <p>${meta.length ? meta.map(esc).join(' · ') : `<span class="muted">${esc(t('recNoDetail'))}</span>`}</p>
        <p>⚖️ ${esc(t('recWeightLabel'))}<b>${latestW ? `${latestW.weight}kg` : c.weight ? `${esc(c.weight)}kg` : esc(t('recNotRecorded'))}</b>${latestW ? ` <span class="muted small">(${esc(latestW.date)})</span>` : ''}</p>
        ${c.notes ? `<p>📝 ${esc(c.notes)}</p>` : ''}
        <p class="small muted">${esc(t('recCounts', records.filter(r => r.type === 'meal').length, health.length))}</p>
      </div>
    </div>
    ${recentAlerts.length ? `<div class="card inline-warn"><b>${esc(t('recRecentAlerts'))}</b><ul>${recentAlerts.map(msg => `<li>${esc(msg)}</li>`).join('')}</ul></div>` : ''}`;
}

function renderMealToday() {
  const today = todayStr();
  const meals = records.filter(r => r.type === 'meal' && r.date === today).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  const total = meals.reduce((s, r) => s + (r.amount || 0), 0);
  $('mealToday').innerHTML = `<h3>${esc(t('recTodayMeals'))} ${meals.length ? `<span class="muted small">${esc(t('recTodayTotal', total, meals.length))}</span>` : ''}</h3>
    ${meals.length ? `<ul class="today-list">${meals.map(r => `<li><span class="time">${esc(r.time || '--:--')}</span> ${esc(r.food)} ${r.amount ? `<b>${r.amount}g</b>` : ''} <span class="muted small">${esc(trOpt(r.kind))} · ${esc(trOpt(r.eaten))}</span></li>`).join('')}</ul>`
      : `<p class="muted">${esc(t('recTodayEmpty'))}</p>`}`;
}

function renderHistory() {
  const filter = $('historyFilter').value;
  const list = records.filter(r => filter === 'all' || r.type === filter).sort(byDateDesc);
  if (!list.length) {
    $('historyList').innerHTML = `<li class="muted empty">${esc(t('recHistoryEmpty'))}</li>`;
    return;
  }
  $('historyList').innerHTML = list.map(r => {
    let body;
    if (r.type === 'meal') {
      body = `<span class="rec-type meal">${esc(t('recTypeMeal'))}</span> <b>${esc(r.food)}</b> ${r.amount ? `${r.amount}g` : ''} <span class="muted small">${esc(trOpt(r.kind))} · ${esc(trOpt(r.eaten))}</span>`;
    } else {
      const a = healthAlerts(r);
      const flag = a.emergency.length ? `<span class="rec-flag danger">${esc(t('recFlagEmergency'))}</span>` : a.soon.length ? `<span class="rec-flag">${esc(t('recFlagCaution'))}</span>` : '';
      body = `<span class="rec-type health">${esc(t('recTypeHealth'))}</span> ${flag} ${r.weight ? `<b>${r.weight}kg</b> ` : ''}
        <span class="small">${esc(t('lblEnergy'))}:${esc(trOpt(r.energy))} / ${esc(t('lblAppetite'))}:${esc(trOpt(r.appetite))} / ${esc(t('lblWater'))}:${esc(trOpt(r.water))} / ${esc(t('lblStool'))}:${esc(trOpt(r.stool))} / ${esc(t('lblUrine'))}:${esc(trOpt(r.urine))} / ${esc(t('lblVomit'))}:${esc(trOpt(r.vomit))}</span>`;
    }
    return `<li>
      <div class="rec-date">${esc(r.date)}${r.time ? `<br><span class="small">${esc(r.time)}</span>` : ''}</div>
      <div class="rec-body">${body}${r.memo ? `<div class="small muted">📝 ${esc(r.memo)}</div>` : ''}</div>
      <button class="icon-btn" data-del="${esc(r.id)}" title="Delete">🗑️</button>
    </li>`;
  }).join('');
}

function renderWeightChart() {
  const pts = records.filter(r => r.type === 'health' && r.weight)
    .sort((a, b) => a.date.localeCompare(b.date) || (a.createdAt || 0) - (b.createdAt || 0))
    .slice(-30);
  const el = $('weightChart');
  if (pts.length < 2) {
    el.innerHTML = `<p class="muted">${esc(t('recChartNeed2'))}</p>`;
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
  const pctStr = `${diffPct >= 0 ? '+' : ''}${diffPct.toFixed(1)}`;

  el.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t('weightChartTitle'))}">
      ${ticks.map(tk => `<line x1="${P.l}" x2="${W - P.r}" y1="${y(tk)}" y2="${y(tk)}" class="grid"/><text x="${P.l - 6}" y="${y(tk) + 4}" text-anchor="end" class="axis">${tk.toFixed(1)}</text>`).join('')}
      <path d="${area}" class="area"/>
      <path d="${path}" class="line"/>
      ${pts.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.weight)}" r="4" class="dot"><title>${esc(p.date)}: ${p.weight}kg</title></circle>
        ${i % labelEvery === 0 || i === pts.length - 1 ? `<text x="${x(i)}" y="${H - 12}" text-anchor="middle" class="axis">${esc(p.date.slice(5))}</text>` : ''}`).join('')}
    </svg>
    <p class="small ${Math.abs(diffPct) >= 10 ? 'warn-text' : 'muted'}">
      ${esc(t('recChartChange', first, last, pctStr))}${Math.abs(diffPct) >= 10 ? esc(t('recChartWarn')) : ''}
    </p>`;
}
