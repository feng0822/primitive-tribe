// field.ts — auto-split from monolithic index.html (behavior preserved)
import { ASSETS, COLLECTIBLES, FIELD_SLOT_IDS, RESOURCES, RESOURCE_SPRITES } from './config.ts';
import { isPlainObject, makeFieldSlots, state } from './state.ts';
import { $, clamp, fieldGridWidth, idle, resourceLevel, resourceSprite, ui } from './core.ts';
import { save } from './save.ts';

export function rollCollectibles(chance, level, rolls = 1) {
  const out = [];
  for (let i = 0; i < rolls; i++) {
    if (Math.random() >= chance) continue;
    const pool = COLLECTIBLES.filter(c => level >= c.min);
    if (!pool.length) continue;
    const total = pool.reduce((n, c) => n + c.weight, 0);
    let pick = Math.random() * total, chosen = pool[pool.length - 1];
    for (const c of pool) {
      pick -= c.weight;
      if (pick <= 0) { chosen = c; break; }
    }
    out.push(chosen);
  }
  return out;
}

export function grantCollectibles(items) {
  if (!items.length) return '';
  const grouped = new Map();
  items.forEach(c => {
    state.collectibles[c.id] = (state.collectibles[c.id] || 0) + 1;
    grouped.set(c.name, (grouped.get(c.name) || 0) + 1);
  });
  return Array.from(grouped, ([name, n]) => name + (n > 1 ? ' ×' + n : '')).join('、');
}

Object.values(ASSETS).forEach(a => { const image = new Image(); image.src = a.url; });
['https://aka.doubaocdn.com/s/4UxcgLrjEj','https://aka.doubaocdn.com/s/tmnYtVQqtD',
 'https://aka.doubaocdn.com/s/xLc3SPjRtf','https://aka.doubaocdn.com/s/GNJUZjyKjW',
 'https://aka.doubaocdn.com/s/8r3LuNt9iq'].forEach(url => { const image = new Image(); image.src = url; });
setTimeout(() => {
  const seen = new Set();
  Object.values(RESOURCE_SPRITES).forEach(list => list.forEach(url => {
    if (seen.has(url)) return;
    seen.add(url);
    const image = new Image();
    image.src = url;
  }));
}, 600);

export function measureViewport() {
  const w = Math.max(300, Math.round(window.innerWidth || document.documentElement.clientWidth));
  const h = Math.max(430, Math.round(window.innerHeight || document.documentElement.clientHeight));
  const u = clamp(0.82, Math.min(w, h * 1.35) / 760, 1.5);
  const narrow = w <= 600;
  const railW = narrow ? 0 : Math.round(clamp(64, 78 * u, 92));
  ui.vp = {w, h, u, railW, narrow};
  document.documentElement.style.setProperty('--u', u.toFixed(3));
  document.documentElement.style.setProperty('--rail', railW + 'px');
  document.documentElement.style.setProperty('--w', w + 'px');
  document.documentElement.style.setProperty('--h', h + 'px');
  void $('game').offsetHeight;
}

export function nodeMetrics() {
  const {w, h, u, railW} = ui.vp;
  const hudBottom = $('top-hud').getBoundingClientRect().bottom;
  const top = clamp(120, hudBottom + 70, h - 220);
  const gridW = fieldGridWidth();
  const right = gridW;
  const bottom = h - Math.max(48, 56 * u) - (ui.vp.narrow ? 40 : 0);
  let nw = clamp(72, 90 * u, 100);
  const laneW = Math.max(1, gridW / 8);
  nw = Math.min(nw, ui.vp.w < 540 ? laneW : Math.max(52, laneW - 4));
  const usableW = Math.max(150, right - Math.max(8, 10 * u));
  if (usableW < nw * 2 + 8) nw = Math.max(64, (usableW - 8) / 2);
  let nh = Math.round(nw * 0.84 + clamp(31, 37 * u, 44));
  const usableH = Math.max(160, bottom - top);
  if (usableH < nh * 2 + 8) {
    nh = Math.max(104, (usableH - 8) / 2);
    nw = Math.min(nw, Math.round(nh / 1.38));
  }
  return {
    area:{left:Math.max(8, 12 * u), top, right, bottom},
    nw:Math.round(nw),
    nh:Math.round(nh),
    gap:Math.max(8, 10 * u)
  };
}

export function reservedRects() {
  const {w, h, u, railW, narrow} = ui.vp;
  const out = [];
  if (narrow) {
    out.push({left:8, right:w - 8, top:h - 92, bottom:h + 2});
  } else {
    out.push(
      {left:w - railW - Math.round(152 * u), right:w + 2, top:h - Math.round(80 * u), bottom:h + 2},
      {left:w - railW - 6, right:w + 2, top:0, bottom:h + 2}
    );
  }
  const idle = $('idle-pill');
  if (idle && idle.offsetParent) {
    const r = idle.getBoundingClientRect();
    out.push({left:r.left - 8, right:r.right + 8, top:r.top - 8, bottom:r.bottom + 8});
  }
  return out;
}

export function intersects(a, b, pad = 0) {
  return a.left < b.right + pad && a.right > b.left - pad && a.top < b.bottom + pad && a.bottom > b.top - pad;
}

export function makeSpot(seed) {
  return {
    u: 0.08 + Math.random() * 0.84,
    v: 0.06 + Math.random() * 0.88,
    seed: seed || Math.floor(Math.random() * 2147483647)
  };
}

export function spotRect(spot, metrics = nodeMetrics()) {
  const {area, nw, nh} = metrics;
  const xRoom = Math.max(0, area.right - area.left - nw);
  const yRoom = Math.max(0, area.bottom - area.top - nh);
  const lane = Number.isInteger(spot.lane) ? clamp(0, spot.lane, 7) : null;
  const gridW = fieldGridWidth();
  const left = lane === null
    ? area.left + clamp(0, spot.u, 1) * xRoom
    : clamp(0, gridW * ((lane + .5) / 8) - nw / 2, Math.max(0, gridW - nw));
  const top = area.top + clamp(0, spot.v, 1) * yRoom;
  return {left, top, right:left + nw, bottom:top + nh, width:nw, height:nh};
}

export function randomSpotAvoiding(metrics, occupied = [], reserved = reservedRects()) {
  const {area, nw, nh, gap} = metrics;
  for (let attempt = 0; attempt < 160; attempt++) {
    const u = 0.04 + Math.random() * 0.92;
    const v = 0.04 + Math.random() * 0.92;
    const rect = spotRect({u, v}, metrics);
    if (!occupied.some(r => intersects(rect, r, gap)) && !reserved.some(r => intersects(rect, r, gap))) {
      return {u, v, seed:Math.floor(Math.random() * 2147483647)};
    }
  }
  const cols = Math.max(1, Math.floor((area.right - area.left + gap) / (nw + gap)));
  const rows = Math.max(1, Math.floor((area.bottom - area.top + gap) / (nh + gap)));
  const cells = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) cells.push({row, col});
  }
  cells.sort(() => Math.random() - 0.5);
  for (const cell of cells) {
    const jx = (Math.random() - 0.5) * gap;
    const jy = (Math.random() - 0.5) * gap;
    const left = area.left + cell.col * (nw + gap) + jx;
    const top = area.top + cell.row * (nh + gap) + jy;
    const rect = {left, top, right:left + nw, bottom:top + nh};
    if (!occupied.some(r => intersects(rect, r, gap)) && !reserved.some(r => intersects(rect, r, gap))) {
      return {
        u: xRoomSafe(left, area, nw),
        v: yRoomSafe(top, area, nh),
        seed:Math.floor(Math.random() * 2147483647)
      };
    }
  }
  return makeSpot();
}
export function xRoomSafe(left, area, nw) {
  const room = Math.max(1, area.right - area.left - nw);
  return clamp(0, (left - area.left) / room, 1);
}
export function yRoomSafe(top, area, nh) {
  const room = Math.max(1, area.bottom - area.top - nh);
  return clamp(0, (top - area.top) / room, 1);
}

export function ensureSpots(now = Date.now()) {
  let changed = false;
  FIELD_SLOT_IDS.forEach((id, lane) => {
    let spot = state.spots[id];
    if (!isPlainObject(spot) || !RESOURCES.some(r => r.key === spot.key) || !Number.isFinite(spot.v)) {
      const fallback = makeFieldSlots()[lane];
      spot = state.spots[id] = {...fallback, id, lane};
      changed = true;
    }
    spot.id = id;
    spot.lane = lane;
    spot.v = clamp(0, spot.v, 1);
    spot.seed = Number.isFinite(spot.seed) ? spot.seed : Math.floor(Math.random() * 2147483647);
    if (state.jobs[id]) {
      if (spot.empty) { spot.empty = false; spot.respawnAt = 0; changed = true; }
      return;
    }
    if (spot.empty && Number.isFinite(spot.respawnAt) && now >= spot.respawnAt) {
      spot.empty = false;
      spot.respawnAt = 0;
      spot.v = .12 + Math.random() * .72;
      spot.seed = Math.floor(Math.random() * 2147483647);
      changed = true;
    }
  });
  if (changed) save();
  return changed;
}

export function emptyFieldSlots() {
  return FIELD_SLOT_IDS.map(id => state.spots[id]).filter(s => s && s.empty && !state.jobs[s.id]);
}

export function updateEmptyFieldTimers() {
  document.querySelectorAll('[data-empty-field]').forEach(el => {
    const slot = state.spots[el.dataset.emptyField];
    if (!slot) return;
    el.textContent = (ui.vp.w < 540 ? '' : '刷新 ') + Math.max(0, Math.ceil((slot.respawnAt - Date.now()) / 1000)) + 's';
  });
}

export function seededRng(seed) {
  let value = seed >>> 0;
  return () => {
    value += 0x6D2B79F5;
    let t = value;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export function resolveNodePositions(metrics = nodeMetrics()) {
  const {area, nw, nh, gap} = metrics;
  const rows = Math.max(1, Math.floor((area.bottom - area.top + gap) / (nh + gap)));
  const placed = [];
  const output = {};
  FIELD_SLOT_IDS.forEach(id => {
    const spot = state.spots[id] || makeFieldSlots()[Number(id.slice(1))];
    const desired = spotRect(spot, metrics);
    const maxTop = Math.max(area.top, area.bottom - nh);
    let top = clamp(area.top, desired.top, maxTop);
    let chosen = {left:desired.left, top, right:desired.left + nw, bottom:top + nh};
    if (placed.some(rect => intersects(chosen, rect, gap))) {
      const startRow = Math.round((top - area.top) / (nh + gap));
      let found = false;
      for (let step = 1; step <= rows && !found; step++) {
        for (const dir of [1, -1]) {
          if (found) break;
          const row = (startRow + dir * step + rows * 2) % rows;
          const testTop = area.top + row * (nh + gap);
          if (testTop + nh > area.bottom + 1) continue;
          const rect = {left:desired.left, top:testTop, right:desired.left + nw, bottom:testTop + nh};
          if (!placed.some(r => intersects(rect, r, gap))) {
            chosen = rect;
            found = true;
          }
        }
      }
    }
    placed.push(chosen);
    output[id] = {
      left:Math.round(chosen.left),
      top:Math.round(chosen.top),
      width:nw,
      height:nh,
      right:Math.round(chosen.right),
      bottom:Math.round(chosen.bottom)
    };
  });
  return output;
}

export function resourceIcon(key, size = 34, levelOverride = null) {
  const level = Number.isFinite(levelOverride) ? Math.max(1, Math.min(20, Math.round(levelOverride))) : resourceLevel(key);
  const iconLevel = size <= 56 ? Math.min(3, level) : level;
  const url = resourceSprite(key, iconLevel);
  return '<img data-resource-icon="' + key + '" data-resource-level="' + level + '" src="' + url + '" alt="' +
    (RESOURCES.find(r => r.key === key)?.name || key) +
    '" draggable="false" style="width:' + Math.round(size) + 'px;height:' + Math.round(size) +
    'px;max-width:none;object-fit:contain;filter:drop-shadow(0 2px 1px #3f321f55)">';
}

export function sprite(name, sx, sy, sw, sh, dw, dh, extra = '', imgExtra = '') {
  const a = ASSETS[name], scaleX = dw / sw, scaleY = dh / sh;
  return '<span style="position:relative;display:inline-block;flex:none;width:' + dw + 'px;height:' + dh +
    'px;overflow:hidden;vertical-align:middle;' + extra + '"><img src="' + a.url +
    '" alt="" style="position:absolute;left:' + (-sx * scaleX) + 'px;top:' + (-sy * scaleY) +
    'px;width:' + (a.w * scaleX) + 'px;height:' + (a.h * scaleY) +
    'px;max-width:none;user-select:none;pointer-events:none;' + imgExtra + '"></span>';
}

export function workerCrop(width) {
  return '<img class="carry-worker" src="' + ASSETS.workerCutout.url + '" alt="" draggable="false" style="width:' +
    Math.round(width) + 'px;height:auto">';
}

export function carryTeamMarkup(key, job, left, top, groupW, travel, timerText = '', timerAttr = 'data-job-timer', timerValue = key) {
  const count = Math.max(1, job.workers || 1), level = job.level || resourceLevel(key);
  const h = Math.round(groupW * 1.15);
  const visible = Math.min(6, count);
  const workerW = Math.round(groupW * .17);
  const layouts = {
    1:[[60, 10]],
    2:[[50, 6], [68, 19]],
    3:[[44, 4], [61, 17], [78, 6]],
    4:[[44, 2], [59, 15], [74, 4], [64, 27]],
    5:[[43, 2], [58, 13], [73, 2], [50, 26], [65, 26]],
    6:[[43, 1], [58, 11], [73, 1], [50, 25], [65, 25], [80, 25]]
  };
  const pos = layouts[visible] || layouts[6];
  const workers = pos.map(p => '<img class="carry-worker" src="' + ASSETS.workerCutout.url +
    '" alt="" draggable="false" style="left:' + Math.round(groupW * p[0] / 100) + 'px;top:' +
    Math.round(h * p[1] / 100) + 'px;width:' + workerW + 'px;height:auto">').join('');
  return '<span class="carry-unit carry-team" data-worker-unit data-carry-team data-resource="' + key +
    '" data-team-count="' + count + '" data-resource-level="' + level + '" data-travel="' +
    Math.max(40, Math.round(travel)) + '" data-start="' + job.start + '" data-end="' + job.end +
    '" data-duration="' + Math.max(1, job.end - job.start) + '" style="left:' + Math.round(left) +
    'px;top:' + Math.round(top) + 'px;width:' + Math.round(groupW) + 'px;height:' + h + 'px">' +
    (timerText ? '<span class="carry-timer" ' + timerAttr + '="' + timerValue + '">' + timerText + '</span>' : '') +
    '<img class="carry-resource" data-carried-resource="' + key + '" data-resource-icon="' + key +
    '" src="' + resourceSprite(key, level) + '" alt="" draggable="false" style="width:' +
    Math.round(groupW * .46) + 'px;height:auto">' +
    '<span class="carry-rope" style="width:' + Math.round(groupW * .32) + 'px"></span>' +
    workers +
    (count > 1 ? '<span class="carry-team-badge">' + count + '人</span>' : '') +
    '</span>';
}

export function fieldTeam(slotId, job, nw, nodeTop, timerText) {
  const slot = state.spots[slotId];
  const key = slot ? slot.key : job.resource;
  const groupW = Math.round(nw * 1.06);
  const top = Math.round(nw * .03);
  const left = Math.round((nw - groupW) / 2);
  const travel = Math.max(80, ui.vp.h - nodeTop - top - groupW * 1.15 - 12);
  return carryTeamMarkup(key, job, left, top, groupW, travel, timerText, 'data-job-timer', slotId);
}

export function syncWorkerAnimations() {
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('[data-worker-unit]').forEach(el => {
    el.getAnimations().forEach(animation => animation.cancel());
    const travel = Number(el.dataset.travel) || 160;
    const start = Number(el.dataset.start) || Date.now();
    const end = Number(el.dataset.end) || (start + 1000);
    const duration = Math.max(1, Number(el.dataset.duration) || (end - start));
    const progress = clamp(0, (Date.now() - start) / duration, 1);
    const y = Math.round(travel * progress);
    el.style.opacity = '1';
    el.style.transform = 'translate3d(0,' + y + 'px,0)';
    if (reduced) {
      el.style.transform = 'translate3d(0,' + Math.round(travel * .48) + 'px,0)';
      return;
    }
    const remainMs = Math.max(0, end - Date.now());
    if (remainMs < 20) {
      el.style.opacity = '.9';
      return;
    }
    el.animate([
      {transform:'translate3d(0,' + y + 'px,0)', opacity:1},
      {transform:'translate3d(0,' + travel + 'px,0)', opacity:.9}
    ], {
      duration:remainMs,
      easing:'linear',
      fill:'both'
    });
  });
}

