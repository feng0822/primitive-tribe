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

  // A. 产量随人数放大（前期）
  out.yield = await page.evaluate(() => {
    const d = window.__primitiveDebug;
    d.setPopulation(30);
    d.setWarehouse(10);
    d.setResources({ wood: 0, stone: 0, meat: 0, egg: 0 });
    d.setLevel('wood', 1);
    const p1 = d.getGatherPlan('wood', 1);
    const p10 = d.getGatherPlan('wood', 10);
    return { lv1w1: p1.reward, lv1w10: p10.reward, seconds10: p10.seconds, required: p10.required };
  });

  // B. 前 5 级 2 次采集升 1 级 + 实发奖励入库
  out.leveling = await page.evaluate(() => {
    const d = window.__primitiveDebug;
    d.setLevel('wood', 1);
    d.setResources({ wood: 0, stone: 0, meat: 0, egg: 0 });
    const steps = [];
    for (let i = 0; i < 4; i++) {
      d.refreshSlotNow('wood');
      d.startGather('wood', 10);
      const msgs = d.finishJobs();
      steps.push({ level: d.getLevels().wood, wood: d.getResources().wood, msgs });
    }
    return steps;
  });

  // C. 等级曲线往返一致（1–20）
  out.curve = await page.evaluate(() => {
    const d = window.__primitiveDebug;
    const bad = [];
    for (let L = 1; L <= 20; L++) {
      d.setLevel('stone', L);
      if (d.getLevels().stone !== L) bad.push(L);
    }
    return { bad };
  });

  // D. 加成随等级递减，12 级起回归纯速度
  out.taper = await page.evaluate(() => {
    const d = window.__primitiveDebug;
    d.setLevel('wood', 8);
    const mid = d.getGatherPlan('wood', 10);
    d.setLevel('wood', 12);
    const late = d.getGatherPlan('wood', 10);
    const lateBase = d.getGatherPlan('wood', 9); // req(12)=9
    return { midReward: mid.reward, lateReward: late.reward, lateBase: lateBase.reward, lateRequired: late.required };
  });

  // E. 采集面板 UI：滑杆加人产量实时变大 + 前期福利文案
  out.ui = await page.evaluate(() => {
    const d = window.__primitiveDebug;
    d.setLevel('wood', 1);
    d.refreshSlotNow('wood');
    d.setView('field');
    const node = document.querySelector('[data-action="gather"][data-key="wood"]');
    if (!node) return { nodeFound: false };
    node.click();
    const modal = document.getElementById('modal-root');
    const range = document.getElementById('worker-range');
    const rewardEl = document.getElementById('worker-reward');
    const before = rewardEl ? rewardEl.textContent : '';
    if (range) {
      range.value = 10;
      range.dispatchEvent(new Event('input', { bubbles: true }));
    }
    const after = rewardEl ? rewardEl.textContent : '';
    const text = modal.textContent || '';
    return { nodeFound: true, before, after,
      hasBoostHint: text.includes('前期福利'), has60: text.includes('+60%') };
  });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(__dirname, 'faststart-gather.png') });

  // F. NPC 世界经济不受影响（邻居搬运奖励仍按基础公式）
  out.npc = await page.evaluate(() => {
    const d = window.__primitiveDebug;
    const w = d.getWorldDetail('flint');
    return { flintLevel: w.level, jobs: Object.keys(w.jobs || {}).length };
  });

  out.errors = errors;
  fs.writeFileSync(path.join(__dirname, 'faststart-result.json'), JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 2));
  await browser.close();
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });