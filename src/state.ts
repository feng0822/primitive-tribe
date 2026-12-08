// state.ts — auto-split from monolithic index.html (behavior preserved)
import { COLLECTIBLES, FIELD_SLOT_IDS, FIELD_SLOT_TYPES, HOUSE_MAX, INVASION_WINDOW_MS, LOVE_MAX, MURAL_TOTAL, PEOPLE_TRAITS, RESOURCES, SAVE_KEY, WAREHOUSE_MAX, WORLD_BLUEPRINTS, WORLD_LANES } from './config.ts';
import { ensurePeople } from './people.ts';
import { worldSpotSet } from './world.ts';

export function makeFieldSlots() {
  return FIELD_SLOT_TYPES.map((key, lane) => ({
    id:'s' + lane,
    lane,
    key,
    v:.12 + Math.random() * .72,
    seed:Math.floor(Math.random() * 2147483647),
    empty:false,
    respawnAt:0
  }));
}
export const makeWorlds = () => WORLD_BLUEPRINTS.map(w => ({
  ...w,
  resources:{...w.resources},
  spots:worldSpotSet(w.id),
  jobs:{},
  tug:null,
  nextAt:0,
  cooldownUntil:0,
  raids:0,
  stolen:0
}));
export const DEFAULT = () => ({
  version:10,
  resources:{wood:80, stone:70, meat:90, egg:90},
  population:5,
  elites:0,
  eliteUnlocked:false,
  house:1,
  warehouse:1,
  love:1,
  chiefName:'酋长',
  chiefAvatar:'https://aka.doubaocdn.com/s/4UxcgLrjEj',
  friendCode:'',
  friends:[],
  raidSeen:[],
  jobs:{},
  spots:makeFieldSlots(),
  resourceGathers:{wood:0, stone:0, meat:0, egg:0},
  collectibles:Object.fromEntries(COLLECTIBLES.map(c => [c.id, 0])),
  people:[],
  totem:{active:'', until:0, cooldownUntil:0, guardCharge:0, seekCharges:0},
  skills:{stoneUntil:0, roarUntil:0},
  hunter:{nextAt:0, track:null, run:null, lastResult:''},
  cave:{dragonTrips:0, unlocked:false, lastDay:'', run:null, lastResult:''},
  mural:{pieces:0},
  dragon:null,
  claimed:[],
  incoming:null,
  incomingFriend:null,
  nextInvasionAt:0,
  stats:{gathers:0, births:0, explores:0, wins:0, losses:0, defended:0},
  lastSeen:Date.now(),
  tutorialDone:false,
  visitedField:false,
  worlds:makeWorlds(),
  worldsUpdated:Date.now()
});

export const isPlainObject = v => v && typeof v === 'object' && !Array.isArray(v);
export const merge = (base, saved) => {
  if (!isPlainObject(saved)) return base;
  Object.keys(base).forEach(k => {
    const current = base[k], value = saved[k];
    if (value === undefined) return;
    if (Array.isArray(current)) {
      if (Array.isArray(value)) base[k] = value;
    } else if (isPlainObject(current)) {
      if (isPlainObject(value)) base[k] = Object.keys(current).length ? merge(current, value) : value;
    } else if (current === null) {
      if (value === null || isPlainObject(value)) base[k] = value;
    } else if (typeof value === typeof current) {
      base[k] = value;
    }
  });
  return base;
};

export let state = DEFAULT();
export let rawSave = null;
export let savePausedForImport = false;
try {
  rawSave = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
  state = merge(state, rawSave);
} catch (e) {}
state.version = 10;
state.friendCode = String(state.friendCode || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
state.friends = Array.isArray(state.friends)
  ? Array.from(new Set(state.friends.map(c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)).filter(c => c.length >= 6)))
  : [];
state.raidSeen = Array.isArray(state.raidSeen) ? state.raidSeen.map(String).slice(-120) : [];
state.raidReports = Array.isArray(state.raidReports)
  ? state.raidReports.filter(isPlainObject).slice(-40) : [];
