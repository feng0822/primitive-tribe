// gameplay.ts — auto-split from monolithic index.html (behavior preserved)
import { CAVE_ROOMS, HUNT_STEPS, TOTEM_BLESSINGS, TOTEM_CD_MS, TOTEM_MS } from './config.ts';
import { state } from './state.ts';
import { gain, idle, pay, time } from './core.ts';
import { collectibleById, save } from './save.ts';
import { grantCollectibles } from './field.ts';
import { render, toast } from './render.ts';
import { renderModal } from './modal.ts';

export function dayKey() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
export function buyTotem(kind) {
  const b = TOTEM_BLESSINGS.find(x => x.kind === kind);
  if (!b) return;
  const now = Date.now();
  if (now < Number(state.totem.cooldownUntil || 0)) {
    toast('图腾正在冷却，还要等 ' + time((state.totem.cooldownUntil - now) / 1000));
    return;
  }
  if (!pay(b.cost)) { toast('图腾需要 ' + b.name + ' 的供奉，资源不够'); return; }
  state.totem.active = b.kind;
  state.totem.until = now + TOTEM_MS;
  state.totem.cooldownUntil = now + TOTEM_CD_MS;
  if (b.kind === 'guard') state.totem.guardCharge = 2;
  if (b.kind === 'seek') state.totem.seekCharges = 3;
  save(); render(); renderModal();
  toast('图腾祈愿「' + b.name + '」生效：' + b.desc);
}
export function startHunt() {
  const h = state.hunter;
  if (h.run) return;
  if (!h.track) { toast('草地上暂时没有新鲜脚印'); return; }
  if (idle() < 3) { toast('追踪至少需要 3 个空闲族人'); return; }
  if (!pay({meat:10})) { toast('追踪需要 10 肉做干粮'); return; }
  h.track = null;
  h.lastResult = '';
  h.run = {step:0, score:0, start:Date.now()};
  save(); render(); renderModal();
  toast('3 个族人出发追踪，沿着脚印做 3 次判断');
}
export function huntStep(index) {
  const run = state.hunter.run;
  if (!run) return;
  const step = HUNT_STEPS[run.step];
  const opt = step?.options[index];
  if (!opt) return;
  run.score = (Number(run.score) || 0) + (Number(opt.score) || 0);
  run.step = (Number(run.step) || 0) + 1;
  if (run.step >= HUNT_STEPS.length) { finishHunt(); return; }
  save(); render(); renderModal();
}
export function finishHunt() {
  const run = state.hunter.run;
  if (!run) return;
  const win = (Number(run.score) || 0) >= 2;
  let text;
  if (win) {
    const meat = 30 + Math.floor(Math.random() * 31);
    gain({meat});
    const item = Math.random() < .35 ? collectibleById('tusk-huge') : collectibleById('tusk-common');
    const drop = grantCollectibles([item]);
    text = '追踪成功：带回 ' + meat + ' 肉' + (drop ? '，还捡到' + drop : '') + '。3 个族人已回部落。';
  } else {
    text = '追踪失败：野猪从侧翼跑了。没有损失资源，3 个族人回部落休息，30 分钟后脚印再出现。';
  }
  state.hunter.run = null;
  state.hunter.track = null;
  state.hunter.lastAt = Date.now();
  state.hunter.lastResult = text;
  state.hunter.nextAt = Date.now() + (win ? 20 * 60000 : 30 * 60000) + Math.random() * 10 * 60000;
  save(); render(); renderModal();
  toast(text);
}
export function startCave() {
  const c = state.cave;
  if (!c.unlocked) { toast('先在神龙探索 3 次，拿到洞穴地图'); return; }
  if (c.run) return;
  if (c.lastDay === dayKey()) { toast('今天已经进过洞穴了，明天再来'); return; }
  if (idle() < 5) { toast('洞穴探险需要 5 个空闲族人'); return; }
  if (!pay({meat:30})) { toast('进洞需要 30 肉做火把和干粮'); return; }
  c.run = {step:0, score:0, start:Date.now()};
  c.lastDay = dayKey();
  c.lastResult = '';
  save(); render(); renderModal();
  toast('5 个族人举着火把进洞，沿着 3 间石室做判断');
}
export function caveStep(index) {
  const run = state.cave.run;
  if (!run) return;
  const room = CAVE_ROOMS[run.step];
  const opt = room?.options[index];
  if (!opt) return;
  run.score = (Number(run.score) || 0) + (Number(opt.score) || 0);
  run.step = (Number(run.step) || 0) + 1;
  if (run.step >= CAVE_ROOMS.length) { finishCave(); return; }
  save(); render(); renderModal();
}
export function finishCave() {
  const run = state.cave.run;
  if (!run) return;
  const win = (Number(run.score) || 0) >= 2;
  let text;
  if (win) {
    const rewards = {
      wood:15 + Math.floor(Math.random() * 16),
      stone:15 + Math.floor(Math.random() * 16),
      meat:15 + Math.floor(Math.random() * 16),
      egg:15 + Math.floor(Math.random() * 16)
    };
    gain(rewards);
    state.stats.explores++;
    const item = Math.random() < .45 ? collectibleById('amber-small') : collectibleById('tusk-common');
    const drop = grantCollectibles([item]);
    text = '洞穴探险成功：木 +' + rewards.wood + '、石 +' + rewards.stone + '、肉 +' + rewards.meat +
      '、蛋 +' + rewards.egg + (drop ? '，还带回' + drop : '') + '。';
  } else {
    text = '这次在岔路里迷了路，空手而归；没有损失资源，今天的机会已经用掉。';
  }
  state.cave.run = null;
  state.cave.lastResult = text;
  save(); render(); renderModal();
  toast(text);
}
export function chiefSkill(kind) {
  const now = Date.now();
  if (kind === 'horn') {
    if (now < Number(state.skills.hornCdUntil || 0)) { toast('战号还在冷却，还要等 ' + time((state.skills.hornCdUntil - now) / 1000)); return; }
    state.skills.hornUntil = now + 180000;
    state.skills.hornCdUntil = now + 480000;
    save(); render(); renderModal();
    toast('酋长吹响战号：3 分钟内抢夺邻居战力 +2');
    return;
  }
  const inc = state.incoming;
  if (!inc) { toast('现在没有来袭'); return; }
  if (inc.tug) { toast('族人已经在夺回，技能生效太晚'); return; }
  if (kind === 'stone') {
    if (now < Number(state.skills.stoneUntil || 0)) { toast('投石还在冷却'); return; }
    inc.deadline = Math.max(Number(inc.deadline) + 2000, now + 2000);
    state.skills.stoneUntil = now + 300000;
    save(); render(); renderModal();
    toast('酋长投出一块石头，倒计时往后推了 2 秒');
    return;
  }
  if (kind === 'roar') {
    if (now < Number(state.skills.roarUntil || 0) || Number(inc.skillDefense) > 0) { toast('这次来袭已经战吼过了'); return; }
    inc.skillDefense = (Number(inc.skillDefense) || 0) + 2;
    state.skills.roarUntil = now + 480000;
    save(); render(); renderModal();
    toast('酋长战吼：本次夺回额外 +2 个临时防守位');
  }
}
