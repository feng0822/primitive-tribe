// 运行全部 Playwright 回归，校验结果 JSON 的 errors 为空。
// 用法：npm test （需先 npm run build 生成根 index.html）
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const SUITES = [
  { script: 'verify-defense-report.js', result: 'defense-report-result.json', name: '战报复仇 / 防守奖励' },
  { script: 'verify-eco-checkin.js', result: 'eco-checkin-result.json', name: '战力加成 / 邻居生态 / 签到' },
  { script: 'verify-faststart.js', result: 'faststart-result.json', name: '前期提速 / 经济曲线' },
];

let failed = 0;
for (const s of SUITES) {
  const r = spawnSync(process.execPath, [path.join(__dirname, s.script)], { stdio: 'inherit', cwd: path.join(__dirname, '..') });
  const rp = path.join(__dirname, s.result);
  let ok = r.status === 0 && fs.existsSync(rp);
  if (ok) {
    try {
      const j = JSON.parse(fs.readFileSync(rp, 'utf8'));
      ok = Array.isArray(j.errors) && j.errors.length === 0;
      if (!ok) console.error(`[FAIL] ${s.name} errors:`, j.errors);
    } catch (e) { ok = false; console.error(`[FAIL] ${s.name} 结果解析失败`, e.message); }
  }
  console.log(`${ok ? '[PASS]' : '[FAIL]'} ${s.name}`);
  if (!ok) failed++;
}
console.log(failed === 0 ? '\n全部回归通过 ✔' : `\n${failed} 套回归失败 ✘`);
process.exit(failed === 0 ? 0 : 1);