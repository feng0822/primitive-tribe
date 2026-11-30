// core.ts — auto-split from monolithic index.html (behavior preserved)
import { FOOD_PER_PERSON, HOUSE_CAPS, HOUSE_MAX, RESOURCES, RESOURCE_SPRITES, WAREHOUSE_CAP_STEP } from './config.ts';
import { state } from './state.ts';
import { speedFactorFor } from './people.ts';

export const ui = {
  modal:null,
  workers:2,
  raidWorkers:3,
  raidWorldId:null,
  raidPick:'wood',
  visitWorldId:null,
  defendWorkers:0,
  tab:'daily',
  view:'village',
  exploreMulti:1,
  vp:{w:640, h:1000, u:1, railW:82},
  nodePositions:{}
};
export const rt = { raidBusy:false, raidToken:0, raidPending:null, toastTimer:null, resizeTimer:null, worldTugTimer:0 };
export const $ = id => document.getElementById(id);
export const clamp = (min, value, max) => Math.min(max, Math.max(min, value));
export const foodPerPerson = () => Math.max(7, FOOD_PER_PERSON - (state.love - 1) * 2);
export const requiredCrew = level => Math.min(10, Math.max(1, Math.ceil(level * .7)));
export const fieldGridWidth = () => Math.max(180, ui.vp.w - ui.vp.railW - 6);
export const resourceByKey = key => RESOURCES.find(r => r.key === key) || RESOURCES[0];

export const fmt = n => {
  n = Math.max(0, Math.floor(Number(n) || 0));
  if (n >= 1e8) return (n / 1e8).toFixed(n >= 1e9 ? 0 : 1).replace(/\.0$/, '') + '亿';
  if (n >= 1e4) return (n / 1e4).toFixed(n >= 1e5 ? 0 : 1).replace(/\.0$/, '') + '万';
  return String(n);
};
export const time = s => {
  s = Math.max(0, Math.ceil(s));
  const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60;
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(ss).padStart(2, '0');
};
export const cap = () => 1200 + (state.warehouse - 1) * WAREHOUSE_CAP_STEP;
export const popCap = () => HOUSE_CAPS[clamp(1, Math.floor(state.house), HOUSE_MAX) - 1];
export const totalLabor = () => state.population + state.elites * 5;
export const idle = () => Math.max(0, totalLabor() - Object.values(state.jobs).reduce((n, j) => n + (j.workers || 0), 0) - (state.incoming?.defenders || 0) - (state.hunter?.run ? 3 : 0) - (state.cave?.run ? 5 : 0));
export const canPay = cost => Object.entries(cost).every(([k, v]) => state.resources[k] >= v);
export const pay = cost => {
  if (!canPay(cost)) return false;
  Object.entries(cost).forEach(([k, v]) => state.resources[k] -= v);
  return true;
};
export const gain = bundle => Object.entries(bundle).forEach(([k, v]) => state.resources[k] = Math.min(cap(), state.resources[k] + v));
export const remaining = end => Math.max(0, Math.ceil((end - Date.now()) / 1000));
export const resourceLevel = key => {
  const g = Math.max(0, Math.floor(state.resourceGathers?.[key] || 0));
  const early = Math.min(4, Math.floor(g / 2));
  const rest = g > 8 ? Math.floor((g - 8) / 3) : 0;
  return Math.min(20, Math.max(1, 1 + early + rest));
};
export const visualTier = level => level <= 5 ? level : level <= 10 ? 6 : level <= 15 ? 7 : 8;
export const levelClass = level => level >= 16 ? 'tier-4' : level >= 11 ? 'tier-3' : level >= 6 ? 'tier-2' : '';
export const levelScale = (level, key) => {
  if (level >= 16) return key === 'wood' ? 1.20 : key === 'stone' ? 1.14 : key === 'meat' ? 1.08 : 1.06;
  if (level >= 11) return key === 'wood' ? 1.14 : key === 'stone' ? 1.08 : key === 'meat' ? 1.04 : 1.04;
  if (level >= 6) return key === 'wood' ? 1.10 : key === 'stone' ? 1.04 : key === 'meat' ? 1.02 : 1.02;
  return 1;
};
export const resourceSprite = (key, level = resourceLevel(key)) => {
  const list = RESOURCE_SPRITES[key] || RESOURCE_SPRITES.wood;
  return list[Math.min(list.length - 1, Math.max(0, visualTier(level) - 1))];
};
export const earlyGatherWeight = level => level <= 5 ? 1 : level >= 12 ? 0 : (12 - level) / 7;
export const batchReward = (key, level = resourceLevel(key), workers = requiredCrew(level)) => {
  const r = RESOURCES.find(x => x.key === key);
  const extra = Math.min(9, Math.max(0, Math.round(Number(workers) || 0) - requiredCrew(level)));
  const boost = 1 + extra * .6 * earlyGatherWeight(level);
  return Math.round(r.unit * (1 + (level - 1) * .35) * boost);
};
export const distanceInfo = key => {
  const pos = ui.nodePositions?.[key];
  if (!pos) return { ratio:.5, factor:1, band:'中段', pct:50 };
  const fieldH = Math.max(1, ui.vp.h);
  const center = clamp(0, Number(pos.top) + Number(pos.height || 0) * .38, fieldH);
  const ratio = clamp(0, center / fieldH, 1);
  const factor = 1.36 - .76 * ratio;
  const band = ratio <= .34 ? '高处 · 拖得久' : ratio >= .67 ? '低处 · 拖得快' : '中段 · 正常';
  return { ratio, factor, band, pct:Math.round(ratio * 100) };
};
export const gatherSeconds = (key, workers, factor, leader, own = true) => {
  const r = RESOURCES.find(x => x.key === key);
  const dist = Number.isFinite(factor) ? factor : distanceInfo(key).factor;
  const team = 1 + Math.max(0, workers - 1) * .38;
  return Math.max(3, Math.round(r.seconds * dist / (team * speedFactorFor(key, leader, own)) * 10) / 10);
};
export const shortSeconds = s => String(Math.max(0, Math.round(s * 10) / 10)).replace(/\.0$/, '') + '秒';
