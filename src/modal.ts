// modal.ts — auto-split from monolithic index.html (behavior preserved)
import { ASSETS, CAVE_ROOMS, CHECKIN_REWARDS, COLLECTIBLES, EXPLORES, EXPLORE_BASE, FOOD_PER_PERSON, FRIEND_DEFAULT_AVATAR, HOUSE_CAPS, HOUSE_MATERIALS, HOUSE_MAX, HUNT_STEPS, LOVE_MAX, MURALS, MURAL_TOTAL, PEOPLE_TRAITS, RESOURCES, TASKS, TOTEM_BLESSINGS, WAREHOUSE_MAX, onlineState } from './config.ts';
import { state } from './state.ts';
import { bestLeader, guardTraitBonus, muralCompleted, raidPowerText } from './people.ts';
import { $, batchReward, canPay, cap, clamp, distanceInfo, earlyGatherWeight, fmt, foodPerPerson, gatherSeconds, idle, popCap, remaining, requiredCrew, resourceByKey, resourceLevel, resourceSprite, shortSeconds, time, totalLabor, ui } from './core.ts';
import { worldActiveJob, worldById, worldCooldownLeft, worldGuard, worldJobCount, worldTugPlan } from './world.ts';
import { invasionProgressNow, invasionSecondsLeft, invasionWorld } from './invasion.ts';
import { collectibleById, hasMaterials, houseCost, houseMaterials, jobReward, save, taskProgress } from './save.ts';
import { escHtml } from './online.ts';
import { resourceIcon, sprite, syncWorkerAnimations } from './field.ts';
import { centerModal, costs, gatherCrew, gatherPile, green, screenModal, syncWorldTug, worldCardHtml, worldNodeMarkup, worldTugMarkup } from './render.ts';
import { dayKey } from './gameplay.ts';
import { claim, close, explore, upgrade } from './actions.ts';

export function renderModal() {
  const m = ui.modal;
  if (!m) { $('modal-root').innerHTML = ''; return; }
  let html = '';
  if (m.type === 'gather') {
    const slotId = m.slot;
    const slot = state.spots[slotId];
    if (!slot) {
      html = centerModal('资源点', '<div style="padding:18px;text-align:center">资源点已失效，请返回草地重新选择。</div>', green('返回草地', 'close'));
    } else {
      const r = resourceByKey(slot.key), job = state.jobs[slotId], free = idle();
      const level = resourceLevel(slot.key), req = requiredCrew(level);
      const dist = distanceInfo(slotId);
      const leader = job ? {name:job.leaderName || '族人', trait:job.leaderTrait || ''} : bestLeader(slot.key);
      const leaderText = leader ? leader.name + '（' + ((PEOPLE_TRAITS[leader.trait] || {}).name || '无特长') + '）' : '暂无族人';
      const leaderSpeed = leader && leader.trait === slot.key ? '同资源特长，速度 +15%' : '没有匹配特长，按普通速度';
      const enough = free >= req;
      const maxFree = Math.max(1, free);
      ui.workers = Math.min(ui.workers, maxFree);
      if (ui.workers < req) ui.workers = Math.min(req, maxFree);
      const reward = batchReward(slot.key, level, ui.workers);
      const crewHint = level <= 5 ? '前期福利：超出 ' + req + ' 人后，每多 1 人本车产量 +60%（最多加 9 人）' :
        level < 12 ? '前期福利减弱中：超出 ' + req + ' 人后每多 1 人产量 +' + Math.round(60 * earlyGatherWeight(level)) + '%' :
        '人越多拖得越快，单次产量不变';
      const scene = '<div class="gather-scene"><div class="gather-tiles"><img src="' + ASSETS.gather.url +
        '" alt="菱形采集地块"></div>' + gatherPile(slot.key) + (job ? gatherCrew(slot.key, job) : '') +
        '<span class="gather-cover top"></span><span class="gather-cover bottom"></span>' +
        '<span class="gather-count" id="gather-countdown">' +
        (job ? '拖运中 ' + time(remaining(job.end)) : slot.empty ? '资源刷新中' : '资源已成熟，可以采集') + '</span></div>';
      const body = job
        ? '<div style="padding:18px 14px;text-align:center"><div style="font-size:clamp(17px,22px,23px);font-weight:900">' +
          job.workers + ' 人一起拖一车' + r.name + '</div><div class="modal-copy" style="margin:12px 0 16px">' +
          '本车共 +' + jobReward(job) + ' ' + r.name + ' · 拖到部落自动入库<br>' + crewHint + '<br>带队：' + leaderText + ' · ' + leaderSpeed + '<br>' +
          '<span style="color:#8b785a;font-size:.9em">Lv.' + level + ' 至少需要 ' + req + ' 人；起点越高、离终点越远，耗时越长</span></div>' +
          green('继续打理部落', 'close') + '</div>'
        : '<div style="padding:13px 14px;text-align:center"><div style="font-size:clamp(15px,20px,21px);font-weight:900">当前空闲人数：' + free +
          ' · 本资源 Lv.' + level + ' 需 ' + req + ' 人</div>' +
          (slot.empty ? '<div class="modal-copy" style="margin:12px 0">这块资源正在刷新，' +
            Math.max(0, Math.ceil((slot.respawnAt - Date.now()) / 1000)) + ' 秒后重新出现</div>' +
            green('继续打理部落', 'close') :
          '<div style="margin:10px 0;font-size:clamp(17px,23px,24px);font-weight:900">采集人数 <output id="worker-value" style="color:#4c9121">' +
          ui.workers + '</output> 人</div><div style="display:grid;grid-template-columns:minmax(58px,.7fr) minmax(80px,2fr) minmax(58px,.7fr);align-items:center;gap:8px">' +
          green('最少', 'worker-min', '', false, true) +
          '<input id="worker-range" type="range" min="' + Math.min(req, maxFree) + '" max="' + maxFree + '" value="' + ui.workers +
          '" aria-label="采集人数" style="width:100%;accent-color:#70b82f;cursor:pointer">' +
          green('最多', 'worker-max', '', false, true) + '</div>' +
          '<div class="modal-copy" style="margin:12px 0 14px">预计 <b id="worker-eta" style="color:#4c9121">' +
          shortSeconds(gatherSeconds(slot.key, ui.workers, undefined, leader)) + '</b> 拖完 · 本车共 +<b id="worker-reward" style="color:#bd6a1f">' +
          reward + '</b> ' + r.name + '<br><span style="color:#8b785a;font-size:.92em">当前位置：' + dist.band +
          ' · 离底部终点 ' + dist.pct + '%</span><br><span style="color:#8b785a;font-size:.92em">带队：' + leaderText +
          ' · ' + leaderSpeed + '</span><br><span style="color:#4e812a;font-size:.92em;font-weight:900">' + crewHint + '</span><br><span style="color:#8b785a;font-size:.92em">Lv.' + level +
          ' 至少 ' + req + ' 人才能拖动；低于 ' + req + ' 人会拖不动</span></div>' +
          '<div style="margin:0 0 8px;color:' + (enough ? '#4e812a' : '#bd3e2c') + ';font-weight:900">' +
          (enough ? '人手足够，可以出发' : '还差 ' + Math.max(0, req - free) + ' 人：先造人或等采集队回来') + '</div>' +
          green(enough ? '出发拖运' : '人手不足 · 拖不动', 'start-gather', 'data-slot="' + slotId + '"', !enough)) +
          '</div>';
      html = screenModal(level + '级' + r.name, scene, body);
    }
  }
  if (m.type === 'love') {
    const foodCost = foodPerPerson();
    const full = state.population >= popCap();
    const food = state.resources.meat >= foodCost && state.resources.egg >= foodCost;
    const loveFull = state.love >= LOVE_MAX;
    const loveCost = {wood:70 * state.love, stone:60 * state.love};
    const nextFood = Math.max(7, FOOD_PER_PERSON - state.love * 2);
    const scene = '<img class="scene-bg" src="' + ASSETS.love.url + '" alt="树洞中的红发女性向导" style="object-position:center 18%">' +
      '<div style="position:absolute;left:0;right:0;bottom:0;height:40px;background:linear-gradient(transparent,#29331f)"></div>' +
      '<span style="position:absolute;z-index:4;left:50%;bottom:10px;transform:translateX(-50%);padding:5px 13px;border:2px solid #f1e4ad;border-radius:999px;background:#38532ddd;color:#fff;font-size:clamp(12px,16px,17px);font-weight:900;white-space:nowrap">爱的小屋 Lv.' + state.love + ' / ' + LOVE_MAX + '</span>';
    const body = '<div style="padding:12px 16px;text-align:center">' +
      '<div style="font-size:clamp(16px,21px,22px);font-weight:900">爱的小屋 Lv.' + state.love +
      '</div><div class="modal-copy" style="margin:5px 0 10px">每升 1 级，造人食物消耗 −2<br>当前每人：肉×' + foodCost + '、鸟蛋×' + foodCost + '</div>' +
      '<div class="modal-copy" style="text-align:left">本次造人消耗：</div>' +
      costs({meat:foodCost, egg:foodCost}) +
      '<div style="margin:6px 0;color:' + (full ? '#bd3e2c' : '#4e812a') + ';font-size:clamp(14px,18px,19px);font-weight:900">' +
      (full ? '人口已满，请先升级大屋' : food ? '食物准备好了，可以迎来新族人' : '肉或鸟蛋不足，请先去采集') +
      '</div><div class="modal-copy" style="margin:8px 0 11px">当前人口 ' + state.population + '/' + popCap() +
      (state.elites ? ' · 精锐 ' + state.elites + '（劳力 ' + totalLabor() + '）' : '') + ' · 每次新增 1 人</div>' +
      green(full || !food ? '暂不能造人' : '开始造人', 'make-person', '', full || !food) +
      '<div style="margin:16px 0 8px;padding-top:12px;border-top:2px dashed #c6a86f"></div>' +
      '<div style="font-size:clamp(15px,20px,21px);font-weight:900">升级爱的小屋</div>' +
      '<div class="modal-copy" style="margin:6px 0 8px">' +
      (loveFull ? '爱的小屋已经满级，造人消耗已降到最低' :
        '升到 Lv.' + (state.love + 1) + ' 后，每人消耗降到 肉×' + nextFood + '、鸟蛋×' + nextFood) + '</div>' +
      (loveFull ? '爱的小屋已满级' : costs(loveCost) +
        green('升级爱的小屋', 'upgrade-love', '', !canPay(loveCost))) +
      '</div>';
    html = screenModal('爱的小屋', scene, body, 'love-mode');
  }
  if (m.type === 'tasks') {
    const list = TASKS.filter(t => t.type === ui.tab);
    const tabs = '<div style="display:grid;grid-template-columns:1fr 1fr;height:52px;background:#f0dca9">' +
      '<button data-action="tab" data-tab="daily" style="border:0;border-bottom:3px solid #c49b54;background:' +
      (ui.tab === 'daily' ? '#fffdf2' : '#d6b36e') + ';color:#6f4d27;font-size:clamp(15px,20px,21px);font-weight:900;cursor:pointer">部落发展</button>' +
      '<button data-action="tab" data-tab="all" style="border:0;border-bottom:3px solid #c49b54;background:' +
      (ui.tab === 'all' ? '#fffdf2' : '#d6b36e') + ';color:#6f4d27;font-size:clamp(15px,20px,21px);font-weight:900;cursor:pointer">激情挑战</button></div>';
    const rows = list.map(t => {
      const p = taskProgress(t), done = p >= t.target, claimed = state.claimed.includes(t.id), rk = Object.keys(t.reward)[0];
      return '<div class="progress-row"><div style="flex:1;min-width:0"><div class="task-name">' + t.name +
        '</div><div class="task-desc">' + t.desc + '</div></div><div class="task-progress">进度 ' + p + '/' + t.target +
        '<div style="margin-top:5px;display:flex;align-items:center;gap:4px;color:#60462c">' + resourceIcon(rk, 26) +
        Object.values(t.reward)[0] + '</div></div>' + (claimed ? '<span style="width:72px;color:#8d8067;font-size:clamp(12px,16px,17px);font-weight:900;text-align:center">已领取</span>' :
        green(done ? '领取' : '未完成', 'claim', 'data-id="' + t.id + '"', !done, true)) + '</div>';
    }).join('');
    html = centerModal('成就', tabs + rows, '领取奖励后可在次日重置部落发展任务');
  }
  if (m.type === 'warehouse') {
    const full = state.warehouse >= WAREHOUSE_MAX, cost = houseCost('warehouse');
    const resources = '<div style="padding:12px 14px 6px"><div style="text-align:center;font-size:clamp(16px,21px,21px);font-weight:900">我的资源</div>' +
      '<div style="margin-top:3px;text-align:center;color:#7b6544;font-size:clamp(11px,13px,14px);font-weight:900">仓库 Lv.' + state.warehouse + ' / ' + WAREHOUSE_MAX + ' · 容量上限 ' + cap() + '</div>' +
      '<div style="margin-top:2px;text-align:center;color:#8d7a58;font-size:clamp(10px,12px,13px);font-weight:800">升级只消耗木材和石头，不消耗收藏品</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:9px 14px;margin-top:10px">' +
      RESOURCES.map(r => '<div style="display:flex;align-items:center;gap:6px;min-width:0">' + resourceIcon(r.key, Math.round(clamp(30, 38 * ui.vp.u, 40))) +
        '<div style="flex:1;min-width:0"><div style="height:19px;padding:2px;border:2px solid #66553b;border-radius:10px;background:#4d4232"><div style="width:' +
        Math.min(100, state.resources[r.key] / cap() * 100) + '%;height:11px;border-radius:6px;background:#83c93e"></div></div>' +
        '<div style="margin-top:2px;color:#6f5838;font-size:clamp(9px,12px,13px);font-weight:900;white-space:nowrap">' + r.name + ' ' +
        fmt(state.resources[r.key]) + '/' + cap() + '</div></div></div>').join('') +
      '</div><div style="margin:14px 0 8px;text-align:center;font-size:clamp(16px,21px,21px);font-weight:900">我的收藏品</div></div>';
    const spriteW = ui.vp.w < 420 ? 48 : 72;
    const collection = '<div class="warehouse-collection" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:0 14px 8px">' +
      COLLECTIBLES.map(c => {
        const count = state.collectibles[c.id] || 0, owned = count > 0;
        const sx = c.col ? 330 : 52, sy = 390 + c.row * 108;
        const useLevels = [7,8,9,10].filter(l => HOUSE_MATERIALS[l] && HOUSE_MATERIALS[l][c.id]);
        return '<div style="display:flex;align-items:center;gap:5px;min-width:0;height:68px;padding:5px;border:2px solid ' +
          (owned ? '#c18b32' : '#d2c39d') + ';border-radius:9px;background:' + (owned ? '#fff0b5' : '#eee6d1') +
          ';opacity:' + (owned ? '1' : '.66') + '">' +
          '<div style="position:relative;flex:none;width:' + spriteW + 'px;height:58px">' + sprite('warehouse', sx, sy, 84, 82, spriteW, 58) +
          '<span style="position:absolute;left:-4px;top:-4px;min-width:20px;padding:1px 5px;border:1px solid #f6e4b7;border-radius:7px;background:' +
          (owned ? '#c98a32' : '#b24a32') + ';color:#fff8df;font-size:11px;font-weight:900;line-height:1.2;text-align:center">' + count + '</span></div>' +
          '<div style="min-width:0;color:#76522c;font-size:clamp(10px,13px,14px);font-weight:900;line-height:1.2">' + c.name +
          '<div style="margin-top:3px;color:' + (owned ? '#6c8f2d' : '#9b7a4d') + ';font-size:clamp(9px,11px,12px)">' +
          (owned ? '已收藏' : '尚未获得') + (useLevels.length ? ' · 大屋 Lv.' + useLevels.join('/') + ' 材料' : '') + '</div>' +
          '<div style="margin-top:1px;color:#a28761;font-size:clamp(8px,10px,11px);font-weight:700">' + c.rarity + ' · 采集/探索/抢夺掉落</div></div></div>';
      }).join('') + '</div>';
    html = centerModal('仓库', '<div class="warehouse-body">' + resources + collection + '</div>',
      '<div class="modal-copy" style="margin-bottom:6px;text-align:center;font-size:clamp(10px,12px,13px)">壁画碎片 ' + state.mural.pieces + '/' + MURAL_TOTAL +
      ' · 已拼成 ' + muralCompleted() + '/6 幅</div>' + green('查看壁画图鉴', 'mural', '', false, true) +
      (full ? '<div class="modal-copy" style="margin-top:6px">仓库已经升至满级</div>' : costs(cost) + green('升级仓库', 'upgrade-warehouse', '', !canPay(cost))));
  }
  if (m.type === 'house') {
    const full = state.house >= HOUSE_MAX, cost = houseCost('house');
    const target = Math.min(HOUSE_MAX, state.house + 1);
    const nextCap = full ? popCap() : HOUSE_CAPS[target - 1];
    const mats = full ? {} : houseMaterials(target);
    const matKeys = Object.keys(mats);
    const canUpgrade = !full && canPay(cost) && hasMaterials(mats);
    const artW = Math.round(clamp(210, 260 * ui.vp.u, 280));
    const artH = Math.round(artW * .86);
    const art = '<div style="width:' + artW + 'px;height:' + artH + 'px;margin:0 auto;overflow:hidden;border:2px solid #d8b06c;border-radius:14px;background:#d8c28e">' +
      '<img src="https://aka.doubaocdn.com/s/xLc3SPjRtf" alt="兽骨大屋模型" draggable="false" style="width:100%;height:100%;object-fit:cover;object-position:center 50%;display:block"></div>';
    const matRows = matKeys.length ? '<div style="margin:8px 0 4px;text-align:left"><div style="text-align:center;color:#8a5a2b;font-size:clamp(11px,14px,15px);font-weight:900">升到 Lv.' +
      target + ' 还需要这些收藏品</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:7px">' +
      matKeys.map(id => {
        const c = collectibleById(id), have = state.collectibles[id] || 0, need = mats[id];
        const sx = c.col ? 330 : 52, sy = 390 + c.row * 108;
        return '<div style="display:flex;align-items:center;gap:5px;min-width:0;padding:4px 5px;border:2px solid ' +
          (have >= need ? '#75a33a' : '#c78252') + ';border-radius:8px;background:' + (have >= need ? '#eef7d8' : '#f7e3cd') + '">' +
          '<span style="position:relative;flex:none;width:34px;height:34px;overflow:hidden">' + sprite('warehouse', sx, sy, 84, 82, 34, 34) + '</span>' +
          '<span style="min-width:0;color:#6f4c2b;font-size:clamp(10px,12px,13px);font-weight:900;line-height:1.15">' + c.name +
          '<br><span style="color:' + (have >= need ? '#4e812a' : '#b1482f') + '">已有 ' + have + ' / 需要 ' + need + '</span></span></div>';
      }).join('') + '</div></div>' : '';
    const eliteReady = state.eliteUnlocked || state.population >= 1000;
    const eliteBlock = '<div style="margin:12px 0 2px;padding:10px 10px 8px;border:2px solid #d0b06e;border-radius:11px;background:#f8edc9;text-align:left">' +
      '<div style="text-align:center;color:#6c4a26;font-size:clamp(12px,15px,16px);font-weight:900">精锐置换</div>' +
      '<div class="modal-copy" style="margin:4px 0;font-size:clamp(10px,12px,13px);text-align:center">' +
      (eliteReady ? '已解锁：5 个普通小人 → 1 个精锐，精锐按 5 人劳力计算' :
        '普通人口到达 1000 人后解锁；1 精锐 = 5 小人劳力') + '</div>' +
      '<div style="display:flex;align-items:center;justify-content:center;gap:8px;margin:6px 0 5px;color:#6d4c2b;font-size:clamp(11px,13px,14px);font-weight:900">' +
      '<span>小人 ' + state.population + '</span><span style="color:#a2763c">→</span><span>精锐 ' + state.elites +
      '</span><span style="color:#8b785a;font-size:.88em">（劳力 ' + totalLabor() + '）</span></div>' +
      green(eliteReady ? (state.population < 5 ? '至少留 5 个小人' : '置换 1 精锐') : '人口未到 1000', 'make-elite', '',
        !eliteReady || state.population < 5) + '</div>';
    const body = '<div style="padding:12px 14px;text-align:center"><div style="width:100%;height:' +
      Math.round(artH + 12) + 'px;display:flex;align-items:center;justify-content:center">' + art +
      '</div><div style="font-size:clamp(17px,24px,24px);font-weight:900">大屋 Lv.' + state.house + ' / ' + HOUSE_MAX +
      '</div><div class="modal-copy" style="margin:8px 0">当前人口 ' + state.population + '/' + popCap() +
      (full ? ' · 满级人口 1000 人' : '<br>升到 Lv.' + target + ' 后人口上限 ' + nextCap + ' 人') +
      (state.elites ? '<br>精锐 ' + state.elites + ' 个 · 折合劳力 ' + totalLabor() + ' 人' : '') +
      '</div>' + (full ? '<div style="margin:8px 0;color:#4e812a;font-weight:900">大屋已经升至满级</div>' : costs(cost) + matRows +
        '<div style="margin:6px 0 10px;color:' + (canUpgrade ? '#4e812a' : '#a95535') + ';font-size:clamp(10px,12px,13px);font-weight:900">' +
        (canUpgrade ? '资源与收藏品齐全，可以升级' : '缺资源或缺收藏品：去采集、探索或抢夺邻居') + '</div>' +
        green('升级大屋', 'upgrade-house', '', !canUpgrade)) + eliteBlock +
        '<div style="margin:9px 0 2px">' + green('查看族人名册 · ' + state.people.length + ' 人', 'people', '', false, true) + '</div></div>';
    html = centerModal('大屋', body);
  }
  if (m.type === 'people') {
    const keys = Object.keys(PEOPLE_TRAITS);
    const counts = Object.fromEntries(keys.map(k => [k, 0]));
    state.people.forEach(p => { if (counts[p.trait] !== undefined) counts[p.trait]++; });
    const cards = '<div class="trait-grid">' + keys.map(k => {
      const t = PEOPLE_TRAITS[k];
      return '<div class="trait-card"><span class="trait-mark">' + t.mark + '</span><b>' + t.name +
        '</b><span class="trait-count">' + counts[k] + '</span><small>' + t.desc + '</small></div>';
    }).join('') + '</div>';
    const visible = state.people.slice(0, 80);
    const rows = visible.map(p => {
      const t = PEOPLE_TRAITS[p.trait] || {};
      return '<div class="person-row"><span class="person-mark">' + (t.mark || '人') + '</span><span class="person-name">' +
        p.name + '</span><span class="person-trait">' + (t.name || '无特长') + '</span></div>';
    }).join('') || '<div class="modal-copy" style="grid-column:1/-1;text-align:center">还没有族人，去大屋造人</div>';
    const more = state.people.length > 80 ? '<div class="modal-copy" style="grid-column:1/-1;text-align:center">还有 ' + (state.people.length - 80) + ' 位未显示</div>' : '';
    html = centerModal('族人名册', '<div style="padding:9px 12px 6px;text-align:center;color:#7b6544;font-size:clamp(11px,13px,14px);font-weight:900">共 ' +
      state.people.length + ' 位族人 · 每位 1 个特长 · 采集时自动选同资源特长带队</div>' + cards +
      '<div class="people-list">' + rows + more + '</div>' +
      '<div class="modal-copy" style="padding:0 12px 10px;text-align:center;font-size:clamp(10px,12px,13px)">特长加成：同资源采集 +15%；“守夜”被抢时额外 +1 个临时防守位。' +
      '</div>', green('关闭', 'close'));
  }
  if (m.type === 'totem') {
    const now = Date.now();
    const cooldown = Math.max(0, Number(state.totem.cooldownUntil || 0) - now);
    const activeName = state.totem.active ? (TOTEM_BLESSINGS.find(b => b.kind === state.totem.active) || {}).name || '' : '';
    const activeUntil = Math.max(0, Number(state.totem.until || 0) - now);
    const cards = TOTEM_BLESSINGS.map(b => {
      const affordable = canPay(b.cost);
      const activeNow = state.totem.active === b.kind && Number(state.totem.until) > now;
      const extra = b.kind === 'guard' && state.totem.guardCharge > 0 ? '已充能：下一次被抢 +' + state.totem.guardCharge + ' 人' :
        b.kind === 'seek' && state.totem.seekCharges > 0 ? '剩余 ' + state.totem.seekCharges + ' 次稀有提升' : '';
      const disabled = cooldown > 0 || activeNow || !affordable;
      return '<div class="totem-card ' + (activeNow ? 'is-active' : '') + '"><div class="totem-head"><span class="totem-mark">' +
        b.mark + '</span>' + b.name + '</div><div class="totem-desc">' + b.desc + (extra ? '<br><b style="color:#4c7d1e">' + extra + '</b>' : '') +
        '</div><div class="totem-state"><span>' + Object.entries(b.cost).map(([k, v]) =>
          '<span style="margin-right:8px;color:' + (state.resources[k] >= v ? '#6d8b3d' : '#b1482f') + '">' + resourceByKey(k).name + ' ' + state.resources[k] + '/' + v + '</span>').join('') +
        '</span>' + green(activeNow ? '生效中' : '祈愿', 'totem-buy', 'data-kind="' + b.kind + '"', disabled, true) + '</div></div>';
    }).join('');
    const status = activeName && activeUntil > 0 ? '当前：' + activeName + ' · 剩余 ' + time(activeUntil / 1000) :
      (cooldown > 0 ? '图腾冷却中，还要等 ' + time(cooldown / 1000) : '图腾已经准备好，选一个祈愿');
    html = centerModal('图腾祈愿', '<div style="padding:9px 12px 8px;text-align:center;color:#7b6544;font-size:clamp(11px,13px,14px);font-weight:900">' +
      status + '</div><div class="totem-grid">' + cards + '</div>' +
      '<div class="modal-copy" style="padding:0 12px 12px;text-align:center;font-size:clamp(10px,11px,12px)">图腾持续 10 分钟，祈愿后进入 10 分钟冷却。' +
      '<br>丰收只加速采集；守夜只加下一次防守；寻宝只影响接下来 3 次采集掉落。</div>', green('关闭', 'close'));
  }
  if (m.type === 'hunt') {
    const h = state.hunter, run = h.run;
    let body;
    if (run) {
      const step = HUNT_STEPS[run.step] || HUNT_STEPS[HUNT_STEPS.length - 1];
      const pct = Math.round((Number(run.step) || 0) / HUNT_STEPS.length * 100);
      body = '<div style="padding:12px 12px 10px"><div style="display:flex;align-items:center;justify-content:space-between;gap:8px;color:#5b4626;font-size:clamp(12px,14px,15px);font-weight:900">' +
        '<span>追踪第 ' + (Math.min(HUNT_STEPS.length, (Number(run.step) || 0) + 1)) + ' / ' + HUNT_STEPS.length + ' 步</span><span class="hunt-score">判断分 ' + (Number(run.score) || 0) + '</span></div>' +
        '<div style="height:10px;margin:7px 0 12px;border:2px solid #d5b176;border-radius:99px;background:#4d4232;overflow:hidden"><i style="display:block;width:' + pct +
        '%;height:100%;background:#83c93e;border-radius:99px"></i></div><div class="hunt-steps"><div style="padding:10px 11px;border:2px solid #c8a66b;border-radius:11px;background:#fff8df;color:#5b4626;font-size:clamp(14px,17px,17px);font-weight:900;line-height:1.5">' +
        step.prompt + '</div>' + step.options.map((o, i) => '<button class="hunt-choice" data-action="hunt-step" data-index="' + i +
        '"><b>' + o.label + '</b><small>' + o.desc + '</small></button>').join('') + '</div>' +
        '<div class="modal-copy" style="margin:9px 0 0;text-align:center;font-size:clamp(10px,11px,12px)">判断分达到 2 分才算成功；选错不会立刻失败，但会少分。</div></div>';
    } else if (h.lastResult && !h.track) {
      body = '<div style="padding:16px 14px;text-align:center"><div style="font-size:clamp(18px,24px,25px);font-weight:900;color:#5b4626">上次追踪</div>' +
        '<div class="modal-copy" style="margin:10px 0 14px;line-height:1.6">' + h.lastResult + '</div>' +
        '<div class="modal-copy" style="margin-bottom:12px;font-size:clamp(10px,12px,13px)">下一次脚印约 ' + time(Math.max(0, Math.ceil(((Number(h.nextAt) || Date.now()) - Date.now()) / 1000))) + ' 后出现</div>' +
        '</div>';
    } else {
      const canStart = !!h.track && idle() >= 3 && state.resources.meat >= 10;
      body = '<div style="padding:16px 14px;text-align:center"><div style="font-size:clamp(20px,26px,27px);font-weight:900;color:#5b4626">草地上有新鲜脚印</div>' +
        '<div class="modal-copy" style="margin:8px 0 12px;line-height:1.6">派 3 个空闲族人追踪野猪。<br>做 3 次判断，判断分 2 分以上就成功。<br>需要 10 肉做干粮；失败不损失资源。</div>' +
        '<div style="display:flex;justify-content:center;gap:10px;margin:6px 0 12px;color:#6d8b3d;font-weight:900">空闲 ' + idle() + ' 人 · 肉 ' + state.resources.meat + '</div>' +
        green(canStart ? '派 3 人追踪' : (h.track ? '人手/干粮不足' : '还没有脚印'), 'hunt-start', '', !canStart) + '</div>';
    }
    html = centerModal('猎人追踪', body, green('关闭', 'close'));
  }
  if (m.type === 'cave') {
    const c = state.cave;
    const usedToday = c.lastDay === dayKey();
    const tripPct = Math.min(100, Math.round((Number(c.dragonTrips) || 0) / 3 * 100));
    let body;
    if (!c.unlocked) {
      body = '<div style="padding:16px 14px;text-align:center"><div style="font-size:clamp(20px,26px,27px);font-weight:900;color:#5b4626">洞穴还没找到</div>' +
        '<div class="modal-copy" style="margin:9px 0 12px;line-height:1.6">神龙探索 3 次后，会带回一张洞穴地图。<br>当前探索进度：' + Math.min(3, Number(c.dragonTrips) || 0) + ' / 3</div>' +
        '<div style="height:12px;margin:0 auto 14px;max-width:280px;border:2px solid #b59a6d;border-radius:99px;background:#4d4232;overflow:hidden"><i style="display:block;width:' +
        tripPct + '%;height:100%;background:#83c93e"></i></div></div>';
    } else if (c.run) {
      const room = CAVE_ROOMS[c.run.step] || CAVE_ROOMS[CAVE_ROOMS.length - 1];
      const pct = Math.round((Number(c.run.step) || 0) / CAVE_ROOMS.length * 100);
      body = '<div style="padding:12px 12px 10px"><div style="display:flex;align-items:center;justify-content:space-between;gap:8px;color:#5b4626;font-size:clamp(12px,14px,15px);font-weight:900">' +
        '<span>洞穴第 ' + (Math.min(CAVE_ROOMS.length, (Number(c.run.step) || 0) + 1)) + ' / ' + CAVE_ROOMS.length + ' 间</span><span class="hunt-score">判断分 ' + (Number(c.run.score) || 0) + '</span></div>' +
        '<div style="height:10px;margin:7px 0 12px;border:2px solid #d5b176;border-radius:99px;background:#4d4232;overflow:hidden"><i style="display:block;width:' + pct +
        '%;height:100%;background:#83c93e;border-radius:99px"></i></div><div class="cave-room"><div style="font-size:clamp(16px,20px,21px);font-weight:900;color:#5b4626">' +
        room.title + '</div><div class="modal-copy" style="margin:5px 0 0;font-size:clamp(12px,14px,15px);line-height:1.55">' + room.desc + '</div><div class="cave-choices">' +
        room.options.map((o, i) => '<button class="hunt-choice" data-action="cave-step" data-index="' + i + '"><b>' + o.label +
        '</b><small>' + o.desc + '</small></button>').join('') + '</div></div>' +
        '<div class="modal-copy" style="margin:9px 0 0;text-align:center;font-size:clamp(10px,11px,12px)">判断分达到 2 分成功；失败不损失资源，但今天的机会会用掉。</div></div>';
    } else {
      const canStart = usedToday === false && idle() >= 5 && state.resources.meat >= 30 && !c.run;
      body = '<div style="padding:15px 14px;text-align:center"><div style="font-size:clamp(20px,26px,27px);font-weight:900;color:#5b4626">洞穴探险</div>' +
        '<div class="modal-copy" style="margin:8px 0 10px;line-height:1.6">每天 1 次。派 5 个空闲族人，带 30 肉做火把和干粮。<br>穿过 3 间石室，判断分 2 分以上成功。<br>成功四资源 +15~30，还可能带回琥珀。</div>' +
        (c.lastResult ? '<div class="modal-copy" style="margin:8px auto 10px;padding:8px;border:2px solid #d5b176;border-radius:9px;background:#fbf2d8;color:#7b6544;text-align:left">上次：' + c.lastResult + '</div>' : '') +
        '<div style="display:flex;justify-content:center;gap:10px;margin:7px 0 12px;color:' + (canStart ? '#6d8b3d' : '#b1482f') + ';font-weight:900">' +
        (usedToday ? '今天已探险 · 明天再来' : '空闲 ' + idle() + ' 人 · 肉 ' + state.resources.meat) + '</div>' +
        green(usedToday ? '今天已探险' : canStart ? '进洞探险' : '人手/肉不足', 'cave-start', '', !canStart) + '</div>';
    }
    html = centerModal('洞穴探险', body, green('关闭', 'close'));
  }
  if (m.type === 'mural') {
    const pieces = Math.max(0, Math.floor(Number(state.mural.pieces) || 0));
    const completed = muralCompleted();
    const pct = Math.round(pieces / MURAL_TOTAL * 100);
    const cards = MURALS.map((mu, i) => {
      const filled = Math.max(0, Math.min(2, pieces - i * 2));
      const done = filled >= 2;
      return '<div class="mural-card ' + (done ? 'is-complete' : '') + '"><div class="mural-name">' + (i + 1) + '. ' + mu.name +
        '</div><div class="mural-story">' + (done ? mu.story : '还差 ' + (2 - filled) + ' 片碎片') + '</div><div class="mural-slots">' +
        [0,1].map(s => '<div class="mural-slot ' + (s < filled ? 'filled' : '') + '">' + (s < filled ? '片' : '·') + '</div>').join('') +
        '</div><div class="modal-copy" style="margin:6px 0 0;font-size:clamp(9px,10px,11px);color:' + (done ? '#4c7d1e' : '#8b785a') + '">' +
        (done ? resourceByKey(mu.key).name + '采集永久 +2%' : '碎片 ' + filled + '/2') + '</div></div>';
    }).join('');
    html = centerModal('远古壁画图鉴', '<div style="padding:11px 12px 6px;text-align:center"><div style="font-size:clamp(14px,17px,17px);font-weight:900;color:#5b4626">碎片 ' +
      pieces + ' / ' + MURAL_TOTAL + ' · 已拼成 ' + completed + ' / 6 幅</div><div style="height:12px;margin:8px auto 0;max-width:300px;border:2px solid #b59a6d;border-radius:99px;background:#4d4232;overflow:hidden">' +
      '<i style="display:block;width:' + pct + '%;height:100%;background:linear-gradient(90deg,#c8a34a,#83c93e)"></i></div></div>' +
      '<div class="mural-grid">' + cards + '</div><div class="modal-copy" style="padding:0 12px 10px;text-align:center;font-size:clamp(10px,11px,12px)">' +
      '碎片来源：采集 5% · 神龙归来 20% · 抢夺成功 15%。每拼成一幅，对应资源采集永久 +2%。</div>', green('关闭', 'close'));
  }
  if (m.type === 'dragon') {
    const d = state.dragon;
    const selected = EXPLORES.find(e => e.cost === ui.exploreMulti) || EXPLORES[0];
    const preview = Object.fromEntries(RESOURCES.map(r => [r.key, Math.min(cap(), Math.round(EXPLORE_BASE[r.key] * selected.reward))]));
    const scene = '<img class="scene-bg" src="' + ASSETS.dragon.url + '" alt="橙色幼龙趴在石台上" style="object-position:center 40%">' +
      '<div style="position:absolute;left:0;right:0;bottom:0;height:42px;background:linear-gradient(transparent,#29331f)"></div>' +
      '<span id="dragon-status" style="position:absolute;z-index:4;left:50%;bottom:10px;transform:translateX(-50%);width:min(330px,72%);padding:6px 10px;border:2px solid #f1e4ad;border-radius:999px;background:#38532ddd;color:#fff;font-size:clamp(12px,17px,18px);font-weight:900;text-align:center">' +
      (d ? '探索中 · ' + time(remaining(d.end)) : '带上食物，出去探索吧！') + '</span>';
    const topLevel = Math.max(...RESOURCES.map(r => resourceLevel(r.key)));
    const body = '<div style="padding:11px 12px;text-align:center"><div class="modal-copy">资源最高等级 Lv.' +
      topLevel + ' / 20</div><div style="display:grid;grid-template-columns:repeat(5,1fr);gap:5px;margin:10px 0 10px">' +
      EXPLORES.map(e => '<button data-action="select-explore" data-multi="' + e.cost + '" ' + (d ? 'disabled' : '') +
        ' style="min-height:80px;padding:5px 2px;border:3px solid ' + (selected.cost === e.cost ? '#5c9b27' : '#888276') +
        ';border-radius:9px;background:' + (selected.cost === e.cost ? '#ffe282' : '#d8d5c9') +
        ';color:#725133;font-size:clamp(10px,15px,16px);font-weight:900;line-height:1.2;cursor:' + (d ? 'not-allowed' : 'pointer') + '">' +
        e.name + '<br><span style="font-size:clamp(8px,11px,12px)">四资源</span><br>×' + e.reward + '</button>').join('') +
      '</div><div class="modal-copy" style="margin-bottom:5px">消耗肉、鸟蛋各 ' + 30 * selected.cost +
      ' · 预计 木+' + preview.wood + ' 石+' + preview.stone + ' 肉+' + preview.meat + ' 蛋+' + preview.egg +
      '<br><span style="color:#8b785a;font-size:.9em">按当前仓库上限 ' + cap() + ' 结算，超出部分会浪费</span></div>' +
      '<div class="modal-copy" style="margin-bottom:10px;color:#4e812a;font-weight:900">越久越划算：8 小时四资源 ×18，食物只多 5 倍</div>' +
      (d ? '<div class="modal-copy" style="margin-bottom:8px;color:#8b785a;font-size:.9em">龙外出期间：草地脚印更频繁，每 15–25 分钟还会寄回一份纪念品</div>' : '') +
      green(d ? '探索中…' : '开始探索', 'start-explore', '', !!d) + '</div>';
    html = screenModal('龙', scene, body);
  }
  if (m.type === 'checkin') {
    const streak = Math.max(1, state.checkin.streak || 1);
    const idx = (streak - 1) % 7;
    const cells = CHECKIN_REWARDS.map((r, i) => {
      const done = i < idx, today = i === idx;
      return '<div style="padding:6px 4px;border:2px solid ' + (today ? '#5c9b27' : done ? '#b9ad8d' : '#888276') +
        ';border-radius:9px;background:' + (today ? '#ffe282' : done ? '#e7e2cf' : '#d8d5c9') +
        ';text-align:center;font-size:clamp(9px,12px,13px);font-weight:900;color:#725133;line-height:1.3' +
        (i === 6 ? ';grid-column:span 2' : '') + '">第' + (i + 1) + '天<br><span style="font-size:.9em">' + r.label + '</span><br>' +
        '<span style="color:' + (today ? '#4e812a' : '#8b785a') + '">' + (today ? '今天已领' : done ? '已领' : '待领') + '</span></div>';
    }).join('');
    html = centerModal('每日签到',
      '<div class="modal-copy" style="text-align:center;margin-bottom:8px">已连签 <b style="color:#bd6a1f">' + streak + '</b> 天 · 奖励已自动放入仓库</div>' +
      '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;padding:0 2px">' + cells + '</div>' +
      '<p class="modal-copy" style="text-align:center;margin-top:8px;color:#8b785a;font-size:.9em">连续签到第 7 天送巨大獠牙，之后重新循环；断签从第 1 天重新算。明天回来领第 ' + (idx + 2 > 7 ? 1 : idx + 2) + ' 天。</p>',
      green('继续游戏', 'close'), true);
  }
  if (m.type === 'raid') {
    const friends = state.worlds.filter(w => w.isFriend);
    const friendLine = friends.length
      ? '<div class="modal-copy" style="padding:2px 14px 4px;text-align:center;color:#4e812a;font-weight:900">好友部落：' + friends.length + ' 个 · 可串门、可异步抢夺</div>'
      : '';
    html = centerModal('邻居部落',
      friendLine + '<div class="world-list">' + state.worlds.map(worldCardHtml).join('') + '</div>',
      '<div class="modal-copy" style="padding:0 14px 6px;text-align:center">邻居是本地模拟；好友部落来自 CloudBase 云同步<br>' +
      (onlineState.profileReady ? green('管理好友', 'friends', '', false, true) : '点“好友”先连接云同步，再添加好友') + '</div>');
  }
  if (m.type === 'world') {
    const world = worldById(ui.raidWorldId) || state.worlds[0];
    const cooling = worldCooldownLeft(world);
    m.cooldownUntil = cooling > 0 ? world.cooldownUntil : 0;
    if (world.tug) {
      ui.raidPick = world.tug.key;
      ui.raidWorkers = world.tug.workers;
    } else {
      const bestKey = RESOURCES.reduce((best, r) => {
        const score = (world.resources[r.key] || 0) + (worldActiveJob(world, r.key) ? 40 : 0);
        const bestScore = (world.resources[best.key] || 0) + (worldActiveJob(world, best.key) ? 40 : 0);
        return score > bestScore ? r : best;
      }, RESOURCES[0]).key;
      if (!(world.resources[ui.raidPick] > 0) && !worldActiveJob(world, ui.raidPick)) ui.raidPick = bestKey;
    }
    const pick = RESOURCES.find(r => r.key === ui.raidPick);
    ui.raidWorkers = clamp(1, ui.raidWorkers, Math.max(1, idle()));
    const plan = worldTugPlan(world, ui.raidPick, ui.raidWorkers);
    const activeJob = plan.active;
    const ownFull = state.resources[ui.raidPick] >= cap();
    const iconLevel = Math.min(5, Math.max(1, world.level));
    const nodes = RESOURCES.map(r => worldNodeMarkup(world, r)).join('');
    const fieldBg = ASSETS.field.url;
    const scene = '<div class="world-field"><img class="world-field-bg" src="' + fieldBg + '" alt="邻居草地" draggable="false">' +
      '<div class="world-cols">' + '<span></span>'.repeat(8) + '</div><div class="world-field-shade"></div>' +
      '<div class="world-banner"><span class="world-crest" style="background:' + world.color + '">' + escHtml(world.name.slice(0, 1)) + '</span>' +
      '<div><div class="world-banner-name">' + escHtml(world.name) + '</div><div class="world-banner-sub">' + (world.isFriend ? '好友 · ' : '酋长 ') + escHtml(world.chief) + ' · Lv.' + world.level +
      ' · 守备 ' + worldGuard(world) + ' 人 · 搬运 ' + worldJobCount(world) + ' 处</div></div>' +
      '<div class="world-defense">已被抢<br><b style="font-size:1.35em">' + world.raids + '</b></div></div>' +
      '<div class="world-node-layer">' + nodes + '</div>' + (world.tug ? worldTugMarkup(world) : '') + '</div>';
    const targets = RESOURCES.map(r => {
      const job = worldActiveJob(world, r.key), empty = (world.resources[r.key] || 0) <= 0 && !job;
      return '<button class="world-target' + (ui.raidPick === r.key ? ' is-on' : '') + '" data-action="raid-target" data-key="' + r.key + '"' +
        (empty || world.tug ? ' disabled' : '') + (empty ? ' style="opacity:.45"' : '') + '>' + resourceIcon(r.key, 30, iconLevel) + r.name +
        '<small>' + (job ? '搬运中 · ' + fmt(world.resources[r.key]) : empty ? '已抢空' : fmt(world.resources[r.key])) + '</small></button>';
    }).join('');
    const activeText = activeJob
      ? '对方正在搬运 · ' + activeJob.workers + ' 人 · 已下拖 ' + Math.round(plan.p0 * 100) + '%'
      : '对方空闲 · 守备 ' + worldGuard(world) + ' 人';
    const direction = plan.stalemate ? '战力持平 · 僵持到 5 分钟' : plan.win ? '我方战力更高 · 整批上拉' : '对方战力更高 · 整批下拖';
    const estimate = plan.stalemate ? '僵持 5 分钟' : '预计 ' + shortSeconds(plan.duration);
    const powerLine = !world.isFriend && plan.bonus && plan.bonus.total
      ? '<br><span style="color:#4c7d1e;font-size:.9em">我方战力 ' + plan.power + ' = 人数 ' + ui.raidWorkers + ' + ' + raidPowerText(plan.bonus) + '</span>' : '';
    const hornNow = Date.now();
    const hornActive = Number(state.skills.hornUntil) > hornNow;
    const hornReady = hornNow >= Number(state.skills.hornCdUntil || 0);
    const hornRow = world.isFriend ? '' :
      '<div style="display:flex;justify-content:center;margin:2px 0 4px"><button data-action="raid-horn"' + (hornReady && !hornActive ? '' : ' disabled') +
      ' style="min-height:30px;padding:3px 12px;border:2px solid ' + (hornActive ? '#5c9b27' : '#8d6a37') + ';border-radius:999px;background:' + (hornActive ? '#dcefc0' : hornReady ? '#f0d99b' : '#e4d6b4') +
      ';color:#5e3f24;font:inherit;font-size:clamp(10px,12px,13px);font-weight:900;cursor:' + (hornReady && !hornActive ? 'pointer' : 'not-allowed') + '">' +
      (hornActive ? '战号生效中 · 战力+2' : hornReady ? '吹响战号 · 3分钟战力+2' : '战号冷却 ' + time((state.skills.hornCdUntil - hornNow) / 1000)) + '</button></div>';
    const availablePreview = (world.resources[ui.raidPick] || 0) + (activeJob ? jobReward(activeJob) : 0);
    const pulledPreview = Math.min(availablePreview, Math.max(8, Math.round(ui.raidWorkers * 11 + world.level * 4)));
    const status = world.tug
      ? '拔河进行中 · 还剩 ' + remaining(world.tug.end) + ' 秒 · 我方 ' + world.tug.workers + ' 人' + (world.tug.powerBonus ? '（战力 ' + (world.tug.workers + world.tug.powerBonus) + '）' : '') + ' vs 对方 ' + world.tug.enemyWorkers + ' 人'
      : activeText + '<br><b>' + direction + '</b> · ' + estimate + powerLine;
    const body = '<div class="world-body"><div class="modal-copy" style="text-align:center;margin-bottom:4px">点资源点选目标；拖动滑杆决定出战人数</div>' +
      '<div class="world-targets">' + targets + '</div>' +
      '<div id="raid-status" class="world-tug-status' + (world.tug ? ' is-live' : '') + '">' + status + '</div>' +
      '<div class="world-raid-line" style="margin-bottom:2px"><span style="font-size:clamp(12px,16px,17px);font-weight:900">出战 <strong id="raid-workers" style="color:#4d8b23;font-size:clamp(22px,29px,29px)">' + ui.raidWorkers +
      '</strong> 人</span><span style="color:#8b785a;font-size:clamp(10px,12px,13px);font-weight:900">空闲 ' + idle() + ' 人</span></div>' +
      '<div class="raid-range-row">' + green('−', 'raid-minus', '', false, true) +
      '<input id="raid-range" type="range" min="1" max="' + Math.max(1, idle()) + '" value="' + ui.raidWorkers +
      '" aria-label="出战人数" ' + (idle() < 1 ? 'disabled' : '') + '>' + green('＋', 'raid-plus', '', false, true) + '</div>' +
      hornRow +
      '<div id="raid-detail" class="modal-copy" style="margin:3px 0 4px;text-align:center">' + (world.tug ? '拔河中拖动滑杆，松手后人数生效；物资实时移动' :
        '成功约抢 <b style="color:#bd6a1f">' + fmt(pulledPreview) + '</b> ' + pick.name + ' · 失败不掉自己的资源') +
      '<br><span id="raid-power-note" style="color:#8b785a;font-size:.88em">' + (world.isFriend ? '好友抢夺由云端按双方人数判定，特长/图腾/号角不生效' :
        plan.bonus && plan.bonus.total ? '我方战力 ' + plan.power + ' = 人数 ' + ui.raidWorkers + ' + ' + raidPowerText(plan.bonus) :
        '战力 = 人数 + 同资源特长(每2人+1,最多+2) + 战意图腾+2 + 号角+2') + '</span></div>' +
      '<div class="world-raid-cta" style="margin-top:6px">' + green(world.tug ? '拔河中 · ' + remaining(world.tug.end) + ' 秒' :
        cooling > 0 ? '对方休整中 ' + cooling + ' 秒' : idle() < 1 ? '没有空闲族人' : ownFull ? '自己仓库已满' :
        '抢夺 ' + fmt(pulledPreview) + ' ' + pick.name, 'start-world-raid', '', !!world.tug || cooling > 0 || idle() < 1 || ownFull) + '</div>' +
      '<div style="display:flex;gap:10px;margin-top:5px;justify-content:center">' +
      '<button data-action="' + (world.isFriend ? 'friends' : 'raid') + '" style="border:0;background:none;color:#7d6646;font:inherit;font-size:clamp(11px,14px,14px);font-weight:900;text-decoration:underline;cursor:pointer">' +
      (world.isFriend ? '返回好友列表' : '返回邻居列表') + '</button></div></div>';
    html = screenModal(escHtml(world.name), scene, body, 'world-mode');
  }
  if (m.type === 'defend') {
    const inc = state.incoming, world = invasionWorld(), r = inc ? resourceByKey(inc.key) : null;
    if (!inc) { html = centerModal('夺回资源', '<div style="padding:24px;text-align:center" class="modal-copy">这次来袭已经结束</div>'); }
    else {
      const max = Math.max(0, idle());
      ui.defendWorkers = clamp(0, ui.defendWorkers, max);
      const support = Math.max(0, Number(inc.guardBless) || 0) + Math.max(0, Number(inc.skillDefense) || 0) + guardTraitBonus();
      const effective = ui.defendWorkers + support;
      const enough = effective >= inc.enemies;
      const pct = Math.round(invasionProgressNow(inc) * 100);
      const loss = Math.max(0, Math.round(inc.amount * (inc.enemies - effective) / inc.enemies));
      const sprite = resourceSprite(inc.key, resourceLevel(inc.key));
      const now = Date.now();
      const stoneReady = now >= Number(state.skills.stoneUntil || 0);
      const roarReady = now >= Number(state.skills.roarUntil || 0) && !(Number(inc.skillDefense) || 0);
      const supportLine = support ? '<div style="margin:4px 0 0;color:#4c7d1e;font-size:clamp(10px,12px,13px);font-weight:900">图腾/特长助力 +' + support + ' 人（不占空闲人口）</div>' : '';
      html = centerModal('夺回 · ' + r.name, '<div style="padding:10px 14px 13px;text-align:center">' +
        '<div style="display:flex;align-items:center;justify-content:center;gap:10px;margin-bottom:3px">' +
        '<img src="' + sprite + '" alt="" style="width:48px;height:48px;object-fit:contain;filter:drop-shadow(0 4px 3px #3b2a1855)">' +
        '<div><div style="font-size:clamp(17px,23px,24px);font-weight:900;color:#9a3b29">' + inc.worldName + ' 正在拖走 ' + r.name + ' ×' + inc.amount + '</div>' +
        '<div class="modal-copy" style="font-size:clamp(11px,13px,14px)">对方 ' + inc.enemies + ' 人守在资源旁，越拖越高</div></div></div>' +
        '<div id="defend-timer" style="display:inline-block;padding:4px 10px;border:2px solid #b98548;border-radius:999px;background:#f6e4bd;color:#7d5027;font-size:clamp(11px,13px,14px);font-weight:900">剩余 ' +
        time(invasionSecondsLeft()) + '</div>' +
        '<div style="margin:8px auto 2px;width:min(330px,100%);padding:4px 6px;border:2px solid #d5b176;border-radius:8px;background:#4a1b16;color:#ffe7b0;font-size:clamp(10px,12px,13px);font-weight:900">' +
        '<i style="display:block;height:8px;border-radius:99px;background:#2c110e;overflow:hidden"><b id="defend-progress-fill" style="display:block;height:100%;width:' + pct +
        '%;border-radius:inherit;background:linear-gradient(90deg,#f2c150,#e55332);transition:width .2s linear"></b></i>' +
        '<span id="defend-progress-text" style="display:block;margin-top:3px">对方已经拖走 ' + pct + '%</span></div>' +
        '<div style="margin:10px 0 2px;font-size:clamp(14px,18px,19px);font-weight:900;color:#6d4a28">派 <strong id="defend-workers" style="color:#4d8b23;font-size:clamp(19px,25px,26px)">' +
        ui.defendWorkers + '</strong> 人夺回 · 空闲 ' + max + ' 人</div>' + supportLine +
        '<div class="raid-range-row" style="grid-template-columns:1fr">' +
        '<input id="defend-range" type="range" min="0" max="' + max + '" value="' + ui.defendWorkers + '" aria-label="夺回人数" ' +
        (max < 1 || inc.tug ? 'disabled' : '') + '></div>' +
        '<div id="defend-hint" style="margin:5px 0 8px;color:' + (enough ? '#4e812a' : '#b1482f') + ';font-size:clamp(11px,13px,14px);font-weight:900">' +
        (inc.tug ? '族人已经在夺回，等他们拉进仓库' : enough ? '人数不少于对方，成功后资源直接入库' : '比对方少 ' + (inc.enemies - effective) + ' 人，估计会被抢 ' + loss + ' ' + r.name) + '</div>' +
        green(inc.tug ? '正在夺回' : ui.defendWorkers > 0 ? '派人夺回' : support >= inc.enemies ? '图腾助力夺回' : max > 0 ? '先选人数' : '没有空闲族人', 'resolve-defense', 'data-n="' + ui.defendWorkers + '"', (max < 1 && support < inc.enemies) || inc.tug) +
        '<div class="skill-btns">' +
        green(stoneReady ? '投石 · +2 秒' : '投石冷却中', 'chief-skill', 'data-skill="stone"', !stoneReady || !!inc.tug) +
        green(roarReady ? '战吼 · +2 人' : (Number(inc.skillDefense) ? '战吼已生效' : '战吼冷却中'), 'chief-skill', 'data-skill="roar"', !roarReady || !!inc.tug) +
        '<div class="skill-note">酋长技能：投石把倒计时往后推 2 秒（CD 5 分钟）；战吼本次额外 +2 个临时防守位（CD 8 分钟，每次来袭一次）。</div></div>' +
        '<div class="modal-copy" style="margin:7px 0 0;font-size:clamp(9px,11px,12px)">不派人，拖到顶就会损失资源；派人后会到资源点旁和对方拔河</div></div>');
    }
  }
  if (m.type === 'reward') {
    const won = m.win === true || m.result === 'win';
    const isDefense = !!m.defense;
    const lines = Array.isArray(m.lines) ? m.lines : [m.text || '结果已结算'];
    const rewardTitle = isDefense ? '部落防守' : Array.isArray(m.lines) ? '抢夺结果' : (won ? '战斗胜利' : '战斗结束');
    html = centerModal(rewardTitle, '<div style="padding:28px 22px;text-align:center"><div style="color:' +
      (won ? '#559328' : '#9b5735') + ';font-size:clamp(25px,35px,35px);font-weight:900">' +
      (isDefense ? (won ? '守住了！' : '这次没守住') : (won ? '抢夺成功！' : '这次先撤退')) +
      '</div><div class="modal-copy" style="margin:14px 0 16px;line-height:1.6">' + lines.join('<br>') +
      (isDefense ? '' : '<br>当前人口 ' + state.population + ' · 空闲族人 ' + idle()) + '</div>' + green('收下结果', 'close') + '</div>', '', true);
  }
  if (m.type === 'profile') {
    const presets = [
      {name:'红发少女', url:'https://aka.doubaocdn.com/s/4UxcgLrjEj'},
      {name:'向导阿娅', url:'https://aka.doubaocdn.com/s/tmnYtVQqtD'}
    ];
    const avatarGrid = '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin:9px 0 4px">' +
      presets.map(p => '<button class="avatar-choice' + (state.chiefAvatar === p.url ? ' is-on' : '') +
        '" data-action="set-avatar" data-url="' + p.url + '" aria-label="使用' + p.name + '头像"><img src="' + p.url +
        '" alt="' + p.name + '"><span style="position:absolute;left:0;right:0;bottom:0;padding:1px 2px;background:#2c1b10cc;color:#fff1cd;font-size:9px;font-weight:900;line-height:1.2">' +
        p.name + '</span></button>').join('') + '</div>';
    const nameHtml = '<label for="profile-name" style="display:block;margin:10px 0 5px;color:#7b5730;font-size:clamp(11px,14px,15px);font-weight:900">酋长名字（最多 12 个字）</label>' +
      '<input id="profile-name" maxlength="12" value="' + String(state.chiefName).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;') + '" ' +
      'style="width:100%;box-sizing:border-box;height:46px;padding:0 11px;border:2px solid #b98a4c;border-radius:9px;background:#fff9e8;color:#5f4226;font:inherit;font-size:16px;font-weight:900">' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px">' +
      '<label for="avatar-file" style="min-height:44px;display:flex;align-items:center;justify-content:center;border:2px solid #9d7641;border-radius:10px;background:#efe0bb;color:#6d4d2b;font-size:clamp(11px,14px,15px);font-weight:900;cursor:pointer">上传自己的图片</label>' +
      green('保存名字', 'save-name') + '</div>' +
      '<input id="avatar-file" type="file" accept="image/*" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0">';
    html = centerModal('酋长资料', '<div style="padding:12px 16px 16px"><div style="text-align:center;color:#7b5730;font-size:clamp(12px,15px,16px);font-weight:900">点头像或名字随时改</div>' +
      avatarGrid + nameHtml +
      '<div class="modal-copy" style="margin:7px 0 0;text-align:center;font-size:clamp(10px,11px,12px)">头像会压缩到 240×240；联机时好友看到的是你的名字、等级、资源和守备</div></div>', '', true);
  }
  if (m.type === 'friends') {
    const connected = onlineState.ready && onlineState.profileReady;
    const loading = onlineState.loading;
    const statusColor = connected ? '#4e812a' : loading ? '#9a742d' : '#a34a2f';
    const statusText = connected ? '云同步已连接，好友之间可以互访和异步抢夺' :
      loading ? '正在连接 CloudBase…' : (onlineState.lastError || '还没有连上云同步');
    const ownCode = state.friendCode || '尚未生成';
    const ownCard = '<div style="display:flex;align-items:center;gap:10px;padding:10px;border:2px solid #d5b173;border-radius:12px;background:#f7ebc8;min-width:0">' +
      '<img src="' + escHtml(state.chiefAvatar) + '" alt="" style="width:48px;height:48px;flex:none;border:2px solid #b58443;border-radius:9px;object-fit:cover">' +
      '<div style="flex:1;min-width:0"><div style="color:#5d4025;font-size:clamp(14px,18px,18px);font-weight:900;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + escHtml(state.chiefName) +
      '</div><div style="color:#7c6443;font-size:clamp(10px,12px,13px);font-weight:900">好友码</div>' +
      '<div style="display:flex;gap:6px;align-items:center;margin-top:2px"><input id="friend-code-value" readonly value="' + escHtml(ownCode) + '" style="min-width:0;flex:1;height:30px;padding:0 7px;border:2px solid #b98a4c;border-radius:8px;background:#fff9e8;color:#5f4226;font:inherit;font-size:15px;font-weight:900;letter-spacing:.08em">' +
      '<button data-action="copy-friend-code" style="flex:none;height:30px;padding:0 8px;border:2px solid #8c642f;border-radius:8px;background:#e8c982;color:#5e3c1f;font:inherit;font-size:11px;font-weight:900;cursor:pointer">复制</button></div></div></div>';
    const addBox = '<div style="margin-top:10px;padding:9px;border:2px dashed #c9a56b;border-radius:11px;background:#fff8e8"><div style="color:#76522c;font-size:clamp(11px,13px,14px);font-weight:900;margin-bottom:6px">申请加好友：输入对方 6 位好友码，对方通过后才互相可见资源</div>' +
      '<div style="display:flex;gap:6px"><input id="friend-code-input" maxlength="8" placeholder="例如 AB12CD" autocomplete="off" style="min-width:0;flex:1;height:40px;padding:0 9px;border:2px solid #b98a4c;border-radius:9px;background:#fffdf2;color:#5f4226;font:inherit;font-size:16px;font-weight:900;text-transform:uppercase;letter-spacing:.06em">' +
      green('申请', 'add-friend', '', false, true) + '</div></div>';
    const pendingInRows = onlineState.pendingIn.map(row =>
      '<div style="display:flex;align-items:center;gap:8px;min-width:0;padding:8px;border:2px solid #e2c98f;border-radius:10px;background:#fff3d9">' +
      '<img src="' + escHtml(row.avatar || FRIEND_DEFAULT_AVATAR) + '" alt="" style="width:40px;height:40px;flex:none;border:2px solid #b58443;border-radius:8px;object-fit:cover">' +
      '<div style="flex:1;min-width:0"><div style="color:#5c3f25;font-size:clamp(12px,15px,16px);font-weight:900;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + escHtml(row.name || row.code) + '</div>' +
      '<div style="color:#806847;font-size:clamp(9px,11px,12px);font-weight:800">' + escHtml(row.code) + ' · 等待你通过</div></div>' +
      '<div style="display:flex;flex-direction:column;gap:4px;flex:none">' +
      '<button data-action="approve-friend" data-id="' + row.id + '" data-code="' + escHtml(row.code) + '" data-owner="' + escHtml(row.ownerId) + '" data-name="' + escHtml(row.name) + '" style="min-height:26px;padding:2px 8px;border:1px solid #5c9b27;border-radius:6px;background:#dcefc0;color:#356717;font:inherit;font-size:10px;font-weight:900;cursor:pointer">通过</button>' +
      '<button data-action="reject-friend" data-id="' + row.id + '" data-code="' + escHtml(row.code) + '" data-owner="' + escHtml(row.ownerId) + '" data-name="' + escHtml(row.name) + '" style="min-height:26px;padding:2px 6px;border:1px solid #b5795a;border-radius:6px;background:#f4ded0;color:#8d3f2c;font:inherit;font-size:10px;font-weight:900;cursor:pointer">拒绝</button></div></div>'
    ).join('');
    const pendingOutRows = Object.values(onlineState.pendingOut).map(row =>
      '<div style="display:flex;align-items:center;gap:8px;min-width:0;padding:8px;border:2px solid #d8c9a6;border-radius:10px;background:#f7f0dd">' +
      '<img src="' + escHtml(row.avatar || FRIEND_DEFAULT_AVATAR) + '" alt="" style="width:40px;height:40px;flex:none;border:2px solid #b58443;border-radius:8px;object-fit:cover">' +
      '<div style="flex:1;min-width:0"><div style="color:#5c3f25;font-size:clamp(12px,15px,16px);font-weight:900;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + escHtml(row.name || row.code) + '</div>' +
      '<div style="color:#806847;font-size:clamp(9px,11px,12px);font-weight:800">' + escHtml(row.code) + ' · 等待对方通过</div></div>' +
      '<button data-action="cancel-friend" data-id="' + row.id + '" data-code="' + escHtml(row.code) + '" style="min-height:26px;padding:2px 6px;border:1px solid #b5795a;border-radius:6px;background:#f4ded0;color:#8d3f2c;font:inherit;font-size:10px;font-weight:900;cursor:pointer">取消</button></div>'
    ).join('');
    const rows = state.friends.map(code => {
      const p = onlineState.friendProfiles[code] || {};
      const worldId = 'friend_' + code;
      const total = RESOURCES.reduce((sum, r) => sum + Math.max(0, Math.floor(Number(p.resources && p.resources[r.key]) || 0)), 0);
      const time = p.updated_at ? new Date(p.updated_at).toLocaleString('zh-CN', {month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit'}) : '未同步';
      return '<div style="display:flex;align-items:center;gap:8px;min-width:0;padding:8px;border:2px solid #d1b57f;border-radius:10px;background:#fffaf0">' +
        '<img src="' + escHtml(p.avatar || FRIEND_DEFAULT_AVATAR) + '" alt="" style="width:40px;height:40px;flex:none;border:2px solid #b58443;border-radius:8px;object-fit:cover">' +
        '<div style="flex:1;min-width:0"><div style="color:#5c3f25;font-size:clamp(12px,15px,16px);font-weight:900;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + escHtml(p.name || code) +
        ' <span style="color:#8b785a;font-size:.82em">Lv.' + (p.village_level || 1) + '</span></div>' +
        '<div style="color:#806847;font-size:clamp(9px,11px,12px);font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + escHtml(code) + ' · 守备 ' + (p.defense || '?') + ' · 资源 ' + fmt(total) + ' · ' + time + '</div></div>' +
        '<div style="display:flex;flex-direction:column;gap:4px;flex:none">' + green('串门', 'world-enter', 'data-id="' + worldId + '"', false, true) +
        '<button data-action="remove-friend" data-code="' + escHtml(code) + '" style="min-height:26px;padding:2px 6px;border:1px solid #b5795a;border-radius:6px;background:#f4ded0;color:#8d3f2c;font:inherit;font-size:10px;font-weight:900;cursor:pointer">删除</button></div></div>';
    }).join('');
    const empty = state.friends.length ? '' : '<div style="padding:16px 8px;text-align:center;color:#8a7352;font-size:clamp(11px,13px,14px);font-weight:900;line-height:1.6">还没有已通过的好友<br><span style="font-weight:700">把自己的好友码发给朋友，或输入朋友的好友码申请</span></div>';
    const pendingInBlock = pendingInRows ? '<div style="margin:10px 0 5px;color:#8a4a25;font-size:clamp(12px,14px,15px);font-weight:900">待我通过 ' + onlineState.pendingIn.length + ' 人</div><div style="display:grid;gap:6px">' + pendingInRows + '</div>' : '';
    const pendingOutBlock = pendingOutRows ? '<div style="margin:10px 0 5px;color:#76522c;font-size:clamp(12px,14px,15px);font-weight:900">我发出的申请 ' + Object.keys(onlineState.pendingOut).length + ' 条</div><div style="display:grid;gap:6px">' + pendingOutRows + '</div>' : '';
    const reportRows = state.raidReports.slice(-6).reverse().map(rep => {
      const rn = (RESOURCES.find(r => r.key === rep.key) || {}).name || rep.key;
      const when = rep.at ? new Date(rep.at).toLocaleString('zh-CN', {month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit'}) : '';
      const canRevenge = rep.code && state.friends.includes(rep.code);
      return '<div style="display:flex;align-items:center;gap:8px;min-width:0;padding:7px 8px;border:2px solid ' + (rep.ok ? '#cfd9a8' : '#e0b08e') + ';border-radius:10px;background:' + (rep.ok ? '#f4f7e4' : '#fdeee0') + '">' +
        '<div style="flex:1;min-width:0"><div style="color:#5c3f25;font-size:clamp(11px,13px,14px);font-weight:900;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + escHtml(rep.attacker) +
        (rep.ok ? ' 来抢，被你防住了' : ' 抢走 ' + rn + '×' + rep.loot) + '</div>' +
        '<div style="color:#8a7352;font-size:clamp(9px,10px,11px);font-weight:800">' + when + (rep.source === 'friend' ? ' · 好友' : ' · 邻居') + '</div></div>' +
        (canRevenge ? green('复仇', 'world-enter', 'data-id="friend_' + escHtml(rep.code) + '" data-revenge="1"', false, true) : '') + '</div>';
    }).join('');
    const reportBlock = reportRows
      ? '<div style="margin:12px 0 5px;color:#8a4a25;font-size:clamp(13px,16px,17px);font-weight:900">被抢战报' +
        (state.stats.defenseStreak > 0 ? ' <span style="color:#4e812a;font-size:.8em">· 已连守 ' + state.stats.defenseStreak + ' 次</span>' : '') + '</div>' +
        '<div style="display:grid;gap:6px;max-height:min(24vh,200px);overflow:auto;padding-right:2px">' + reportRows + '</div>'
      : '';
    const actions = '<div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:8px">' +
      '<button data-action="sync-now" style="min-height:36px;border:2px solid #8d6a37;border-radius:9px;background:#f0d99b;color:#5e3f24;font:inherit;font-size:clamp(10px,12px,13px);font-weight:900;cursor:pointer">同步我的村庄</button>' +
      '<button data-action="refresh-friends" style="min-height:36px;border:2px solid #8d6a37;border-radius:9px;background:#f0d99b;color:#5e3f24;font:inherit;font-size:clamp(10px,12px,13px);font-weight:900;cursor:pointer">刷新好友申请</button></div>' +
      '<div style="display:flex;justify-content:center;margin-top:6px"><button data-action="online-reconnect" style="border:0;background:none;color:#7d6646;font:inherit;font-size:clamp(10px,12px,13px);font-weight:900;text-decoration:underline;cursor:pointer">' +
      (connected ? '重新连接云同步' : '重新连接 / 检查数据库') + '</button></div>';
    html = centerModal('好友与联机', '<div style="padding:10px 12px 6px"><div style="display:flex;align-items:center;gap:6px;margin-bottom:7px;color:' + statusColor + ';font-size:clamp(10px,12px,13px);font-weight:900"><span style="width:8px;height:8px;border-radius:50%;background:' + statusColor + '"></span>' + escHtml(statusText) + '</div>' +
      ownCard + addBox + pendingInBlock + pendingOutBlock +
      '<div style="margin:12px 0 5px;color:#6d4c2b;font-size:clamp(13px,16px,17px);font-weight:900">我的好友 ' + state.friends.length + ' 人</div>' +
      '<div style="display:grid;gap:6px;max-height:min(30vh,250px);overflow:auto;padding-right:2px">' + (rows || empty) + '</div>' +
      reportBlock +
      '<div class="modal-copy" style="margin:8px 0 0;font-size:clamp(9px,11px,12px);line-height:1.5">申请通过前看不到对方仓库；通过后双方才能互访资源。串门进入的是对方草地视角；抢夺进行时，对方草地里的资源会被实时向上拉。<br>好友码只是身份标识，不是账号密码；请只发给认识的人。</div>' +
      actions + '</div>', '', false);
  }
  if (m.type === 'settings') {
    html = centerModal('设置', '<div style="padding:14px 16px">' +
      '<div style="margin:0 0 14px;padding:12px;border:2px dashed #c9a56b;border-radius:12px;background:#fff8e8">' +
      '<div style="color:#6d4c2b;font-size:clamp(13px,16px,17px);font-weight:900">存档迁移</div>' +
      '<div class="modal-copy" style="margin:5px 0 9px;font-size:clamp(10px,12px,13px);line-height:1.55">本地文件版和公网版不共享浏览器存储。先在本地打开设置导出存档，再到公网版设置里导入。导出包含资源、人口、建筑、收藏品、任务和世界状态；导入会覆盖当前进度并自动重启，好友码与好友关系不随文件迁移。</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:7px">' +
      '<button data-action="export-save" style="min-height:38px;border:2px solid #8d6a37;border-radius:9px;background:#f0d99b;color:#5e3f24;font:inherit;font-size:clamp(10px,12px,13px);font-weight:900;cursor:pointer">导出存档文件</button>' +
      '<button data-action="import-save" style="min-height:38px;border:2px solid #8d6a37;border-radius:9px;background:#f0d99b;color:#5e3f24;font:inherit;font-size:clamp(10px,12px,13px);font-weight:900;cursor:pointer">导入存档文件</button></div>' +
      '<input id="save-file-input" type="file" accept="application/json,.json" style="display:none">' +
      '</div>' +
      '<div style="padding:14px;border:2px solid #ddc38b;border-radius:12px;background:#f5e8c6;color:#765736;font-size:clamp(12px,16px,17px);line-height:1.75">' +
      '<strong>原始人来了 · 联机版</strong><br>主场景、新手引导、造人、神龙、采集与成就依据公开原作画面恢复。动态数值和按钮由本游戏运行，不是原作程序。<br><br>单机进度保存在当前浏览器；<b>好友与跨设备联机</b>通过 CloudBase 免费匿名登录同步：用 6 位好友码加好友，互访对方村庄，并异步抢夺资源。好友抢夺由服务器判定胜负和扣减，对方下次上线会收到提示。设置里的“重置”会重建本地部落，但不会删除云端好友关系。<br><br>8 个草地资源位各自占一列；采集后 30 秒刷新。资源等级越高，需要越多空闲族人才能拖动：Lv.10 需要 7 人。大屋从 5 级继续升到 10 级，7 级起要消耗收藏品，满级人口 1000；人口到 1000 后可以把 5 个小人换成 1 个精锐，1 精锐算 5 人劳力。仓库最高 50 级，升级只消耗木材和石头，不消耗收藏品。神龙探索越久越划算，8 小时档为四资源 ×18。</div>' +
      '<button data-action="reset" style="width:100%;margin-top:16px;padding:11px;border:2px solid #ad5a3a;border-radius:12px;background:#f1d1b9;color:#a13e29;font-size:clamp(13px,17px,17px);font-weight:900;cursor:pointer">重置部落并清空本地存档</button></div>', '', true);
  }
  $('modal-root').innerHTML = html;
  requestAnimationFrame(() => {
    syncWorkerAnimations();
    syncWorldTug();
  });
}

