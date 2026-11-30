// main.ts — auto-split from monolithic index.html (behavior preserved)
import './config.ts';
import './state.ts';
import './people.ts';
import './core.ts';
import './world.ts';
import './invasion.ts';
import './save.ts';
import './online.ts';
import './field.ts';
import './render.ts';
import './gameplay.ts';
import './modal.ts';
import './actions.ts';
import { COLLECTIBLES, FIELD_SLOT_IDS, HOUSE_MAX, INVASION_RETURN_GRACE_MS, PEOPLE_TRAITS, RESOURCES, TOTEM_MS, WAREHOUSE_MAX, WORLD_GROW_MS, onlineState } from './config.ts';
import { isPlainObject, makeFieldSlots, state } from './state.ts';
import { bestLeader, ensurePeople, grantMuralFragment, raidPowerBonus, speedFactorFor } from './people.ts';
import { $, batchReward, cap, clamp, distanceInfo, gatherSeconds, idle, popCap, remaining, requiredCrew, resourceLevel, rt, time, totalLabor, ui } from './core.ts';
import { ensureWorldLive, resolveWorldTug, settleWorldTugs, simulateWorldJobs, startWorldJob, startWorldTug, worldById, worldGuard, worldTugPlan } from './world.ts';
import { maybeSpawnInvasion, refreshWorlds, resolveInvasion, settleInvasion, startInvasionFight, updateInvasionUi } from './invasion.ts';
import { collectibleById, save } from './save.ts';
import { activeInvasion, applyFriendWorlds, initOnline, openVisitWorld, slotIdForResource } from './online.ts';
import { ensureSpots, measureViewport, updateEmptyFieldTimers } from './field.ts';
import { render, settle, toast, updateWorldTimers } from './render.ts';
import { buyTotem, caveStep, chiefSkill, dayKey, huntStep, startCave, startHunt } from './gameplay.ts';
import { renderModal } from './modal.ts';
import { dailyCheckin, doWorldRaid, explore, open, resetDailyIfNeeded, startGather } from './actions.ts';

export let lastSize = '';
export function relayout(reason) {
  const w = window.innerWidth, h = window.innerHeight;
  const key = w + 'x' + h;
  if (key === lastSize && reason !== 'init') return;
  lastSize = key;
  measureViewport();
  ensureSpots();
  const dayChanged = resetDailyIfNeeded();
  if (dayChanged && state.tutorialDone) {
    const c = dailyCheckin();
    if (c) toast('新的一天！连签第 ' + c.day + ' 天：' + c.reward.label + ' 已入库');
  }
  const messages = settle();
  const worldRefilled = refreshWorlds();
  if (messages.length || dayChanged || worldRefilled) save();
  render();
}

export const bootNow = Date.now();
export const offlineSeconds = Math.min(4 * 3600, Math.max(0, (bootNow - state.lastSeen) / 1000));
measureViewport();
ensureSpots();
resetDailyIfNeeded();
refreshWorlds();
simulateWorldJobs();
settleWorldTugs();
if (state.incoming && offlineSeconds > 60 && offlineSeconds <= 1800) {
  const inc = state.incoming;
  const pause = Math.min(offlineSeconds * 1000, 10 * 60 * 1000);
  inc.startedAt += pause;
  inc.deadline += pause;
  if (inc.tug) {
    inc.tug.start += pause;
    inc.tug.end += pause;
  }
  if (inc.deadline < bootNow + 90000) {
    const extra = bootNow + 90000 - inc.deadline;
    inc.deadline += extra;
    if (inc.tug) inc.tug.end += extra;
  }
}
export const invasionGrace = bootNow + INVASION_RETURN_GRACE_MS + Math.random() * 120000;
state.nextInvasionAt = Math.max(Number(state.nextInvasionAt) || 0, invasionGrace);
export const expiredInvasion = settleInvasion(bootNow, false);
export const offlineMessages = settle(true);
if (expiredInvasion) offlineMessages.push(expiredInvasion.lines[0]);
export const bootCheckin = state.tutorialDone ? dailyCheckin(bootNow) : null;
save();
render();
if (bootCheckin) setTimeout(() => {
  if (!ui.modal) { ui.modal = {type:'checkin'}; renderModal(); }
  else toast('每日签到第 ' + bootCheckin.day + ' 天：' + bootCheckin.reward.label + ' 已入库');
}, 600);
setTimeout(() => initOnline(), 700);

if (offlineSeconds > 60) {
  const mins = Math.floor(offlineSeconds / 60);
  setTimeout(() => toast(offlineMessages.length ? '离开 ' + mins + ' 分钟：' + offlineMessages.join('；') :
    '欢迎回来，已结算 ' + mins + ' 分钟的离线进度'), 350);
}

window.addEventListener('resize', () => {
  clearTimeout(rt.resizeTimer);
  rt.resizeTimer = setTimeout(() => relayout('resize'), 90);
});
window.addEventListener('orientationchange', () => {
  clearTimeout(rt.resizeTimer);
  rt.resizeTimer = setTimeout(() => relayout('orientation'), 180);
});

setInterval(() => {
  const dayChanged = resetDailyIfNeeded();
  if (dayChanged && state.tutorialDone) {
    const c = dailyCheckin();
    if (c) toast('新的一天！连签第 ' + c.day + ' 天：' + c.reward.label + ' 已入库');
  }
  const messages = settle();
  const fieldChanged = ensureSpots();
  Object.keys(state.jobs).forEach(slotId => {
    const el = document.querySelector('[data-job-timer="' + slotId + '"]');
    if (el && state.jobs[slotId]) {
      el.textContent = time(remaining(state.jobs[slotId].end));
    }
  });
  updateEmptyFieldTimers();
  if (ui.modal?.type === 'gather' && state.jobs[ui.modal.slot]) {
    const el = $('gather-countdown');
    if (el) el.textContent = '采集中 ' + time(remaining(state.jobs[ui.modal.slot].end));
  }
  if (ui.modal?.type === 'dragon' && state.dragon) {
    const el = $('dragon-status');
    if (el) el.textContent = '探索中 · ' + time(remaining(state.dragon.end));
  }
  if (ui.modal?.type === 'world' && ui.modal.cooldownUntil && Date.now() >= ui.modal.cooldownUntil) {
    ui.modal.cooldownUntil = 0;
    renderModal();
  }
  const worldChanged = simulateWorldJobs();
  settleWorldTugs();
  maybeSpawnInvasion();
  settleInvasion();
  updateInvasionUi();
  if (ui.modal?.type === 'world') {
    if (worldChanged) renderModal();
    else updateWorldTimers();
  }
  if (!document.hidden && (messages.length || dayChanged || fieldChanged)) render();
}, 1000);

window.__primitiveDebug = {
  getState: () => JSON.parse(JSON.stringify({spots:state.spots, jobs:state.jobs, view:ui.view, vp:ui.vp, resourceGathers:state.resourceGathers,
    resources:state.resources, population:state.population, house:state.house, warehouse:state.warehouse, love:state.love, dragon:state.dragon})),
  getNodeRects: () => Object.fromEntries(Object.entries(ui.nodePositions).map(([key, r]) => [key, {left:r.left, top:r.top, right:r.right, bottom:r.bottom}])),
  setNodeTop: (ref, top) => {
    const id = state.spots[ref] ? ref : FIELD_SLOT_IDS.find(x => state.spots[x]?.key === ref);
    const pos = ui.nodePositions[id];
    if (!pos) return null;
    pos.top = Number(top) || 0;
    pos.bottom = pos.top + Number(pos.height || 0);
    const dist = distanceInfo(id);
    return {top:pos.top, distanceFactor:dist.factor, distancePct:dist.pct};
  },
  getLevels: () => Object.fromEntries(RESOURCES.map(r => [r.key, resourceLevel(r.key)])),
  getResources: () => JSON.parse(JSON.stringify(state.resources)),
  setResources: values => {
    if (!isPlainObject(values)) return false;
    RESOURCES.forEach(r => { if (Number.isFinite(values[r.key])) state.resources[r.key] = Math.max(0, Math.floor(values[r.key])); });
    save(); render(); return JSON.parse(JSON.stringify(state.resources));
  },
  finishDragon: () => {
    if (!state.dragon) return [];
    state.dragon.end = Date.now() - 1;
    const messages = settle();
    render(); return messages;
  },
  getGatherPlan: (ref, workers) => {
    const id = state.spots[ref] ? ref : (FIELD_SLOT_IDS.find(x => state.spots[x]?.key === ref) || 's0');
    const slot = state.spots[id], key = slot ? slot.key : ref;
    const dist = distanceInfo(id), leader = bestLeader(key);
    return {slot:id, key, level:resourceLevel(key), required:requiredCrew(resourceLevel(key)),
      seconds:gatherSeconds(key, workers, dist.factor, leader), reward:batchReward(key, resourceLevel(key), workers),
      distanceFactor:dist.factor, distancePct:dist.pct, distanceBand:dist.band,
      leader:leader ? {name:leader.name, trait:leader.trait} : null,
      speedFactor:speedFactorFor(key, leader)};
  },
  getWorlds: () => JSON.parse(JSON.stringify(state.worlds)),
  getWorldDetail: id => JSON.parse(JSON.stringify(worldById(id) || null)),
  worldPlan: (id, key, workers) => {
    const w = worldById(id);
    if (!w) return null;
    const plan = worldTugPlan(w, key, Math.max(1, Number(workers) || 1));
    return {duration:plan.duration, enemyWorkers:plan.enemy, net:plan.net, startP:plan.startP,
      targetP:plan.targetP, win:plan.win, stalemate:plan.stalemate, hasActiveJob:!!plan.active,
      power:plan.power, bonus:plan.bonus};
  },
  startWorldJob: id => {
    const w = worldById(id);
    return w ? startWorldJob(w, Date.now(), 'wood') : false;
  },
  resolveWorldTug: id => {
    const w = worldById(id);
    const result = w && w.tug ? resolveWorldTug(w, false) : null;
    render();
    return result ? {win:result.win, amount:result.amount} : null;
  },
  startTug: (id, key, workers) => {
    const w = worldById(id);
    if (!w) return null;
    const ok = startWorldTug(w, key, Math.max(1, Number(workers) || 1));
    return {ok, tug:w.tug ? JSON.parse(JSON.stringify(w.tug)) : null};
  },
  getCollectibles: () => JSON.parse(JSON.stringify(state.collectibles)),
  getProgression: () => JSON.parse(JSON.stringify({house:state.house, houseMax:HOUSE_MAX, warehouse:state.warehouse, warehouseMax:WAREHOUSE_MAX,
    warehouseCap:cap(), popCap:popCap(), population:state.population,
    elites:state.elites, eliteUnlocked:state.eliteUnlocked, totalLabor:totalLabor(), idle:idle(), chiefName:state.chiefName,
    chiefAvatar:state.chiefAvatar, incoming:state.incoming, nextInvasionAt:state.nextInvasionAt})),
  getFunState: () => JSON.parse(JSON.stringify({people:state.people, totem:state.totem, skills:state.skills,
    hunter:state.hunter, cave:state.cave, mural:state.mural, idle:idle()})),
  openFun: type => { open(type); return ui.modal?.type || ''; },
  buyTotem: kind => { buyTotem(kind); return JSON.parse(JSON.stringify(state.totem)); },
  startHunt: () => { startHunt(); return JSON.parse(JSON.stringify(state.hunter)); },
  huntStep: index => { huntStep(Number(index) || 0); return JSON.parse(JSON.stringify(state.hunter)); },
  startCave: () => { startCave(); return JSON.parse(JSON.stringify(state.cave)); },
  caveStep: index => { caveStep(Number(index) || 0); return JSON.parse(JSON.stringify(state.cave)); },
  chiefSkill: kind => { chiefSkill(kind); return JSON.parse(JSON.stringify({skills:state.skills, incoming:state.incoming})); },
  startDefend: n => { startInvasionFight(Number(n) || 0); return JSON.parse(JSON.stringify(state.incoming)); },
  startDragon: multi => { explore(Number(multi) || 1); return JSON.parse(JSON.stringify(state.dragon)); },
  grantMural: () => { const text = grantMuralFragment(); save(); render(); return {text, pieces:state.mural.pieces}; },
  unlockCave: () => { state.cave.dragonTrips = 3; state.cave.unlocked = true; save(); render(); return JSON.parse(JSON.stringify(state.cave)); },
  setCaveToday: used => { state.cave.lastDay = used ? dayKey() : ''; save(); render(); return state.cave.lastDay; },
  setWarehouse: level => {
    state.warehouse = clamp(1, Number(level) || 1, WAREHOUSE_MAX);
    save(); render(); return cap();
  },
  setHouse: level => {
    state.house = clamp(1, Number(level) || 1, HOUSE_MAX);
    if (state.house >= HOUSE_MAX && state.population >= 1000) state.eliteUnlocked = true;
    save(); render(); return popCap();
  },
  setPopulation: n => {
    state.population = Math.max(0, Math.floor(Number(n) || 0));
    if (state.population >= 1000) state.eliteUnlocked = true;
    save(); render(); return state.population;
  },
  setElites: n => { state.elites = Math.max(0, Math.floor(Number(n) || 0)); if (state.elites) state.eliteUnlocked = true; save(); render(); return state.elites; },
  grantMaterials: mats => {
    if (!isPlainObject(mats)) return false;
    Object.entries(mats).forEach(([id, n]) => { if (collectibleById(id)) state.collectibles[id] = (state.collectibles[id] || 0) + Math.max(0, Math.floor(Number(n) || 0)); });
    save(); render(); return JSON.parse(JSON.stringify(state.collectibles));
  },
  spawnInvasion: () => {
    state.tutorialDone = true;
    state.nextInvasionAt = Date.now() - 1;
    const ok = maybeSpawnInvasion();
    return {ok, incoming:JSON.parse(JSON.stringify(state.incoming)), tutorialDone:state.tutorialDone, population:state.population,
      resources:JSON.parse(JSON.stringify(state.resources))};
  },
  getInvasion: () => JSON.parse(JSON.stringify(state.incoming)),
  getRaidReports: () => JSON.parse(JSON.stringify({reports:state.raidReports, streak:state.stats.defenseStreak,
    best:state.stats.bestStreak, titles:state.stats.guardTitles, defended:state.stats.defended})),
  mockRaidReport: (attacker, code, key, loot) => {
    const n = Math.max(0, Math.floor(Number(loot) || 0));
    state.raidReports.push({id:'mock_' + Date.now(), at:Date.now(), attacker:String(attacker || '好友'),
      code:String(code || '').toUpperCase(), key, loot:n, ok:n <= 0, source:'friend'});
    state.raidReports = state.raidReports.slice(-40);
    save(); render();
    return state.raidReports.length;
  },
  expireInvasion: () => {
    if (!state.incoming) return null;
    state.incoming.deadline = Date.now() - 1;
    const result = settleInvasion(Date.now(), true);
    render();
    return JSON.parse(JSON.stringify(result));
  },
  resolveInvasion: defenders => JSON.parse(JSON.stringify(resolveInvasion(Number(defenders) || 0, false, true))),
  setChief: (name, avatar) => {
    state.chiefName = String(name || '酋长').trim().slice(0, 12) || '酋长';
    if (avatar) state.chiefAvatar = String(avatar);
    save(); render(); return {name:state.chiefName, avatar:state.chiefAvatar};
  },
  grantCollectible: id => {
    const c = COLLECTIBLES.find(x => x.id === id);
    if (!c) return false;
    state.collectibles[id] = (state.collectibles[id] || 0) + 1;
    save(); render();
    return state.collectibles[id];
  },
  openRaid: () => { if (refreshWorlds()) save(); simulateWorldJobs(); open('raid'); return true; },
  openWorld: id => { const w = worldById(id) || state.worlds[0]; simulateWorldJobs(); ensureWorldLive(w); ui.raidWorldId = w.id; open('world'); return w.id; },
  openVisit: code => { const w = worldById('friend_' + String(code || '').toUpperCase()); if (!w) return null; openVisitWorld(w); return ui.visitWorldId; },
  openFriends: () => { open('friends'); return true; },
  getOnline: () => ({ready:onlineState.ready, profileReady:onlineState.profileReady, loading:onlineState.loading, uid:onlineState.uid,
    code:state.friendCode, friends:state.friends.slice(), error:onlineState.lastError, lastSync:onlineState.lastSync,
    friendProfiles:Object.keys(onlineState.friendProfiles), worlds:state.worlds.filter(w => w.isFriend).map(w => ({id:w.id, code:w.friendCode, name:w.name, resources:w.resources, defense:w.defense}))}),
  mockOnline: (my = {}, profiles = {}) => {
    const code = String(my.code || 'ME1234').toUpperCase().slice(0, 8);
    onlineState.ready = true;
    onlineState.profileReady = true;
    onlineState.db = null;
    onlineState.uid = 'mock-uid';
    onlineState.lastError = '';
    state.friendCode = code;
    if (my.name) state.chiefName = String(my.name).slice(0, 12);
    if (my.avatar) state.chiefAvatar = String(my.avatar);
    if (my.resources) RESOURCES.forEach(r => { if (Number.isFinite(Number(my.resources[r.key]))) state.resources[r.key] = Number(my.resources[r.key]); });
    state.friends = Object.keys(profiles).map(k => String(k).toUpperCase());
    onlineState.friendProfiles = profiles;
    onlineState.profile = {code, name:state.chiefName, friends:state.friends.slice()};
    applyFriendWorlds();
    save(); render();
    return JSON.parse(JSON.stringify({code, friends:state.friends, worlds:state.worlds.filter(w => w.isFriend).map(w => w.id)}));
  },
  mockFriendRaidResult: (code, key, win, loot, remaining) => {
    const w = state.worlds.find(x => x.isFriend && x.friendCode === code);
    if (!w) return null;
    w.tug = {key, workers:3, enemyWorkers:w.defense, startP:.5, targetP:win ? 0 : 1, start:Date.now() - 100, end:Date.now() + 1, duration:100, win:!!win, stalemate:false,
      friendResult:{win:!!win, loot:Number(loot) || 0, defender_remaining:Number(remaining) || 0, enemyWorkers:w.defense}};
    const result = resolveWorldTug(w, true);
    render();
    return JSON.parse(JSON.stringify(result));
  },
  mockFriendInvasion: (code, key = 'wood') => {
    state.tutorialDone = true;
    state.incomingFriend = {
      id:'debug-friend', activeId:0, worldId:'friend_' + code, worldName:'好友 ' + code,
      key, slotId:slotIdForResource(key), amount:12, enemies:3,
      startedAt:Date.now(), deadline:Date.now() + 12000, defenders:0, tug:null,
      source:'friend', attackerCode:String(code || '').toUpperCase()
    };
    render();
    return JSON.parse(JSON.stringify(activeInvasion()));
  },
  raidWorld: (worldId, key, workers, forcedWin) => {
    const result = doWorldRaid(worldId, key, Math.max(1, Number(workers) || 1), forcedWin);
    render();
    return JSON.parse(JSON.stringify(result));
  },
  setWorldStock: (worldId, key, value) => {
    const w = worldById(worldId);
    if (!w || !RESOURCES.some(r => r.key === key)) return false;
    w.resources[key] = Math.max(0, Math.floor(Number(value) || 0));
    save(); return true;
  },
  startGather: (ref, workers) => {
    const id = state.spots[ref] ? ref : (FIELD_SLOT_IDS.find(x => state.spots[x]?.key === ref) || 's0');
    ui.workers = Math.max(1, Number(workers) || 1);
    startGather(id);
    return JSON.parse(JSON.stringify(state.jobs[id] || null));
  },
  setLevel: (key, level) => {
    level = Math.min(20, Math.max(1, Math.floor(Number(level) || 1)));
    state.resourceGathers[key] = level <= 5 ? (level - 1) * 2 : 8 + (level - 5) * 3;
    save(); render();
    return resourceLevel(key);
  },
  forceSettle: () => { const messages = settle(); render(); return messages; },
  refreshSlotNow: ref => {
    const id = state.spots[ref] ? ref : FIELD_SLOT_IDS.find(x => state.spots[x]?.key === ref);
    const slot = id ? state.spots[id] : null;
    if (!slot) return null;
    slot.empty = false;
    slot.respawnAt = 0;
    slot.v = .12 + Math.random() * .72;
    slot.seed = Math.floor(Math.random() * 2147483647);
    ensureSpots(); save(); render();
    return JSON.parse(JSON.stringify(slot));
  },
  finishJobs: () => {
    Object.values(state.jobs).forEach(job => { job.end = Date.now() - 1; });
    const messages = settle();
    render();
    return messages;
  },
  setView: view => { ui.view = view; render(); return ui.view; },
  reseedAll: () => {
    state.spots = makeFieldSlots();
    save(); render();
    return JSON.parse(JSON.stringify(state.spots));
  },
  getEco: () => JSON.parse(JSON.stringify(state.worlds.filter(w => !w.isFriend).map(w => ({
    id:w.id, level:w.level, defense:w.defense, grudge:w.grudge || 0, revengeAt:w.revengeAt || 0,
    news:w.news || '', newsAt:w.newsAt || 0, grownAt:w.grownAt || 0, nextFightAt:w.nextFightAt || 0,
    resources:w.resources, guard:worldGuard(w)
  })))),
  forceGrow: id => {
    const w = worldById(id);
    if (!w || w.isFriend) return null;
    w.grownAt = Date.now() - WORLD_GROW_MS - 1;
    simulateWorldJobs(); save(); render();
    return {id:w.id, level:w.level, defense:w.defense, news:w.news};
  },
  forceFight: () => {
    state.worlds.forEach(w => { if (!w.isFriend) w.nextFightAt = 1; });
    simulateWorldJobs(); save(); render();
    return JSON.parse(JSON.stringify(state.worlds.filter(w => !w.isFriend).map(w => ({id:w.id, news:w.news, resources:w.resources}))));
  },
  forceRevenge: id => {
    const w = worldById(id);
    if (!w || w.isFriend) return null;
    w.grudge = Math.max(1, w.grudge || 0);
    w.revengeAt = Date.now() - 1;
    state.nextInvasionAt = Date.now() - 1;
    state.tutorialDone = true;
    maybeSpawnInvasion(); save(); render();
    return JSON.parse(JSON.stringify(state.incoming || null));
  },
  getCheckin: () => JSON.parse(JSON.stringify(state.checkin)),
  mockCheckin: lastDay => {
    state.checkin.lastDay = String(lastDay || '');
    const c = dailyCheckin();
    save(); render();
    return c ? {day:c.day, idx:c.idx, label:c.reward.label, dropText:c.dropText, checkin:JSON.parse(JSON.stringify(state.checkin))} : null;
  },
  openCheckin: () => { ui.modal = {type:'checkin'}; renderModal(); return ui.modal.type; },
  dragonGiftNow: () => {
    if (!state.dragon) return null;
    state.dragon.nextGiftAt = Date.now() - 1;
    const messages = settle();
    render();
    return messages;
  },
  getPower: key => JSON.parse(JSON.stringify(raidPowerBonus(key))),
  setTraits: (key, n) => {
    ensurePeople();
    const count = Math.max(0, Math.floor(Number(n) || 0));
    state.people.forEach((p, i) => { if (i < count && PEOPLE_TRAITS[key]) p.trait = key; });
    save(); render();
    return state.people.map(p => p.trait);
  },
  setTotemWar: () => {
    state.totem.active = 'war';
    state.totem.until = Date.now() + TOTEM_MS;
    state.totem.cooldownUntil = 0;
    save(); render();
    return JSON.parse(JSON.stringify(state.totem));
  },
  hornNow: () => { state.skills.hornCdUntil = 0; chiefSkill('horn'); return JSON.parse(JSON.stringify(state.skills)); },
  getSkills: () => JSON.parse(JSON.stringify(state.skills))
};