state.house = Math.min(HOUSE_MAX, Math.max(1, Math.floor(Number(state.house) || 1)));
state.warehouse = Math.min(WAREHOUSE_MAX, Math.max(1, Math.floor(Number(state.warehouse) || 1)));
state.population = Math.max(0, Math.floor(Number(state.population) || 0));
state.elites = Math.max(0, Math.floor(Number(state.elites) || 0));
state.eliteUnlocked = !!state.eliteUnlocked || state.population >= 1000 || state.elites > 0;
state.people = Array.isArray(state.people) ? state.people.filter(p => isPlainObject(p) && typeof p.name === 'string').slice(0, state.population) : [];
state.people.forEach((p, i) => {
  if (!PEOPLE_TRAITS[p.trait]) p.trait = Object.keys(PEOPLE_TRAITS)[i % Object.keys(PEOPLE_TRAITS).length];
  if (!p.id) p.id = 'p' + (i + 1);
});
state.totem = isPlainObject(state.totem) ? state.totem : {active:null, until:0, cooldownUntil:0, guardCharge:0, seekCharges:0};
state.totem.active = typeof state.totem.active === 'string' ? state.totem.active : null;
state.totem.until = Number.isFinite(state.totem.until) ? state.totem.until : 0;
state.totem.cooldownUntil = Number.isFinite(state.totem.cooldownUntil) ? state.totem.cooldownUntil : 0;
state.totem.guardCharge = Math.max(0, Math.floor(Number(state.totem.guardCharge) || 0));
state.totem.seekCharges = Math.max(0, Math.floor(Number(state.totem.seekCharges) || 0));
state.skills = isPlainObject(state.skills) ? state.skills : {stoneUntil:0, roarUntil:0};
state.skills.stoneUntil = Number.isFinite(state.skills.stoneUntil) ? state.skills.stoneUntil : 0;
state.skills.roarUntil = Number.isFinite(state.skills.roarUntil) ? state.skills.roarUntil : 0;
state.skills.hornUntil = Number.isFinite(state.skills.hornUntil) ? state.skills.hornUntil : 0;
state.skills.hornCdUntil = Number.isFinite(state.skills.hornCdUntil) ? state.skills.hornCdUntil : 0;
state.hunter = isPlainObject(state.hunter) ? state.hunter : {nextAt:0, track:null, run:null, lastResult:''};
state.hunter.nextAt = Number.isFinite(state.hunter.nextAt) ? state.hunter.nextAt : 0;
state.hunter.track = isPlainObject(state.hunter.track) ? state.hunter.track : null;
state.hunter.run = isPlainObject(state.hunter.run) ? state.hunter.run : null;
state.cave = isPlainObject(state.cave) ? state.cave : {dragonTrips:0, unlocked:false, lastDay:'', run:null};
state.cave.dragonTrips = Math.max(0, Math.floor(Number(state.cave.dragonTrips) || 0));
state.cave.unlocked = !!state.cave.unlocked || state.cave.dragonTrips >= 3;
state.cave.lastDay = String(state.cave.lastDay || '');
state.cave.lastResult = String(state.cave.lastResult || '');
state.cave.run = isPlainObject(state.cave.run) ? state.cave.run : null;
state.mural = isPlainObject(state.mural) ? state.mural : {pieces:0};
state.mural.pieces = Math.min(MURAL_TOTAL, Math.max(0, Math.floor(Number(state.mural.pieces) || 0)));
ensurePeople();
state.chiefName = String(state.chiefName || '酋长').trim().slice(0, 12) || '酋长';
state.chiefAvatar = String(state.chiefAvatar || 'https://aka.doubaocdn.com/s/4UxcgLrjEj');
// 旧存档里保存的失效图床头像迁回默认头像（内嵌版默认值已是 data URI）。
if (state.chiefAvatar.indexOf('https://aka.doubaocdn.com') === 0 && state.chiefAvatar !== 'https://aka.doubaocdn.com/s/4UxcgLrjEj') {
  state.chiefAvatar = 'https://aka.doubaocdn.com/s/4UxcgLrjEj';
}
state.incoming = isPlainObject(state.incoming) ? state.incoming : null;
if (state.incoming) {
  const inc = state.incoming;
  const sourceSpots = rawSave?.spots && typeof rawSave.spots === 'object' ? rawSave.spots : state.spots;
  const spotList = Object.values(sourceSpots || {}).filter(isPlainObject);
  if (!inc.slotId || !spotList.some(s => s.id === inc.slotId)) {
    const picked = spotList.find(s => s.key === inc.key && !s.empty) ||
      spotList.find(s => !s.empty) || spotList[0];
    inc.slotId = picked?.id || 's0';
  }
  inc.startedAt = Number.isFinite(inc.startedAt) ? inc.startedAt : Date.now();
  inc.deadline = Number.isFinite(inc.deadline) ? inc.deadline : inc.startedAt + INVASION_WINDOW_MS;
  inc.defenders = Math.max(0, Math.floor(Number(inc.defenders) || 0));
  inc.guardBless = Math.max(0, Math.floor(Number(inc.guardBless) || 0));
  inc.skillDefense = Math.max(0, Math.floor(Number(inc.skillDefense) || 0));
  inc.tug = isPlainObject(inc.tug) ? inc.tug : null;
}
state.incomingFriend = isPlainObject(state.incomingFriend) ? state.incomingFriend : null;
state.nextInvasionAt = Number.isFinite(state.nextInvasionAt) ? state.nextInvasionAt : 0;
state.stats = isPlainObject(state.stats) ? state.stats : {};
state.stats.defended = Math.max(0, Math.floor(Number(state.stats.defended) || 0));
state.stats.defenseStreak = Math.max(0, Math.floor(Number(state.stats.defenseStreak) || 0));
state.stats.bestStreak = Math.max(0, Math.floor(Number(state.stats.bestStreak) || 0));
state.stats.guardTitles = Math.max(0, Math.floor(Number(state.stats.guardTitles) || 0));
state.love = Math.min(LOVE_MAX, Math.max(1, Math.floor(Number(state.love) || 1)));
state.collectibles = isPlainObject(state.collectibles) ? state.collectibles : {};
COLLECTIBLES.forEach(c => {
  const n = Number(state.collectibles[c.id]);
  state.collectibles[c.id] = Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
});
state.worlds = WORLD_BLUEPRINTS.map(bp => {
  const old = (Array.isArray(state.worlds) ? state.worlds : []).find(w => w && w.id === bp.id) || {};
  const validSpots = isPlainObject(old.spots) && RESOURCES.every(r => {
    const s = old.spots[r.key];
    return isPlainObject(s) && Number.isFinite(s.u) && Number.isFinite(s.v);
  });
  return {
    ...bp,
    resources:{...bp.resources, ...(isPlainObject(old.resources) ? old.resources : {})},
    spots:validSpots ? Object.fromEntries(RESOURCES.map(r => [r.key, {
      ...old.spots[r.key],
      lane:WORLD_LANES[r.key],
      u:(WORLD_LANES[r.key] + .5) / 8
    }])) : worldSpotSet(bp.id),
    jobs:isPlainObject(old.jobs) ? old.jobs : {},
    tug:isPlainObject(old.tug) ? old.tug : null,
    nextAt:Number.isFinite(old.nextAt) ? old.nextAt : 0,
    cooldownUntil:Number.isFinite(old.cooldownUntil) ? old.cooldownUntil : 0,
    raids:Number.isFinite(old.raids) ? old.raids : 0,
    stolen:Number.isFinite(old.stolen) ? old.stolen : 0,
    level:Math.min(15, Math.max(bp.level, Math.floor(Number(old.level) || bp.level))),
    defense:Math.min(24, Math.max(bp.defense, Math.floor(Number(old.defense) || bp.defense))),
    grownAt:Number.isFinite(old.grownAt) ? old.grownAt : 0,
    grudge:Math.max(0, Math.floor(Number(old.grudge) || 0)),
    revengeAt:Number.isFinite(old.revengeAt) ? old.revengeAt : 0,
    news:String(old.news || ''),
    newsAt:Number.isFinite(old.newsAt) ? old.newsAt : 0,
    nextFightAt:Number.isFinite(old.nextFightAt) ? old.nextFightAt : 0
  };
});
state.checkin = isPlainObject(state.checkin) ? state.checkin : {lastDay:'', streak:0};
state.checkin.lastDay = String(state.checkin.lastDay || '');
state.checkin.streak = Math.max(0, Math.floor(Number(state.checkin.streak) || 0));

export const rawSpots = isPlainObject(rawSave?.spots) ? rawSave.spots : null;
export const rawJobs = isPlainObject(rawSave?.jobs) ? rawSave.jobs : {};
export const slotFormat = !!rawSpots && FIELD_SLOT_IDS.every(id => isPlainObject(rawSpots[id]));
if (!slotFormat && rawSpots) {
  const legacyLane = {};
  Object.entries(rawSpots).forEach(([key, spot]) => {
    const resource = RESOURCES.some(r => r.key === key) ? key : null;
    if (!resource || !isPlainObject(spot)) return;
    let lane = Number.isInteger(spot.lane) ? spot.lane : WORLD_LANES[resource];
    lane = Math.min(7, Math.max(0, lane));
    legacyLane[lane] = {key:resource, v:spot.v, seed:spot.seed};
  });
  const seedSlots = makeFieldSlots();
  const nextSpots = {};
  FIELD_SLOT_IDS.forEach((id, lane) => {
    const prev = legacyLane[lane];
    const seedSlot = seedSlots[lane];
    nextSpots[id] = {
      ...seedSlot,
      key:prev?.key || seedSlot.key,
      v:Number.isFinite(prev?.v) ? Math.min(1, Math.max(0, prev.v)) : seedSlot.v,
      seed:Number.isFinite(prev?.seed) ? prev.seed : seedSlot.seed,
      empty:false,
      respawnAt:0
    };
  });
  const nextJobs = {};
  Object.entries(rawJobs).forEach(([oldKey, job]) => {
    if (!isPlainObject(job) || !Number.isFinite(job.end) || !Number.isFinite(job.workers) || job.workers <= 0) return;
    const resource = RESOURCES.some(r => r.key === job.resource) ? job.resource :
      (RESOURCES.some(r => r.key === oldKey) ? oldKey : null);
    if (!resource) return;
    let slot = Object.values(nextSpots).find(s => s.key === resource && !nextJobs[s.id] && legacyLane[s.lane]?.key === resource);
    if (!slot) slot = Object.values(nextSpots).find(s => s.key === resource && !nextJobs[s.id]);
    if (!slot) slot = Object.values(nextSpots).find(s => !nextJobs[s.id]);
    if (!slot) return;
    slot.key = resource;
    nextJobs[slot.id] = {...job, slot:slot.id, resource};
  });
  state.spots = nextSpots;
  state.jobs = nextJobs;
} else {
  const source = rawSpots || state.spots;
  const nextSpots = {};
  FIELD_SLOT_IDS.forEach((id, lane) => {
    const old = isPlainObject(source[id]) ? source[id] : {};
    nextSpots[id] = {
      id,
      lane,
      key:RESOURCES.some(r => r.key === old.key) ? old.key : FIELD_SLOT_TYPES[lane],
      v:Number.isFinite(old.v) ? Math.min(1, Math.max(0, old.v)) : (.12 + Math.random() * .72),
      seed:Number.isFinite(old.seed) ? old.seed : Math.floor(Math.random() * 2147483647),
      empty:!!old.empty,
      respawnAt:Number.isFinite(old.respawnAt) ? old.respawnAt : 0
    };
  });
  state.spots = nextSpots;
  const nextJobs = {};
  Object.entries(rawJobs).forEach(([slotId, job]) => {
    if (!FIELD_SLOT_IDS.includes(slotId) || !isPlainObject(job) ||
        !Number.isFinite(job.end) || !Number.isFinite(job.workers) || job.workers <= 0) return;
    const slot = state.spots[slotId];
    if (!slot || slot.empty) return;
    nextJobs[slotId] = {...job, slot:slotId, resource:slot.key};
  });
  state.jobs = nextJobs;
}
state.resourceGathers = isPlainObject(state.resourceGathers) ? state.resourceGathers : {};
RESOURCES.forEach(r => {
  const n = Number(state.resourceGathers[r.key]);
  state.resourceGathers[r.key] = Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
});
Object.values(state.jobs).forEach(job => {
  const r = RESOURCES.find(x => x.key === job.resource);
  if (!r) return;
  if (!Number.isFinite(job.start)) job.start = Date.now();
  if (!Number.isFinite(job.duration) || job.duration <= 0) job.duration = Math.max(1, job.end - job.start);
  if (!Number.isFinite(job.level)) job.level = Math.min(20, Math.max(1, 1 + Math.floor((state.resourceGathers[job.resource] || 0) / 3)));
  if (!Number.isFinite(job.reward) || job.reward <= 0) {
    job.reward = Math.round(r.unit * (1 + (job.level - 1) * .35));
  }
});
if (!Number.isFinite(state.worldsUpdated) || state.worldsUpdated <= 0) state.worldsUpdated = 0;


export function setState(v){ state = v; }
export function setSavePausedForImport(v){ savePausedForImport = v; }
