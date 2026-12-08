// online.ts — auto-split from monolithic index.html (behavior preserved)
import { CLOUD_ENV, CLOUD_REGION, CLOUD_SDK_URL, FIELD_SLOT_IDS, FRIEND_CODE_ALPHABET, FRIEND_DEFAULT_AVATAR, RESOURCES, WAREHOUSE_MAX, onlineState } from './config.ts';
import { isPlainObject, state } from './state.ts';
import { $, rt, ui } from './core.ts';
import { resolveWorldTug, worldById, worldGuard, worldRaidLoot, worldSpotSet, worldTugPlan } from './world.ts';
import { save } from './save.ts';
import { render, toast, worldNodeMarkup } from './render.ts';
import { renderModal } from './modal.ts';
import { close } from './actions.ts';

export const escHtml = value => String(value == null ? '' : value)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
export const normalizeFriendCode = value => String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
export const cloudError = error => {
  if (!error) return '未知错误';
  if (typeof error === 'string') return error;
  return String(error.message || error.msg || error.error_description || error.code || error);
};
export const friendlyCloudError = error => {
  const msg = cloudError(error);
  if (/failed to fetch|networkerror|network request failed|load failed|ERR_FAILED/i.test(msg)) {
    return '云同步被浏览器跨域拦截：请把 ' + location.hostname + ' 加入 CloudBase 控制台 → 环境配置 → 安全配置 → Web 安全域名，等约 10 分钟后点“重新连接 / 检查数据库”。';
  }
  if (/PGRST205|Could not find the table|relation .*tribe_/i.test(msg)) {
    return '云数据库还没有建表：请先在 CloudBase SQL 编辑器执行 cloudbase-setup.sql';
  }
  if (/NOT_SIGNED_IN|anonymous|匿名/i.test(msg)) return '匿名登录失败，请检查 CloudBase 的匿名登录开关';
  if (/PROFILE_MISSING/i.test(msg)) return '云端还没有你的部落资料，请先点“同步我的村庄”';
  if (/RAID_COOLDOWN/i.test(msg)) return '刚抢过同一个好友，等 45 秒再来';
  if (/NOT_FRIEND/i.test(msg)) return '对方不在你的好友列表里，先申请并通过好友';
  if (/FRIEND_NOT_FOUND/i.test(msg)) return '找不到这个好友码对应的玩家';
  return msg;
};
export function sanitizePlayer(p) {
  if (!p) return null;
  const code = normalizeFriendCode(p.code);
  if (!code) return null;
  return {
    code,
    owner_id:String(p.owner_id || ''),
    name:String(p.name || code).trim().slice(0, 12) || code,
    avatar:/^https?:/i.test(String(p.avatar || '')) ? String(p.avatar) : FRIEND_DEFAULT_AVATAR,
    village_level:Math.max(1, Math.floor(Number(p.village_level) || 1)),
    defense:Math.max(2, Math.floor(Number(p.defense) || 5)),
    updated_at:p.updated_at || ''
  };
}
export function fullPlayer(p) {
  const s = sanitizePlayer(p);
  if (!s) return null;
  const resources = {};
  RESOURCES.forEach(r => { resources[r.key] = Math.max(0, Math.floor(Number(p.resources && p.resources[r.key]) || 0)); });
  return {...s, resources, collectibles:isPlainObject(p.collectibles) ? p.collectibles : {}};
}
export function getFriendProfile(code) { return onlineState.friendProfiles[normalizeFriendCode(code)] || null; }
export function friendActiveRaid() {
  const f = state.incomingFriend;
  if (!f) return null;
  if (Date.now() >= Number(f.deadline || 0)) { state.incomingFriend = null; return null; }
  return f;
}
export function activeInvasion() { return state.incoming || friendActiveRaid(); }
export function slotIdForResource(key) {
  const spot = Object.values(state.spots || {}).find(s => s && s.key === key);
  return spot ? spot.id : FIELD_SLOT_IDS[0];
}
export const randomFriendCode = () => {
  const bytes = new Uint8Array(6);
  if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  let out = '';
  for (let i = 0; i < 6; i++) out += FRIEND_CODE_ALPHABET[bytes[i] % FRIEND_CODE_ALPHABET.length];
  return out;
};
export function friendDefense() {
  return Math.max(3, Math.min(160, Math.round(4 + Math.sqrt(Math.max(0, state.population)) * 2.2 + state.elites * 4 + state.house * 1.2)));
}
export function profilePayload() {
  const resources = {};
  RESOURCES.forEach(r => { resources[r.key] = Math.max(0, Math.floor(Number(state.resources[r.key]) || 0)); });
  return {
    owner_id: onlineState.uid,
    code: state.friendCode,
    name: String(state.chiefName || '酋长').trim().slice(0, 12) || '酋长',
    avatar: /^https?:/i.test(String(state.chiefAvatar || '')) ? String(state.chiefAvatar) : FRIEND_DEFAULT_AVATAR,
    village_level: Math.max(1, Math.min(50, Math.floor(Number(state.house) || 1))),
    warehouse: Math.max(1, Math.min(WAREHOUSE_MAX, Math.floor(Number(state.warehouse) || 1))),
    population: Math.max(0, Math.floor(Number(state.population) || 0)),
    elites: Math.max(0, Math.floor(Number(state.elites) || 0)),
    defense: friendDefense(),
    resources,
    collectibles: {...state.collectibles},
    friends: state.friends.slice(),
    updated_at: new Date().toISOString()
  };
}
export function updateFriendNotify() {
  const dot = document.getElementById('friend-notify');
  if (dot) dot.style.display = onlineState.friendNotify ? 'block' : 'none';
}
export function markFriendNotify(value) {
  onlineState.friendNotify = !!value;
  updateFriendNotify();
}
export function friendStatusText() {
  if (location.protocol === 'file:') return '本地文件模式不能联机';
  if (onlineState.loading) return '正在连接云同步…';
  if (!onlineState.ready) return onlineState.lastError || '未连接云同步';
  if (!onlineState.profileReady) return onlineState.lastError || '已登录，等待数据库表';
  return '已联机 · ' + state.friendCode;
}
export function friendWorldFromProfile(profile) {
  const p = profile || {};
  const code = normalizeFriendCode(p.code);
  const resources = {};
  RESOURCES.forEach(r => { resources[r.key] = Math.max(0, Math.floor(Number(p.resources && p.resources[r.key]) || 0)); });
  let hue = 0;
  for (const ch of code) hue = (hue * 31 + ch.charCodeAt(0)) % 360;
  return {
    id:'friend_' + code,
    name:String(p.name || '好友').trim().slice(0, 12) || '好友',
    chief:String(p.name || '好友').trim().slice(0, 12) || '好友',
    tier:'好友',
    level:Math.max(1, Math.min(10, Math.floor(Number(p.village_level) || 1))),
    defense:Math.max(2, Math.floor(Number(p.defense) || 5)),
    color:'hsl(' + hue + ' 34% 40%)',
    hue:0,
    scene:'https://aka.doubaocdn.com/s/UnTfLuvx5W',
    resources,
    desc:'好友 ' + code + ' 的部落',
    isFriend:true,
    friendCode:code,
    ownerId:String(p.owner_id || ''),
    profileUpdatedAt:p.updated_at || '',
    spots:worldSpotSet('friend_' + code),
    jobs:{},
    tug:null,
    nextAt:0,
    cooldownUntil:0,
    raids:0,
    stolen:0
  };
}
export function currentVisitWorld() { return ui.visitWorldId ? worldById(ui.visitWorldId) : null; }
export function openVisitWorld(world) {
  if (!world || !world.isFriend) return;
  ui.visitWorldId = world.id;
  ui.view = 'field';
  close();
  renderVisitOverlay();
  render();
}
export function closeVisitWorld() {
  ui.visitWorldId = null;
  renderVisitOverlay();
  render();
}
export function renderVisitOverlay() {
  const overlay = $('visit-overlay');
  if (!overlay) return;
  const world = currentVisitWorld();
  document.body.classList.toggle('is-visiting', !!world);
  if (!world) {
    overlay.hidden = true;
    $('visit-banner').innerHTML = '';
    $('visit-node-layer').innerHTML = '';
    $('visit-actions').innerHTML = '';
    return;
  }
  overlay.hidden = false;
  $('visit-banner').innerHTML =
    '<span class="visit-crest" style="background:' + world.color + '">' + escHtml(world.name.slice(0, 1)) + '</span>' +
    '<div><div class="visit-banner-name">' + escHtml(world.name) + '</div>' +
    '<div class="visit-banner-sub">Lv.' + world.level + ' · 守备 ' + worldGuard(world) + ' 人 · 好友草地</div></div>';
  $('visit-node-layer').innerHTML = RESOURCES.map(r => worldNodeMarkup(world, r)).join('');
  $('visit-actions').innerHTML =
    '<button data-action="visit-back">返回好友</button>' +
    '<button class="primary" data-action="visit-raid" data-id="' + world.id + '">去抢夺</button>';
}
export function applyFriendWorlds() {
  const old = new Map(state.worlds.filter(w => w && w.isFriend).map(w => [w.friendCode, w]));
  const base = state.worlds.filter(w => !(w && w.isFriend));
  const friends = state.friends.map(code => {
    const profile = onlineState.friendProfiles[code];
    if (!profile) return null;
    const world = friendWorldFromProfile(profile);
    const previous = old.get(code);
    if (previous) {
      world.cooldownUntil = Number(previous.cooldownUntil) || 0;
      world.tug = previous.tug || null;
      world.raids = Number(previous.raids) || 0;
      world.stolen = Number(previous.stolen) || 0;
      world.nextAt = Number(previous.nextAt) || 0;
    }
    return world;
  }).filter(Boolean);
  state.worlds = base.concat(friends);
}
export function scheduleCloudSync() {
  if (!onlineState.ready || !onlineState.profileReady) return;
  if (onlineState.syncTimer) clearTimeout(onlineState.syncTimer);
  onlineState.syncTimer = setTimeout(() => {
    onlineState.syncTimer = 0;
    syncProfile().catch(error => {
      onlineState.lastError = friendlyCloudError(error);
      updateOnlineUi();
    });
  }, 1800);
}
export function loadCloudSdk() {
  if (window.cloudbase) return Promise.resolve(window.cloudbase);
  if (window.__cloudSdkPromise) return window.__cloudSdkPromise;
  window.__cloudSdkPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = CLOUD_SDK_URL;
    script.async = true;
    script.onload = () => window.cloudbase ? resolve(window.cloudbase) : reject(new Error('CloudBase SDK 已加载但没有全局对象'));
    script.onerror = () => { window.__cloudSdkPromise = null; reject(new Error('CloudBase SDK 加载失败，请检查网络')); };
    document.head.appendChild(script);
  });
  return window.__cloudSdkPromise;
}
export async function createProfileRow() {
  const db = onlineState.db;
  if (!db) throw new Error('云数据库未初始化');
  let lastError = null;
  for (let attempt = 0; attempt < 6; attempt++) {
    const code = state.friendCode || randomFriendCode();
    const payload = {...profilePayload(), code};
    const result = await db.from('tribe_players').insert(payload);
    if (!result.error) {
      state.friendCode = code;
      onlineState.profile = payload;
      onlineState.profileReady = true;
      onlineState.lastSync = Date.now();
      onlineState.lastError = '';
      return payload;
    }
    lastError = result.error;
    state.friendCode = '';
    if (!/duplicate|unique|23505|owner_id/i.test(cloudError(result.error))) break;
  }
  throw lastError || new Error('创建云端部落失败');
}
export function applyRemoteProfile(profile) {
  if (!profile) return;
  onlineState.profile = profile;
  onlineState.profileReady = true;
  onlineState.lastSync = Date.now();
  const code = normalizeFriendCode(profile.code);
  if (code.length >= 6) state.friendCode = code;
  // 新版好友关系以双向关系表为准；旧存档里的单向 friends 数组只作兼容展示，不再直接信任。
  if ((!state.chiefName || state.chiefName === '酋长') && profile.name) state.chiefName = String(profile.name).slice(0, 12);
}
export async function pullOwnProfile() {
  const db = onlineState.db;
  if (!db) throw new Error('云数据库未初始化');
  const result = await db.from('tribe_players').select('*').eq('owner_id', onlineState.uid).limit(1);
  if (result.error) throw result.error;
  const row = Array.isArray(result.data) ? result.data[0] : null;
  if (row) {
    applyRemoteProfile(row);
    save();
  } else {
    await createProfileRow();
    save();
  }
  await pullRaids();
  await pullFriendships();
  await pullFriendRequests();
  await pullActiveRaids();
  await refreshFriendsData(false);
}
export async function syncProfile() {
  if (!onlineState.ready || !onlineState.db) return false;
  if (!state.friendCode) return !!(await createProfileRow());
  const payload = profilePayload();
  const result = await onlineState.db.from('tribe_players').update(payload).eq('code', state.friendCode);
  if (result.error) {
    if (/PGRST116|0 rows|not found/i.test(cloudError(result.error))) {
      const inserted = await onlineState.db.from('tribe_players').insert(payload);
      if (inserted.error) throw inserted.error;
    } else {
      throw result.error;
    }
  }
  onlineState.profile = payload;
  onlineState.profileReady = true;
  onlineState.lastSync = Date.now();
  onlineState.lastError = '';
  return true;
}
export async function refreshOwnEconomy() {
  // v2 单一权威：好友 PvP 后的资源/连守/称号一律回读服务端行，客户端不做本地加减。
  if (!onlineState.ready || !onlineState.profileReady || !onlineState.db) return false;
  const result = await onlineState.db.from('tribe_players').select('*').eq('owner_id', onlineState.uid).limit(1);
  if (result.error) throw result.error;
  const row = Array.isArray(result.data) ? result.data[0] : null;
  if (!row) return false;
  RESOURCES.forEach(r => {
    if (Number.isFinite(Number(row.resources && row.resources[r.key]))) {
      state.resources[r.key] = Math.max(0, Math.floor(Number(row.resources[r.key])));
    }
  });
  const streak = Math.max(0, Math.floor(Number(row.defense_streak) || 0));
  state.stats.defenseStreak = streak;
  state.stats.bestStreak = Math.max(Math.max(0, Math.floor(Number(state.stats.bestStreak) || 0)), streak);
  state.stats.guardTitles = Math.max(0, Math.floor(Number(row.guard_titles) || 0));
  onlineState.profile = {...(onlineState.profile || {}), resources:row.resources, defense_streak:streak, guard_titles:state.stats.guardTitles};
  save();
  render();
  return true;
}
export async function pullRaids() {
  if (!onlineState.ready || !onlineState.profileReady || !onlineState.db) return [];
  const result = await onlineState.db.from('tribe_raids')
    .select('*').eq('defender_owner', onlineState.uid).order('id', 'desc').limit(30);
  if (result.error) throw result.error;
  const rows = Array.isArray(result.data) ? result.data : [];
  const seen = new Set(state.raidSeen.map(String));
  const fresh = rows.filter(row => !seen.has(String(row.id)));
  if (!fresh.length) return [];
  const messages = [];
  fresh.forEach(row => {
    const key = String(row.resource || '');
    const amount = Math.max(0, Math.floor(Number(row.amount) || 0));
    const bonus = Math.max(0, Math.floor(Number(row.defense_bonus) || 0));
    const streak = Math.max(0, Math.floor(Number(row.defender_streak) || 0));
    // v2：资源增减以服务端行唯一权威为准，客户端不再本地扣减（避免双记账）。
    if (RESOURCES.some(r => r.key === key) && amount > 0) {
      state.stats.losses = Math.max(0, Math.floor(Number(state.stats.losses) || 0)) + 1;
    } else if (RESOURCES.some(r => r.key === key)) {
      state.stats.defended = Math.max(0, Math.floor(Number(state.stats.defended) || 0)) + 1;
    }
    state.raidSeen.push(String(row.id));
    const attacker = String(row.attacker_name || '好友');
    const resourceName = (RESOURCES.find(r => r.key === key) || {}).name || key;
    state.raidReports.push({
      id:'cloud_' + row.id,
      at:Date.parse(row.created_at) || Date.now(),
      attacker,
      code:String(row.attacker_code || '').toUpperCase(),
      key,
      loot:amount,
      ok:amount <= 0,
      bonus,
      streak,
      source:'friend'
    });
    messages.push(amount > 0 ? attacker + ' 抢走了 ' + amount + ' ' + resourceName : attacker + ' 来抢，但空手而归' + (bonus > 0 ? '，服务端防守奖励 +' + bonus : ''));
  });
  state.raidReports = state.raidReports.slice(-40);
  state.raidSeen = state.raidSeen.slice(-120);
  onlineState.newRaids += fresh.length;
  markFriendNotify(true);
  await refreshOwnEconomy();
  save();
  render();
  if (messages.length) setTimeout(() => toast('好友动态：' + messages.slice(0, 2).join('；')), 320);
  if (ui.modal?.type === 'friends') renderModal();
  return fresh;
}
export async function refreshFriendsData(showToast = true) {
  if (!onlineState.ready || !onlineState.profileReady || !onlineState.db) return;
  const codes = state.friends.map(normalizeFriendCode).filter(c => c.length >= 6);
  if (!codes.length) {
    onlineState.friendProfiles = {};
    applyFriendWorlds();
    if (showToast) toast('还没有已通过的好友，先输入好友码申请');
    return;
  }
  const result = await onlineState.db.from('tribe_players').select('*').in('code', codes);
  if (result.error) throw result.error;
  const map = {};
  (Array.isArray(result.data) ? result.data : []).forEach(row => {
    const full = fullPlayer(row);
    if (full) map[full.code] = full;
  });
  onlineState.friendProfiles = map;
  applyFriendWorlds();
  if (ui.modal?.type === 'friends' || ui.modal?.type === 'raid') renderModal();
  if (showToast) toast('好友资料已刷新');
}
export async function updateLegacyFriendsServer() {
  if (!onlineState.ready || !onlineState.profileReady || !onlineState.db) return;
  await onlineState.db.from('tribe_players')
    .update({friends:state.friends.slice(), updated_at:new Date().toISOString()})
    .eq('code', state.friendCode);
  onlineState.profile = {...(onlineState.profile || {}), friends:state.friends.slice()};
}
export function requestSummary(row, side) {
  const code = normalizeFriendCode(side === 'from' ? row.from_code : row.to_code);
  const ownerId = String(side === 'from' ? row.from_owner : row.to_owner || '');
  const name = String(side === 'from' ? row.from_name : row.to_name || code).trim().slice(0, 12) || code;
  return {id:Number(row.id) || 0, code, ownerId, name, avatar:FRIEND_DEFAULT_AVATAR, updated_at:row.updated_at || ''};
}
export async function pullFriendships() {
  if (!onlineState.ready || !onlineState.profileReady || !onlineState.db) return;
  const me = normalizeFriendCode(state.friendCode);
  if (!me) return;
  const [a, b] = await Promise.all([
    onlineState.db.from('tribe_friendships').select('*').eq('code_a', me).eq('status', 'approved'),
    onlineState.db.from('tribe_friendships').select('*').eq('code_b', me).eq('status', 'approved')
  ]);
  if (a.error) throw a.error;
  if (b.error) throw b.error;
  const rows = [...(Array.isArray(a.data) ? a.data : []), ...(Array.isArray(b.data) ? b.data : [])];
  const others = rows.map(row => normalizeFriendCode(row.code_a === me ? row.code_b : row.code_a))
    .filter(c => c.length >= 6 && c !== me);
  state.friends = Array.from(new Set(others));
  onlineState.profile = {...(onlineState.profile || {}), friends:state.friends.slice()};
}
export async function pullFriendRequests() {
  if (!onlineState.ready || !onlineState.profileReady || !onlineState.db) return;
  const me = normalizeFriendCode(state.friendCode);
  if (!me) return;
  const [outRes, inRes] = await Promise.all([
    onlineState.db.from('tribe_friend_requests').select('*').eq('from_code', me).eq('status', 'pending').order('id', 'desc'),
    onlineState.db.from('tribe_friend_requests').select('*').eq('to_code', me).eq('status', 'pending').order('id', 'desc')
  ]);
  if (outRes.error) throw outRes.error;
  if (inRes.error) throw inRes.error;
  const outRows = Array.isArray(outRes.data) ? outRes.data : [];
  const inRows = Array.isArray(inRes.data) ? inRes.data : [];
  const pendingOut = {};
  outRows.forEach(row => { const s = requestSummary(row, 'to'); pendingOut[s.code] = s; });
  onlineState.pendingOut = pendingOut;
  onlineState.pendingIn = inRows.map(row => requestSummary(row, 'from'));
  if (onlineState.pendingIn.length) markFriendNotify(true);
  if (ui.modal?.type === 'friends') renderModal();
}
export async function sendFriendRequest(rawCode) {
  const code = normalizeFriendCode(rawCode);
  if (code.length < 6) { toast('好友码是 6 位大写字母/数字'); return false; }
  if (code === state.friendCode) { toast('不能申请自己'); return false; }
  if (state.friends.includes(code)) { toast('你们已经是好友了'); return false; }
  if (onlineState.pendingIn.some(x => x.code === code)) { toast('对方已经申请过，请到“待我通过”处理'); return false; }
  if (onlineState.pendingOut[code]) { toast('申请已经发出，等对方通过'); return false; }
  if (!onlineState.ready || !onlineState.profileReady || !onlineState.db) {
    toast('先等云同步连上，或点“重新连接”'); return false;
  }
  try {
    const result = await onlineState.db.from('tribe_players').select('*').eq('code', code).limit(1);
    if (result.error) throw result.error;
    const profile = Array.isArray(result.data) ? result.data[0] : null;
    if (!profile) { toast('找不到好友码 ' + code + '，让对方先打开联机'); return false; }
    const now = new Date().toISOString();
    const payload = {
      from_code:state.friendCode, from_owner:onlineState.uid, from_name:String(state.chiefName || '酋长').slice(0, 12),
      to_code:code, to_owner:String(profile.owner_id || ''), to_name:String(profile.name || code).slice(0, 12),
      status:'pending', created_at:now, updated_at:now
    };
    const inserted = await onlineState.db.from('tribe_friend_requests').insert(payload);
    if (inserted.error) throw inserted.error;
    onlineState.pendingOut[code] = {...sanitizePlayer(profile), id:Number(inserted.data?.[0]?.id) || 0};
    toast('申请已发给「' + sanitizePlayer(profile).name + '」，对方通过后才能看到双方部落');
    if (ui.modal?.type === 'friends') renderModal();
    return true;
  } catch (error) {
    onlineState.lastError = friendlyCloudError(error);
    toast(onlineState.lastError);
    return false;
  }
}
export async function approveFriendRequest(row) {
  if (!row || !row.code || !onlineState.db) return false;
  const code = normalizeFriendCode(row.code);
  try {
    await onlineState.db.from('tribe_friend_requests')
      .update({status:'approved', updated_at:new Date().toISOString()}).eq('id', row.id);
    await onlineState.db.from('tribe_friendships').insert({
      code_a:state.friendCode, code_b:code,
      owner_a:onlineState.uid, owner_b:row.ownerId || '',
      name_a:String(state.chiefName || '酋长').slice(0, 12), name_b:String(row.name || code).slice(0, 12),
      status:'approved', created_at:new Date().toISOString()
    });
    if (!state.friends.includes(code)) state.friends.push(code);
    onlineState.pendingIn = onlineState.pendingIn.filter(x => x.code !== code);
    await updateLegacyFriendsServer();
    await refreshFriendsData(false);
    save();
    toast('已通过「' + row.name + '」，双方部落可以互访');
    if (ui.modal?.type === 'friends') renderModal();
    return true;
  } catch (error) {
    onlineState.lastError = friendlyCloudError(error);
    toast(onlineState.lastError);
    return false;
  }
}
export async function rejectFriendRequest(row, canceled = false) {
  if (!row || !onlineState.db) return;
  try {
    await onlineState.db.from('tribe_friend_requests')
      .update({status:canceled ? 'canceled' : 'rejected', updated_at:new Date().toISOString()})
      .eq('id', row.id);
    onlineState.pendingIn = onlineState.pendingIn.filter(x => x.code !== row.code);
    delete onlineState.pendingOut[row.code];
    toast(canceled ? '已取消申请' : '已拒绝这条申请');
    if (ui.modal?.type === 'friends') renderModal();
  } catch (error) {
    onlineState.lastError = friendlyCloudError(error);
    toast(onlineState.lastError);
  }
}
export async function removeFriendByCode(rawCode) {
  const code = normalizeFriendCode(rawCode);
  const before = state.friends.slice();
  state.friends = state.friends.filter(c => c !== code);
  delete onlineState.friendProfiles[code];
  applyFriendWorlds();
  try {
    if (onlineState.db) {
      await onlineState.db.from('tribe_friendships').delete().eq('code_a', state.friendCode).eq('code_b', code);
      await onlineState.db.from('tribe_friendships').delete().eq('code_a', code).eq('code_b', state.friendCode);
    }
    await updateLegacyFriendsServer();
    save();
    if (ui.modal?.type === 'friends') renderModal();
    toast('已从好友列表移除');
  } catch (error) {
    state.friends = before;
    onlineState.lastError = friendlyCloudError(error);
    toast(onlineState.lastError);
  }
}
export function copyFriendCode() {
  const code = state.friendCode;
  if (!code) { toast('好友码还没生成，先点重新连接'); return; }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(code).then(() => toast('好友码 ' + code + ' 已复制')).catch(() => toast('好友码：' + code));
  } else {
    toast('好友码：' + code);
  }
}
export async function pullActiveRaids() {
  if (!onlineState.ready || !onlineState.profileReady || !onlineState.db) return [];
  const result = await onlineState.db.from('tribe_active_raids')
    .select('*').eq('defender_owner', onlineState.uid).in('status', ['active', 'settled']).order('id', 'desc').limit(10);
  if (result.error) throw result.error;
  const rows = Array.isArray(result.data) ? result.data : [];
  onlineState.activeRaids = rows.filter(r => r.status === 'active');
  const now = Date.now();
  // v2：服务端终局行到窗口结束后只读展示，防守方不再本地推演胜负与奖励。
  const settled = rows.find(r => r.status === 'settled' && r.settled_win != null
    && !state.raidSeen.includes('act_' + r.id)
    && now >= new Date(r.expires_at || now).getTime());
  if (settled) {
    state.raidSeen.push('act_' + settled.id);
    state.raidSeen = state.raidSeen.slice(-120);
    state.incomingFriend = null;
    const attackerWin = !!settled.settled_win;
    const loot = Math.max(0, Math.floor(Number(settled.settled_loot) || 0));
    const bonus = Math.max(0, Math.floor(Number(settled.defense_bonus) || 0));
    const streak = Math.max(0, Math.floor(Number(settled.defender_streak) || 0));
    const defended = !attackerWin || loot <= 0;
    const key = String(settled.resource || '');
    const resourceName = (RESOURCES.find(r => r.key === key) || {}).name || key;
    const attacker = String(settled.attacker_name || '好友');
    state.stats.defenseStreak = streak;
    state.stats.bestStreak = Math.max(Math.max(0, Math.floor(Number(state.stats.bestStreak) || 0)), streak);
    ui.modal = {
      type:'reward', defense:true, result:defended ? 'win' : 'loss', win:defended,
      amount:loot, contested:Math.max(0, Math.floor(Number(settled.expected_amount) || 0)),
      lines:[
        defended
          ? '服务端结算：你守住了仓库，' + attacker + ' 空手而归。'
          : '服务端结算：' + attacker + ' 拖走了 ' + loot + ' ' + resourceName + '。',
        defended ? '防守奖励 +' + bonus + ' ' + resourceName + '（服务端发放）' : '失败不掉额外资源，下次留点空闲族人',
        '连续守住 ' + streak + ' 次'
      ]
    };
    await refreshOwnEconomy();
    save();
    renderModal();
    render();
    return rows;
  }
  const active = onlineState.activeRaids.find(r => new Date(r.expires_at || now).getTime() > now);
  if (!active) { state.incomingFriend = null; return []; }
  const key = active.resource;
  const startedAt = new Date(active.started_at || now).getTime();
  const deadline = new Date(active.expires_at || now + 12000).getTime();
  state.incomingFriend = {
    id:String(active.id), activeId:active.id,
    worldId:'friend_' + active.attacker_code,
    worldName:String(active.attacker_name || '好友'),
    key, slotId:slotIdForResource(key),
    amount:Math.max(8, Math.floor(Number(active.expected_amount) || Number(active.workers) * 11 || 8)),
    enemies:Math.max(1, Math.floor(Number(active.workers) || 1)),
    startedAt, deadline, defenders:0, tug:null, source:'friend',
    attackerCode:active.attacker_code
  };
  return [active];
}
export async function createActiveRaid(world, key, workers, expectedAmount) {
  if (!onlineState.db || !world?.friendCode) return null;
  const now = new Date();
  const payload = {
    attacker_owner:onlineState.uid,
    attacker_code:state.friendCode,
    attacker_name:String(state.chiefName || '酋长').slice(0, 12),
    defender_owner:world.ownerId || '',
    defender_code:world.friendCode,
    defender_name:String(world.name || '好友').slice(0, 12),
    resource:key, workers:Math.max(1, Math.round(workers)),
    expected_amount:Math.max(0, Math.round(expectedAmount || 0)),
    status:'active',
    started_at:now.toISOString(),
    expires_at:new Date(now.getTime() + 12000).toISOString()
  };
  const result = await onlineState.db.from('tribe_active_raids').insert(payload);
  if (result.error) throw result.error;
  const row = Array.isArray(result.data) ? result.data[0] : result.data;
  return row?.id || null;
}
export async function closeActiveRaid(activeId) {
  if (!activeId || !onlineState.db) return;
  try {
    await onlineState.db.from('tribe_active_raids')
      .update({status:'closed', expires_at:new Date().toISOString()})
      .eq('id', activeId).eq('attacker_owner', onlineState.uid);
  } catch (error) { /* 关闭记录失败不影响本次抢夺结算 */ }
}
export async function syncOnlineFriends() {
  await pullFriendships();
  await pullFriendRequests();
  await refreshFriendsData(false);
}
export function startOnlinePolling() {
  if (onlineState.pollTimer) clearInterval(onlineState.pollTimer);
  if (onlineState.activePollTimer) clearInterval(onlineState.activePollTimer);
  onlineState.pollTimer = setInterval(() => {
    if (document.hidden || !onlineState.profileReady) return;
    Promise.all([
      pullRaids().catch(() => {}),
      pullFriendRequests().catch(() => {}),
      pullFriendships().catch(() => {})
    ]).then(() => refreshFriendsData(false).catch(() => {}))
      .catch(error => { onlineState.lastError = friendlyCloudError(error); updateOnlineUi(); });
  }, 8000);
  onlineState.activePollTimer = setInterval(() => {
    if (document.hidden || !onlineState.profileReady) return;
    pullActiveRaids().catch(error => { onlineState.lastError = friendlyCloudError(error); updateOnlineUi(); });
  }, 2000);
}
export async function initOnline(force = false) {
  if (onlineState.loading) return onlineState;
  if (onlineState.ready && onlineState.profileReady && !force) return onlineState;
  if (location.protocol === 'file:') {
    onlineState.lastError = '这是本地文件模式，浏览器不允许直连云同步。请打开公网版本，或双击 start-online.bat 用本地服务器打开。';
    onlineState.loading = false;
    updateOnlineUi();
    if (ui.modal?.type === 'friends') renderModal();
    return onlineState;
  }
  onlineState.loading = true;
  onlineState.lastError = '';
  updateOnlineUi();
  if (ui.modal?.type === 'friends') renderModal();
  try {
    const sdk = await loadCloudSdk();
    const app = sdk.init({env:CLOUD_ENV, region:CLOUD_REGION});
    const auth = app.auth;
    const authResult = await auth.signInAnonymously();
    if (authResult && authResult.error) throw authResult.error;
    const uid = (auth.currentUser && auth.currentUser.uid) || (authResult && authResult.data && authResult.data.user && authResult.data.user.uid);
    if (!uid) throw new Error('匿名登录成功，但没有拿到 UID');
    onlineState.app = app;
    onlineState.auth = auth;
    onlineState.db = app.rdb();
    onlineState.uid = uid;
    onlineState.ready = true;
    await pullOwnProfile();
    startOnlinePolling();
  } catch (error) {
    onlineState.ready = !!(onlineState.app && onlineState.uid);
    onlineState.profileReady = false;
    onlineState.lastError = friendlyCloudError(error);
  } finally {
    onlineState.loading = false;
    updateOnlineUi();
    if (ui.modal?.type === 'friends') renderModal();
  }
  return onlineState;
}
export function updateOnlineUi() {
  updateFriendNotify();
}
export async function startFriendRaid(world, key, workers) {
  if (!world || !world.isFriend || !world.friendCode) return false;
  if (!onlineState.ready || !onlineState.profileReady || !onlineState.db) {
    toast('好友抢夺需要先连上云同步');
    renderModal();
    return false;
  }
  if (rt.raidBusy) return false;
  rt.raidBusy = true;
  let activeId = null;
  try {
    await syncProfile();
    const expectedAmount = worldRaidLoot(world, key, workers);
    activeId = await createActiveRaid(world, key, workers, expectedAmount);
    const result = await onlineState.db.rpc('tribe_async_raid', {
      p_defender_code: world.friendCode,
      p_resource: key,
      p_workers: Math.max(1, Math.round(workers)),
      p_active_id: activeId
    });
    if (result.error) throw result.error;
    const data = Array.isArray(result.data) ? result.data[0] : result.data;
    if (!data || typeof data.win !== 'boolean') throw new Error('云端没有返回抢夺结果');
    const now = Date.now();
    const plan = worldTugPlan(world, key, workers, now);
    const win = !!data.win;
    const duration = win ? 2600 : 5200;
    world.tug = {
      key, workers, activeId,
      enemyWorkers:Math.max(1, Math.round(Number(data.enemyWorkers) || world.defense || 1)),
      startP:plan.startP,
      targetP:win ? 0 : 1,
      start:now,
      marchAt:now,
      end:now + duration,
      duration,
      win,
      stalemate:false,
      friendResult:data
    };
    state.worldsUpdated = now;
    save();
    if (rt.worldTugTimer) clearTimeout(rt.worldTugTimer);
    rt.worldTugTimer = setTimeout(() => {
      const current = worldById(world.id);
      if (current && current.tug) resolveWorldTug(current, true);
      closeActiveRaid(activeId);
    }, duration + 30);
    renderModal();
    return true;
  } catch (error) {
    rt.raidBusy = false;
    closeActiveRaid(activeId);
    onlineState.lastError = friendlyCloudError(error);
    toast(onlineState.lastError);
    renderModal();
    return false;
  }
}

