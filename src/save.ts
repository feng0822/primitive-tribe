// save.ts — auto-split from monolithic index.html (behavior preserved)
import { COLLECTIBLES, HOUSE_MATERIALS, SAVE_KEY, onlineState } from './config.ts';
import { isPlainObject, savePausedForImport, setSavePausedForImport, state } from './state.ts';
import { batchReward } from './core.ts';
import { scheduleCloudSync } from './online.ts';
import { toast } from './render.ts';

export const jobReward = job => {
  if (Number.isFinite(job.reward) && job.reward > 0) return job.reward;
  return batchReward(job.resource, job.level, job.workers);
};
export const houseCost = type => {
  const l = state[type];
  if (type === 'love') return {wood:70 * l, stone:60 * l};
  return type === 'house' ? {wood:130 * l, stone:120 * l} : {wood:90 * l, stone:100 * l};
};
export const collectibleById = id => COLLECTIBLES.find(c => c.id === id) || null;
export const houseMaterials = targetLevel => ({...(HOUSE_MATERIALS[targetLevel] || {})});
export const hasMaterials = mats => Object.entries(mats).every(([id, n]) => (state.collectibles[id] || 0) >= n);
export const payMaterials = mats => {
  if (!hasMaterials(mats)) return false;
  Object.entries(mats).forEach(([id, n]) => { state.collectibles[id] = Math.max(0, (state.collectibles[id] || 0) - n); });
  return true;
};
export const materialLabel = mats => Object.entries(mats).map(([id, n]) => {
  const c = collectibleById(id);
  return (c ? c.name : id) + '×' + n;
}).join('、');
export const taskProgress = t => Math.min(t.target, Math.floor(t.value(state) || 0));
export function save() {
  if (savePausedForImport) return;
  state.lastSeen = Date.now();
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {}
  if (onlineState.ready && onlineState.profileReady) scheduleCloudSync();
}
export function exportSave() {
  try {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type:'application/json' });
    const url = URL.createObjectURL(blob);
    const stamp = new Date().toISOString().replace(/[:]/g, '-').replace('T', '-').slice(0, 19);
    const a = document.createElement('a');
    a.href = url;
    a.download = '原始人来了-存档-' + stamp + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('存档已导出，去公网版本设置里导入');
  } catch (error) {
    toast('导出失败：' + (error.message || error));
  }
}
export function importSaveFile(file) {
  if (!file) return;
  if (file.size > 8 * 1024 * 1024) { toast('存档文件超过 8MB，格式可能不对'); return; }
  if (!window.confirm('导入会覆盖当前浏览器里的进度，继续吗？')) return;
  const reader = new FileReader();
  reader.onerror = () => toast('存档文件读取失败');
  reader.onload = () => {
    try {
      const data = JSON.parse(String(reader.result || ''));
      if (!isPlainObject(data) || !isPlainObject(data.resources)) throw new Error('这不是《原始人来了》的存档文件');
      const currentCode = state.friendCode && state.friendCode.length >= 6 ? state.friendCode : '';
      if (currentCode) {
        data.friendCode = currentCode;
        data.friends = state.friends.slice();
      } else {
        data.friendCode = '';
        data.friends = [];
      }
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
      setSavePausedForImport(true);
      toast('存档已导入，正在重启…');
      setTimeout(() => location.reload(), 450);
    } catch (error) {
      toast('导入失败：' + (error.message || '存档格式不对'));
    }
  };
  reader.readAsText(file);
}

