const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright-core');
const FILE = 'file:///' + path.join(__dirname, '..', 'index.html').split(path.sep).join('/');
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(FILE, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(1500);

  const out = { errors };

  // A. 战力加成：特长 / 战意图腾 / 号角
  out.power = await page.evaluate(() => {
    const d = window.__primitiveDebug;
    d.setPopulation(30);
    d.setWarehouse(10);
    d.setResources({ wood: 200, stone: 200, meat: 200, egg: 200 });
    d.setTraits('guard', 30); // 全部守家特长 → wood 加成为 0
    const base = d.getPower('wood');
    const planBefore = d.worldPlan('flint', 'wood', 3);
    d.setTraits('wood', 4); // 4 个伐木特长 → +2
    const traitOnly = d.getPower('wood');
    d.setTotemWar();
    d.hornNow();
    const full = d.getPower('wood');
    const planAfter = d.worldPlan('flint', 'wood', 3);
    return { base, planBefore, traitOnly, full, planAfter };
  });

  // A2. 带加成开拔河并结算 → 记仇
  out.tug = await page.evaluate(() => {
    const d = window.__primitiveDebug;
    const start = d.startTug('flint', 'wood', 3);
    const result = d.resolveWorldTug('flint');
    const w = d.getWorldDetail('flint');
    return { startOk: start && start.ok, powerBonus: start && start.tug && start.tug.powerBonus,
      win: result && result.win, amount: result && result.amount,
      grudge: w.grudge, revengeAt: w.revengeAt, news: w.news, now: Date.now() };
  });

  // B. 复仇来袭 + 防住后消气
  out.revenge = await page.evaluate(() => {
    const d = window.__primitiveDebug;
    const inc = d.forceRevenge('flint');
    if (!inc) return { spawned: false };
    const result = d.resolveInvasion(inc.enemies + 5);
    const w = d.getWorldDetail('flint');
    return { spawned: true, revengeFlag: inc.revenge, worldId: inc.worldId, enemies: inc.enemies,
      defended: result && result.win, grudgeAfter: w.grudge, revengeAtAfter: w.revengeAt };
  });

  // C. 邻居成长 + 互抢
  out.eco = await page.evaluate(() => {
    const d = window.__primitiveDebug;
    const before = d.getWorldDetail('pine');
    const grown = d.forceGrow('pine');
    const fights = d.forceFight();
    return { levelBefore: before.level, defenseBefore: before.defense, grown,
      fightNews: fights.map(w => ({ id: w.id, news: w.news })) };
  });

  // D. 邻居列表动态行 + 记仇标记 + 世界弹窗战力 UI
  out.ui = await page.evaluate(() => {
    const d = window.__primitiveDebug;
    d.startTug('river', 'wood', 3);
    d.resolveWorldTug('river'); // river 记仇×1
    d.openRaid();
    const modal = document.getElementById('modal-root');
    const listText = modal.textContent || '';
    const hasNews = listText.includes('动态：');
    const hasGrudge = listText.includes('记仇×1');
    d.openWorld('river');
    const horn = modal.querySelector('[data-action="raid-horn"]');
    const note = document.getElementById('raid-power-note');
    const status = document.getElementById('raid-status');
    return { hasNews, hasGrudge,
      hornExists: !!horn, hornLabel: horn ? horn.textContent : '', hornDisabled: horn ? horn.disabled : null,
      noteText: note ? note.textContent : '', statusText: status ? status.textContent : '' };
  });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(__dirname, 'eco-world-power.png') });

  // D2. 好友世界不受客户端加成影响
  out.friendBonus = await page.evaluate(() => {
    const d = window.__primitiveDebug;
    d.mockOnline({ code: 'ME1234' }, { FR1234: { code: 'FR1234', name: '测试好友', defense: 4, village_level: 2,
      resources: { wood: 300, stone: 200, meat: 200, egg: 200 }, avatar: '' } });
    const plan = d.worldPlan('friend_FR1234', 'wood', 3);
    return { bonusTotal: plan.bonus.total, power: plan.power, workers: 3 };
  });

  // E. 签到：首签 / 连签 / 第7天大奖 / 断签重置 / 当日重复
  out.checkin = await page.evaluate(() => {
    const d = window.__primitiveDebug;
    const yd = new Date(Date.now() - 86400000);
    const yKey = yd.getFullYear() + '-' + String(yd.getMonth() + 1).padStart(2, '0') + '-' + String(yd.getDate()).padStart(2, '0');
    const initial = d.getCheckin();
    const before = d.getResources();
    const day1 = d.mockCheckin('');
    const after1 = d.getResources();
    const days = [day1];
    for (let i = 0; i < 6; i++) days.push(d.mockCheckin(yKey));
    const collectibles = d.getCollectibles();
    const broken = d.mockCheckin('2020-01-01');
    const today = new Date();
    const tKey = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
    const dup = d.mockCheckin(tKey);
    return { initial, day1Gain: { wood: after1.wood - before.wood, stone: after1.stone - before.stone },
      streaks: days.map(x => x && x.day), day7Label: days[6] && days[6].label,
      tuskHuge: collectibles['tusk-huge'] || 0, brokenStreak: broken && broken.day, dup };
  });

  // E2. 签到弹窗渲染
  out.checkinModal = await page.evaluate(() => {
    const d = window.__primitiveDebug;
    d.openCheckin();
    const text = document.getElementById('modal-root').textContent || '';
    return { hasTitle: text.includes('每日签到'), hasDay7: text.includes('第7天'),
      hasTusk: text.includes('巨大獠牙'), hasStreak: text.includes('已连签') };
  });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(__dirname, 'eco-checkin.png') });

  // F. 神龙探索期：纪念品 + 脚印加速
  out.dragon = await page.evaluate(() => {
    const d = window.__primitiveDebug;
    d.setResources({ wood: 200, stone: 200, meat: 200, egg: 200 });
    const dragon = d.startDragon(1);
    const hunter = d.getFunState().hunter;
    const now = Date.now();
    const gifts = d.dragonGiftNow();
    const after = d.getState().dragon;
    d.finishDragon();
    return { hasDragon: !!dragon, nextGiftAtSet: dragon && dragon.nextGiftAt > now,
      hunterNextWithin6min: hunter.nextAt <= now + 6 * 60000 + 5000,
      giftMessages: gifts, giftRescheduled: after && after.nextGiftAt > now };
  });

  out.errors = errors;
  fs.writeFileSync(path.join(__dirname, 'eco-checkin-result.json'), JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 2));
  await browser.close();
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });