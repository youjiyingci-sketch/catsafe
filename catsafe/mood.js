// =============================================================
// 背景の猫アニメーション（上のみ：右→左）と、危険度による切り替え
//   通常      : cat1（背景：クリーム色）
//   危険      : cat2（背景：赤）
//   注意      : cat3（背景：黄色）
//   比較的安全: cat4（背景：緑）
// 使い方: setMood('danger' | 'caution' | 'safe' | 'default')
// =============================================================

// 危険度 → 猫の画像（images フォルダの軽量版を使用）
const CAT_IMAGES = {
  default: 'images/cat1.png?v=2',
  danger: 'images/cat2.png?v=2',
  caution: 'images/cat3.png?v=2',
  safe: 'images/cat4.png?v=2',
};

const MOODS = ['danger', 'caution', 'safe'];
const CATS_PER_GROUP = 20; // 1グループに並べる猫の数（広い画面でも途切れないように多めに）

/** 流れる猫の列（トラック）を作る。同じ内容を2グループ並べて、-50% 移動で無限ループにする */
function fillTrack(track, src) {
  const group = () => `<div class="cat-group">${Array.from({ length: CATS_PER_GROUP }, () => `<img src="${src}" alt="" draggable="false">`).join('')
    }</div>`;
  track.innerHTML = group() + group();
}

/** ページ読み込み時に上の猫ストリップを作る */
export function initCatStrips() {
  document.querySelectorAll('.cat-track').forEach(track => fillTrack(track, CAT_IMAGES.default));
}

/** 危険度に合わせて、猫の画像と背景色を切り替える */
export function setMood(level) {
  const mood = MOODS.includes(level) ? level : 'default';
  document.body.classList.remove(...MOODS.map(m => `mood-${m}`));
  if (mood !== 'default') document.body.classList.add(`mood-${mood}`);
  const src = CAT_IMAGES[mood];
  document.querySelectorAll('.cat-track img').forEach(img => { img.src = src; });
}

/** 症状チェックの緊急度（emergency / soon / watch）を、危険度の名前に変換する */
export function moodFromUrgency(urgency) {
  return { emergency: 'danger', soon: 'caution', watch: 'safe' }[urgency] || 'default';
}
