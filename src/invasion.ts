// invasion.ts — auto-split from monolithic index.html (behavior preserved)
import { FIELD_SLOT_IDS, INVASION_MAX_MS, INVASION_MIN_MS, INVASION_WINDOW_MS, RESOURCES, WORLD_BLUEPRINTS } from './config.ts';
import { state } from './state.ts';
import { bestLeader, guardTraitBonus, raidPowerBonus } from './people.ts';
import { $, cap, clamp, distanceInfo, gatherSeconds, idle, popCap, requiredCrew, resourceByKey, resourceLevel, rt, time, totalLabor, ui } from './core.ts';
import { resolveWorldTug, worldById, worldGuard, worldTugPNow } from './world.ts';
import { save } from './save.ts';
import { activeInvasion } from './online.ts';
import { grantCollectibles, rollCollectibles } from './field.ts';
import { render, toast } from './render.ts';
import { renderModal } from './modal.ts';
import { close } from './actions.ts';

export let invasionRaf = 0;
export function animateInvasionTug() {
  const inc = state.incoming;
  if (!inc?.tug) { invasionRaf = 0; return; }
  updateInvasionField();
  invasionRaf = requestAnimationFrame(animateInvasionTug);
}
export function startInvasionAnimation() {
  if (!invasionRaf && state.incoming?.tug) invasionRaf = requestAnimationFrame(animateInvasionTug);
}
export function invasionWorld() {
  const inc = activeInvasion();
  return inc ? worldById(inc.worldId) : null;
}
export function invasionProgressNow(inc = activeInvasion(), now = Date.now()) {
  if (!inc) return 0;
  if (inc.tug) {
    const start = Number(inc.tug.start), duration = Math.max(1, Number(inc.tug.duration));
    const startP = Number(inc.tug.startP), targetP = Number(inc.tug.targetP);
    const ratio = clamp(0, (now - start) / duration, 1);
    return clamp(0, startP + (targetP - startP) * ratio, 1);
  }
  return clamp(0, (now - Number(inc.startedAt)) / Math.max(1, Number(inc.deadline) - Number(inc.startedAt)), 1);
}
export function invasionSecondsLeft(now = Date.now(), inc = activeInvasion()) {
  if (!inc) return 0;
  const end = inc.tug ? inc.tug.end : inc.deadline;
  return Math.max(0, Math.ceil((end - now) / 1000));
}
export function nextInvasionDelay() {
  return INVASION_MIN_MS + Math.random() * (INVASION_MAX_MS - INVASION_MIN_MS);
}
export function maybeSpawnInvasion(now = Date.now()) {
  if (state.incoming || !state.tutorialDone || state.population < 5) return false;
  if (ui.modal?.type === 'world' || ui.modal?.type === 'defend') return false;
  if (!state.nextInvasionAt) state.nextInvasionAt = now + 300000 + Math.random() * 180000;
  if (now < state.nextInvasionAt) return false;
  const openSlots = FIELD_SLOT_IDS.map(id => ({id, spot:state.spots[id]}))
    .filter(x => x.spot && !x.spot.empty && !state.jobs[x.id] && (state.resources[x.spot.key] || 0) >= 20);
  if (!openSlots.length) { state.nextInvasionAt = now + 360000; return false; }
  const middleSlots = openSlots.filter(x => {
    const i = FIELD_SLOT_IDS.indexOf(x.id);
    return i >= 2 && i <= 5;
  });
  const safeSlots = openSlots.filter(x => {
    const pos = ui.nodePositions?.[x.id];
    if (!pos) return true;
    return pos.left >= 64 && pos.right <= ui.vp.w - 64;
  });
  const pool = (ui.vp?.w || innerWidth) < 1000
    ? (middleSlots.length ? middleSlots : openSlots)
    : (ui.nodePositions ? (safeSlots.length ? safeSlots : openSlots) : (middleSlots.length ? middleSlots : openSlots));
  const pick = pool[Math.floor(Math.random() * pool.length)];
  const avengers = state.worlds.filter(w => !w.isFriend && (w.grudge || 0) > 0 && w.revengeAt && now >= w.revengeAt);
  const world = avengers.length
    ? avengers.slice().sort((a, b) => (b.grudge || 0) - (a.grudge || 0))[0]
    : state.worlds.filter(w => !w.isFriend)[Math.floor(Math.random() * state.worlds.filter(w => !w.isFriend).length)] || state.worlds[0];
  const revenge = avengers.includes(world);
  const key = pick.spot.key, stock = state.resources[key] || 0;
  const amount = Math.max(12, Math.min(stock, Math.round(18 + world.level * 7 + Math.random() * 26)));
  const enemies = Math.max(3, Math.min(16, totalLabor(), Math.round(worldGuard(world) + 1 + Math.random() * 3 + (revenge ? Math.min(4, world.grudge || 0) : 0))));
  const startedAt = now - 9000;
  state.incoming = {
    id:String(now),
    worldId:world.id,
    worldName:world.name,
    key,
    slotId:pick.id,
    amount,
    enemies,
    startedAt,
    deadline:startedAt + INVASION_WINDOW_MS,
    defenders:0,
    guardBless:state.totem.guardCharge > 0 ? 2 : 0,
    skillDefense:0,
    revenge,
    tug:null
  };
  if (state.totem.guardCharge > 0) state.totem.guardCharge = 0;
  if (revenge) {
    world.revengeAt = 0;
    world.news = '记仇来袭，正在抢你的' + resourceByKey(key).name;
    world.newsAt = now;
    toast('记仇的' + world.name + '来报复了！点击资源点派人夺回');
  }
  state.nextInvasionAt = state.incoming.deadline + nextInvasionDelay();
  save();
  render();
  return true;
}
export function defaultReclaimWorkers(inc) {
  if (!inc) return 0;
  const level = resourceLevel(inc.key);
  const want = Math.max(requiredCrew(level), Math.max(1, inc.enemies));
  return Math.min(Math.max(0, idle()), want);
}
export function startInvasionFight(workers) {
  const inc = state.incoming;
  if (!inc) return false;
  if (inc.tug) { toast('族人已经在夺回，等他们拉回来'); return false; }
  const add = clamp(0, Math.floor(Number(workers) || 0), Math.max(0, idle()));
  const support = Math.max(0, Number(inc.guardBless) || 0) + Math.max(0, Number(inc.skillDefense) || 0) + guardTraitBonus();
  if (add < 1 && support < Math.max(1, inc.enemies)) { toast('没有空闲族人，先等采集队回来'); return false; }
  const now = Date.now();
  const p = invasionProgressNow(inc, now);
  const total = (inc.defenders || 0) + add + support;
  inc.guardBless = 0;
  inc.skillDefense = 0;
  const enemies = Math.max(1, inc.enemies);
  const win = total >= enemies;
  const dist = distanceInfo(inc.slotId);
  const leader = bestLeader(inc.key);
  const seconds = gatherSeconds(inc.key, Math.max(1, total), dist.factor, leader);
  inc.defenders = total;
  inc.tug = {
    startP:p,
    targetP:win ? 0 : 1,
    start:now,
    duration:Math.round(seconds * 1000),
    end:now + Math.round(seconds * 1000),
    win,
    reclaim:true
  };
  save();
  close();
  render();
  startInvasionAnimation();
  toast(win ? '我方 ' + total + ' 人开始把资源拖回草地' : '我方 ' + total + ' 人正在夺回，人数少于对方');
  return true;
}
export function resolveInvasion(defenders = null, auto = false, showResult = false) {
  const inc = state.incoming;
  if (!inc) return null;
  const world = worldById(inc.worldId);
  const r = resourceByKey(inc.key);
  const traitBonus = (Number(inc.defenders) || 0) > 0 ? 0 : guardTraitBonus();
  const sent = Math.max(0, Math.floor(Number(defenders === null ? inc.defenders : defenders) || 0)) +
    Math.max(0, Number(inc.guardBless) || 0) + Math.max(0, Number(inc.skillDefense) || 0) + traitBonus;
  const enemies = Math.max(1, inc.enemies);
  const defended = sent >= enemies;
  const held = Math.max(0, Math.floor(Number(inc.amount) || 0));
  const before = Math.max(0, Math.floor(Number(state.resources[inc.key]) || 0));
  const lost = defended ? 0 : Math.min(before, Math.max(0, Math.round(held * (enemies - sent) / enemies)));
  let deposited = 0, bonusDeposited = 0, lootText = '', streakLine = '';
  if (defended) {
    const room = Math.max(0, cap() - before);
    deposited = Math.min(held, room);
    state.resources[inc.key] = before + deposited;
    const bonus = Math.max(2, Math.round(held * 0.25));
    bonusDeposited = Math.min(bonus, Math.max(0, cap() - state.resources[inc.key]));
    state.resources[inc.key] += bonusDeposited;
    state.stats.defenseStreak++;
    state.stats.bestStreak = Math.max(state.stats.bestStreak, state.stats.defenseStreak);
    const drops = rollCollectibles(0.35, resourceLevel(inc.key), 1);
    if (state.stats.defenseStreak % 3 === 0) {
      state.stats.guardTitles++;
      drops.push(...rollCollectibles(1, Math.max(4, resourceLevel(inc.key)), 1));
      toast('连续守住 ' + state.stats.defenseStreak + ' 次！获得称号「守家勇士」和额外战利品');
    }
    lootText = grantCollectibles(drops);
    streakLine = '连续守住 ' + state.stats.defenseStreak + ' 次' +
      (state.stats.guardTitles ? ' · 称号「守家勇士」×' + state.stats.guardTitles : '');
  } else {
    state.resources[inc.key] = before - lost;
    state.stats.defenseStreak = 0;
  }
  if (defended) state.stats.defended++;
  else state.stats.losses++;
  if (defended && world && !world.isFriend) {
    world.grudge = Math.max(0, (world.grudge || 0) - 1);
    if (!world.grudge) world.revengeAt = 0;
  }
  state.raidReports.push({
    id:'inv_' + Date.now(),
    at:Date.now(),
    attacker:world ? world.name : (inc.worldName || '邻居'),
    code:String(world?.friendCode || '').toUpperCase(),
    key:inc.key,
    loot:lost,
    ok:defended,
    source:inc.source === 'friend' ? 'friend' : 'neighbor'
  });
  state.raidReports = state.raidReports.slice(-40);
  const name = r.name;
  state.incoming = null;
  state.nextInvasionAt = Date.now() + nextInvasionDelay();
  ui.defendWorkers = 0;
  if (ui.modal?.type === 'defend') {
    ui.modal = null;
    $('modal-root').innerHTML = '';
  }
  save();
  const result = {
    type:'reward',
    defense:true,
    result:defended ? 'win' : 'loss',
    win:defended,
    amount:deposited,
    contested:held,
    lines:[
      defended
        ? '夺回来了！我方 ' + sent + ' 人把' + (world ? world.name : '对方') + ' 的 ' + enemies + ' 人赶走，' +
          (deposited >= held ? held + ' ' + name + ' 已直接放入仓库' :
            deposited > 0 ? '抢回的 ' + held + ' ' + name + ' 已入库 ' + deposited + '（仓库已满）' :
              '仓库已满，抢回的 ' + held + ' ' + name + ' 放不进去')
        : sent === 0
          ? '没派人防守，' + (world ? world.name : '对方') + ' 抢走了 ' + lost + ' ' + name
          : '没夺回来，我方 ' + sent + ' 人不敌对方 ' + enemies + ' 人，被抢走 ' + lost + ' ' + name,
      defended
        ? '防守奖励 +' + bonusDeposited + ' ' + name + (lootText ? '，缴获 ' + lootText : '')
        : '下次来袭前留一点空闲族人，点击资源点就能派人',
      defended ? streakLine : '',
      '人口 ' + state.population + '/' + popCap() + ' · 空闲 ' + idle()
    ].filter(Boolean)
  };
  if (showResult) {
    ui.modal = result;
    renderModal();
  }
  render();
  return result;
}
export function settleInvasion(now = Date.now(), notify = true) {
  const inc = state.incoming;
  if (!inc) return null;
  const end = inc.tug ? inc.tug.end : inc.deadline;
  if (now < end) return null;
  const result = resolveInvasion(inc.defenders || 0, !inc.tug && !(inc.defenders || 0), false);
  if (notify && result) toast(result.lines[0]);
  return result;
}
export function updateInvasionUi() {
  const el = $('invasion-alert');
  if (!el) return;
  const inc = activeInvasion();
  const isFriend = inc?.source === 'friend';
  el.classList.toggle('is-on', !!inc);
  el.classList.toggle('is-tugging', !!inc?.tug);
  document.body.classList.toggle('has-invasion', !!inc);
  if (inc) {
    const r = resourceByKey(inc.key);
    const narrow = (ui.vp?.w || innerWidth) < 600;
    $('invasion-world').textContent = inc.tug ? '' : inc.worldName.replace(/部落$/, '') + ' ';
    $('invasion-text').textContent = inc.tug
      ? (narrow ? '我' + (inc.defenders || 0) + '/敌' + inc.enemies : '我' + (inc.defenders || 0) + ' vs 敌' + inc.enemies)
      : isFriend
        ? '正在抢' + r.name.slice(0, 2) + '×' + inc.amount + ' · 敌' + inc.enemies
        : '抢' + r.name.slice(0, 2) + '×' + inc.amount + ' · 敌' + inc.enemies;
    $('invasion-timer').textContent = time(invasionSecondsLeft(Date.now(), inc));
    const cta = $('invasion-cta');
    if (cta) cta.textContent = inc.tug ? '夺回中' : (isFriend ? '查看' : '去夺回');
    el.setAttribute('aria-label', inc.worldName + '正在拖走' + r.name + '，资源正在被向上拉');
  }
  if (ui.modal?.type === 'defend' && inc) {
    const t = $('defend-timer');
    if (t) t.textContent = inc.tug ? '正在夺回 ' + time(invasionSecondsLeft(Date.now(), inc)) : '剩余 ' + time(invasionSecondsLeft(Date.now(), inc));
    const fill = $('defend-progress-fill'), text = $('defend-progress-text');
    if (fill) fill.style.width = Math.round(invasionProgressNow(inc) * 100) + '%';
    if (text) text.textContent = inc.tug
      ? '族人正在拉回，资源还剩 ' + Math.round((1 - invasionProgressNow(inc)) * 100) + '%'
      : '对方已经拖走 ' + Math.round(invasionProgressNow(inc) * 100) + '%';
  }
  if (inc?.tug) startInvasionAnimation();
  updateInvasionField();
}
export function updateInvasionField() {
  const inc = activeInvasion();
  if (!inc || !inc.slotId || ui.view !== 'field') return;
  const node = document.querySelector('.resource-node[data-slot="' + inc.slotId + '"]');
  if (!node) return;
  const pos = ui.nodePositions[inc.slotId];
  const p = invasionProgressNow(inc);
  const lift = Math.round((pos?.height || node.offsetHeight || 80) * .52 * p) + 4;
  const img = node.querySelector('[data-node-resource]');
  if (img) {
    if (inc.tug) img.style.transition = 'none';
    img.style.setProperty('--raid-lift', lift + 'px');
  }
  const enemy = node.querySelector('.raid-enemy-group');
  if (enemy) enemy.style.setProperty('--raid-shift', Math.round(lift * .55) + 'px');
  const defender = node.querySelector('.raid-defender-group');
  if (defender) defender.style.setProperty('--defend-shift', Math.round(lift * .22) + 'px');
  const fill = node.querySelector('.raid-meter b');
  if (fill) fill.style.width = Math.round(p * 100) + '%';
  const text = node.querySelector('.raid-meter em');
  if (text) text.textContent = inc.tug ? '夺回中 · 我' + (inc.defenders || 0) + '/敌' + inc.enemies : (inc.source === 'friend' ? '被抢中 · 敌' + inc.enemies : '点击夺回 · 敌' + inc.enemies);
  node.classList.toggle('is-tugging', !!inc.tug);
}


export function retuneWorldTug(world, delta) {
  const tug = world && world.tug;
  if (!tug) return false;
  const free = Math.max(1, idle());
  const next = clamp(1, tug.workers + delta, free);
  if (next === tug.workers) return false;
  const now = Date.now();
  const pNow = worldTugPNow(tug, now);
  const enemy = Math.max(1, tug.enemyWorkers || 1);
  const bonus = world.isFriend ? {total:0} : raidPowerBonus(tug.key);
  const net = next + bonus.total - enemy;
  let duration, win, stalemate, targetP;
  if (net === 0) {
    duration = 300; win = false; stalemate = true; targetP = pNow;
  } else {
    win = net > 0; stalemate = false; targetP = win ? 0 : 1;
    const distance = Math.max(.06, win ? pNow : 1 - pNow);
    duration = clamp(2, 4 + 20 * distance / Math.abs(net), 300);
  }
  tug.workers = next;
  tug.startP = pNow;
  tug.targetP = targetP;
  tug.start = now;
  tug.duration = duration * 1000;
  tug.end = now + duration * 1000;
  tug.win = win;
  tug.stalemate = stalemate;
  state.worldsUpdated = now;
  save();
  if (rt.worldTugTimer) clearTimeout(rt.worldTugTimer);
  rt.worldTugTimer = setTimeout(() => {
    const w = worldById(world.id);
    if (w && w.tug) resolveWorldTug(w, true);
  }, duration * 1000 + 30);
  renderModal();
  return true;
}

export function refreshWorlds(force = false) {
  const due = !state.worldsUpdated || Date.now() - state.worldsUpdated > 2 * 3600 * 1000;
  if (!due && !force) return false;
  state.worlds.forEach(world => {
    const bp = WORLD_BLUEPRINTS.find(b => b.id === world.id);
    if (!bp || world.isFriend) return;
    RESOURCES.forEach(r => {
      const base = bp.resources[r.key];
      world.resources[r.key] = Math.min(base * 2, Math.round(world.resources[r.key] + base * .18));
    });
  });
  state.worldsUpdated = Date.now();
  return true;
}
