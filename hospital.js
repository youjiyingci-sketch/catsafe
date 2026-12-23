// =============================================================
// ③ 病院検索（Google マップ + 位置情報 + 言語ごとの国自動連動）
//   - 日本語 (ja)   → 日本（東京周辺・動物病院）
//   - English (en)  → アメリカ（New York周辺・animal hospital）
//   - 繁體中文 (zh-TW) → 台灣（台北周辺・動物醫院）
// =============================================================
import { $, esc } from './utils.js';
import { t, getLang, getRegion, onLangChange } from './i18n.js';

const OVERPASS_URLS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

let lastCenter = null;
let hospitals = [];
let loadedForLang = '';
let tabOpened = false;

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

  // 言語を切り替えたら、その国のデフォルト地域で Google マップと病院一覧を更新
  onLangChange(() => {
    loadedForLang = '';
    if (tabOpened && document.getElementById('tab-hospital')?.classList.contains('active')) {
      loadRegionDefault();
    } else {
      updateGoogleMapForRegion();
      setStatus(t('hospitalInitMsg'));
    }
  });

  updateGoogleMapForRegion();
  setStatus(t('hospitalInitMsg'));
}

/** 病院検索タブが開かれたときに、選択中言語の国の病院を自動表示 */
export function onHospitalTabShown() {
  tabOpened = true;
  if (loadedForLang !== getLang()) {
    loadRegionDefault();
  }
}

function zoomForRadius(radius) {
  return radius <= 1000 ? 15 : radius <= 3000 ? 14 : radius <= 5000 ? 13 : 12;
}

/** 埋め込み Google マップと外部リンクを更新する */
function showGoogleMap(query, lat, lon, zoom = 14) {
  const reg = getRegion();
  const frame = $('gmapFrame');
  const ext = $('gmapExternal');
  const q = encodeURIComponent(query);
  if (frame) {
    frame.src = `https://maps.google.com/maps?q=${q}&ll=${lat},${lon}&z=${zoom}&hl=${reg.hl}&output=embed`;
  }
  if (ext) {
    ext.href = `https://www.google.com/maps/search/${q}/@${lat},${lon},${zoom}z?hl=${reg.hl}`;
  }
}

function updateGoogleMapForRegion() {
  const reg = getRegion();
  const radius = parseInt($('radiusSelect')?.value || '3000', 10);
  showGoogleMap(`${reg.defaultPlace} ${reg.queryWord}`, reg.defaultLat, reg.defaultLon, zoomForRadius(radius));
}

function loadRegionDefault() {
  const reg = getRegion();
  loadedForLang = getLang();
  search(reg.defaultLat, reg.defaultLon, `${reg.defaultPlace} (${reg.countryName})`);
}

function setStatus(msg, type = '') {
  const el = $('hospitalStatus');
  if (!el) return;
  el.className = `status-msg ${type}`;
  el.innerHTML = msg;
}

function locate() {
  if (!navigator.geolocation) {
    setStatus(t('hospNoGeo'), 'error');
    return;
  }
  setStatus(t('hospLocating'));
  navigator.geolocation.getCurrentPosition(
    pos => {
      loadedForLang = getLang();
      search(pos.coords.latitude, pos.coords.longitude, t('hospCurrentLoc'), true);
    },
    err => {
      setStatus(err.code === 1 ? t('hospGeoDenied') : t('hospGeoFail'), 'error');
    },
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
  );
}

