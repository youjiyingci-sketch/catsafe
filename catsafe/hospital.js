// =============================================================
// ③ 病院検索（位置情報 + OpenStreetMap / Overpass API + Leaflet 地図）
// APIキー不要。営業時間・電話番号は OpenStreetMap に登録されている情報です。
// =============================================================
import { $, esc } from './utils.js';
import { t, onLangChange } from './i18n.js';

const OVERPASS_URLS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

let map = null;
let markersLayer = null;
let centerMarker = null;
let lastCenter = null;
let hospitals = [];
const markerById = new Map();

export function initHospital() {
  $('locateBtn').addEventListener('click', locate);
  $('placeForm').addEventListener('submit', e => { e.preventDefault(); searchPlace($('placeInput').value); });
  $('radiusSelect').addEventListener('change', () => lastCenter && search(lastCenter.lat, lastCenter.lon, lastCenter.label));
  $('openOnly').addEventListener('change', renderList);
  $('hospitalList').addEventListener('click', e => {
    const item = e.target.closest('[data-hid]');
    if (!item || e.target.closest('a')) return;
    focusHospital(item.dataset.hid);
  });
  setStatus(t('hospitalInitMsg'));
  onLangChange(() => { if (!lastCenter) setStatus(t('hospitalInitMsg')); });
}

/** タブ表示時に地図を準備（非表示中に作るとサイズが崩れるため） */
export function onHospitalTabShown() {
  setTimeout(() => {
    ensureMap();
    map?.invalidateSize();
  }, 50);
}

function ensureMap() {
  if (map || !window.L) return;
  map = L.map('map', { zoomControl: true }).setView([35.681, 139.767], 12); // 初期表示：東京駅
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);
  markersLayer = L.layerGroup().addTo(map);
}

function setStatus(msg, type = '') {
  const el = $('hospitalStatus');
  el.className = `status-msg ${type}`;
  el.innerHTML = msg;
}

function locate() {
  if (!navigator.geolocation) {
    setStatus('このブラウザは位置情報に対応していません。住所・駅名で検索してください。', 'error');
    return;
  }
  setStatus('📍 現在地を取得しています…');
  navigator.geolocation.getCurrentPosition(
    pos => search(pos.coords.latitude, pos.coords.longitude, '現在地'),
    err => {
      const msg = err.code === 1
        ? '位置情報の利用が許可されませんでした。ブラウザの設定で許可するか、住所・駅名で検索してください。'
        : '現在地を取得できませんでした。住所・駅名で検索してください。';
      setStatus(msg, 'error');
    },
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
  );
}

async function searchPlace(q) {
  q = q.trim();
  if (!q) return;
  setStatus(`🔎 「${esc(q)}」の場所を探しています…`);
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=jp&accept-language=ja&q=${encodeURIComponent(q)}`;
    const r = await fetch(url);
    const data = await r.json();
    if (!data.length) { setStatus(`「${esc(q)}」が見つかりませんでした。別の言葉で試してください。`, 'error'); return; }
    search(parseFloat(data[0].lat), parseFloat(data[0].lon), q);
  } catch {
    setStatus('場所の検索に失敗しました。通信状態を確認してください。', 'error');
  }
}

async function fetchOverpass(query) {
  let lastErr;
  for (const url of OVERPASS_URLS) {
    try {
      const r = await fetch(url, { method: 'POST', body: 'data=' + encodeURIComponent(query), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (e) { lastErr = e; }
  }
  throw lastErr;
}

async function search(lat, lon, label) {
  ensureMap();
  lastCenter = { lat, lon, label };
  const radius = parseInt($('radiusSelect').value, 10);
  setStatus(`🏥 ${esc(label)}から半径${radius / 1000}km以内の動物病院を探しています…`);

  if (map) {
    map.setView([lat, lon], radius <= 1000 ? 15 : radius <= 3000 ? 14 : radius <= 5000 ? 13 : 12);
    if (centerMarker) centerMarker.remove();
    centerMarker = L.circleMarker([lat, lon], { radius: 9, color: '#fff', weight: 3, fillColor: '#3b82f6', fillOpacity: 1 })
      .addTo(map).bindTooltip(label);
  }

  const query = `[out:json][timeout:25];nwr["amenity"="veterinary"](around:${radius},${lat},${lon});out center tags;`;
  try {
    const data = await fetchOverpass(query);
    hospitals = (data.elements || []).map(el => {
      const t = el.tags || {};
      const hLat = el.lat ?? el.center?.lat;
      const hLon = el.lon ?? el.center?.lon;
      return {
        id: `${el.type}${el.id}`,
        name: t.name || t['name:ja'] || '動物病院（名称未登録）',
        lat: hLat, lon: hLon,
        dist: distanceKm(lat, lon, hLat, hLon),
        phone: t.phone || t['contact:phone'] || '',
        website: t.website || t['contact:website'] || '',
        hours: t.opening_hours || '',
        address: buildAddress(t),
        emergency: t.emergency === 'yes',
      };
    }).filter(h => h.lat && h.lon).sort((a, b) => a.dist - b.dist);
    hospitals.forEach(h => { h.open = isOpenNow(h.hours); });

    if (!hospitals.length) {
      setStatus(`半径${radius / 1000}km以内に動物病院が見つかりませんでした。範囲を広げてみてください。`, 'error');
    } else {
      setStatus(`${esc(label)}の近くに <b>${hospitals.length}件</b> の動物病院が見つかりました（近い順）。`, 'ok');
    }
    renderList();
  } catch {
    setStatus('病院情報の取得に失敗しました。しばらくしてからもう一度お試しください。', 'error');
  }
}

function renderList() {
  const openOnly = $('openOnly').checked;
  const list = openOnly ? hospitals.filter(h => h.open === true) : hospitals;
  markerById.clear();
  markersLayer?.clearLayers();

  $('hospitalList').innerHTML = list.length ? list.map(h => {
    const status = h.open === true ? '<span class="open-badge open">営業中（推定）</span>'
      : h.open === false ? '<span class="open-badge closed">営業時間外（推定）</span>'
      : '<span class="open-badge unknown">営業時間 要確認</span>';
    const gmap = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(h.name + ' ' + (h.address || ''))}`;
    const route = `https://www.google.com/maps/dir/?api=1&destination=${h.lat},${h.lon}`;
    return `<li class="hospital-item" data-hid="${h.id}">
      <div class="h-top"><h3>${esc(h.name)}</h3><span class="dist">${h.dist < 1 ? Math.round(h.dist * 1000) + 'm' : h.dist.toFixed(1) + 'km'}</span></div>
      <div class="h-badges">${status}${h.emergency ? '<span class="open-badge emergency">救急対応</span>' : ''}</div>
      <dl>
        <dt>🕒 営業時間</dt><dd>${h.hours ? esc(formatHours(h.hours)) : '<span class="muted">情報なし（電話・Googleマップで確認）</span>'}</dd>
        <dt>📞 電話</dt><dd>${h.phone ? `<a href="tel:${esc(h.phone.replace(/[^\d+]/g, ''))}">${esc(h.phone)}</a>` : '<span class="muted">情報なし</span>'}</dd>
        <dt>📍 住所</dt><dd>${h.address ? esc(h.address) : '<span class="muted">情報なし（地図で確認）</span>'}</dd>
        ${h.website ? `<dt>🌐 Web</dt><dd><a href="${esc(safeUrl(h.website))}" target="_blank" rel="noopener">公式サイト</a></dd>` : ''}
      </dl>
      <div class="h-actions">
        ${h.phone ? `<a class="btn btn-small btn-primary" href="tel:${esc(h.phone.replace(/[^\d+]/g, ''))}">電話する</a>` : ''}
        <a class="btn btn-small" href="${route}" target="_blank" rel="noopener">経路</a>
        <a class="btn btn-small" href="${gmap}" target="_blank" rel="noopener">Googleマップで詳細</a>
      </div>
    </li>`;
  }).join('') : (hospitals.length && openOnly ? '<li class="muted empty">営業中と判定できる病院がありません。チェックを外すとすべて表示されます。</li>' : '');

  if (!map) return;
  list.forEach(h => {
    const color = h.open === true ? '#16a34a' : h.open === false ? '#9ca3af' : '#f97316';
    const m = L.circleMarker([h.lat, h.lon], { radius: 8, color: '#fff', weight: 2, fillColor: color, fillOpacity: 1 })
      .addTo(markersLayer)
      .bindPopup(`<b>${esc(h.name)}</b><br>${h.phone ? `📞 <a href="tel:${esc(h.phone.replace(/[^\d+]/g, ''))}">${esc(h.phone)}</a><br>` : ''}${h.hours ? '🕒 ' + esc(formatHours(h.hours)) : ''}`);
    m.on('click', () => highlightItem(h.id));
    markerById.set(h.id, m);
  });
}

