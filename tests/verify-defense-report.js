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

  // 三次成功防守：奖励、连防、称号
  out.defenses = [];
  for (let i = 0; i < 3; i++) {
    const step = await page.evaluate(() => {
      const d = window.__primitiveDebug;
      d.setPopulation(30);
      d.setResources({ wood: 100, stone: 100, meat: 100, egg: 100 });
      const spawn = d.spawnInvasion();
      const inc = d.getInvasion();
      if (!inc) return { spawnOk: false };
      const before = d.getResources()[inc.key];
      const result = d.resolveInvasion(inc.enemies + 5);
      const after = d.getResources()[inc.key];
      const rep = d.getRaidReports();
      return {
        spawnOk: true, key: inc.key, held: inc.amount, enemies: inc.enemies,
        before, after, gained: after - before,
        win: result && result.win, lines: result && result.lines,
        streak: rep.streak, titles: rep.titles,
        lastReport: rep.reports[rep.reports.length - 1]
      };
    });
    out.defenses.push(step);
    await page.waitForTimeout(200);
  }

  // 称号徽章
  out.badge = await page.evaluate(() => {
    const el = document.getElementById('chief-name');
    return { html: el.innerHTML, hasBadge: el.innerHTML.includes('守家勇士'), title: el.title };
  });

  // 一次失败防守：连防清零、战报记录损失
  out.loss = await page.evaluate(() => {
    const d = window.__primitiveDebug;
    d.spawnInvasion();
    const inc = d.getInvasion();
    if (!inc) return { spawnOk: false };
    const before = d.getResources()[inc.key];
    const result = d.resolveInvasion(0);
    const after = d.getResources()[inc.key];
    const rep = d.getRaidReports();
    return { spawnOk: true, win: result && result.win, lost: before - after,
      streak: rep.streak, titles: rep.titles, lastReport: rep.reports[rep.reports.length - 1] };
  });

  // 好友战报 + 复仇按钮
  out.friendReport = await page.evaluate(() => {
    const d = window.__primitiveDebug;
    d.mockOnline({ code: 'ME1234' }, { FR1234: { code: 'FR1234', name: '测试好友', defense: 4, village_level: 2,
      resources: { wood: 300, stone: 200, meat: 200, egg: 200 }, avatar: '' } });
    d.mockRaidReport('测试好友', 'FR1234', 'wood', 66);
    d.openFriends();
    const modal = document.getElementById('modal-root');
    const text = modal.textContent || '';
    const revenge = modal.querySelector('[data-action="world-enter"][data-revenge="1"][data-id="friend_FR1234"]');
    return {
      hasReportBlock: text.includes('被抢战报'),
      hasLossLine: text.includes('抢走 木材×66'),
      hasDefenseLine: text.includes('被你防住了'),
      revengeButtons: modal.querySelectorAll('[data-action="world-enter"]').length,
      hasRevengeForAttacker: !!revenge,
      revengeLabel: revenge ? revenge.textContent : ''
    };
  });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(__dirname, 'defense-report-friends.png') });

  // 复仇按钮真的能进入对方世界
  out.revengeClick = await page.evaluate(() => {
    const btn = document.querySelector('#modal-root [data-action="world-enter"][data-revenge="1"][data-id="friend_FR1234"]');
    if (!btn) return { clicked: false };
    btn.click();
    return { clicked: true };
  });
  await page.waitForTimeout(800);
  out.afterRevenge = await page.evaluate(() => {
    const d = window.__primitiveDebug;
    const online = d.getOnline();
    return { visitWorlds: online.worlds.map(w => w.id), bodyText: (document.body.textContent || '').slice(0, 0) };
  });
  await page.screenshot({ path: path.join(__dirname, 'defense-report-revenge.png') });

  // 任务里出现防守成就
  out.tasks = await page.evaluate(() => {
    const d = window.__primitiveDebug;
    d.openFun('tasks');
    const tabBtn = document.querySelector('#modal-root [data-action="tab"][data-tab="all"]');
    if (tabBtn) tabBtn.click();
    const text = (document.getElementById('modal-root').textContent || '');
    return { hasDefendTask: text.includes('守家小能手'), hasStreakTask: text.includes('守家勇士') };
  });

  out.errors = errors;
  fs.writeFileSync(path.join(__dirname, 'defense-report-result.json'), JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 2));
  await browser.close();
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });
