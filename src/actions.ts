// actions.ts — auto-split from monolithic index.html (behavior preserved)
import { CHECKIN_REWARDS, EXPLORES, HOUSE_MAX, LOVE_MAX, RESOURCES, SAVE_KEY, TASKS, WAREHOUSE_MAX, onlineState } from './config.ts';
import { DEFAULT, setState, state } from './state.ts';
import { addPerson, bestLeader, ensurePeople, grantMuralFragment, guardTraitBonus, raidPowerText } from './people.ts';
import { $, batchReward, canPay, cap, clamp, distanceInfo, fmt, foodPerPerson, gain, gatherSeconds, idle, pay, popCap, requiredCrew, resourceByKey, resourceLevel, rt, shortSeconds, ui } from './core.ts';
import { ensureWorldLive, simulateWorldJobs, startWorldTug, worldActiveJob, worldById, worldCooldownLeft, worldGuard, worldRaidChance, worldRaidLoot, worldTugPlan } from './world.ts';
import { defaultReclaimWorkers, refreshWorlds, retuneWorldTug, startInvasionFight } from './invasion.ts';
import { collectibleById, exportSave, hasMaterials, houseCost, houseMaterials, importSaveFile, jobReward, materialLabel, payMaterials, save, taskProgress } from './save.ts';
import { activeInvasion, approveFriendRequest, closeVisitWorld, copyFriendCode, friendlyCloudError, initOnline, markFriendNotify, openVisitWorld, pullRaids, refreshFriendsData, rejectFriendRequest, removeFriendByCode, renderVisitOverlay, sendFriendRequest, syncOnlineFriends, syncProfile, updateOnlineUi } from './online.ts';
import { ensureSpots, grantCollectibles, syncWorkerAnimations } from './field.ts';
import { render, renderTutorial, settle, toast } from './render.ts';
import { buyTotem, caveStep, chiefSkill, dayKey, huntStep, startCave, startHunt } from './gameplay.ts';
import { renderModal } from './modal.ts';

export function open(type, extra = {}) {
  ui.modal = {type, ...extra};
  renderModal();
  syncWorkerAnimations();
}
export function close() {
  ui.modal = null;
  $('modal-root').innerHTML = '';
}
export function startGather(slotId) {
  const slot = state.spots[slotId];
  if (!slot || slot.empty) { toast('这个资源点正在刷新，稍等 30 秒'); return; }
  if (state.jobs[slotId]) return;
  const key = slot.key, r = resourceByKey(key);
  const level = resourceLevel(key), req = requiredCrew(level), free = idle();
  if (free < req) { toast('Lv.' + level + ' 需要至少 ' + req + ' 人，当前只空闲 ' + free + ' 人'); return; }
  const workers = clamp(req, ui.workers, free);
  if (workers < req) { toast('人手不足，拖不动'); return; }
  const dist = distanceInfo(slotId);
  const leader = bestLeader(key);
  const seconds = gatherSeconds(key, workers, dist.factor, leader), start = Date.now();
  state.jobs[slotId] = {
    slot:slotId,
    resource:key,
    workers,
    level,
    start,
    duration:seconds * 1000,
    end:start + seconds * 1000,
    reward:batchReward(key, level, workers),
    distanceFactor:dist.factor,
    distancePct:dist.pct,
    leaderId:leader?.id || '',
    leaderName:leader?.name || '',
    leaderTrait:leader?.trait || ''
  };
  save();
  ui.view = 'field';
  close();
  render();
  toast(workers + ' 位族人一起拖动一车' + r.name + '，预计 ' + shortSeconds(seconds));
}
export function explore(multi) {
  if (state.dragon) return;
  const e = EXPLORES.find(x => x.cost === Number(multi)) || EXPLORES[0];
  const cost = {meat:30 * e.cost, egg:30 * e.cost};
  if (!pay(cost)) { toast('肉和鸟蛋不足，先采集一些食物'); return; }
  const now = Date.now();
  state.dragon = {multi:e.cost, reward:e.reward, start:now, end:now + e.seconds * 1000, nextGiftAt:now + 15 * 60000 + Math.random() * 10 * 60000};
  const h = state.hunter;
  if (!h.track && !h.run) h.nextAt = Math.min(Number(h.nextAt) || Infinity, now + 3 * 60000 + Math.random() * 3 * 60000);
  save(); render(); toast('神龙出发探索啦：外出期间脚印更频繁，还会定期寄回纪念品');
}
export function upgrade(type) {
  const max = type === 'love' ? LOVE_MAX : type === 'house' ? HOUSE_MAX : WAREHOUSE_MAX;
  if (state[type] >= max) return;
  const cost = houseCost(type);
  const mats = type === 'house' ? houseMaterials(state[type] + 1) : {};
  if (!canPay(cost)) { toast('资源不足'); return; }
  if (!hasMaterials(mats)) { toast('收藏品不够：' + materialLabel(mats)); return; }
  if (!pay(cost) || !payMaterials(mats)) { toast('升级材料不足'); return; }
  state[type]++;
  save(); render();
  if (ui.modal?.type === type) renderModal();
  toast(type === 'house' ? '大屋升到 Lv.' + state.house + '，人口上限 ' + popCap() :
    type === 'love' ? '爱的小屋升级！造人食物消耗降到 ' + foodPerPerson() : '仓库升级！容量 ' + cap());
}
export function resetDailyIfNeeded() {
  const day = new Date().toDateString();
  if (state.dailyDay === day) return false;
  state.dailyDay = day;
  state.claimed = state.claimed.filter(id => !TASKS.find(t => t.id === id && t.type === 'daily'));
  return true;
}
export function dailyCheckin(now = Date.now()) {
  const today = dayKey();
  if (state.checkin.lastDay === today) return null;
  const yd = new Date(now - 86400000);
  const yKey = yd.getFullYear() + '-' + String(yd.getMonth() + 1).padStart(2, '0') + '-' + String(yd.getDate()).padStart(2, '0');
  state.checkin.streak = state.checkin.lastDay === yKey ? state.checkin.streak + 1 : 1;
  state.checkin.lastDay = today;
  const idx = (state.checkin.streak - 1) % 7;
  const reward = CHECKIN_REWARDS[idx];
  gain(reward.res);
  const dropText = reward.item ? grantCollectibles([collectibleById(reward.item)]) : '';
  save();
  return {day:state.checkin.streak, idx, reward, dropText};
}
export function claim(id) {
  const t = TASKS.find(x => x.id === id);
  if (!t || state.claimed.includes(id) || taskProgress(t) < t.target) return;
  gain(t.reward);
  state.claimed.push(id);
  save(); render(); toast('任务奖励已放入仓库');
}
export function doWorldRaid(worldId, key, workers, forcedWin) {
  const world = worldById(worldId);
  if (!world || !world.resources[key]) return {ok:false, reason:'empty'};
  const was = state.resources[key];
  const chance = worldRaidChance(world, workers);
  const win = typeof forcedWin === 'boolean' ? forcedWin : Math.random() < chance;
  const name = RESOURCES.find(r => r.key === key).name;
  let text = '', loot = 0;
  state.stats[win ? 'wins' : 'losses']++;
  world.cooldownUntil = Date.now() + (win ? 90000 : 60000);
  if (win) {
    const wanted = worldRaidLoot(world, key, workers);
    const room = Math.max(0, cap() - was);
    loot = Math.min(wanted, room);
    world.resources[key] = Math.max(0, world.resources[key] - loot);
    if (loot > 0) gain({[key]:loot});
    const got = state.resources[key] - was;
    world.raids++;
    world.stolen += loot;
    text = loot > 0
      ? '从' + world.name + '抢到 <b>' + got + '</b> ' + name + '，已经运回仓库。' +
        (got < wanted ? '<br><span style="color:#9b5735;font-size:.88em">仓库只剩 ' + room + ' 空间，另外 ' + (wanted - got) + ' 份留在了对方仓库</span>' : '')
      : '打赢了，但仓库已经装满，这次没有带回物资。';
    const muralText = Math.random() < .15 ? grantMuralFragment() : '';
    if (muralText) text += '<br>墙根下发现古画：' + muralText;
  } else {
    text = '对方守住了仓库，这次空手而归。<br><span style="color:#8b785a;font-size:.88em">没有损失资源，' +
      world.name + '会休整 60 秒；换更多人再试更稳。</span>';
  }
  save();
  ui.modal = {type:'reward', result:win ? 'win' : 'loss', text, worldName:world.name, lootKey:key, lootAmount:loot};
  return {ok:true, win, loot, chance, world, key, workers};
}
export function raidResult(token) {
  if (token !== rt.raidToken || !rt.raidPending) return;
  const pending = rt.raidPending;
  rt.raidPending = null;
  rt.raidBusy = false;
  doWorldRaid(pending.worldId, pending.key, pending.workers, pending.forcedWin);
  render();
}
export function updateRaidReadout() {
  const world = worldById(ui.raidWorldId);
  const out = $('raid-workers'), range = $('raid-range');
  if (out) out.textContent = ui.raidWorkers;
  if (range && range.value !== String(ui.raidWorkers)) range.value = ui.raidWorkers;
  if (!world || ui.modal?.type !== 'world' || !$('raid-status')) return;
  if (world.tug) {
    const d = $('raid-detail');
    if (d) d.innerHTML = '拖动中人数显示为 ' + ui.raidWorkers + ' 人，松手后重新计算拔河';
    return;
  }
  const plan = worldTugPlan(world, ui.raidPick, ui.raidWorkers);
  const activeJob = plan.active;
  const direction = plan.stalemate ? '战力持平 · 僵持到 5 分钟' : plan.win ? '我方战力更高 · 整批上拉' : '对方战力更高 · 整批下拖';
  const estimate = plan.stalemate ? '僵持 5 分钟' : '预计 ' + shortSeconds(plan.duration);
  const availablePreview = (world.resources[ui.raidPick] || 0) + (activeJob ? jobReward(activeJob) : 0);
  const pulledPreview = Math.min(availablePreview, Math.max(8, Math.round(ui.raidWorkers * 11 + world.level * 4)));
  const powerLine = !world.isFriend && plan.bonus && plan.bonus.total
    ? '<br><span style="color:#4c7d1e;font-size:.9em">我方战力 ' + plan.power + ' = 人数 ' + ui.raidWorkers + ' + ' + raidPowerText(plan.bonus) + '</span>' : '';
  const status = $('raid-status');
  if (status) status.innerHTML = (activeJob ? '对方正在搬运 · ' + activeJob.workers + ' 人 · 已下拖 ' + Math.round(plan.p0 * 100) + '%' :
    '对方空闲 · 守备 ' + worldGuard(world) + ' 人') + '<br><b>' + direction + '</b> · ' + estimate + powerLine;
  const detail = $('raid-detail');
  if (detail) detail.innerHTML = '成功约抢 <b style="color:#bd6a1f">' + fmt(pulledPreview) + '</b> ' +
    resourceByKey(ui.raidPick).name + ' · 失败不掉自己的资源<br><span style="color:#8b785a;font-size:.88em">' + (world.isFriend ?
    '好友抢夺由云端按双方人数判定，特长/图腾/号角不生效' :
    plan.bonus && plan.bonus.total ? '我方战力 ' + plan.power + ' = 人数 ' + ui.raidWorkers + ' + ' + raidPowerText(plan.bonus) :
    '战力 = 人数 + 同资源特长(每2人+1,最多+2) + 战意图腾+2 + 号角+2') + '</span>';
  const btn = document.querySelector('[data-action="start-world-raid"]');
  if (btn && !btn.disabled) btn.textContent = '抢夺 ' + fmt(pulledPreview) + ' ' + resourceByKey(ui.raidPick).name;
}
export function setWorkers(v) {
  const max = Math.max(1, idle());
  let min = 1;
  let key = null;
  if (ui.modal?.type === 'gather') {
    const slot = state.spots[ui.modal.slot];
    if (slot) {
      key = slot.key;
      min = Math.min(requiredCrew(resourceLevel(key)), max);
    }
  }
  ui.workers = clamp(min, v, max);
  const range = $('worker-range'), out = $('worker-value');
  if (range) range.value = ui.workers;
  if (out) out.value = ui.workers;
  if (ui.modal?.type === 'gather' && key) {
    const level = resourceLevel(key);
    const leader = bestLeader(key);
    const eta = $('worker-eta'), reward = $('worker-reward');
    if (eta) eta.textContent = shortSeconds(gatherSeconds(key, ui.workers, undefined, leader));
    if (reward) reward.textContent = batchReward(key, level, ui.workers);
  }
}

$('game').addEventListener('input', e => {
  if (e.target.id === 'worker-range') setWorkers(Number(e.target.value));
  if (e.target.id === 'raid-range') {
    ui.raidWorkers = clamp(1, Math.round(Number(e.target.value) || 1), Math.max(1, idle()));
    updateRaidReadout();
  }
  if (e.target.id === 'defend-range') {
    ui.defendWorkers = clamp(0, Math.round(Number(e.target.value) || 0), Math.max(0, idle()));
    const out = $('defend-workers');
    if (out) out.textContent = ui.defendWorkers;
    const hint = $('defend-hint');
    const btn = document.querySelector('[data-action="resolve-defense"]');
    if (hint && state.incoming) {
      const enemies = state.incoming.enemies;
      const support = Math.max(0, Number(state.incoming.guardBless) || 0) + Math.max(0, Number(state.incoming.skillDefense) || 0) + guardTraitBonus();
      const effective = ui.defendWorkers + support;
      const loss = Math.max(0, Math.round(state.incoming.amount * (enemies - effective) / enemies));
      hint.textContent = effective >= enemies ? '人数不少于对方，成功后资源直接入库' :
        '比对方少 ' + (enemies - effective) + ' 人，估计会被抢 ' + loss + ' ' + resourceByKey(state.incoming.key).name;
      hint.style.color = effective >= enemies ? '#4e812a' : '#b1482f';
    }
    if (btn) {
      btn.dataset.n = String(ui.defendWorkers);
      const support = Math.max(0, Number(state.incoming?.guardBless) || 0) + Math.max(0, Number(state.incoming?.skillDefense) || 0) + guardTraitBonus();
      btn.textContent = ui.defendWorkers > 0 ? '派人夺回' : support >= (state.incoming?.enemies || 1) ? '图腾助力夺回' : '先选人数';
      btn.disabled = (Math.max(0, idle()) < 1 && support < (state.incoming?.enemies || 1)) || !!state.incoming?.tug;
    }
  }
});
$('game').addEventListener('change', e => {
  if (e.target.id === 'raid-range') {
    const world = worldById(ui.raidWorldId);
    if (world?.tug) {
      const delta = ui.raidWorkers - world.tug.workers;
      if (delta) retuneWorldTug(world, delta);
    } else {
      renderModal();
    }
  }
  if (e.target.id === 'avatar-file') {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast('请选择图片文件'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 240, canvas = document.createElement('canvas');
        canvas.width = size; canvas.height = size;
        const ctx = canvas.getContext('2d');
        const side = Math.min(img.width, img.height), sx = (img.width - side) / 2, sy = (img.height - side) * .22;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        state.chiefAvatar = canvas.toDataURL('image/jpeg', .84);
        save(); render();
        if (ui.modal?.type === 'profile') renderModal();
        toast('头像已更换');
      };
      img.onerror = () => toast('这张图片读不出来，换一张试试');
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }
  if (e.target.id === 'save-file-input') {
    const file = e.target.files && e.target.files[0];
    if (file) importSaveFile(file);
  }
});

$('game').addEventListener('click', e => {
  const stop = e.target.closest('[data-stop]');
  const actionEl = e.target.closest('[data-action]');
  if (stop && actionEl && !stop.contains(actionEl)) return;
  if (!actionEl) return;
  const action = actionEl.dataset.action;
  if (action === 'tutorial') {
    state.tutorialDone = true; save(); renderTutorial();
    const c = dailyCheckin();
    if (c) { ui.modal = {type:'checkin'}; renderModal(); }
    return;
  }
  if (action === 'close') { close(); return; }
  if (action === 'field' || action === 'village') {
    ui.view = action;
    ui.visitWorldId = null;
    renderVisitOverlay();
    if (action === 'field') state.visitedField = true;
    save(); close(); render(); return;
  }
  if (action === 'gather') {
    const slot = state.spots[actionEl.dataset.slot];
    if (!slot) return;
    if (slot.empty) { toast('这个资源点正在刷新，' + Math.max(1, Math.ceil((slot.respawnAt - Date.now()) / 1000)) + ' 秒后回来'); return; }
    const inc = activeInvasion();
    if (inc?.slotId === slot.id) {
      if (inc.source === 'friend') { toast('好友正在抢你的 ' + resourceByKey(inc.key).name + '，资源正在被向上拉'); return; }
      if (inc.tug) { toast('族人正在夺回' + resourceByKey(inc.key).name + '，等他们拉回来'); return; }
      startInvasionFight(defaultReclaimWorkers(inc));
      return;
    }
    const level = resourceLevel(slot.key), req = requiredCrew(level);
    ui.workers = Math.max(req, Math.min(2, Math.max(1, idle())));
    open('gather', {slot:slot.id});
    return;
  }
  if (action === 'worker-min') {
    const slot = state.spots[ui.modal?.slot];
    setWorkers(slot ? requiredCrew(resourceLevel(slot.key)) : 1);
    return;
  }
  if (action === 'worker-max') { setWorkers(idle()); return; }
  if (action === 'start-gather') { startGather(actionEl.dataset.slot); return; }
  if (action === 'love') { open('love'); return; }
  if (action === 'profile') { open('profile'); return; }
  if (action === 'set-avatar') {
    const url = actionEl.dataset.url;
    if (!url) return;
    state.chiefAvatar = url;
    save(); render(); renderModal();
    toast('头像已更换');
    return;
  }
  if (action === 'save-name') {
    const input = $('profile-name');
    const name = String(input ? input.value : '').trim().replace(/\s+/g, ' ').slice(0, 12) || '酋长';
    state.chiefName = name;
    save(); render(); renderModal();
    toast('酋长名字已改成「' + name + '」');
    return;
  }
  if (action === 'defend') {
    const inc = activeInvasion();
    if (!inc) { toast('这次来袭已经结束'); return; }
    if (inc.source === 'friend') {
      toast(inc.worldName + ' 正在抢你的 ' + resourceByKey(inc.key).name + '，资源正在被向上拉');
      return;
    }
    ui.view = 'field';
    state.visitedField = true;
    if (inc.tug) { toast('族人正在夺回，等他们拉回来'); return; }
    startInvasionFight(defaultReclaimWorkers(inc));
    save(); render();
    return;
  }
  if (action === 'resolve-defense') {
    startInvasionFight(Number(actionEl.dataset.n) || 0);
    return;
  }
  if (action === 'make-elite') {
    if (!(state.eliteUnlocked || state.population >= 1000)) { toast('普通人口先到 1000 人，才能练精锐'); return; }
    if (state.population < 5) { toast('至少留 5 个普通小人才能置换'); return; }
    state.population -= 5;
    state.elites += 1;
    state.eliteUnlocked = true;
    ensurePeople();
    save(); render();
    if (ui.modal?.type === 'house') renderModal();
    toast('5 个小人换成了 1 个精锐，劳力不变、编制更省');
    return;
  }
  if (action === 'make-person') {
    if (state.population >= popCap()) { toast('先升级大屋'); return; }
    if (!pay({meat:foodPerPerson(), egg:foodPerPerson()})) { toast('肉和鸟蛋不足'); return; }
    state.population++; state.stats.births++;
    addPerson();
    if (state.population >= 1000) state.eliteUnlocked = true;
    save(); render();
    if (ui.modal?.type === 'love') renderModal();
    toast('部落迎来了 1 位新族人，特长已记录'); return;
  }
  if (action === 'tasks') { open('tasks'); return; }
  if (action === 'tab') { ui.tab = actionEl.dataset.tab; renderModal(); return; }
  if (action === 'claim') { claim(actionEl.dataset.id); return; }
  if (action === 'warehouse') { open('warehouse'); return; }
  if (action === 'house') { open('house'); return; }
  if (action === 'upgrade-house') { upgrade('house'); return; }
  if (action === 'upgrade-love') { upgrade('love'); return; }
  if (action === 'upgrade-warehouse') { upgrade('warehouse'); return; }
  if (action === 'people') { open('people'); return; }
  if (action === 'totem') { open('totem'); return; }
  if (action === 'mural') { open('mural'); return; }
  if (action === 'hunt') { open('hunt'); return; }
  if (action === 'cave') { open('cave'); return; }
  if (action === 'totem-buy') { buyTotem(actionEl.dataset.kind); return; }
  if (action === 'hunt-start') { startHunt(); return; }
  if (action === 'hunt-step') { huntStep(Number(actionEl.dataset.index) || 0); return; }
  if (action === 'cave-start') { startCave(); return; }
  if (action === 'cave-step') { caveStep(Number(actionEl.dataset.index) || 0); return; }
  if (action === 'chief-skill') { chiefSkill(actionEl.dataset.skill); return; }
  if (action === 'raid-horn') { chiefSkill('horn'); return; }
  if (action === 'dragon') { ui.exploreMulti = state.dragon ? state.dragon.multi : 1; open('dragon'); return; }
  if (action === 'select-explore') { ui.exploreMulti = Number(actionEl.dataset.multi); renderModal(); return; }
  if (action === 'start-explore') { explore(ui.exploreMulti); return; }
  if (action === 'friends') {
    open('friends');
    markFriendNotify(false);
    if (!onlineState.ready || !onlineState.profileReady) initOnline();
    if (onlineState.profileReady) syncOnlineFriends().catch(error => {
      onlineState.lastError = friendlyCloudError(error);
      if (ui.modal?.type === 'friends') renderModal();
    });
    return;
  }
  if (action === 'add-friend') {
    const input = $('friend-code-input');
    sendFriendRequest(input ? input.value : '');
    return;
  }
  if (action === 'approve-friend') {
    approveFriendRequest({
      id:Number(actionEl.dataset.id) || 0,
      code:actionEl.dataset.code,
      ownerId:actionEl.dataset.owner || '',
      name:actionEl.dataset.name || actionEl.dataset.code
    });
    return;
  }
  if (action === 'reject-friend') {
    rejectFriendRequest({
      id:Number(actionEl.dataset.id) || 0,
      code:actionEl.dataset.code,
      ownerId:actionEl.dataset.owner || '',
      name:actionEl.dataset.name || actionEl.dataset.code
    }, false);
    return;
  }
  if (action === 'cancel-friend') {
    rejectFriendRequest({id:Number(actionEl.dataset.id) || 0, code:actionEl.dataset.code}, true);
    return;
  }
  if (action === 'remove-friend') { removeFriendByCode(actionEl.dataset.code); return; }
  if (action === 'copy-friend-code') { copyFriendCode(); return; }
  if (action === 'refresh-friends') {
    if (!onlineState.ready || !onlineState.profileReady) { initOnline(); return; }
    syncOnlineFriends().then(() => toast('好友申请和资料已刷新'))
      .catch(error => toast(friendlyCloudError(error)));
    return;
  }
  if (action === 'sync-now') {
    if (!onlineState.ready || !onlineState.profileReady) { initOnline(); return; }
    syncProfile().then(() => { toast('村庄资料已同步到云端'); if (ui.modal?.type === 'friends') renderModal(); })
      .catch(error => toast(friendlyCloudError(error)));
    return;
  }
  if (action === 'online-reconnect') {
    initOnline(true);
    return;
  }
  if (action === 'raid') {
    if (refreshWorlds()) save();
    simulateWorldJobs();
    ui.raidWorkers = Math.min(3, Math.max(1, idle()));
    open('raid');
    return;
  }
  if (action === 'visit-back') {
    closeVisitWorld();
    open('friends');
    return;
  }
  if (action === 'visit-raid') {
    const world = worldById(actionEl.dataset.id);
    if (!world) return;
    ui.raidWorldId = world.id;
    const activeKey = RESOURCES.find(r => worldActiveJob(world, r.key))?.key;
    ui.raidPick = activeKey || RESOURCES.reduce((best, r) => (world.resources[r.key] || 0) > (world.resources[best.key] || 0) ? r : best, RESOURCES[0]).key;
    ui.raidWorkers = Math.min(3, Math.max(1, idle()));
    closeVisitWorld();
    open('world');
    return;
  }
  if (action === 'world-enter') {
    const world = worldById(actionEl.dataset.id);
    if (!world) return;
    simulateWorldJobs();
    ensureWorldLive(world);
    ui.raidWorldId = world.id;
    const activeKey = RESOURCES.find(r => worldActiveJob(world, r.key))?.key;
    ui.raidPick = activeKey || RESOURCES.reduce((best, r) => (world.resources[r.key] || 0) > (world.resources[best.key] || 0) ? r : best, RESOURCES[0]).key;
    ui.raidWorkers = Math.min(3, Math.max(1, idle()));
    if (world.isFriend) { openVisitWorld(world); return; }
    open('world');
    return;
  }
  if (action === 'raid-target') {
    const world = worldById(ui.raidWorldId);
    const key = actionEl.dataset.key;
    if (!world || world.tug) return;
    if ((world.resources[key] > 0) || worldActiveJob(world, key)) ui.raidPick = key;
    if (ui.visitWorldId) { renderVisitOverlay(); return; }
    renderModal();
    return;
  }
  if (action === 'raid-minus') {
    const world = worldById(ui.raidWorldId);
    if (world?.tug) { retuneWorldTug(world, -1); return; }
    ui.raidWorkers = Math.max(1, ui.raidWorkers - 1); renderModal(); return;
  }
  if (action === 'raid-plus') {
    const world = worldById(ui.raidWorldId);
    if (world?.tug) { retuneWorldTug(world, 1); return; }
    ui.raidWorkers = Math.max(1, Math.min(idle(), ui.raidWorkers + 1)); renderModal(); return;
  }
  if (action === 'start-world-raid') {
    const world = worldById(ui.raidWorldId);
    if (!world) { toast('请先选择一个部落'); return; }
    if (world.tug) { toast('双方正在拔河'); return; }
    if (idle() < ui.raidWorkers) { toast('空闲族人不足'); return; }
    if (world.resources[ui.raidPick] <= 0 && !worldActiveJob(world, ui.raidPick)) { toast('这个仓库已经空了'); return; }
    if (state.resources[ui.raidPick] >= cap()) { toast('自己仓库已满，先去升级仓库'); return; }
    if (worldCooldownLeft(world) > 0) { toast('对方还在休整'); return; }
    actionEl.disabled = true;
    if (!startWorldTug(world, ui.raidPick, ui.raidWorkers)) { actionEl.disabled = false; return; }
    return;
  }
  if (action === 'export-save') { exportSave(); return; }
  if (action === 'import-save') {
    const input = $('save-file-input');
    if (input) input.click();
    return;
  }
  if (action === 'settings') { open('settings'); return; }
  if (action === 'reset') {
    if (confirm('确定清空部落进度，重新开始吗？')) {
      rt.raidToken++; rt.raidBusy = false; rt.raidPending = null;
      const previousCode = state.friendCode;
      localStorage.removeItem(SAVE_KEY);
      setState(DEFAULT());
      state.friendCode = previousCode || '';
      onlineState.profileReady = !!(onlineState.profile && previousCode);
      onlineState.profile = onlineState.profile ? {...onlineState.profile, code:previousCode || ''} : null;
      onlineState.friendProfiles = {};
      onlineState.newRaids = 0;
      markFriendNotify(false);
      ui.view = 'village';
      ensureSpots(); save(); close(); render();
      toast('新部落已经建立');
    }
    return;
  }
});

document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) save();
  else {
    settle(); render();
    if (onlineState.profileReady) {
      pullRaids().catch(error => { onlineState.lastError = friendlyCloudError(error); updateOnlineUi(); });
      if (ui.modal?.type === 'friends') refreshFriendsData(false).catch(() => {});
    }
  }
});
window.addEventListener('pagehide', save);
window.addEventListener('online', () => { if (!onlineState.profileReady) initOnline(); });

