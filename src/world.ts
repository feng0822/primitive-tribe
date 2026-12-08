// world.ts — auto-split from monolithic index.html (behavior preserved)
import { RESOURCES, WORLD_BLUEPRINTS, WORLD_GROW_MS, WORLD_LANES, onlineState } from './config.ts';
import { isPlainObject, state } from './state.ts';
import { grantMuralFragment, raidPowerBonus } from './people.ts';
import { batchReward, cap, clamp, gatherSeconds, idle, resourceByKey, rt, ui } from './core.ts';
import { jobReward, save } from './save.ts';
import { escHtml, refreshOwnEconomy, startFriendRaid } from './online.ts';
import { grantCollectibles, rollCollectibles, seededRng } from './field.ts';
import { render, toast } from './render.ts';
import { renderModal } from './modal.ts';

export const worldById = id => state.worlds.find(w => w.id === id) || null;
export const worldRaidChance = (world, workers) => clamp(.18, .24 + .64 * workers / (workers + world.defense * 1.15), .93);
export const worldRaidLoot = (world, key, workers) => Math.min(world.resources[key] || 0, Math.max(8, Math.round(workers * 11 + world.level * 4)));
export const worldCooldownLeft = world => Math.max(0, Math.ceil((world.cooldownUntil - Date.now()) / 1000));
export const worldPopulation = world => Math.max(8, 6 + world.level * 2);
export const worldGuard = world => clamp(2, Math.round(world.level * 1.2 + world.defense * .35), 14);
export const worldJobLimit = world => world.level >= 7 ? 2 : 1;
export const worldJobs = world => isPlainObject(world.jobs) ? world.jobs : (world.jobs = {});
export const worldJobCount = world => Object.keys(worldJobs(world)).length;
export const worldActiveJob = (world, key) => worldJobs(world)[key] || null;
export const worldJobProgress = (job, now = Date.now()) => clamp(0, (now - job.start) / Math.max(1, job.end - job.start), 1);
export const worldNodeSpot = (world, key) => (world.spots && world.spots[key]) || {u:.18, v:.5};

export function worldSpotSet(id) {
  let seed = 0;
  for (const ch of String(id)) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const rng = seededRng(seed || 1);
  const anchors = {wood:[.16,.43], stone:[.52,.45], meat:[.30,.68], egg:[.70,.58]};
  const result = {};
  RESOURCES.forEach(r => {
    const a = anchors[r.key] || [.5,.5];
    const lane = WORLD_LANES[r.key];
    result[r.key] = {
      lane,
      u:(lane + .5) / 8,
      v:Math.min(.72, Math.max(.42, a[1] + (rng() - .5) * .10))
    };
  });
  return result;
}

export function worldTugPlan(world, key, workers, now = Date.now()) {
  const active = worldActiveJob(world, key);
  const spotV = clamp(0, worldNodeSpot(world, key).v, .9);
  const progress = active ? worldJobProgress(active, now) : 0;
  const p0 = active ? spotV + (1 - spotV) * progress : spotV;
  const enemy = active ? (active.workers || 1) : worldGuard(world);
  const bonus = world.isFriend ? {trait:0, totem:0, horn:0, total:0} : raidPowerBonus(key);
  const power = workers + bonus.total;
  const net = power - enemy;
  if (net === 0) {
    return {active, p0, enemy, net, bonus, power, startP:p0, targetP:p0, stalemate:true, win:false, duration:300};
  }
  const up = net > 0;
  const distance = Math.max(.06, up ? p0 : 1 - p0);
  const seconds = clamp(2, 4 + 20 * distance / Math.abs(net), 300);
  return {
    active, p0, enemy, net, bonus, power,
    startP:p0,
    targetP:up ? 0 : 1,
    stalemate:false,
    win:up,
    duration:Math.round(seconds * 10) / 10
  };
}