function focusHospital(id) {
  const h = hospitals.find(x => x.id === id);
  const m = markerById.get(id);
  if (!h || !map) return;
  map.setView([h.lat, h.lon], 16);
  m?.openPopup();
  highlightItem(id);
  $('map').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function highlightItem(id) {
  document.querySelectorAll('.hospital-item').forEach(el => el.classList.toggle('selected', el.dataset.hid === id));
  document.querySelector(`.hospital-item[data-hid="${id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// ---------------- 補助関数 ----------------
function safeUrl(u) {
  return /^https?:\/\//i.test(u) ? u : `https://${u}`;
}

function buildAddress(t) {
  if (t['addr:full']) return t['addr:full'];
  const parts = [t['addr:province'] || t['addr:state'], t['addr:city'], t['addr:suburb'], t['addr:quarter'], t['addr:neighbourhood'], t['addr:street'], t['addr:block_number'], t['addr:housenumber']];
  return parts.filter(Boolean).join(' ');
}

function distanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad, dLon = (lon2 - lon1) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

const DAY_JA = { Mo: '月', Tu: '火', We: '水', Th: '木', Fr: '金', Sa: '土', Su: '日', PH: '祝' };

/** OSMの営業時間表記を日本語に（例: "Mo-Fr 09:00-19:00; Su off" → "月〜金 09:00-19:00 / 日 休み"） */
export function formatHours(s) {
  return s
    .replace(/24\/7/g, '24時間営業')
    .replace(/\b(Mo|Tu|We|Th|Fr|Sa|Su|PH)\b/g, d => DAY_JA[d])
    .replace(/([月火水木金土日祝])-([月火水木金土日祝])/g, '$1〜$2')
    .replace(/\b(off|closed)\b/gi, '休み')
    .replace(/\s*;\s*/g, ' / ');
}

const DAY_KEYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

/**
 * 営業中かどうかを推定（簡易パーサー）
 * @returns {true|false|null} 判定できない形式は null
 */
export function isOpenNow(hours, now = new Date()) {
  if (!hours) return null;
  const s = hours.trim();
  if (s === '24/7') return true;
  const today = (now.getDay() + 6) % 7; // 月=0 … 日=6
  const minutes = now.getHours() * 60 + now.getMinutes();
  let todayRanges = null;
  let parsedAny = false;

  for (let rule of s.split(';')) {
    rule = rule.trim();
    if (!rule) continue;
    const m = rule.match(/^((?:Mo|Tu|We|Th|Fr|Sa|Su|PH)(?:\s*[-,]\s*(?:Mo|Tu|We|Th|Fr|Sa|Su|PH))*)?\s*(.*)$/);
    if (!m) return null;
    const daySpec = m[1];
    const timeSpec = m[2].trim();
    parsedAny = true;
    let days;
    if (!daySpec) {
      days = [0, 1, 2, 3, 4, 5, 6];
    } else {
      days = [];
      for (const part of daySpec.split(',')) {
        const [a, b] = part.split('-').map(x => x.trim());
        if (a === 'PH' || b === 'PH') continue; // 祝日は判定対象外
        const ia = DAY_KEYS.indexOf(a), ib = b ? DAY_KEYS.indexOf(b) : ia;
        if (ia < 0 || ib < 0) return null;
        for (let i = ia; ; i = (i + 1) % 7) { days.push(i); if (i === ib) break; }
      }
    }
    if (!days.includes(today)) continue;
    if (/^(off|closed)$/i.test(timeSpec)) { todayRanges = []; continue; }
    const ranges = [];
    for (const tr of timeSpec.split(',')) {
      const t = tr.trim().match(/^(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})$/);
      if (!t) return null;
      const start = +t[1] * 60 + +t[2];
      let end = +t[3] * 60 + +t[4];
      if (end <= start) end += 1440;
      ranges.push([start, end]);
    }
    todayRanges = ranges;
  }
  // どのルールにも今日が含まれない場合は「定休日」とみなす（OSMの仕様）
  if (todayRanges === null) return parsedAny ? false : null;
  return todayRanges.some(([a, b]) => minutes >= a && minutes < b);
}