async function searchPlace(q) {
  q = q.trim();
  if (!q) return;
  const reg = getRegion();
  setStatus(t('hospSearchingPlace', esc(q)));
  try {
    // 選択中の言語の国（jp / us / tw）を優先して検索し、見つからなければ全世界で再検索
    let r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=${reg.countryCode}&accept-language=${reg.hl}&q=${encodeURIComponent(q)}`);
    let data = await r.json();
    if (!data.length) {
      r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&accept-language=${reg.hl}&q=${encodeURIComponent(q)}`);
      data = await r.json();
    }
    if (!data.length) {
      // 地名解決できなくても Google マップ自体では検索表示する
      showGoogleMap(`${q} ${reg.queryWord}`, reg.defaultLat, reg.defaultLon, 13);
      setStatus(t('hospPlaceNotFound', esc(q)), 'error');
      return;
    }
    loadedForLang = getLang();
    search(parseFloat(data[0].lat), parseFloat(data[0].lon), q);
  } catch {
    setStatus(t('hospPlaceErr'), 'error');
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

async function search(lat, lon, label, isGeo = false) {
  const reg = getRegion();
  lastCenter = { lat, lon, label };
  const radius = parseInt($('radiusSelect').value, 10);
  const zoom = zoomForRadius(radius);

  // Google マップをその地域の動物病院検索に更新
  const mapQuery = isGeo ? reg.queryWord : `${label} ${reg.queryWord}`;
  showGoogleMap(mapQuery, lat, lon, zoom);

  setStatus(t('hospSearchingNear', esc(label), radius / 1000));

  const query = `[out:json][timeout:25];nwr["amenity"="veterinary"](around:${radius},${lat},${lon});out center tags;`;
  try {
    const data = await fetchOverpass(query);
    const lang = getLang();
    hospitals = (data.elements || []).map(el => {
      const tg = el.tags || {};
      const hLat = el.lat ?? el.center?.lat;
      const hLon = el.lon ?? el.center?.lon;
      const localName = lang === 'en'
        ? (tg['name:en'] || tg.name || t('hospUnnamed'))
        : lang === 'zh-TW'
          ? (tg['name:zh-Hant'] || tg['name:zh'] || tg.name || t('hospUnnamed'))
          : (tg['name:ja'] || tg.name || t('hospUnnamed'));
      return {
        id: `${el.type}${el.id}`,
        name: localName,
        lat: hLat, lon: hLon,
        dist: distanceKm(lat, lon, hLat, hLon),
        phone: tg.phone || tg['contact:phone'] || '',
        website: tg.website || tg['contact:website'] || '',
        hours: tg.opening_hours || '',
        address: buildAddress(tg),
        emergency: tg.emergency === 'yes',
      };
    }).filter(h => h.lat && h.lon).sort((a, b) => a.dist - b.dist);
    hospitals.forEach(h => { h.open = isOpenNow(h.hours); });

    if (!hospitals.length) {
      setStatus(t('hospNoneNear', esc(label), radius / 1000), 'error');
    } else {
      setStatus(t('hospFound', esc(label), hospitals.length), 'ok');
    }
    renderList();
  } catch {
    hospitals = [];
    renderList();
    setStatus(t('hospListErr'), 'error');
  }
}

function renderList() {
  const reg = getRegion();
  const openOnly = $('openOnly').checked;
  const list = openOnly ? hospitals.filter(h => h.open === true) : hospitals;

  $('hospitalList').innerHTML = list.length ? list.map(h => {
    const status = h.open === true ? `<span class="open-badge open">${esc(t('hospOpenNow'))}</span>`
      : h.open === false ? `<span class="open-badge closed">${esc(t('hospClosed'))}</span>`
      : `<span class="open-badge unknown">${esc(t('hospHoursUnknown'))}</span>`;
    const gmap = `https://www.google.com/maps/search/?api=1&hl=${reg.hl}&query=${encodeURIComponent(h.name + ' ' + (h.address || `${h.lat},${h.lon}`))}`;
    const route = `https://www.google.com/maps/dir/?api=1&hl=${reg.hl}&destination=${h.lat},${h.lon}`;
    return `<li class="hospital-item" data-hid="${h.id}">
      <div class="h-top"><h3>${esc(h.name)}</h3><span class="dist">${h.dist < 1 ? Math.round(h.dist * 1000) + 'm' : h.dist.toFixed(1) + 'km'}</span></div>
      <div class="h-badges">${status}${h.emergency ? `<span class="open-badge emergency">${esc(t('hospEmergency'))}</span>` : ''}</div>
      <dl>
        <dt>${esc(t('hospLblHours'))}</dt><dd>${h.hours ? esc(formatHours(h.hours)) : `<span class="muted">${esc(t('hospNoHours'))}</span>`}</dd>
        <dt>${esc(t('hospLblPhone'))}</dt><dd>${h.phone ? `<a href="tel:${esc(h.phone.replace(/[^\d+]/g, ''))}">${esc(h.phone)}</a>` : `<span class="muted">${esc(t('hospNoInfo'))}</span>`}</dd>
        <dt>${esc(t('hospLblAddress'))}</dt><dd>${h.address ? esc(h.address) : `<span class="muted">${esc(t('hospNoAddress'))}</span>`}</dd>
        ${h.website ? `<dt>${esc(t('hospLblWeb'))}</dt><dd><a href="${esc(safeUrl(h.website))}" target="_blank" rel="noopener">${esc(t('hospWebsite'))}</a></dd>` : ''}
      </dl>
      <div class="h-actions">
        ${h.phone ? `<a class="btn btn-small btn-primary" href="tel:${esc(h.phone.replace(/[^\d+]/g, ''))}">${esc(t('hospBtnCall'))}</a>` : ''}
        <a class="btn btn-small" href="${route}" target="_blank" rel="noopener">${esc(t('hospBtnRoute'))}</a>
        <a class="btn btn-small" href="${gmap}" target="_blank" rel="noopener">${esc(t('hospBtnGmap'))}</a>
      </div>
    </li>`;
  }).join('') : (hospitals.length && openOnly ? `<li class="muted empty">${esc(t('hospNoOpenMatch'))}</li>` : '');
}

/** 一覧の病院をクリックしたら、左の Google マップもその病院にフォーカス */
function focusHospital(id) {
  const h = hospitals.find(x => x.id === id);
  if (!h) return;
  showGoogleMap(`${h.name} ${h.address || ''}`.trim(), h.lat, h.lon, 17);
  document.querySelectorAll('.hospital-item').forEach(el => el.classList.toggle('selected', el.dataset.hid === id));
  $('gmapFrame')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// ---------------- 補助関数 ----------------
function safeUrl(u) {
  return /^https?:\/\//i.test(u) ? u : `https://${u}`;
}

function buildAddress(tg) {
  if (tg['addr:full']) return tg['addr:full'];
  const parts = [tg['addr:province'] || tg['addr:state'], tg['addr:city'], tg['addr:suburb'], tg['addr:quarter'], tg['addr:neighbourhood'], tg['addr:street'], tg['addr:block_number'], tg['addr:housenumber']];
  return parts.filter(Boolean).join(' ');
}

function distanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad, dLon = (lon2 - lon1) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

const DAY_LABELS = {
  ja:      { Mo: '月', Tu: '火', We: '水', Th: '木', Fr: '金', Sa: '土', Su: '日', PH: '祝', all: '24時間営業', off: '休み', range: '〜' },
  en:      { Mo: 'Mon', Tu: 'Tue', We: 'Wed', Th: 'Thu', Fr: 'Fri', Sa: 'Sat', Su: 'Sun', PH: 'Holidays', all: 'Open 24 hours', off: 'Closed', range: '-' },
  'zh-TW': { Mo: '週一', Tu: '週二', We: '週三', Th: '週四', Fr: '週五', Sa: '週六', Su: '週日', PH: '國定假日', all: '24小時營業', off: '公休', range: '〜' },
};

/** OSMの営業時間表記を現在の言語に整形 */
export function formatHours(s) {
  const d = DAY_LABELS[getLang()] || DAY_LABELS.ja;
  return s
    .replace(/24\/7/g, d.all)
    .replace(/\b(Mo|Tu|We|Th|Fr|Sa|Su|PH)\b/g, k => d[k])
    .replace(/(月|火|水|木|金|土|日|祝|週一|週二|週三|週四|週五|週六|週日)-(月|火|水|木|金|土|日|祝|週一|週二|週三|週四|週五|週六|週日)/g, `$1${d.range}$2`)
    .replace(/\b(off|closed)\b/gi, d.off)
    .replace(/\s*;\s*/g, ' / ');
}

const DAY_KEYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

/** 営業中かどうかを推定 */
export function isOpenNow(hours, now = new Date()) {
  if (!hours) return null;
  const s = hours.trim();
  if (s === '24/7') return true;
  const today = (now.getDay() + 6) % 7;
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
        if (a === 'PH' || b === 'PH') continue;
        const ia = DAY_KEYS.indexOf(a), ib = b ? DAY_KEYS.indexOf(b) : ia;
        if (ia < 0 || ib < 0) return null;
        for (let i = ia; ; i = (i + 1) % 7) { days.push(i); if (i === ib) break; }
      }
    }
    if (!days.includes(today)) continue;
    if (/^(off|closed)$/i.test(timeSpec)) { todayRanges = []; continue; }
    const ranges = [];
    for (const tr of timeSpec.split(',')) {
      const tmatch = tr.trim().match(/^(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})$/);
      if (!tmatch) return null;
      const start = +tmatch[1] * 60 + +tmatch[2];
      let end = +tmatch[3] * 60 + +tmatch[4];
      if (end <= start) end += 1440;
      ranges.push([start, end]);
    }
    todayRanges = ranges;
  }
  if (todayRanges === null) return parsedAny ? false : null;
  return todayRanges.some(([a, b]) => minutes >= a && minutes < b);
}