export function startWorldJob(world, now = Date.now(), forceKey = '') {
  const jobs = worldJobs(world);
  if (Object.keys(jobs).length >= worldJobLimit(world)) return false;
  let candidates = RESOURCES.map(r => r.key).filter(k => !jobs[k]);
  if (forceKey && !jobs[forceKey]) candidates = [forceKey];
  if (!candidates.length) return false;
  const key = candidates[Math.floor(Math.random() * candidates.length)];
  const crew = Math.min(worldPopulation(world), 3 + Math.floor(world.level / 3));
  const level = clamp(1, world.level, 20);
  const seconds = gatherSeconds(key, crew, 1.08, null, false);
  jobs[key] = {
    resource:key,
    workers:crew,
    level,
    start:now,
    end:now + seconds * 1000,
    reward:batchReward(key, level)
  };
  world.nextAt = now + 4000 + Math.random() * 14000;
  return true;
}

export function ensureWorldLive(world) {
  if (!world || world.isFriend || world.tug || worldCooldownLeft(world) > 0) return false;
  if (worldJobCount(world) === 0) return startWorldJob(world, Date.now());
  return false;
}

export function simulateWorldJobs(now = Date.now()) {
  let changed = false;
  state.worlds.forEach(world => {
    if (world.isFriend) return;
    const jobs = worldJobs(world);
    if (world.tug) return;
    Object.entries(jobs).forEach(([key, job]) => {
      if (!isPlainObject(job) || !Number.isFinite(job.end) || job.end > now) return;
      world.resources[key] = Math.min((WORLD_BLUEPRINTS.find(b => b.id === world.id)?.resources[key] || 1000) * 2,
        (world.resources[key] || 0) + jobReward(job));
      delete jobs[key];
      world.nextAt = now + 4000 + Math.random() * 12000;
      changed = true;
    });
    if (worldJobCount(world) < worldJobLimit(world) && now >= (world.nextAt || 0)) {
      changed = startWorldJob(world, now) || changed;
    }
    if (!world.grownAt) world.grownAt = now;
    if (now - world.grownAt >= WORLD_GROW_MS && world.level < 15) {
      const steps = Math.min(3, Math.floor((now - world.grownAt) / WORLD_GROW_MS));
      world.level = Math.min(15, world.level + steps);
      world.defense = Math.min(24, world.defense + steps);
      world.grownAt = now;
      world.news = '部落壮大到 Lv.' + world.level + '，守备变强了';
      world.newsAt = now;
      changed = true;
    }
    if (!world.nextFightAt) world.nextFightAt = now + 5 * 60000 + Math.random() * 10 * 60000;
    if (now >= world.nextFightAt) {
      world.nextFightAt = now + 8 * 60000 + Math.random() * 12 * 60000;
      const others = state.worlds.filter(w => !w.isFriend && w.id !== world.id && !w.tug);
      const target = others[Math.floor(Math.random() * others.length)];
      const keys = target ? RESOURCES.map(r => r.key).filter(k => (target.resources[k] || 0) >= 40) : [];
      if (target && keys.length) {
        const k = keys[Math.floor(Math.random() * keys.length)];
        const win = worldGuard(world) >= worldGuard(target);
        const loot = Math.min(target.resources[k], 30 + Math.floor(Math.random() * 51));
        if (win && loot > 0) {
          target.resources[k] -= loot;
          const capW = (WORLD_BLUEPRINTS.find(b => b.id === world.id)?.resources[k] || 1000) * 2;
          world.resources[k] = Math.min(capW, (world.resources[k] || 0) + loot);
          world.news = '抢了' + target.name + ' ' + loot + ' ' + resourceByKey(k).name;
          target.news = '被' + world.name + '抢走 ' + loot + ' ' + resourceByKey(k).name;
        } else {
          world.news = '去抢' + target.name + '，被守备打退了';
          target.news = '守住了' + world.name + '的抢夺';
        }
        world.newsAt = now;
        target.newsAt = now;
        changed = true;
      }
    }
  });
  if (changed) save();
  return changed;
}

