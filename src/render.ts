// render.ts — auto-split from monolithic index.html (behavior preserved)
import { ASSETS, EXPLORES, EXPLORE_BASE, FIELD_REFRESH_MS, FIELD_SLOT_IDS, HOUSE_MAX, RESOURCES, TASKS } from './config.ts';
import { state } from './state.ts';
import { ensureCaveUnlocked, ensureHunter, grantMuralFragment } from './people.ts';
import { $, cap, clamp, fmt, foodPerPerson, gain, idle, levelClass, levelScale, popCap, remaining, requiredCrew, resourceByKey, resourceLevel, resourceSprite, rt, time, totalLabor, ui } from './core.ts';
import { worldActiveJob, worldById, worldCooldownLeft, worldGuard, worldJobCount, worldNodeSpot, worldTugPNow } from './world.ts';
import { invasionProgressNow, updateInvasionUi } from './invasion.ts';
import { houseCost, houseMaterials, jobReward, save, taskProgress } from './save.ts';
import { activeInvasion, escHtml, renderVisitOverlay, updateFriendNotify } from './online.ts';
import { carryTeamMarkup, fieldTeam, grantCollectibles, nodeMetrics, resolveNodePositions, resourceIcon, rollCollectibles, syncWorkerAnimations } from './field.ts';
import { dayKey } from './gameplay.ts';
import { renderModal } from './modal.ts';
import { close } from './actions.ts';

export const green = (label, action, data = '', disabled = false, small = false) =>
  '<button class="generic-btn' + (small ? ' small' : '') + '" data-action="' + action + '" ' + data +
  (disabled ? ' disabled' : '') + '>' + label + '</button>';
export const closeX = () => '<button class="modal-close" data-action="close" aria-label="关闭">×</button>';
export const titleBar = text => '<div class="modal-title">' + text + closeX() + '</div>';
export const costs = cost => '<div class="cost-row">' + Object.entries(cost).map(([k, v]) =>
  '<span class="cost-item" style="color:' + (state.resources[k] < v ? '#bd3e2c' : '#493c29') + '">' +
  resourceIcon(k, Math.round(clamp(30, 36 * ui.vp.u, 38))) + state.resources[k] + '/' + v + '</span>').join('') + '</div>';

export function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.style.opacity = '1';
  el.style.transform = 'translate(-50%,0)';
  clearTimeout(rt.toastTimer);
  rt.toastTimer = setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translate(-50%,-8px)';
  }, 2400);
}

export function settle(silent = false) {
  const now = Date.now(), messages = [];
  Object.entries({...state.jobs}).forEach(([slotId, job]) => {
    if (now >= job.end) {
      const slot = state.spots[slotId];
      const key = slot?.key || job.resource;
      const r = resourceByKey(key), reward = jobReward(job);
      const beforeLevel = resourceLevel(key);
      gain({[key]:reward});
      state.stats.gathers++;
      state.resourceGathers[key] = (state.resourceGathers[key] || 0) + 1;
      const afterLevel = resourceLevel(key);
      messages.push(r.name + '采集完成 +' + reward + '，30 秒后刷新');
      const seek = state.totem.seekCharges > 0;
      const dropText = grantCollectibles(rollCollectibles(.32 + (seek ? .30 : 0), Math.min(20, (job.level || beforeLevel) + (seek ? 1 : 0))));
      if (dropText) {
        messages.push('获得收藏品：' + dropText);
        if (seek) { state.totem.seekCharges--; messages.push('图腾寻宝生效，稀有掉落提升 1 档（剩余 ' + state.totem.seekCharges + ' 次）'); }
      }
      if (afterLevel > beforeLevel) messages.push(r.name + '升到 Lv.' + afterLevel);
      if (Math.random() < .05) { const muralText = grantMuralFragment(); if (muralText) messages.push('墙根下发现古画：' + muralText); }
      if (slot) {
        slot.empty = true;
        slot.respawnAt = now + FIELD_REFRESH_MS;
      }
      delete state.jobs[slotId];
    }
  });
  if (state.dragon && now < state.dragon.end) {
    if (!state.dragon.nextGiftAt) state.dragon.nextGiftAt = now + 15 * 60000 + Math.random() * 10 * 60000;
    if (now >= state.dragon.nextGiftAt) {
      const r = RESOURCES[Math.floor(Math.random() * RESOURCES.length)];
      const amount = Math.round(15 * (state.dragon.multi || 1)) + Math.floor(Math.random() * 21);
      gain({[r.key]:amount});
      messages.push('神龙从远方寄回纪念品：+' + amount + ' ' + r.name);
      if (Math.random() < .25) {
        const dropText = grantCollectibles(rollCollectibles(1, Math.max(1, (state.dragon.multi || 1) * 2), 1));
        if (dropText) messages.push('纪念品里还有收藏品：' + dropText);
      }
      state.dragon.nextGiftAt = now + 15 * 60000 + Math.random() * 10 * 60000;
    }
  }
  if (state.dragon && now >= state.dragon.end) {
    const factor = Number.isFinite(state.dragon.reward) ? state.dragon.reward :
      ((EXPLORES.find(e => e.cost === state.dragon.multi) || EXPLORES[0]).reward);
    gain({
      wood:Math.round(EXPLORE_BASE.wood * factor),
      stone:Math.round(EXPLORE_BASE.stone * factor),
      meat:Math.round(EXPLORE_BASE.meat * factor),
      egg:Math.round(EXPLORE_BASE.egg * factor)
    });
    state.stats.explores++;
    state.cave.dragonTrips = (Number(state.cave.dragonTrips) || 0) + 1;
    messages.push('神龙归来，四资源奖励×' + factor + ' 已入库');
    if (ensureCaveUnlocked()) messages.push('神龙带回了洞穴地图：新玩法「洞穴探险」已解锁！');
    const topLevel = Math.max(...RESOURCES.map(r => resourceLevel(r.key)));
    const exploreDrops = grantCollectibles(rollCollectibles(.5, topLevel, Math.min(3, 1 + Math.floor(factor / 2))));
    if (exploreDrops) messages.push('龙带回收藏品：' + exploreDrops);
    if (Math.random() < .20) { const muralText = grantMuralFragment(); if (muralText) messages.push('龙在洞壁发现了古画：' + muralText); }
    state.dragon = null;
  }
  if (messages.length) {
    save();
    if (!silent) toast(messages[messages.length - 1]);
  }
  return messages;
}

export function renderTutorial() {
  $('tutorial').classList.toggle('is-on', !state.tutorialDone);
}

export function pillText(id, value) {
  const el = $(id);
  if (!el) return;
  const text = el.querySelector('span');
  if (text) text.textContent = value;
}

export function layoutVillage() {
  if (ui.view !== 'village') return;
  const {w, h} = ui.vp;
  const SW = 640, SH = 1138;
  const wide = w / h > 0.92;
  let scale, stageW, stageH, dx, dy;
  if (wide) {
    // On wide screens, keep every landmark in view instead of cropping the village.
    const sceneTop = wide ? 380 : 232, sceneBottom = 966;
    scale = h / (sceneBottom - sceneTop);
    stageW = SW * scale;
    stageH = SH * scale;
    dx = (w - stageW) / 2;
    dy = -sceneTop * scale;
  } else {
    // Portrait keeps the original full-bleed feel; the top HUD cover hides baked-in UI.
    scale = Math.max(w / SW, h / SH);
    stageW = SW * scale;
    stageH = SH * scale;
    dx = (w - stageW) / 2;
    dy = 0;
  }
  document.documentElement.style.setProperty('--vs', scale.toFixed(4));
  document.documentElement.style.setProperty('--hud-cover', (wide ? 118 : 232 * scale) + 'px');
  document.body.classList.toggle('village-wide', wide);
  $('field-hint').style.display = (state.visitedField && !wide) ? 'none' : 'block';
  const stage = $('village-stage');
  stage.style.left = Math.round(dx) + 'px';
  stage.style.top = Math.round(dy) + 'px';
  stage.style.width = Math.round(stageW) + 'px';
  stage.style.height = Math.round(stageH) + 'px';

  document.querySelectorAll('[data-v-rect]').forEach(el => {
    const [x, y, rw, rh] = el.dataset.vRect.split(',').map(Number);
    let left = dx + x * scale, top = dy + y * scale;
    let width = rw * scale, height = rh * scale;
    width = Math.min(width, w - 8);
    height = Math.min(height, h - 8);
    left = clamp(4, left, w - width - 4);
    top = clamp(4, top, h - height - 4);
    el.style.left = Math.round(left) + 'px';
    el.style.top = Math.round(top) + 'px';
    el.style.width = Math.round(width) + 'px';
    el.style.height = Math.round(height) + 'px';
  });
  document.querySelectorAll('[data-v-box]').forEach(el => {
    const [x, y, rw, rh] = el.dataset.vBox.split(',').map(Number);
    el.style.left = Math.round(dx + x * scale) + 'px';
    el.style.top = Math.round(dy + y * scale) + 'px';
    el.style.width = Math.round(rw * scale) + 'px';
    el.style.height = Math.round(rh * scale) + 'px';
  });
  document.querySelectorAll('[data-v-anchor]').forEach(el => {
    const [x, y] = el.dataset.vAnchor.split(',').map(Number);
    const anchorX = dx + x * scale;
    const anchorY = dy + y * scale;
    el.style.left = '0px';
    el.style.top = '0px';
    const width = el.offsetWidth, height = el.offsetHeight;
    const cx = clamp(width / 2 + 6, anchorX, w - width / 2 - 6);
    const cy = clamp(height / 2 + 6, anchorY, h - height / 2 - 6);
    el.style.left = Math.round(cx) + 'px';
    el.style.top = Math.round(cy) + 'px';
  });
  const taskFace = $('task-face');
  if (taskFace) {
    const faceLeft = dx, faceRight = dx + 118 * scale;
    const faceTop = dy + 818 * scale, faceBottom = dy + 965 * scale;
    const faceW = Math.max(1, faceRight - faceLeft), faceH = Math.max(1, faceBottom - faceTop);
    const visW = Math.max(0, Math.min(faceRight, w) - Math.max(faceLeft, 0));
    const visH = Math.max(0, Math.min(faceBottom, h) - Math.max(faceTop, 0));
    const visibleRatio = visW * visH / (faceW * faceH);
    taskFace.style.display = visibleRatio > .62 ? 'none' : '';
  }
}

export function invasionOverlayMarkup(inc, progress) {
  const defenders = Math.max(0, inc.defenders || 0);
  const enemyFigures = '<img class="raid-worker" src="' + ASSETS.workerCutout.url + '" alt="" draggable="false">' +
    '<img class="raid-worker second" src="' + ASSETS.workerCutout.url + '" alt="" draggable="false">' +
    '<img class="raid-worker third" src="' + ASSETS.workerCutout.url + '" alt="" draggable="false">';
  const defenderFigures = '<img class="raid-worker" src="' + ASSETS.workerCutout.url + '" alt="" draggable="false">' +
    '<img class="raid-worker second" src="' + ASSETS.workerCutout.url + '" alt="" draggable="false">' +
    '<img class="raid-worker third" src="' + ASSETS.workerCutout.url + '" alt="" draggable="false">';
  return '<span class="raid-overlay' + (inc.tug ? ' is-tugging' : '') + (inc.tug?.reclaim ? ' is-reclaim' : '') + '" aria-hidden="true">' +
    '<span class="raid-enemy-group">' + enemyFigures + '</span>' +
    (inc.tug ? '<span class="raid-defender-group">' + defenderFigures + '</span>' : '') +
    '<span class="raid-meter"><em>' + (inc.tug ? '夺回中 · 我' + defenders + '/敌' + inc.enemies : inc.source === 'friend' ? '被抢中 · 敌' + inc.enemies + ' · ' + Math.round(progress * 100) + '%' : '点击夺回 · 敌' + inc.enemies + ' · ' + Math.round(progress * 100) + '%') + '</em>' +
    '<i><b style="width:' + Math.round(progress * 100) + '%"></b></i></span>' +
  '</span>';
}
export function renderNodes() {
  const metrics = nodeMetrics();
  const positions = resolveNodePositions(metrics);
  ui.nodePositions = positions;
  const html = FIELD_SLOT_IDS.map(id => {
    const spot = state.spots[id];
    if (!spot) return '';
    const key = spot.key, r = resourceByKey(key), pos = positions[id];
    if (!pos) return '';
    const job = state.jobs[id];
    const level = resourceLevel(key);
    const tier = levelClass(level);
    const iconSize = Math.round(pos.width * 0.68);
    const narrow = ui.vp.w < 540;
    const labelName = narrow ? r.name.slice(0, 1) : r.name;
    const invaded = activeInvasion()?.slotId === id ? activeInvasion() : null;
    const raidProgress = invaded ? invasionProgressNow(invaded) : 0;
    const raidLift = Math.round(pos.height * .52 * raidProgress) + (invaded ? 4 : 0);
    if (spot.empty && !job) {
      return '<button class="resource-node is-empty" data-action="gather" data-slot="' + id + '" data-key="' + key +
        '" aria-label="' + r.name + '刷新中" style="left:' + pos.left + 'px;top:' + pos.top +
        'px;width:' + pos.width + 'px;height:' + pos.height + 'px">' +
        '<span class="empty-pit"></span><span class="node-plaque empty-plaque' + (narrow ? ' compact' : '') + '">' + labelName +
        (narrow ? ' <b data-empty-field="' + id + '">' : ' · <b data-empty-field="' + id + '">刷新 ') +
        Math.max(0, Math.ceil((spot.respawnAt - Date.now()) / 1000)) + 's</b></span></button>';
    }
    const plaque = job ? '' : '<span class="node-plaque ' + tier + (narrow ? ' compact' : '') + '">' + labelName +
      ' Lv.' + level + '</span>';
    const timerText = job ? time(remaining(job.end)) : '';
    const crew = job ? fieldTeam(id, job, pos.width, pos.top, timerText) : '';
    const req = requiredCrew(level);
    const reqBadge = req > 1 && !narrow && !invaded ? '<span class="node-crew-req">需 ' + req + ' 人</span>' : '';
    return '<button class="resource-node' + (invaded ? ' is-invaded' : '') + '" data-action="gather" data-slot="' + id +
      '" data-key="' + key + '" data-node-level="' + level + '" aria-label="' +
      (invaded ? '夺回被抢的' + r.name : '采集' + level + '级' + r.name) + '" style="left:' + pos.left + 'px;top:' + pos.top +
      'px;width:' + pos.width + 'px;height:' + pos.height + 'px">' +
      '<span class="node-shadow"></span>' +
      '<img data-node-resource="' + key + '" data-resource-level="' + level + '" class="node-sticker ' + tier +
      (job ? ' is-carried' : '') + (invaded ? ' is-raided' : '') + '" src="' + resourceSprite(key, level) + '" alt="' + r.name +
      '" draggable="false" style="width:' + iconSize + 'px;left:' + Math.round((pos.width - iconSize) / 2) +
      'px;--s:' + levelScale(level, key) + ';' + (invaded ? '--raid-lift:' + raidLift + 'px' : '') + '">' +
      reqBadge + plaque + crew + (invaded ? invasionOverlayMarkup(invaded, raidProgress) : '') +
      '</button>';
  }).join('');
  $('nodes').innerHTML = html;
}

export function render() {
  const village = ui.view === 'village';
  document.body.classList.toggle('is-village', village);
  document.body.classList.toggle('is-field', !village);
  if (!village) document.body.classList.remove('village-wide');
  $('village-view').classList.toggle('is-on', village);
  $('field-view').classList.toggle('is-on', !village);
  $('village-controls').classList.toggle('is-on', village);
  $('field-controls').classList.toggle('is-on', !village);
  $('population').textContent = state.population + '/' + popCap();
  $('population').title = '普通族人 ' + state.population + ' · 精锐 ' + state.elites + '（折合劳力 ' + totalLabor() + ' 人）';
  const eliteChip = $('elite-chip');
  eliteChip.style.display = state.elites > 0 ? 'inline-block' : 'none';
  eliteChip.textContent = '精' + state.elites;
  eliteChip.title = '每 1 精锐 = 5 人劳力';
  $('pop-fill').style.width = Math.min(100, state.population / popCap() * 100) + '%';
  const chiefNameEl = $('chief-name');
  const guardBadge = state.stats.guardTitles > 0
    ? ' <span style="font-size:.6em;font-weight:900;color:#ffe9b0;background:#7a4a1f;border:1px solid #5c3512;border-radius:6px;padding:1px 5px;vertical-align:middle;white-space:nowrap">守家勇士' +
      (state.stats.guardTitles > 1 ? '×' + state.stats.guardTitles : '') + '</span>' : '';
  chiefNameEl.innerHTML = escHtml(state.chiefName || '酋长') + guardBadge;
  chiefNameEl.title = state.stats.guardTitles > 0
    ? '守家勇士：连续防住 3 次被抢获得 · 历史最长连守 ' + state.stats.bestStreak + ' 次' : '修改名字和头像';
  const chiefAvatarEl = $('chief-avatar');
  if (chiefAvatarEl && chiefAvatarEl.getAttribute('src') !== state.chiefAvatar) chiefAvatarEl.src = state.chiefAvatar;
  const capText = ui.vp.w < 540 && cap() >= 1000 ? (cap() / 1000).toFixed(1) + 'k' : cap();
  RESOURCES.forEach(r => pillText('hud-' + r.key, fmt(state.resources[r.key]) + '/' + capText));
  RESOURCES.forEach(r => {
    const img = document.querySelector('#hud-' + r.key + ' img');
    if (img) img.src = resourceSprite(r.key, Math.min(3, resourceLevel(r.key)));
  });
  $('v-info-love').textContent = state.love + '级';
  $('v-info-warehouse').textContent = state.warehouse + '级';
  $('house-sign').innerHTML = state.house >= HOUSE_MAX ? '满级大屋<br>人口上限1000' :
    state.house + '级大屋<br>人口上限' + popCap();
  $('love-bubble').textContent = state.population >= popCap() ? '人口上限已满，升级大屋再添人！' :
    '造人消耗 肉×' + foodPerPerson() + ' 鸟蛋×' + foodPerPerson();
  const hc = houseCost('house');
  const hm = houseMaterials(state.house + 1);
  $('v-info-house-title').textContent = state.house >= HOUSE_MAX ? '大屋已满级' :
    state.house >= 6 ? '升级大屋 · Lv.' + (state.house + 1) : '升级大屋';
  $('v-info-house-cost').textContent = state.house >= HOUSE_MAX ? '人口上限已到 1000' :
    '木×' + hc.wood + ' 石×' + hc.stone + (Object.keys(hm).length ? ' + 收藏品' : '');
  $('field-hint').style.display = (state.visitedField && !document.body.classList.contains('village-wide')) ? 'none' : 'block';
  $('idle-pill').textContent = '空闲人口:' + idle();
  renderNodes();
  renderVisitOverlay();
  const taskReady = TASKS.some(t => taskProgress(t) >= t.target && !state.claimed.includes(t.id));
  document.querySelectorAll('.task-notify').forEach(el => { el.style.display = taskReady ? 'block' : 'none'; });
  $('dragon-notify').style.display = state.dragon ? 'none' : 'block';
  if (ensureHunter()) save();
  const hunterTrack = $('hunter-track');
  if (hunterTrack) {
    const showTrack = !village && !!state.hunter.track && !state.hunter.run;
    hunterTrack.classList.toggle('is-on', showTrack);
    if (showTrack) {
      hunterTrack.style.left = state.hunter.track.left + '%';
      hunterTrack.style.top = state.hunter.track.top + '%';
    }
  }
  const totemDot = $('totem-notify');
  if (totemDot) totemDot.style.display = Date.now() >= (Number(state.totem.cooldownUntil) || 0) ? 'block' : 'none';
  const caveDot = $('cave-notify');
  if (caveDot) caveDot.style.display = state.cave.unlocked && !state.cave.run && state.cave.lastDay !== dayKey() ? 'block' : 'none';
  updateFriendNotify();
  updateInvasionUi();
  renderTutorial();
  if (ui.modal) renderModal();
  layoutVillage();
  requestAnimationFrame(syncWorkerAnimations);
}

export function centerModal(title, body, footer = '', compact = false) {
  return '<div class="modal-scrim" data-action="close"><section class="modal-card' + (compact ? ' compact' : '') +
    '" data-stop role="dialog" aria-modal="true" aria-label="' + title + '">' + titleBar(title) +
    '<div class="modal-body">' + body + '</div>' +
    (footer ? '<div class="modal-footer">' + footer + '</div>' : '') + '</section></div>';
}

export function screenModal(title, scene, body, extraClass = '') {
  return '<section class="screen-card' + (extraClass ? ' ' + extraClass : '') + '" data-stop role="dialog" aria-modal="true" aria-label="' + title + '">' +
    '<div class="screen-scene">' + scene + '</div><div class="screen-bottom">' + titleBar(title) +
    '<div class="screen-body">' + body + '</div></div></section>';
}

export function gatherPile(key) {
  return '<div class="gather-pile">' + resourceIcon(key, 112) + '</div>';
}

export function gatherCrew(key, job) {
  const sceneH = clamp(240, ui.vp.h * 0.54, 560);
  const groupW = Math.round(clamp(88, 104 * ui.vp.u, 120));
  const groupH = Math.round(groupW * 1.15);
  const left = Math.round(ui.vp.w * .50 - groupW * .24);
  const top = Math.round(sceneH * .34 - groupH * .46);
  const travel = Math.max(90, sceneH - top - groupH - 8);
  return carryTeamMarkup(key, job, left, top, groupW, travel);
}

export function worldCardHtml(world) {
  const cooling = worldCooldownLeft(world);
  const active = worldJobCount(world);
  const iconLevel = Math.min(5, Math.max(1, world.level));
  const stock = RESOURCES.map(r => '<span>' + resourceIcon(r.key, 22, iconLevel) + r.name + '<b>' +
    fmt(world.resources[r.key]) + '</b></span>').join('');
  const news = !world.isFriend && world.news && Date.now() - (world.newsAt || 0) < 30 * 60000 ? world.news : '';
  const grudgeTag = !world.isFriend && (world.grudge || 0) > 0 ? ' · <b style="color:#ffb27a">记仇×' + world.grudge + '</b>' : '';
  return '<button class="world-card photo' + (cooling ? '' : ' ready') + (world.isFriend ? ' friend-world' : '') + '" data-action="world-enter" data-id="' + world.id + '" style="background-image:linear-gradient(90deg,rgba(10,17,7,.84),rgba(10,17,7,.36) 58%,rgba(10,17,7,.78)),url("' + world.scene + '")">' +
    '<span class="world-head"><span class="world-crest" style="background:' + world.color + '">' + escHtml(world.name.slice(0, 1)) + '</span>' +
    '<span class="world-meta"><span class="world-name">' + escHtml(world.name) + ' · Lv.' + world.level + '</span>' +
    '<span class="world-tag">' + (world.isFriend ? '好友 · ' : '酋长 ') + escHtml(world.chief) + ' · ' + escHtml(world.tier) + ' · 守备 ' + worldGuard(world) + ' 人' + grudgeTag + '</span></span></span>' +
    '<span class="world-stock">' + stock + '</span>' +
    (news ? '<span style="display:block;margin:2px 0;padding:2px 6px;border-radius:6px;background:#00000055;color:#ffe6b0;font-size:clamp(9px,11px,12px);font-weight:800;text-align:left">动态：' + escHtml(news) + '</span>' : '') +
    '<span class="world-go">' + (cooling ? '休整中 ' + cooling + '秒' :
      (active ? '搬运中 ' + active + ' 处 · 可抢' : (world.isFriend ? '好友部落 · 可串门/抢夺' : '世界空闲 · 可抢'))) +
    '<em>' + (cooling ? '等待' : world.isFriend ? '进入好友部落' : '进入世界') + '</em></span></button>';
}

export function worldNodeMarkup(world, r) {
  const key = r.key, spot = worldNodeSpot(world, key), job = worldActiveJob(world, key);
  const level = job ? job.level : clamp(1, world.level, 20);
  const nw = Math.round(clamp(50, 62 * ui.vp.u, 76));
  const picked = ui.raidPick === key;
  const crew = job ? carryTeamMarkup(key, job, 0, 0, nw, nw * .95, time(remaining(job.end)), 'data-world-timer') : '';
  return '<button type="button" class="world-res-node' + (picked ? ' is-picked' : '') + (job ? ' is-hauling' : '') + (world.tug && world.tug.key === key ? ' is-pulled' : '') +
    (world.resources[key] <= 0 ? ' is-empty' : '') + '" data-action="raid-target" data-key="' + key +
    '" style="left:' + (spot.u * 100).toFixed(2) + '%;top:' + (spot.v * 100).toFixed(2) +
    '%;width:' + nw + 'px;transform:translate(-50%,-50%)">' +
    '<img class="world-res-img" src="' + resourceSprite(key, level) + '" alt="' + r.name + '" draggable="false">' +
    crew +
    '<span class="world-res-stock">' + r.name + ' <b data-world-stock="' + key + '">' + fmt(world.resources[key]) + '</b></span>' +
    '<span class="world-res-state">' + (job ? '搬运中 ' + job.workers + ' 人' : '空闲 · 守备 ' + worldGuard(world) + ' 人') + '</span>' +
    '</button>';
}

export function worldTugTop(p, tug = null, spotV = null) {
  p = clamp(0, p, 1);
  if (!tug || !Number.isFinite(spotV)) return 'calc(20% + 52% * ' + p.toFixed(4) + ')';
  const guide = clamp(20, spotV * 100, 72);
  if (tug.stalemate || Math.abs(tug.targetP - tug.startP) < .001) return guide.toFixed(2) + '%';
  if (tug.targetP < tug.startP) {
    const ratio = tug.startP > .001 ? clamp(0, p / tug.startP, 1) : 1;
    return (20 + (guide - 20) * ratio).toFixed(2) + '%';
  }
  const ratio = tug.startP < .999 ? clamp(0, (p - tug.startP) / (1 - tug.startP), 1) : 0;
  return (guide + (72 - guide) * ratio).toFixed(2) + '%';
}

export function worldTugMarkup(world) {
  const t = world.tug, r = RESOURCES.find(x => x.key === t.key);
  const now = Date.now();
  const pNow = worldTugPNow(t, now);
  const spot = worldNodeSpot(world, t.key);
  const cls = t.stalemate ? ' is-stalemate' : (t.win ? ' is-winning' : ' is-losing');
  const tx = clamp(12, spot.u * 100, 88).toFixed(1) + '%';
  const ty = clamp(16, spot.v * 100 - 6, 82).toFixed(1) + '%';
  const fresh = now - (t.marchAt || t.start || now) < 1100;
  const crewImages = (count, side) => '<div class="tug-crew ' + side + (fresh ? '' : ' is-still') + '" aria-hidden="true">' +
    Array.from({length:clamp(1, Math.round(count) || 1, 3)}, () =>
      '<img src="' + ASSETS.workerCutout.url + '" alt="" draggable="false">').join('') + '</div>';
  const marchCount = clamp(1, Math.round(t.workers) || 1, 5);
  const marchers = Array.from({length:marchCount}, (_, i) => {
    const dx = Math.round((i - (marchCount - 1) / 2) * 16);
    return '<img class="world-marcher" src="' + ASSETS.workerCutout.url + '" alt="" draggable="false" style="--dx:' +
      dx + 'px;--delay:' + (i * 45) + 'ms">';
  }).join('');
  return '<div class="world-tug' + cls + '" data-tug="1" data-tug-key="' + t.key +
    '" data-start="' + t.start + '" data-duration="' + t.duration + '" data-startp="' + t.startP +
    '" data-targetp="' + t.targetP + '" style="--tx:' + tx + ';--ty:' + ty + '">' +
    '<div class="world-tug-team mine"><span>我方</span><b>' + t.workers + ' 人</b></div>' +
    '<div class="world-tug-rope"></div>' +
    '<div class="world-tug-cargo" data-tug-cargo style="top:' + worldTugTop(pNow, t, spot.v) + '">' +
    crewImages(t.workers, 'mine') +
    '<img src="' + resourceSprite(t.key, clamp(1, world.level, 20)) + '" alt="' + r.name + '">' +
    '<span>' + r.name + '</span><i data-world-tug-timer>' + time(remaining(t.end)) + '</i>' +
    crewImages(t.enemyWorkers, 'foe') +
    '</div>' +
    (fresh ? '<div class="world-march" aria-hidden="true">' + marchers + '</div>' : '') +
    '<div class="world-tug-team foe"><span>对方</span><b>' + t.enemyWorkers + ' 人</b></div>' +
    '<div class="world-tug-note">' + (t.stalemate ? '双方小人僵持，物资停在原地' :
      (t.win ? '我方小人正往上拉，物资上行' : '对方小人正往下拖，物资下行')) + '</div></div>';
}

export function syncWorldTug() {
  const el = document.querySelector('[data-tug-cargo]');
  const world = worldById(ui.raidWorldId) || state.worlds[0];
  const t = world && world.tug;
  if (!el || !t) return;
  const spot = worldNodeSpot(world, t.key);
  const now = Date.now(), remainingMs = Math.max(0, t.end - now);
  const pNow = worldTugPNow(t, now);
  el.style.transition = 'none';
  el.style.top = worldTugTop(pNow, t, spot.v);
  requestAnimationFrame(() => {
    if (!el.isConnected) return;
    el.style.transition = 'top ' + remainingMs + 'ms linear';
    el.style.top = worldTugTop(t.targetP, t, spot.v);
  });
}

export function updateWorldTimers() {
  const now = Date.now();
  const world = worldById(ui.raidWorldId) || state.worlds[0];
  if (!world) return;
  RESOURCES.forEach(r => {
    const job = worldActiveJob(world, r.key);
    if (!job) return;
    document.querySelectorAll('[data-world-timer="' + r.key + '"]').forEach(el => {
      el.textContent = time(remaining(job.end));
    });
  });
  if (world.tug) {
    document.querySelectorAll('[data-world-tug-timer]').forEach(el => {
      el.textContent = time(remaining(world.tug.end));
    });
  }
}