export function resolveWorldTug(world, openResult = true) {
  const tug = world.tug;
  if (!tug) return false;
  world.tug = null;
  if (rt.worldTugTimer) { clearTimeout(rt.worldTugTimer); rt.worldTugTimer = 0; }
  if (world.isFriend) {
    const key = tug.key, r = RESOURCES.find(x => x.key === key);
    const reply = tug.friendResult || {};
    const win = !!reply.win && !tug.stalemate;
    const loot = Math.max(0, Math.floor(Number(reply.loot) || 0));
    let text;
    if (win) {
      state.stats.wins++;
      world.raids = (world.raids || 0) + 1;
      world.stolen = (world.stolen || 0) + loot;
      // v2：联机时服务端已加过战利品，客户端只展示并回读；仅本地调试/mock 模式才本地加。
      if (!(onlineState.db && onlineState.profileReady)) {
        state.resources[key] = Math.min(cap(), Math.max(0, Math.floor(Number(state.resources[key]) || 0)) + loot);
      }
      world.resources[key] = Number.isFinite(Number(reply.defender_remaining))
        ? Math.max(0, Math.floor(Number(reply.defender_remaining)))
        : Math.max(0, Math.floor(Number(world.resources[key]) || 0) - loot);
      if (onlineState.friendProfiles[world.friendCode]) {
        onlineState.friendProfiles[world.friendCode].resources = {...(onlineState.friendProfiles[world.friendCode].resources || {}), [key]:world.resources[key]};
      }
      text = loot > 0
        ? '好友「' + escHtml(world.name) + '」的 ' + loot + ' ' + r.name + ' 已经拖回你的仓库，云端已同步。'
        : '你拉赢了，但自己的仓库没有空间，或者对方仓库已经空了。';
      const muralText = Math.random() < .15 ? grantMuralFragment() : '';
      if (muralText) text += '<br>墙根下发现古画：' + muralText;
    } else {
      state.stats.losses++;
      world.resources[key] = Number.isFinite(Number(reply.defender_remaining))
        ? Math.max(0, Math.floor(Number(reply.defender_remaining)))
        : Math.max(0, Math.floor(Number(world.resources[key]) || 0));
      text = '好友「' + escHtml(world.name) + '」守住了仓库，这次空手而归。<br><span style="color:#8b785a;font-size:.88em">失败不掉自己的资源，' +
        escHtml(world.name) + ' 会休整 30 秒。</span>';
    }
    world.cooldownUntil = Date.now() + (win ? 45000 : 30000);
    world.nextAt = Date.now() + 3000 + Math.random() * 5000;
    state.worldsUpdated = Date.now();
    rt.raidBusy = false;
    if (onlineState.db && onlineState.profileReady) refreshOwnEconomy().catch(() => {});
    save();
    render();
    const result = {
      type:'reward', title:win ? '好友抢夺成功' : '好友守住了',
      lines:[text, win ? '这次由服务器判定胜负并扣除对方资源' : '服务器已同步这次防守结果'],
      key, amount:loot, win
    };
    if (openResult) {
      ui.modal = result;
      renderModal();
    }
    return result;
  }
  const key = tug.key, r = RESOURCES.find(x => x.key === key), job = worldJobs(world)[key];
  let win = !!tug.win && !tug.stalemate;
  let loot = 0;
  const available = (world.resources[key] || 0) + (job ? jobReward(job) : 0);
  if (win) {
    loot = Math.min(available, Math.max(8, Math.round(tug.workers * 11 + world.level * 4)));
    world.resources[key] = Math.max(0, available - loot);
    state.resources[key] = Math.min(cap(), state.resources[key] + loot);
    state.stats.wins++;
    world.stolen = (world.stolen || 0) + loot;
    world.raids = (world.raids || 0) + 1;
    world.grudge = (world.grudge || 0) + 1;
    world.revengeAt = Date.now() + 60000 + Math.random() * 120000;
    world.news = '被你抢了 ' + loot + ' ' + r.name + '，记仇中';
    world.newsAt = Date.now();
  } else {
    state.stats.losses++;
    world.resources[key] = Math.min((WORLD_BLUEPRINTS.find(b => b.id === world.id)?.resources[key] || 1000) * 2, available);
  }
  if (job) delete worldJobs(world)[key];
  world.cooldownUntil = Date.now() + (win ? 90000 : 60000);
  world.nextAt = Date.now() + 3000 + Math.random() * 8000;
  let dropText = '';
  if (win) dropText = grantCollectibles(rollCollectibles(.42, world.level, 1));
  const muralText = win && Math.random() < .15 ? grantMuralFragment() : '';
  state.worldsUpdated = Date.now();
  save();
  const result = {
    type:'reward',
    title: win ? '抢夺成功' : (tug.stalemate ? '僵持结束' : '抢夺失败'),
    lines:[
      win ? '我方 ' + tug.workers + ' 人' + (tug.powerBonus ? '（战力 ' + (tug.workers + tug.powerBonus) + '）' : '') + '把整批' + r.name + '拉回，抢到 +' + loot :
        tug.stalemate ? '双方战力持平，僵持 5 分钟，守方护住物资' :
        '我方 ' + tug.workers + ' 人' + (tug.powerBonus ? '（战力 ' + (tug.workers + tug.powerBonus) + '）' : '') + '没拉过对方 ' + tug.enemyWorkers + ' 人，整批物资被拖回',
      win ? '对方守备 ' + tug.enemyWorkers + ' 人，没守住这批资源' :
        tug.stalemate ? '战力相同，守方胜；失败不掉自己的资源' :
        '物资留在' + world.name + '；失败不掉自己的资源',
      win ? '对方记仇了，1–3 分钟内可能来报复，留点人守家' : '',
      dropText ? '获得收藏品：' + dropText : '',
      muralText ? '墙根下发现古画：' + muralText : '',
      win ? '冷却 90 秒' : '冷却 60 秒'
    ].filter(Boolean),
    key, amount:loot, win
  };
  if (openResult) {
    ui.modal = result;
    rt.raidBusy = false;
    renderModal();
  }
  return result;
}

export function settleWorldTugs(now = Date.now()) {
  let result = null;
  state.worlds.forEach(world => {
    if (world.tug && now >= world.tug.end) result = resolveWorldTug(world, ui.modal?.type === 'world');
  });
  return result;
}

export function startWorldTug(world, key, workers) {
  if (!world || world.tug || worldCooldownLeft(world) > 0) return false;
  if (world.isFriend) return startFriendRaid(world, key, workers);
  const r = RESOURCES.find(x => x.key === key), job = worldActiveJob(world, key);
  if (!r) return false;
  if (!job && (world.resources[key] || 0) <= 0) { toast('这个世界暂时没有' + r.name); return false; }
  const free = idle();
  workers = clamp(1, Math.round(workers), Math.max(1, free));
  if (!free) { toast('没有空闲族人，先等采集队回来'); return false; }
  const plan = worldTugPlan(world, key, workers);
  const now = Date.now();
  world.tug = {
    key,
    workers,
    enemyWorkers:plan.enemy,
    powerBonus:plan.bonus ? plan.bonus.total : 0,
    activeJob:!!plan.active,
    startP:plan.startP,
    targetP:plan.targetP,
    start:now,
    marchAt:now,
    end:now + plan.duration * 1000,
    duration:plan.duration * 1000,
    win:plan.win,
    stalemate:plan.stalemate
  };
  rt.raidBusy = true;
  state.worldsUpdated = now;
  save();
  if (rt.worldTugTimer) clearTimeout(rt.worldTugTimer);
  rt.worldTugTimer = setTimeout(() => {
    const w = worldById(world.id);
    if (w && w.tug) resolveWorldTug(w, true);
  }, plan.duration * 1000 + 30);
  renderModal();
  return true;
}

export function worldTugPNow(tug, now = Date.now()) {
  return clamp(0, tug.startP + (tug.targetP - tug.startP) *
    clamp(0, (now - tug.start) / Math.max(1, tug.duration), 1), 1);
}

