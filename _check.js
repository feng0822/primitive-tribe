
(() => {
  'use strict';

  const SAVE_KEY = 'primitiveTribeReboot_v1';
  const CLOUD_ENV = 'cultural-sparrow-d5ey9ed15916270';
  const CLOUD_REGION = 'ap-shanghai';
  const CLOUD_SDK_URL = 'https://static.cloudbase.net/cloudbase-js-sdk/3.11.2/cloudbase.full.js';
  const FRIEND_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const FRIEND_DEFAULT_AVATAR = 'https://aka.doubaocdn.com/s/4UxcgLrjEj';
  let onlineState = {
    ready:false, loading:false, profileReady:false, app:null, auth:null, db:null,
    uid:'', profile:null, friendProfiles:{}, lastError:'', lastSync:0,
    syncTimer:0, pollTimer:0, friendNotify:false, newRaids:0
  };
  const FOOD_PER_PERSON = 15;
  const ASSETS = {
    main: {url:'https://aka.doubaocdn.com/s/Tm15VtHTUo', w:640, h:1138},
    field: {url:'https://aka.doubaocdn.com/s/XUgl2rIIuf', w:900, h:1400},
    worker: {url:'https://aka.doubaocdn.com/s/I6LHoXaVsV', w:640, h:1138},
    workerCutout: {url:'https://aka.doubaocdn.com/s/1pVhRiKN2e', w:192, h:420},
    guide: {url:'https://aka.doubaocdn.com/s/bVD4SjOpgX', w:360, h:480},
    gather: {url:'https://aka.doubaocdn.com/s/II0PG8VmpB', w:504, h:896},
    tasks: {url:'https://aka.doubaocdn.com/s/0XHYW7wgsY', w:504, h:896},
    love: {url:'https://aka.doubaocdn.com/s/cnAu2tP82k', w:400, h:711},
    dragon: {url:'https://aka.doubaocdn.com/s/khwhMGlVVo', w:400, h:711},
    warehouse: {url:'https://aka.doubaocdn.com/s/3ev8fFVqtV', w:640, h:1138}
  };
  const RESOURCE_SPRITES = {
    wood: [
      'https://aka.doubaocdn.com/s/QVf3lldVil',
      'https://aka.doubaocdn.com/s/u7hcgekMWR',
      'https://aka.doubaocdn.com/s/0v789eQ3uL',
      'https://aka.doubaocdn.com/s/eY53NcdyvX',
      'https://aka.doubaocdn.com/s/xKrvkKep45',
      'https://aka.doubaocdn.com/s/V14SxvL4hJ',
      'https://aka.doubaocdn.com/s/oFRLOQ9ti1',
      'https://aka.doubaocdn.com/s/QPqPUJfIiV'
    ],
    stone: [
      'https://aka.doubaocdn.com/s/tmBIamMdfA',
      'https://aka.doubaocdn.com/s/LANgHKq8WF',
      'https://aka.doubaocdn.com/s/VkVchX9lNx',
      'https://aka.doubaocdn.com/s/8MotWtbXLI',
      'https://aka.doubaocdn.com/s/3E6lB0cjKJ',
      'https://aka.doubaocdn.com/s/baDsUDNXnW',
      'https://aka.doubaocdn.com/s/VcxpmoUHSA',
      'https://aka.doubaocdn.com/s/HVIwlQxuEP'
    ],
    meat: [
      'https://aka.doubaocdn.com/s/9Wrtn2eL3K',
      'https://aka.doubaocdn.com/s/dqJ99YtZPq',
      'https://aka.doubaocdn.com/s/xGlqkXW9fs',
      'https://aka.doubaocdn.com/s/O5bxUGmUlc',
      'https://aka.doubaocdn.com/s/ZCSEOmCeKq',
      'https://aka.doubaocdn.com/s/KfEq2a54Bg',
      'https://aka.doubaocdn.com/s/WvO0W4HXmk',
      'https://aka.doubaocdn.com/s/OObUVkwlaC'
    ],
    egg: [
      'https://aka.doubaocdn.com/s/Z6VjQfCF9L',
      'https://aka.doubaocdn.com/s/Lj4eFLTTCD',
      'https://aka.doubaocdn.com/s/5k14l4SCVV',
      'https://aka.doubaocdn.com/s/glEbpagvyF',
      'https://aka.doubaocdn.com/s/z2fl9M5mzs',
      'https://aka.doubaocdn.com/s/KmUUjy0L2j',
      'https://aka.doubaocdn.com/s/dmTsvkcfnJ',
      'https://aka.doubaocdn.com/s/nVvNHSjTxi'
    ]
  };
  const RESOURCES = [
    {key:'wood', name:'木材', seconds:12, unit:10},
    {key:'stone', name:'石头', seconds:15, unit:10},
    {key:'meat', name:'肉', seconds:18, unit:10},
    {key:'egg', name:'鸟蛋', seconds:21, unit:10}
  ];
  const FIELD_SLOT_TYPES = ['wood','egg','meat','stone','egg','wood','stone','meat'];
  const FIELD_SLOT_IDS = FIELD_SLOT_TYPES.map((_, i) => 's' + i);
  const FIELD_REFRESH_MS = 30000;
  const WORLD_LANES = {wood:5, stone:3, meat:2, egg:1};
  const LOVE_MAX = 5;
  const HOUSE_MAX = 10;
  const WAREHOUSE_MAX = 50;
  const WAREHOUSE_CAP_STEP = 500;
  const HOUSE_CAPS = [10,20,30,40,50,100,200,400,700,1000];
  const HOUSE_MATERIALS = {
    7: {'feather-pretty':2, 'tusk-common':2},
    8: {'feather-bright':1, 'tusk-huge':1, 'amber-small':1},
    9: {'feather-bright':2, 'amber-small':2, 'tusk-huge':1},
    10:{'amber-whole':1, 'feather-bright':2, 'tusk-huge':2}
  };
  const INVASION_MIN_MS = 600000;
  const INVASION_MAX_MS = 960000;
  const INVASION_WINDOW_MS = 150000;
  const INVASION_RETURN_GRACE_MS = 180000;
  const TOTEM_MS = 600000;
  const TOTEM_CD_MS = 600000;
  const TOTEM_BLESSINGS = [
    {kind:'harvest', name:'丰收', mark:'丰', cost:{wood:60, stone:40}, desc:'10 分钟内，四种采集速度 +20%'},
    {kind:'guard', name:'守夜', mark:'守', cost:{meat:50, egg:30}, desc:'下一次被抢时，临时多 2 个防守族人'},
    {kind:'seek', name:'寻宝', mark:'寻', cost:{wood:40, stone:30}, desc:'接下来 3 次采集，稀有掉落提升 1 档'}
  ];
  const PEOPLE_TRAITS = {
    wood:{name:'伐木', mark:'木', desc:'在木材点带队，采集速度 +15%'},
    stone:{name:'采石', mark:'石', desc:'在石头点带队，采集速度 +15%'},
    meat:{name:'狩猎', mark:'猎', desc:'在肉点带队，采集速度 +15%'},
    egg:{name:'拾蛋', mark:'蛋', desc:'在鸟蛋点带队，采集速度 +15%'},
    guard:{name:'守夜', mark:'守', desc:'被抢时，额外提供 1 个临时防守位'}
  };
  const PEOPLE_NAMES = ['阿木','阿石','阿猎','阿蛋','阿守','小禾','石头','木芽','鹿角','灰尾','火苗','果果','岩岩','羽羽','阿川','阿岩','阿果','阿叶','阿星','阿土'];
  const MURAL_TOTAL = 12;
  const MURALS = [
    {name:'狩猎图', key:'meat', story:'猎人围住野猪，部落第一次吃饱。'},
    {name:'火种图', key:'wood', story:'雷火落下，族人学会把火带回山洞。'},
    {name:'洪水图', key:'stone', story:'洪水退去，石滩留给部落新的石料。'},
    {name:'群星图', key:'egg', story:'夜空下的鸟蛋，被画成一圈星。'},
    {name:'图腾图', key:'wood', story:'第一根图腾立起，部落有了共同的名字。'},
    {name:'丰收图', key:'meat', story:'篝火旁堆满食物，族人围着火跳舞。'}
  ];
  const HUNT_STEPS = [
    {prompt:'脚印通向草丛深处，风从左边吹来。', options:[
      {label:'绕到上风口', desc:'不让它闻到气味', score:1},
      {label:'直接追上去', desc:'最快，但容易惊动', score:0},
      {label:'从两侧包围', desc:'人多，但动作慢', score:0}
    ]},
    {prompt:'前方的树枝被压断了，地上还有新鲜泥点。', options:[
      {label:'放轻脚步，跟着泥点', desc:'判断它刚经过', score:1},
      {label:'大声驱赶', desc:'把它往空地赶', score:0},
      {label:'原地等它回来', desc:'省力，但可能等空', score:0}
    ]},
    {prompt:'低吼声从石缝后传来，距离很近了。', options:[
      {label:'三人分开，堵住退路', desc:'用人数换稳妥', score:1},
      {label:'一个人冲进去', desc:'快，但容易扑空', score:0},
      {label:'点火把吓它', desc:'安全，但猎物会跑', score:0}
    ]}
  ];
  const CAVE_ROOMS = [
    {title:'第一间 · 狭窄岔路', desc:'左边有风，右边有水滴声。', options:[
      {label:'走左边', desc:'风从深处来，路可能是通的', score:1},
      {label:'走右边', desc:'水声很近，可能有暗河', score:0}
    ]},
    {title:'第二间 · 回声大厅', desc:'上方有微弱亮光，脚下有碎石。', options:[
      {label:'贴着墙走', desc:'避开松动的碎石', score:1},
      {label:'直接穿过大厅', desc:'快，但头顶在落灰', score:0}
    ]},
    {title:'第三间 · 琥珀石室', desc:'石壁上有金色纹路，出口在右侧。', options:[
      {label:'先敲下金色石块', desc:'带走能换资源的东西', score:1},
      {label:'先追出口的光', desc:'安全，但可能空手', score:0}
    ]}
  ];
  const EXPLORE_BASE = {wood:60, stone:45, meat:70, egg:70};
  const EXPLORES = [
    {seconds:120, name:'2分钟', reward:1, cost:1},
    {seconds:600, name:'10分钟', reward:2.2, cost:2},
    {seconds:3600, name:'1小时', reward:4.5, cost:3},
    {seconds:14400, name:'4小时', reward:9, cost:4},
    {seconds:28800, name:'8小时', reward:18, cost:5}
  ];
  const COLLECTIBLES = [
    {id:'feather-plain', name:'平凡的羽毛', row:0, col:0, min:1, weight:30, rarity:'普通'},
    {id:'feather-pretty', name:'漂亮的羽毛', row:0, col:1, min:4, weight:16, rarity:'少见'},
    {id:'feather-bright', name:'艳丽的羽毛', row:1, col:0, min:8, weight:8, rarity:'稀有'},
    {id:'tusk-small', name:'短小的獠牙', row:1, col:1, min:1, weight:26, rarity:'普通'},
    {id:'tusk-common', name:'普通的獠牙', row:2, col:0, min:5, weight:14, rarity:'少见'},
    {id:'tusk-huge', name:'巨大的獠牙', row:2, col:1, min:10, weight:7, rarity:'稀有'},
    {id:'amber-small', name:'小粒琥珀', row:3, col:0, min:8, weight:8, rarity:'稀有'},
    {id:'amber-whole', name:'整颗琥珀', row:3, col:1, min:14, weight:3, rarity:'传说'}
  ];
  const TASKS = [
    {id:'gather5', type:'daily', name:'众人拾柴 I', desc:'累计采集 5 次', target:5, value:s=>s.stats.gathers, reward:{wood:60, stone:60}},
    {id:'grow3', type:'daily', name:'高朋满座 I', desc:'累计新增 3 位族人', target:3, value:s=>s.stats.births, reward:{meat:60, egg:60}},
    {id:'explore1', type:'daily', name:'探索之路 I', desc:'完成 1 次探索', target:1, value:s=>s.stats.explores, reward:{meat:100, egg:100}},
    {id:'win1', type:'all', name:'初战告捷 I', desc:'赢得 1 次部落抢夺', target:1, value:s=>s.stats.wins, reward:{wood:120, stone:120}},
    {id:'win3', type:'all', name:'部落卫士 II', desc:'赢得 3 次部落抢夺', target:3, value:s=>s.stats.wins, reward:{meat:150, egg:150}}
  ];
  const WORLD_BLUEPRINTS = [
    {id:'flint', name:'燧石部落', chief:'石牙', tier:'新手', level:2, defense:5, color:'#b98345', hue:0,
     scene:'https://aka.doubaocdn.com/s/UnTfLuvx5W',
     resources:{wood:240, stone:190, meat:170, egg:140}, desc:'靠河的小部落，木石充足，守卫最少。'},
    {id:'river', name:'河湾部落', chief:'阿禾', tier:'活跃', level:4, defense:9, color:'#5d9a78', hue:12,
     scene:'https://aka.doubaocdn.com/s/UnTfLuvx5W',
     resources:{wood:390, stone:330, meat:280, egg:240}, desc:'会存粮的部落，肉和鸟蛋比木石多。'},
    {id:'pine', name:'黑松部落', chief:'乌木', tier:'富饶', level:7, defense:14, color:'#54738e', hue:-14,
     scene:'https://aka.doubaocdn.com/s/3BJ6ZsUdk9',
     resources:{wood:620, stone:510, meat:440, egg:390}, desc:'黑松林里的老部落，资源多，守卫也更硬。'},
    {id:'fire', name:'火岩部落', chief:'赤鬃', tier:'强敌', level:10, defense:20, color:'#a64f3e', hue:8,
     scene:'https://aka.doubaocdn.com/s/3BJ6ZsUdk9',
     resources:{wood:900, stone:760, meat:680, egg:600}, desc:'强硬的邻居，抢成一票能顶好几车。'}
  ];
  function makeFieldSlots() {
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
  const makeWorlds = () => WORLD_BLUEPRINTS.map(w => ({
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
  const DEFAULT = () => ({
    version:9,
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
    nextInvasionAt:0,
    stats:{gathers:0, births:0, explores:0, wins:0, losses:0, defended:0},
    lastSeen:Date.now(),
    tutorialDone:false,
    visitedField:false,
    worlds:makeWorlds(),
    worldsUpdated:Date.now()
  });

  const isPlainObject = v => v && typeof v === 'object' && !Array.isArray(v);
  const merge = (base, saved) => {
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

  let state = DEFAULT();
  let rawSave = null;
  let savePausedForImport = false;
  try {
    rawSave = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    state = merge(state, rawSave);
  } catch (e) {}
  state.version = 9;
  state.friendCode = String(state.friendCode || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  state.friends = Array.isArray(state.friends)
    ? Array.from(new Set(state.friends.map(c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)).filter(c => c.length >= 6)))
    : [];
  state.raidSeen = Array.isArray(state.raidSeen) ? state.raidSeen.map(String).slice(-120) : [];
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
  state.nextInvasionAt = Number.isFinite(state.nextInvasionAt) ? state.nextInvasionAt : 0;
  state.stats = isPlainObject(state.stats) ? state.stats : {};
  state.stats.defended = Math.max(0, Math.floor(Number(state.stats.defended) || 0));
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
      stolen:Number.isFinite(old.stolen) ? old.stolen : 0
    };
  });

  const rawSpots = isPlainObject(rawSave?.spots) ? rawSave.spots : null;
  const rawJobs = isPlainObject(rawSave?.jobs) ? rawSave.jobs : {};
  const slotFormat = !!rawSpots && FIELD_SLOT_IDS.every(id => isPlainObject(rawSpots[id]));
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

  function randomTrait() {
    const keys = Object.keys(PEOPLE_TRAITS);
    return keys[Math.floor(Math.random() * keys.length)];
  }
  function addPerson(trait) {
    const key = PEOPLE_TRAITS[trait] ? trait : randomTrait();
    const person = {
      id:'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name:PEOPLE_NAMES[Math.floor(Math.random() * PEOPLE_NAMES.length)],
      trait:key
    };
    state.people.push(person);
    return person;
  }
  function ensurePeople() {
    if (!Array.isArray(state.people)) state.people = [];
    const pop = Math.max(0, Math.floor(Number(state.population) || 0));
    if (state.people.length > pop) state.people.length = pop;
    while (state.people.length < pop) addPerson();
    state.people.forEach((p, i) => {
      if (!PEOPLE_TRAITS[p.trait]) p.trait = Object.keys(PEOPLE_TRAITS)[i % Object.keys(PEOPLE_TRAITS).length];
      if (!p.id) p.id = 'p' + (i + 1);
      if (!p.name) p.name = PEOPLE_NAMES[i % PEOPLE_NAMES.length];
    });
  }
  function bestLeader(key) {
    return state.people.find(p => p.trait === key) || state.people[0] || null;
  }
  function guardTraitBonus() {
    return state.people.some(p => p.trait === 'guard') ? 1 : 0;
  }
  function totemHarvestActive() {
    return state.totem.active === 'harvest' && Number(state.totem.until) > Date.now();
  }
  function muralCompleted() {
    return Math.floor((Number(state.mural?.pieces) || 0) / 2);
  }
  function muralSpeedBonus(key) {
    return MURALS.slice(0, muralCompleted()).filter(m => m.key === key).length * .02;
  }
  function speedFactorFor(key, leader, own = true) {
    if (!own) return 1;
    let speed = 1;
    if (leader && leader.trait === key) speed += .15;
    if (totemHarvestActive()) speed += .20;
    speed += muralSpeedBonus(key);
    return speed;
  }
  function grantMuralFragment() {
    if (!state.mural || state.mural.pieces >= MURAL_TOTAL) return '';
    state.mural.pieces++;
    const n = state.mural.pieces;
    if (n % 2 === 0) {
      const m = MURALS[n / 2 - 1];
      return '壁画拼成「' + m.name + '」：' + resourceByKey(m.key).name + '采集永久 +2%';
    }
    return '获得壁画碎片 ' + n + '/' + MURAL_TOTAL;
  }
  function ensureHunter(now = Date.now()) {
    const h = state.hunter;
    if (!h.nextAt) h.nextAt = now + 90000;
    if (h.run) return false;
    if (h.track && now - Number(h.track.bornAt || now) > 15 * 60 * 1000) {
      h.track = null;
      h.nextAt = now + 90000 + Math.random() * 90000;
      return true;
    }
    if (!h.track && now >= h.nextAt) {
      h.track = {
        bornAt:now,
        left:42 + Math.random() * 14,
        top:48 + Math.random() * 18
      };
      h.nextAt = now + 1200000 + Math.random() * 600000;
      return true;
    }
    return false;
  }
  function ensureCaveUnlocked() {
    if (state.cave.dragonTrips >= 3 && !state.cave.unlocked) {
      state.cave.unlocked = true;
      return true;
    }
    return false;
  }
  const ui = {
    modal:null,
    workers:2,
    raidWorkers:3,
    raidWorldId:null,
    raidPick:'wood',
    defendWorkers:0,
    tab:'daily',
    view:'village',
    exploreMulti:1,
    vp:{w:640, h:1000, u:1, railW:82},
    nodePositions:{}
  };
  let raidBusy = false, raidToken = 0, raidPending = null, toastTimer = null, resizeTimer = null, worldTugTimer = 0;
  const $ = id => document.getElementById(id);
  const clamp = (min, value, max) => Math.min(max, Math.max(min, value));
  const foodPerPerson = () => Math.max(7, FOOD_PER_PERSON - (state.love - 1) * 2);
  const requiredCrew = level => Math.min(10, Math.max(1, Math.ceil(level * .7)));
  const fieldGridWidth = () => Math.max(180, ui.vp.w - ui.vp.railW - 6);
  const resourceByKey = key => RESOURCES.find(r => r.key === key) || RESOURCES[0];

  const fmt = n => {
    n = Math.max(0, Math.floor(Number(n) || 0));
    if (n >= 1e8) return (n / 1e8).toFixed(n >= 1e9 ? 0 : 1).replace(/\.0$/, '') + '亿';
    if (n >= 1e4) return (n / 1e4).toFixed(n >= 1e5 ? 0 : 1).replace(/\.0$/, '') + '万';
    return String(n);
  };
  const time = s => {
    s = Math.max(0, Math.ceil(s));
    const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60;
    return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(ss).padStart(2, '0');
  };
  const cap = () => 1200 + (state.warehouse - 1) * WAREHOUSE_CAP_STEP;
  const popCap = () => HOUSE_CAPS[clamp(1, Math.floor(state.house), HOUSE_MAX) - 1];
  const totalLabor = () => state.population + state.elites * 5;
  const idle = () => Math.max(0, totalLabor() - Object.values(state.jobs).reduce((n, j) => n + (j.workers || 0), 0) - (state.incoming?.defenders || 0) - (state.hunter?.run ? 3 : 0) - (state.cave?.run ? 5 : 0));
  const canPay = cost => Object.entries(cost).every(([k, v]) => state.resources[k] >= v);
  const pay = cost => {
    if (!canPay(cost)) return false;
    Object.entries(cost).forEach(([k, v]) => state.resources[k] -= v);
    return true;
  };
  const gain = bundle => Object.entries(bundle).forEach(([k, v]) => state.resources[k] = Math.min(cap(), state.resources[k] + v));
  const remaining = end => Math.max(0, Math.ceil((end - Date.now()) / 1000));
  const resourceLevel = key => Math.min(20, Math.max(1, 1 + Math.floor((state.resourceGathers?.[key] || 0) / 3)));
  const visualTier = level => level <= 5 ? level : level <= 10 ? 6 : level <= 15 ? 7 : 8;
  const levelClass = level => level >= 16 ? 'tier-4' : level >= 11 ? 'tier-3' : level >= 6 ? 'tier-2' : '';
  const levelScale = (level, key) => {
    if (level >= 16) return key === 'wood' ? 1.20 : key === 'stone' ? 1.14 : key === 'meat' ? 1.08 : 1.06;
    if (level >= 11) return key === 'wood' ? 1.14 : key === 'stone' ? 1.08 : key === 'meat' ? 1.04 : 1.04;
    if (level >= 6) return key === 'wood' ? 1.10 : key === 'stone' ? 1.04 : key === 'meat' ? 1.02 : 1.02;
    return 1;
  };
  const resourceSprite = (key, level = resourceLevel(key)) => {
    const list = RESOURCE_SPRITES[key] || RESOURCE_SPRITES.wood;
    return list[Math.min(list.length - 1, Math.max(0, visualTier(level) - 1))];
  };
  const batchReward = (key, level = resourceLevel(key)) => {
    const r = RESOURCES.find(x => x.key === key);
    return Math.round(r.unit * (1 + (level - 1) * .35));
  };
  const distanceInfo = key => {
    const pos = ui.nodePositions?.[key];
    if (!pos) return { ratio:.5, factor:1, band:'中段', pct:50 };
    const fieldH = Math.max(1, ui.vp.h);
    const center = clamp(0, Number(pos.top) + Number(pos.height || 0) * .38, fieldH);
    const ratio = clamp(0, center / fieldH, 1);
    const factor = 1.36 - .76 * ratio;
    const band = ratio <= .34 ? '高处 · 拖得久' : ratio >= .67 ? '低处 · 拖得快' : '中段 · 正常';
    return { ratio, factor, band, pct:Math.round(ratio * 100) };
  };
  const gatherSeconds = (key, workers, factor, leader, own = true) => {
    const r = RESOURCES.find(x => x.key === key);
    const dist = Number.isFinite(factor) ? factor : distanceInfo(key).factor;
    const team = 1 + Math.max(0, workers - 1) * .38;
    return Math.max(3, Math.round(r.seconds * dist / (team * speedFactorFor(key, leader, own)) * 10) / 10);
  };
  const shortSeconds = s => String(Math.max(0, Math.round(s * 10) / 10)).replace(/\.0$/, '') + '秒';
  const worldById = id => state.worlds.find(w => w.id === id) || null;
  const worldRaidChance = (world, workers) => clamp(.18, .24 + .64 * workers / (workers + world.defense * 1.15), .93);
  const worldRaidLoot = (world, key, workers) => Math.min(world.resources[key] || 0, Math.max(8, Math.round(workers * 11 + world.level * 4)));
  const worldCooldownLeft = world => Math.max(0, Math.ceil((world.cooldownUntil - Date.now()) / 1000));
  const worldPopulation = world => Math.max(8, 6 + world.level * 2);
  const worldGuard = world => clamp(2, Math.round(world.level * 1.2 + world.defense * .35), 14);
  const worldJobLimit = world => world.level >= 7 ? 2 : 1;
  const worldJobs = world => isPlainObject(world.jobs) ? world.jobs : (world.jobs = {});
  const worldJobCount = world => Object.keys(worldJobs(world)).length;
  const worldActiveJob = (world, key) => worldJobs(world)[key] || null;
  const worldJobProgress = (job, now = Date.now()) => clamp(0, (now - job.start) / Math.max(1, job.end - job.start), 1);
  const worldNodeSpot = (world, key) => (world.spots && world.spots[key]) || {u:.18, v:.5};

  function worldSpotSet(id) {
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

  function worldTugPlan(world, key, workers, now = Date.now()) {
    const active = worldActiveJob(world, key);
    const spotV = clamp(0, worldNodeSpot(world, key).v, .9);
    const progress = active ? worldJobProgress(active, now) : 0;
    const p0 = active ? spotV + (1 - spotV) * progress : spotV;
    const enemy = active ? (active.workers || 1) : worldGuard(world);
    const net = workers - enemy;
    if (net === 0) {
      return {active, p0, enemy, net, startP:p0, targetP:p0, stalemate:true, win:false, duration:300};
    }
    const up = net > 0;
    const distance = Math.max(.06, up ? p0 : 1 - p0);
    const seconds = clamp(2, 4 + 20 * distance / Math.abs(net), 300);
    return {
      active, p0, enemy, net,
      startP:p0,
      targetP:up ? 0 : 1,
      stalemate:false,
      win:up,
      duration:Math.round(seconds * 10) / 10
    };
  }

  function startWorldJob(world, now = Date.now(), forceKey = '') {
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

  function ensureWorldLive(world) {
    if (!world || world.isFriend || world.tug || worldCooldownLeft(world) > 0) return false;
    if (worldJobCount(world) === 0) return startWorldJob(world, Date.now());
    return false;
  }

  function simulateWorldJobs(now = Date.now()) {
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
    });
    if (changed) save();
    return changed;
  }

  function resolveWorldTug(world, openResult = true) {
    const tug = world.tug;
    if (!tug) return false;
    world.tug = null;
    if (worldTugTimer) { clearTimeout(worldTugTimer); worldTugTimer = 0; }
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
        state.resources[key] = Math.min(cap(), Math.max(0, Math.floor(Number(state.resources[key]) || 0)) + loot);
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
      raidBusy = false;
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
        win ? '我方 ' + tug.workers + ' 人把整批' + r.name + '拉回，抢到 +' + loot :
          tug.stalemate ? '双方各 ' + tug.workers + ' 人僵持 5 分钟，守方护住物资' :
          '我方 ' + tug.workers + ' 人没拉过对方 ' + tug.enemyWorkers + ' 人，整批物资被拖回',
        win ? '对方守备 ' + tug.enemyWorkers + ' 人，没守住这批资源' :
          tug.stalemate ? '人数相同，守方胜；失败不掉自己的资源' :
          '物资留在' + world.name + '；失败不掉自己的资源',
        dropText ? '获得收藏品：' + dropText : '',
        muralText ? '墙根下发现古画：' + muralText : '',
        win ? '冷却 90 秒' : '冷却 60 秒'
      ].filter(Boolean),
      key, amount:loot, win
    };
    if (openResult) {
      ui.modal = result;
      raidBusy = false;
      renderModal();
    }
    return result;
  }

  function settleWorldTugs(now = Date.now()) {
    let result = null;
    state.worlds.forEach(world => {
      if (world.tug && now >= world.tug.end) result = resolveWorldTug(world, ui.modal?.type === 'world');
    });
    return result;
  }

  function startWorldTug(world, key, workers) {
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
    raidBusy = true;
    state.worldsUpdated = now;
    save();
    if (worldTugTimer) clearTimeout(worldTugTimer);
    worldTugTimer = setTimeout(() => {
      const w = worldById(world.id);
      if (w && w.tug) resolveWorldTug(w, true);
    }, plan.duration * 1000 + 30);
    renderModal();
    return true;
  }

  function worldTugPNow(tug, now = Date.now()) {
    return clamp(0, tug.startP + (tug.targetP - tug.startP) *
      clamp(0, (now - tug.start) / Math.max(1, tug.duration), 1), 1);
  }

  let invasionRaf = 0;
  function animateInvasionTug() {
    const inc = state.incoming;
    if (!inc?.tug) { invasionRaf = 0; return; }
    updateInvasionField();
    invasionRaf = requestAnimationFrame(animateInvasionTug);
  }
  function startInvasionAnimation() {
    if (!invasionRaf && state.incoming?.tug) invasionRaf = requestAnimationFrame(animateInvasionTug);
  }
  function invasionWorld() {
    return state.incoming ? worldById(state.incoming.worldId) : null;
  }
  function invasionProgressNow(inc = state.incoming, now = Date.now()) {
    if (!inc) return 0;
    if (inc.tug) {
      const start = Number(inc.tug.start), duration = Math.max(1, Number(inc.tug.duration));
      const startP = Number(inc.tug.startP), targetP = Number(inc.tug.targetP);
      const ratio = clamp(0, (now - start) / duration, 1);
      return clamp(0, startP + (targetP - startP) * ratio, 1);
    }
    return clamp(0, (now - Number(inc.startedAt)) / Math.max(1, Number(inc.deadline) - Number(inc.startedAt)), 1);
  }
  function invasionSecondsLeft(now = Date.now()) {
    if (!state.incoming) return 0;
    const end = state.incoming.tug ? state.incoming.tug.end : state.incoming.deadline;
    return Math.max(0, Math.ceil((end - now) / 1000));
  }
  function nextInvasionDelay() {
    return INVASION_MIN_MS + Math.random() * (INVASION_MAX_MS - INVASION_MIN_MS);
  }
  function maybeSpawnInvasion(now = Date.now()) {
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
    const world = state.worlds[Math.floor(Math.random() * state.worlds.length)];
    const key = pick.spot.key, stock = state.resources[key] || 0;
    const amount = Math.max(12, Math.min(stock, Math.round(18 + world.level * 7 + Math.random() * 26)));
    const enemies = Math.max(3, Math.min(16, totalLabor(), Math.round(worldGuard(world) + 1 + Math.random() * 3)));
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
      tug:null
    };
    if (state.totem.guardCharge > 0) state.totem.guardCharge = 0;
    state.nextInvasionAt = state.incoming.deadline + nextInvasionDelay();
    save();
    render();
    return true;
  }
  function startInvasionFight(workers) {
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
    const gap = Math.max(1, Math.abs(total - enemies));
    const distance = win ? Math.max(.08, p) : Math.max(.08, 1 - p);
    const seconds = win ? 2.8 : clamp(3.2, 4 + 12 * distance / gap, 12);
    inc.defenders = total;
    inc.tug = {
      startP:p,
      targetP:win ? 0 : 1,
      start:now,
      duration:Math.round(seconds * 1000),
      end:now + Math.round(seconds * 1000),
      win
    };
    save();
    close();
    render();
    startInvasionAnimation();
    return true;
  }
  function resolveInvasion(defenders = null, auto = false, showResult = false) {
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
    let deposited = 0;
    if (defended) {
      const room = Math.max(0, cap() - before);
      deposited = Math.min(held, room);
      state.resources[inc.key] = before + deposited;
    } else {
      state.resources[inc.key] = before - lost;
    }
    if (defended) state.stats.defended++;
    else state.stats.losses++;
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
          ? (deposited === held ? '资源已入库，仓库现有 ' + state.resources[inc.key] + ' ' + name : '仓库空间不足，只入库 ' + deposited + ' ' + name)
          : '下次来袭前留一点空闲族人，点击资源点就能派人',
        '人口 ' + state.population + '/' + popCap() + ' · 空闲 ' + idle()
      ]
    };
    if (showResult) {
      ui.modal = result;
      renderModal();
    }
    render();
    return result;
  }
  function settleInvasion(now = Date.now(), notify = true) {
    const inc = state.incoming;
    if (!inc) return null;
    const end = inc.tug ? inc.tug.end : inc.deadline;
    if (now < end) return null;
    const result = resolveInvasion(inc.defenders || 0, !inc.tug && !(inc.defenders || 0), false);
    if (notify && result) toast(result.lines[0]);
    return result;
  }
  function updateInvasionUi() {
    const el = $('invasion-alert');
    if (!el) return;
    const inc = state.incoming;
    el.classList.toggle('is-on', !!inc);
    el.classList.toggle('is-tugging', !!inc?.tug);
    document.body.classList.toggle('has-invasion', !!inc);
    if (inc) {
      const r = resourceByKey(inc.key);
      const narrow = (ui.vp?.w || innerWidth) < 600;
      $('invasion-world').textContent = inc.tug ? '' : inc.worldName.replace(/部落$/, '') + ' ';
      $('invasion-text').textContent = inc.tug
        ? (narrow ? '我' + (inc.defenders || 0) + '/敌' + inc.enemies : '我' + (inc.defenders || 0) + ' vs 敌' + inc.enemies)
        : '抢' + r.name.slice(0, 2) + '×' + inc.amount + ' · 敌' + inc.enemies;
      $('invasion-timer').textContent = time(invasionSecondsLeft());
      const cta = $('invasion-cta');
      if (cta) cta.textContent = inc.tug ? '夺回中' : '去夺回';
      el.setAttribute('aria-label', inc.worldName + '正在拖走' + r.name + '，点击去草地资源点派人夺回');
    }
    if (ui.modal?.type === 'defend' && inc) {
      const t = $('defend-timer');
      if (t) t.textContent = inc.tug ? '正在夺回 ' + time(invasionSecondsLeft()) : '剩余 ' + time(invasionSecondsLeft());
      const fill = $('defend-progress-fill'), text = $('defend-progress-text');
      if (fill) fill.style.width = Math.round(invasionProgressNow(inc) * 100) + '%';
      if (text) text.textContent = inc.tug
        ? '族人正在拉回，资源还剩 ' + Math.round((1 - invasionProgressNow(inc)) * 100) + '%'
        : '对方已经拖走 ' + Math.round(invasionProgressNow(inc) * 100) + '%';
    }
    if (inc?.tug) startInvasionAnimation();
    updateInvasionField();
  }
  function updateInvasionField() {
    const inc = state.incoming;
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
    if (text) text.textContent = inc.tug ? '夺回中 · 我' + (inc.defenders || 0) + '/敌' + inc.enemies : '点击夺回 · 敌' + inc.enemies;
    node.classList.toggle('is-tugging', !!inc.tug);
  }


  function retuneWorldTug(world, delta) {
    const tug = world && world.tug;
    if (!tug) return false;
    const free = Math.max(1, idle());
    const next = clamp(1, tug.workers + delta, free);
    if (next === tug.workers) return false;
    const now = Date.now();
    const pNow = worldTugPNow(tug, now);
    const enemy = Math.max(1, tug.enemyWorkers || 1);
    const net = next - enemy;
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
    if (worldTugTimer) clearTimeout(worldTugTimer);
    worldTugTimer = setTimeout(() => {
      const w = worldById(world.id);
      if (w && w.tug) resolveWorldTug(w, true);
    }, duration * 1000 + 30);
    renderModal();
    return true;
  }

  function refreshWorlds(force = false) {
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
  const jobReward = job => {
    if (Number.isFinite(job.reward) && job.reward > 0) return job.reward;
    return batchReward(job.resource, job.level);
  };
  const houseCost = type => {
    const l = state[type];
    if (type === 'love') return {wood:70 * l, stone:60 * l};
    return type === 'house' ? {wood:130 * l, stone:120 * l} : {wood:90 * l, stone:100 * l};
  };
  const collectibleById = id => COLLECTIBLES.find(c => c.id === id) || null;
  const houseMaterials = targetLevel => ({...(HOUSE_MATERIALS[targetLevel] || {})});
  const hasMaterials = mats => Object.entries(mats).every(([id, n]) => (state.collectibles[id] || 0) >= n);
  const payMaterials = mats => {
    if (!hasMaterials(mats)) return false;
    Object.entries(mats).forEach(([id, n]) => { state.collectibles[id] = Math.max(0, (state.collectibles[id] || 0) - n); });
    return true;
  };
  const materialLabel = mats => Object.entries(mats).map(([id, n]) => {
    const c = collectibleById(id);
    return (c ? c.name : id) + '×' + n;
  }).join('、');
  const taskProgress = t => Math.min(t.target, Math.floor(t.value(state) || 0));
  const save = () => {
    if (savePausedForImport) return;
    state.lastSeen = Date.now();
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {}
    if (onlineState.ready && onlineState.profileReady) scheduleCloudSync();
  };
  function exportSave() {
    try {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type:'application/json' });
      const url = URL.createObjectURL(blob);
      const stamp = new Date().toISOString().replace(/[:]/g, '-').replace('T', '-').slice(0, 19);
      const a = document.createElement('a');
      a.href = url;
      a.download = '原始人来了-存档-' + stamp + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast('存档已导出，去公网版本设置里导入');
    } catch (error) {
      toast('导出失败：' + (error.message || error));
    }
  }
  function importSaveFile(file) {
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) { toast('存档文件超过 8MB，格式可能不对'); return; }
    if (!window.confirm('导入会覆盖当前浏览器里的进度，继续吗？')) return;
    const reader = new FileReader();
    reader.onerror = () => toast('存档文件读取失败');
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result || ''));
        if (!isPlainObject(data) || !isPlainObject(data.resources)) throw new Error('这不是《原始人来了》的存档文件');
        const currentCode = state.friendCode && state.friendCode.length >= 6 ? state.friendCode : '';
        if (currentCode) {
          data.friendCode = currentCode;
          data.friends = state.friends.slice();
        } else {
          data.friendCode = '';
          data.friends = [];
        }
        localStorage.setItem(SAVE_KEY, JSON.stringify(data));
        savePausedForImport = true;
        toast('存档已导入，正在重启…');
        setTimeout(() => location.reload(), 450);
      } catch (error) {
        toast('导入失败：' + (error.message || '存档格式不对'));
      }
    };
    reader.readAsText(file);
  }

  const escHtml = value => String(value == null ? '' : value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const normalizeFriendCode = value => String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  const cloudError = error => {
    if (!error) return '未知错误';
    if (typeof error === 'string') return error;
    return String(error.message || error.msg || error.error_description || error.code || error);
  };
  const friendlyCloudError = error => {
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
    if (/NOT_FRIEND/i.test(msg)) return '对方不在你的好友列表里，先加好友再抢';
    if (/FRIEND_NOT_FOUND/i.test(msg)) return '找不到这个好友码对应的玩家';
    return msg;
  };
  const randomFriendCode = () => {
    const bytes = new Uint8Array(6);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes);
    else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    let out = '';
    for (let i = 0; i < 6; i++) out += FRIEND_CODE_ALPHABET[bytes[i] % FRIEND_CODE_ALPHABET.length];
    return out;
  };
  function friendDefense() {
    return Math.max(3, Math.min(160, Math.round(4 + Math.sqrt(Math.max(0, state.population)) * 2.2 + state.elites * 4 + state.house * 1.2)));
  }
  function profilePayload() {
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
  function updateFriendNotify() {
    const dot = document.getElementById('friend-notify');
    if (dot) dot.style.display = onlineState.friendNotify ? 'block' : 'none';
  }
  function markFriendNotify(value) {
    onlineState.friendNotify = !!value;
    updateFriendNotify();
  }
  function friendStatusText() {
    if (location.protocol === 'file:') return '本地文件模式不能联机';
    if (onlineState.loading) return '正在连接云同步…';
    if (!onlineState.ready) return onlineState.lastError || '未连接云同步';
    if (!onlineState.profileReady) return onlineState.lastError || '已登录，等待数据库表';
    return '已联机 · ' + state.friendCode;
  }
  function friendWorldFromProfile(profile) {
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
  function applyFriendWorlds() {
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
  function scheduleCloudSync() {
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
  function loadCloudSdk() {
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
  async function createProfileRow() {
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
  function applyRemoteProfile(profile) {
    if (!profile) return;
    onlineState.profile = profile;
    onlineState.profileReady = true;
    onlineState.lastSync = Date.now();
    const code = normalizeFriendCode(profile.code);
    if (code.length >= 6) state.friendCode = code;
    if (Array.isArray(profile.friends)) {
      state.friends = Array.from(new Set(profile.friends.map(normalizeFriendCode).filter(c => c.length >= 6)));
    }
    if ((!state.chiefName || state.chiefName === '酋长') && profile.name) state.chiefName = String(profile.name).slice(0, 12);
  }
  async function pullOwnProfile() {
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
    await refreshFriendsData(false);
  }
  async function syncProfile() {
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
  async function pullRaids() {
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
      if (RESOURCES.some(r => r.key === key) && amount > 0) {
        state.resources[key] = Math.max(0, Math.floor(Number(state.resources[key]) || 0) - amount);
        state.stats.losses = Math.max(0, Math.floor(Number(state.stats.losses) || 0)) + 1;
      }
      state.raidSeen.push(String(row.id));
      const attacker = String(row.attacker_name || '好友');
      const resourceName = (RESOURCES.find(r => r.key === key) || {}).name || key;
      messages.push(amount > 0 ? attacker + ' 抢走了 ' + amount + ' ' + resourceName : attacker + ' 来抢，但空手而归');
    });
    state.raidSeen = state.raidSeen.slice(-120);
    onlineState.newRaids += fresh.length;
    markFriendNotify(true);
    save();
    render();
    if (messages.length) setTimeout(() => toast('好友动态：' + messages.slice(0, 2).join('；')), 320);
    if (ui.modal?.type === 'friends') renderModal();
    return fresh;
  }
  async function refreshFriendsData(showToast = true) {
    if (!onlineState.ready || !onlineState.profileReady || !onlineState.db) return;
    const codes = state.friends.map(normalizeFriendCode).filter(c => c.length >= 6);
    if (!codes.length) {
      onlineState.friendProfiles = {};
      applyFriendWorlds();
      if (showToast) toast('还没有好友，先输入好友码添加');
      return;
    }
    const result = await onlineState.db.from('tribe_players').select('*').in('code', codes);
    if (result.error) throw result.error;
    const map = {};
    (Array.isArray(result.data) ? result.data : []).forEach(row => {
      const code = normalizeFriendCode(row.code);
      if (code) map[code] = row;
    });
    onlineState.friendProfiles = map;
    applyFriendWorlds();
    if (ui.modal?.type === 'friends' || ui.modal?.type === 'raid') renderModal();
    if (showToast) toast('好友资料已刷新');
  }
  async function updateFriendListServer() {
    if (!onlineState.ready || !onlineState.profileReady || !onlineState.db) throw new Error('云同步还没连接');
    const result = await onlineState.db.from('tribe_players')
      .update({friends:state.friends.slice(), updated_at:new Date().toISOString()})
      .eq('code', state.friendCode);
    if (result.error) throw result.error;
    onlineState.profile = {...(onlineState.profile || {}), friends:state.friends.slice()};
  }
  async function addFriendByCode(rawCode) {
    const code = normalizeFriendCode(rawCode);
    if (code.length < 6) { toast('好友码是 6 位大写字母/数字'); return false; }
    if (code === state.friendCode) { toast('不能添加自己'); return false; }
    if (state.friends.includes(code)) { toast('这个好友已经在列表里了'); return false; }
    if (!onlineState.ready || !onlineState.profileReady || !onlineState.db) {
      toast('先等云同步连上，或点“重新连接”');
      return false;
    }
    try {
      const result = await onlineState.db.from('tribe_players').select('*').eq('code', code).limit(1);
      if (result.error) throw result.error;
      const profile = Array.isArray(result.data) ? result.data[0] : null;
      if (!profile) { toast('找不到好友码 ' + code + '，让对方先打开联机'); return false; }
      const before = state.friends.slice();
      state.friends.push(code);
      onlineState.friendProfiles[code] = profile;
      try {
        await updateFriendListServer();
      } catch (error) {
        state.friends = before;
        delete onlineState.friendProfiles[code];
        throw error;
      }
      applyFriendWorlds();
      save();
      if (ui.modal?.type === 'friends') renderModal();
      toast('已添加好友「' + String(profile.name || code) + '」');
      return true;
    } catch (error) {
      onlineState.lastError = friendlyCloudError(error);
      toast(onlineState.lastError);
      return false;
    }
  }
  async function removeFriendByCode(rawCode) {
    const code = normalizeFriendCode(rawCode);
    const before = state.friends.slice();
    state.friends = state.friends.filter(c => c !== code);
    delete onlineState.friendProfiles[code];
    applyFriendWorlds();
    try {
      await updateFriendListServer();
      save();
      if (ui.modal?.type === 'friends') renderModal();
      toast('已从好友列表移除');
    } catch (error) {
      state.friends = before;
      onlineState.lastError = friendlyCloudError(error);
      toast(onlineState.lastError);
    }
  }
  function copyFriendCode() {
    const code = state.friendCode;
    if (!code) { toast('好友码还没生成，先点重新连接'); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(() => toast('好友码 ' + code + ' 已复制')).catch(() => toast('好友码：' + code));
    } else {
      toast('好友码：' + code);
    }
  }
  function startOnlinePolling() {
    if (onlineState.pollTimer) clearInterval(onlineState.pollTimer);
    onlineState.pollTimer = setInterval(() => {
      if (document.hidden || !onlineState.profileReady) return;
      pullRaids().catch(error => { onlineState.lastError = friendlyCloudError(error); updateOnlineUi(); });
    }, 20000);
  }
  async function initOnline(force = false) {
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
  function updateOnlineUi() {
    updateFriendNotify();
  }
  async function startFriendRaid(world, key, workers) {
    if (!world || !world.isFriend || !world.friendCode) return false;
    if (!onlineState.ready || !onlineState.profileReady || !onlineState.db) {
      toast('好友抢夺需要先连上云同步');
      renderModal();
      return false;
    }
    if (raidBusy) return false;
    raidBusy = true;
    try {
      await syncProfile();
      const result = await onlineState.db.rpc('tribe_async_raid', {
        p_defender_code: world.friendCode,
        p_resource: key,
        p_workers: Math.max(1, Math.round(workers))
      });
      if (result.error) throw result.error;
      const data = Array.isArray(result.data) ? result.data[0] : result.data;
      if (!data || typeof data.win !== 'boolean') throw new Error('云端没有返回抢夺结果');
      const now = Date.now();
      const plan = worldTugPlan(world, key, workers, now);
      const win = !!data.win;
      const duration = win ? 2600 : 5200;
      world.tug = {
        key, workers,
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
      if (worldTugTimer) clearTimeout(worldTugTimer);
      worldTugTimer = setTimeout(() => {
        const current = worldById(world.id);
        if (current && current.tug) resolveWorldTug(current, true);
      }, duration + 30);
      renderModal();
      return true;
    } catch (error) {
      raidBusy = false;
      onlineState.lastError = friendlyCloudError(error);
      toast(onlineState.lastError);
      renderModal();
      return false;
    }
  }

  function rollCollectibles(chance, level, rolls = 1) {
    const out = [];
    for (let i = 0; i < rolls; i++) {
      if (Math.random() >= chance) continue;
      const pool = COLLECTIBLES.filter(c => level >= c.min);
      if (!pool.length) continue;
      const total = pool.reduce((n, c) => n + c.weight, 0);
      let pick = Math.random() * total, chosen = pool[pool.length - 1];
      for (const c of pool) {
        pick -= c.weight;
        if (pick <= 0) { chosen = c; break; }
      }
      out.push(chosen);
    }
    return out;
  }

  function grantCollectibles(items) {
    if (!items.length) return '';
    const grouped = new Map();
    items.forEach(c => {
      state.collectibles[c.id] = (state.collectibles[c.id] || 0) + 1;
      grouped.set(c.name, (grouped.get(c.name) || 0) + 1);
    });
    return Array.from(grouped, ([name, n]) => name + (n > 1 ? ' ×' + n : '')).join('、');
  }

  Object.values(ASSETS).forEach(a => { const image = new Image(); image.src = a.url; });
  ['https://aka.doubaocdn.com/s/4UxcgLrjEj','https://aka.doubaocdn.com/s/tmnYtVQqtD',
   'https://aka.doubaocdn.com/s/xLc3SPjRtf','https://aka.doubaocdn.com/s/GNJUZjyKjW',
   'https://aka.doubaocdn.com/s/8r3LuNt9iq'].forEach(url => { const image = new Image(); image.src = url; });
  setTimeout(() => {
    const seen = new Set();
    Object.values(RESOURCE_SPRITES).forEach(list => list.forEach(url => {
      if (seen.has(url)) return;
      seen.add(url);
      const image = new Image();
      image.src = url;
    }));
  }, 600);

  function measureViewport() {
    const w = Math.max(300, Math.round(window.innerWidth || document.documentElement.clientWidth));
    const h = Math.max(430, Math.round(window.innerHeight || document.documentElement.clientHeight));
    const u = clamp(0.82, Math.min(w, h * 1.35) / 760, 1.5);
    const railW = Math.round(clamp(64, 78 * u, 92));
    ui.vp = {w, h, u, railW};
    document.documentElement.style.setProperty('--u', u.toFixed(3));
    document.documentElement.style.setProperty('--rail', railW + 'px');
    document.documentElement.style.setProperty('--w', w + 'px');
    document.documentElement.style.setProperty('--h', h + 'px');
    void $('game').offsetHeight;
  }

  function nodeMetrics() {
    const {w, h, u, railW} = ui.vp;
    const hudBottom = $('top-hud').getBoundingClientRect().bottom;
    const top = clamp(120, hudBottom + 70, h - 220);
    const gridW = fieldGridWidth();
    const right = gridW;
    const bottom = h - Math.max(48, 56 * u);
    let nw = clamp(72, 90 * u, 100);
    const laneW = Math.max(1, gridW / 8);
    nw = Math.min(nw, ui.vp.w < 540 ? laneW : Math.max(52, laneW - 4));
    const usableW = Math.max(150, right - Math.max(8, 10 * u));
    if (usableW < nw * 2 + 8) nw = Math.max(64, (usableW - 8) / 2);
    let nh = Math.round(nw * 0.84 + clamp(31, 37 * u, 44));
    const usableH = Math.max(160, bottom - top);
    if (usableH < nh * 2 + 8) {
      nh = Math.max(104, (usableH - 8) / 2);
      nw = Math.min(nw, Math.round(nh / 1.38));
    }
    return {
      area:{left:Math.max(8, 12 * u), top, right, bottom},
      nw:Math.round(nw),
      nh:Math.round(nh),
      gap:Math.max(8, 10 * u)
    };
  }

  function reservedRects() {
    const {w, h, u, railW} = ui.vp;
    const out = [
      {left:w - railW - Math.round(152 * u), right:w + 2, top:h - Math.round(80 * u), bottom:h + 2},
      {left:w - railW - 6, right:w + 2, top:0, bottom:h + 2}
    ];
    const idle = $('idle-pill');
    if (idle && idle.offsetParent) {
      const r = idle.getBoundingClientRect();
      out.push({left:r.left - 8, right:r.right + 8, top:r.top - 8, bottom:r.bottom + 8});
    }
    return out;
  }

  function intersects(a, b, pad = 0) {
    return a.left < b.right + pad && a.right > b.left - pad && a.top < b.bottom + pad && a.bottom > b.top - pad;
  }

  function makeSpot(seed) {
    return {
      u: 0.08 + Math.random() * 0.84,
      v: 0.06 + Math.random() * 0.88,
      seed: seed || Math.floor(Math.random() * 2147483647)
    };
  }

  function spotRect(spot, metrics = nodeMetrics()) {
    const {area, nw, nh} = metrics;
    const xRoom = Math.max(0, area.right - area.left - nw);
    const yRoom = Math.max(0, area.bottom - area.top - nh);
    const lane = Number.isInteger(spot.lane) ? clamp(0, spot.lane, 7) : null;
    const gridW = fieldGridWidth();
    const left = lane === null
      ? area.left + clamp(0, spot.u, 1) * xRoom
      : clamp(0, gridW * ((lane + .5) / 8) - nw / 2, Math.max(0, gridW - nw));
    const top = area.top + clamp(0, spot.v, 1) * yRoom;
    return {left, top, right:left + nw, bottom:top + nh, width:nw, height:nh};
  }

  function randomSpotAvoiding(metrics, occupied = [], reserved = reservedRects()) {
    const {area, nw, nh, gap} = metrics;
    for (let attempt = 0; attempt < 160; attempt++) {
      const u = 0.04 + Math.random() * 0.92;
      const v = 0.04 + Math.random() * 0.92;
      const rect = spotRect({u, v}, metrics);
      if (!occupied.some(r => intersects(rect, r, gap)) && !reserved.some(r => intersects(rect, r, gap))) {
        return {u, v, seed:Math.floor(Math.random() * 2147483647)};
      }
    }
    const cols = Math.max(1, Math.floor((area.right - area.left + gap) / (nw + gap)));
    const rows = Math.max(1, Math.floor((area.bottom - area.top + gap) / (nh + gap)));
    const cells = [];
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) cells.push({row, col});
    }
    cells.sort(() => Math.random() - 0.5);
    for (const cell of cells) {
      const jx = (Math.random() - 0.5) * gap;
      const jy = (Math.random() - 0.5) * gap;
      const left = area.left + cell.col * (nw + gap) + jx;
      const top = area.top + cell.row * (nh + gap) + jy;
      const rect = {left, top, right:left + nw, bottom:top + nh};
      if (!occupied.some(r => intersects(rect, r, gap)) && !reserved.some(r => intersects(rect, r, gap))) {
        return {
          u: xRoomSafe(left, area, nw),
          v: yRoomSafe(top, area, nh),
          seed:Math.floor(Math.random() * 2147483647)
        };
      }
    }
    return makeSpot();
  }
  function xRoomSafe(left, area, nw) {
    const room = Math.max(1, area.right - area.left - nw);
    return clamp(0, (left - area.left) / room, 1);
  }
  function yRoomSafe(top, area, nh) {
    const room = Math.max(1, area.bottom - area.top - nh);
    return clamp(0, (top - area.top) / room, 1);
  }

  function ensureSpots(now = Date.now()) {
    let changed = false;
    FIELD_SLOT_IDS.forEach((id, lane) => {
      let spot = state.spots[id];
      if (!isPlainObject(spot) || !RESOURCES.some(r => r.key === spot.key) || !Number.isFinite(spot.v)) {
        const fallback = makeFieldSlots()[lane];
        spot = state.spots[id] = {...fallback, id, lane};
        changed = true;
      }
      spot.id = id;
      spot.lane = lane;
      spot.v = clamp(0, spot.v, 1);
      spot.seed = Number.isFinite(spot.seed) ? spot.seed : Math.floor(Math.random() * 2147483647);
      if (state.jobs[id]) {
        if (spot.empty) { spot.empty = false; spot.respawnAt = 0; changed = true; }
        return;
      }
      if (spot.empty && Number.isFinite(spot.respawnAt) && now >= spot.respawnAt) {
        spot.empty = false;
        spot.respawnAt = 0;
        spot.v = .12 + Math.random() * .72;
        spot.seed = Math.floor(Math.random() * 2147483647);
        changed = true;
      }
    });
    if (changed) save();
    return changed;
  }

  function emptyFieldSlots() {
    return FIELD_SLOT_IDS.map(id => state.spots[id]).filter(s => s && s.empty && !state.jobs[s.id]);
  }

  function updateEmptyFieldTimers() {
    document.querySelectorAll('[data-empty-field]').forEach(el => {
      const slot = state.spots[el.dataset.emptyField];
      if (!slot) return;
      el.textContent = (ui.vp.w < 540 ? '' : '刷新 ') + Math.max(0, Math.ceil((slot.respawnAt - Date.now()) / 1000)) + 's';
    });
  }

  function seededRng(seed) {
    let value = seed >>> 0;
    return () => {
      value += 0x6D2B79F5;
      let t = value;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function resolveNodePositions(metrics = nodeMetrics()) {
    const {area, nw, nh, gap} = metrics;
    const rows = Math.max(1, Math.floor((area.bottom - area.top + gap) / (nh + gap)));
    const placed = [];
    const output = {};
    FIELD_SLOT_IDS.forEach(id => {
      const spot = state.spots[id] || makeFieldSlots()[Number(id.slice(1))];
      const desired = spotRect(spot, metrics);
      const maxTop = Math.max(area.top, area.bottom - nh);
      let top = clamp(area.top, desired.top, maxTop);
      let chosen = {left:desired.left, top, right:desired.left + nw, bottom:top + nh};
      if (placed.some(rect => intersects(chosen, rect, gap))) {
        const startRow = Math.round((top - area.top) / (nh + gap));
        let found = false;
        for (let step = 1; step <= rows && !found; step++) {
          for (const dir of [1, -1]) {
            if (found) break;
            const row = (startRow + dir * step + rows * 2) % rows;
            const testTop = area.top + row * (nh + gap);
            if (testTop + nh > area.bottom + 1) continue;
            const rect = {left:desired.left, top:testTop, right:desired.left + nw, bottom:testTop + nh};
            if (!placed.some(r => intersects(rect, r, gap))) {
              chosen = rect;
              found = true;
            }
          }
        }
      }
      placed.push(chosen);
      output[id] = {
        left:Math.round(chosen.left),
        top:Math.round(chosen.top),
        width:nw,
        height:nh,
        right:Math.round(chosen.right),
        bottom:Math.round(chosen.bottom)
      };
    });
    return output;
  }

  function resourceIcon(key, size = 34, levelOverride = null) {
    const level = Number.isFinite(levelOverride) ? Math.max(1, Math.min(20, Math.round(levelOverride))) : resourceLevel(key);
    const iconLevel = size <= 56 ? Math.min(3, level) : level;
    const url = resourceSprite(key, iconLevel);
    return '<img data-resource-icon="' + key + '" data-resource-level="' + level + '" src="' + url + '" alt="' +
      (RESOURCES.find(r => r.key === key)?.name || key) +
      '" draggable="false" style="width:' + Math.round(size) + 'px;height:' + Math.round(size) +
      'px;max-width:none;object-fit:contain;filter:drop-shadow(0 2px 1px #3f321f55)">';
  }

  function sprite(name, sx, sy, sw, sh, dw, dh, extra = '', imgExtra = '') {
    const a = ASSETS[name], scaleX = dw / sw, scaleY = dh / sh;
    return '<span style="position:relative;display:inline-block;flex:none;width:' + dw + 'px;height:' + dh +
      'px;overflow:hidden;vertical-align:middle;' + extra + '"><img src="' + a.url +
      '" alt="" style="position:absolute;left:' + (-sx * scaleX) + 'px;top:' + (-sy * scaleY) +
      'px;width:' + (a.w * scaleX) + 'px;height:' + (a.h * scaleY) +
      'px;max-width:none;user-select:none;pointer-events:none;' + imgExtra + '"></span>';
  }

  function workerCrop(width) {
    return '<img class="carry-worker" src="' + ASSETS.workerCutout.url + '" alt="" draggable="false" style="width:' +
      Math.round(width) + 'px;height:auto">';
  }

  function carryTeamMarkup(key, job, left, top, groupW, travel, timerText = '', timerAttr = 'data-job-timer', timerValue = key) {
    const count = Math.max(1, job.workers || 1), level = job.level || resourceLevel(key);
    const h = Math.round(groupW * 1.15);
    const visible = Math.min(6, count);
    const workerW = Math.round(groupW * .17);
    const layouts = {
      1:[[60, 10]],
      2:[[50, 6], [68, 19]],
      3:[[44, 4], [61, 17], [78, 6]],
      4:[[44, 2], [59, 15], [74, 4], [64, 27]],
      5:[[43, 2], [58, 13], [73, 2], [50, 26], [65, 26]],
      6:[[43, 1], [58, 11], [73, 1], [50, 25], [65, 25], [80, 25]]
    };
    const pos = layouts[visible] || layouts[6];
    const workers = pos.map(p => '<img class="carry-worker" src="' + ASSETS.workerCutout.url +
      '" alt="" draggable="false" style="left:' + Math.round(groupW * p[0] / 100) + 'px;top:' +
      Math.round(h * p[1] / 100) + 'px;width:' + workerW + 'px;height:auto">').join('');
    return '<span class="carry-unit carry-team" data-worker-unit data-carry-team data-resource="' + key +
      '" data-team-count="' + count + '" data-resource-level="' + level + '" data-travel="' +
      Math.max(40, Math.round(travel)) + '" data-start="' + job.start + '" data-end="' + job.end +
      '" data-duration="' + Math.max(1, job.end - job.start) + '" style="left:' + Math.round(left) +
      'px;top:' + Math.round(top) + 'px;width:' + Math.round(groupW) + 'px;height:' + h + 'px">' +
      (timerText ? '<span class="carry-timer" ' + timerAttr + '="' + timerValue + '">' + timerText + '</span>' : '') +
      '<img class="carry-resource" data-carried-resource="' + key + '" data-resource-icon="' + key +
      '" src="' + resourceSprite(key, level) + '" alt="" draggable="false" style="width:' +
      Math.round(groupW * .46) + 'px;height:auto">' +
      '<span class="carry-rope" style="width:' + Math.round(groupW * .32) + 'px"></span>' +
      workers +
      (count > 1 ? '<span class="carry-team-badge">' + count + '人</span>' : '') +
      '</span>';
  }

  function fieldTeam(slotId, job, nw, nodeTop, timerText) {
    const slot = state.spots[slotId];
    const key = slot ? slot.key : job.resource;
    const groupW = Math.round(nw * 1.06);
    const top = Math.round(nw * .03);
    const left = Math.round((nw - groupW) / 2);
    const travel = Math.max(80, ui.vp.h - nodeTop - top - groupW * 1.15 - 12);
    return carryTeamMarkup(key, job, left, top, groupW, travel, timerText, 'data-job-timer', slotId);
  }

  function syncWorkerAnimations() {
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelectorAll('[data-worker-unit]').forEach(el => {
      el.getAnimations().forEach(animation => animation.cancel());
      const travel = Number(el.dataset.travel) || 160;
      const start = Number(el.dataset.start) || Date.now();
      const end = Number(el.dataset.end) || (start + 1000);
      const duration = Math.max(1, Number(el.dataset.duration) || (end - start));
      const progress = clamp(0, (Date.now() - start) / duration, 1);
      const y = Math.round(travel * progress);
      el.style.opacity = '1';
      el.style.transform = 'translate3d(0,' + y + 'px,0)';
      if (reduced) {
        el.style.transform = 'translate3d(0,' + Math.round(travel * .48) + 'px,0)';
        return;
      }
      const remainMs = Math.max(0, end - Date.now());
      if (remainMs < 20) {
        el.style.opacity = '.9';
        return;
      }
      el.animate([
        {transform:'translate3d(0,' + y + 'px,0)', opacity:1},
        {transform:'translate3d(0,' + travel + 'px,0)', opacity:.9}
      ], {
        duration:remainMs,
        easing:'linear',
        fill:'both'
      });
    });
  }

  const green = (label, action, data = '', disabled = false, small = false) =>
    '<button class="generic-btn' + (small ? ' small' : '') + '" data-action="' + action + '" ' + data +
    (disabled ? ' disabled' : '') + '>' + label + '</button>';
  const closeX = () => '<button class="modal-close" data-action="close" aria-label="关闭">×</button>';
  const titleBar = text => '<div class="modal-title">' + text + closeX() + '</div>';
  const costs = cost => '<div class="cost-row">' + Object.entries(cost).map(([k, v]) =>
    '<span class="cost-item" style="color:' + (state.resources[k] < v ? '#bd3e2c' : '#493c29') + '">' +
    resourceIcon(k, Math.round(clamp(30, 36 * ui.vp.u, 38))) + state.resources[k] + '/' + v + '</span>').join('') + '</div>';

  function toast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.style.opacity = '1';
    el.style.transform = 'translate(-50%,0)';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translate(-50%,-8px)';
    }, 2400);
  }

  function settle(silent = false) {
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

  function renderTutorial() {
    $('tutorial').classList.toggle('is-on', !state.tutorialDone);
  }

  function pillText(id, value) {
    const el = $(id);
    if (!el) return;
    const text = el.querySelector('span');
    if (text) text.textContent = value;
  }

  function layoutVillage() {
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

  function invasionOverlayMarkup(inc, progress) {
    const defenders = Math.max(0, inc.defenders || 0);
    const enemyFigures = '<img class="raid-worker" src="' + ASSETS.workerCutout.url + '" alt="" draggable="false">' +
      '<img class="raid-worker second" src="' + ASSETS.workerCutout.url + '" alt="" draggable="false">' +
      '<img class="raid-worker third" src="' + ASSETS.workerCutout.url + '" alt="" draggable="false">';
    const defenderFigures = '<img class="raid-worker" src="' + ASSETS.workerCutout.url + '" alt="" draggable="false">' +
      '<img class="raid-worker second" src="' + ASSETS.workerCutout.url + '" alt="" draggable="false">' +
      '<img class="raid-worker third" src="' + ASSETS.workerCutout.url + '" alt="" draggable="false">';
    return '<span class="raid-overlay' + (inc.tug ? ' is-tugging' : '') + '" aria-hidden="true">' +
      '<span class="raid-enemy-group">' + enemyFigures + '</span>' +
      (inc.tug ? '<span class="raid-defender-group">' + defenderFigures + '</span>' : '') +
      '<span class="raid-meter"><em>' + (inc.tug ? '夺回中 · 我' + defenders + '/敌' + inc.enemies : '点击夺回 · 敌' + inc.enemies + ' · ' + Math.round(progress * 100) + '%') + '</em>' +
      '<i><b style="width:' + Math.round(progress * 100) + '%"></b></i></span>' +
    '</span>';
  }
  function renderNodes() {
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
      const invaded = state.incoming?.slotId === id ? state.incoming : null;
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

  function render() {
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
    chiefNameEl.textContent = state.chiefName || '酋长';
    chiefNameEl.title = '修改名字和头像';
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

  function centerModal(title, body, footer = '', compact = false) {
    return '<div class="modal-scrim" data-action="close"><section class="modal-card' + (compact ? ' compact' : '') +
      '" data-stop role="dialog" aria-modal="true" aria-label="' + title + '">' + titleBar(title) +
      '<div class="modal-body">' + body + '</div>' +
      (footer ? '<div class="modal-footer">' + footer + '</div>' : '') + '</section></div>';
  }

  function screenModal(title, scene, body, extraClass = '') {
    return '<section class="screen-card' + (extraClass ? ' ' + extraClass : '') + '" data-stop role="dialog" aria-modal="true" aria-label="' + title + '">' +
      '<div class="screen-scene">' + scene + '</div><div class="screen-bottom">' + titleBar(title) +
      '<div class="screen-body">' + body + '</div></div></section>';
  }

  function gatherPile(key) {
    return '<div class="gather-pile">' + resourceIcon(key, 112) + '</div>';
  }

  function gatherCrew(key, job) {
    const sceneH = clamp(240, ui.vp.h * 0.54, 560);
    const groupW = Math.round(clamp(88, 104 * ui.vp.u, 120));
    const groupH = Math.round(groupW * 1.15);
    const left = Math.round(ui.vp.w * .50 - groupW * .24);
    const top = Math.round(sceneH * .34 - groupH * .46);
    const travel = Math.max(90, sceneH - top - groupH - 8);
    return carryTeamMarkup(key, job, left, top, groupW, travel);
  }

  function worldCardHtml(world) {
    const cooling = worldCooldownLeft(world);
    const active = worldJobCount(world);
    const iconLevel = Math.min(5, Math.max(1, world.level));
    const stock = RESOURCES.map(r => '<span>' + resourceIcon(r.key, 22, iconLevel) + r.name + '<b>' +
      fmt(world.resources[r.key]) + '</b></span>').join('');
    return '<button class="world-card photo' + (cooling ? '' : ' ready') + (world.isFriend ? ' friend-world' : '') + '" data-action="world-enter" data-id="' + world.id + '" style="background-image:linear-gradient(90deg,rgba(10,17,7,.84),rgba(10,17,7,.36) 58%,rgba(10,17,7,.78)),url(' + world.scene + ')">' +
      '<span class="world-head"><span class="world-crest" style="background:' + world.color + '">' + escHtml(world.name.slice(0, 1)) + '</span>' +
      '<span class="world-meta"><span class="world-name">' + escHtml(world.name) + ' · Lv.' + world.level + '</span>' +
      '<span class="world-tag">' + (world.isFriend ? '好友 · ' : '酋长 ') + escHtml(world.chief) + ' · ' + escHtml(world.tier) + ' · 守备 ' + worldGuard(world) + ' 人</span></span></span>' +
      '<span class="world-stock">' + stock + '</span>' +
      '<span class="world-go">' + (cooling ? '休整中 ' + cooling + '秒' :
        (active ? '搬运中 ' + active + ' 处 · 可抢' : (world.isFriend ? '好友部落 · 可串门/抢夺' : '世界空闲 · 可抢'))) +
      '<em>' + (cooling ? '等待' : world.isFriend ? '进入好友部落' : '进入世界') + '</em></span></button>';
  }

  function worldNodeMarkup(world, r) {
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

  function worldTugTop(p, tug = null, spotV = null) {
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

  function worldTugMarkup(world) {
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

  function syncWorldTug() {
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

  function updateWorldTimers() {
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

  function dayKey() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function buyTotem(kind) {
    const b = TOTEM_BLESSINGS.find(x => x.kind === kind);
    if (!b) return;
    const now = Date.now();
    if (now < Number(state.totem.cooldownUntil || 0)) {
      toast('图腾正在冷却，还要等 ' + time((state.totem.cooldownUntil - now) / 1000));
      return;
    }
    if (!pay(b.cost)) { toast('图腾需要 ' + b.name + ' 的供奉，资源不够'); return; }
    state.totem.active = b.kind;
    state.totem.until = now + TOTEM_MS;
    state.totem.cooldownUntil = now + TOTEM_CD_MS;
    if (b.kind === 'guard') state.totem.guardCharge = 2;
    if (b.kind === 'seek') state.totem.seekCharges = 3;
    save(); render(); renderModal();
    toast('图腾祈愿「' + b.name + '」生效：' + b.desc);
  }
  function startHunt() {
    const h = state.hunter;
    if (h.run) return;
    if (!h.track) { toast('草地上暂时没有新鲜脚印'); return; }
    if (idle() < 3) { toast('追踪至少需要 3 个空闲族人'); return; }
    if (!pay({meat:10})) { toast('追踪需要 10 肉做干粮'); return; }
    h.track = null;
    h.lastResult = '';
    h.run = {step:0, score:0, start:Date.now()};
    save(); render(); renderModal();
    toast('3 个族人出发追踪，沿着脚印做 3 次判断');
  }
  function huntStep(index) {
    const run = state.hunter.run;
    if (!run) return;
    const step = HUNT_STEPS[run.step];
    const opt = step?.options[index];
    if (!opt) return;
    run.score = (Number(run.score) || 0) + (Number(opt.score) || 0);
    run.step = (Number(run.step) || 0) + 1;
    if (run.step >= HUNT_STEPS.length) { finishHunt(); return; }
    save(); render(); renderModal();
  }
  function finishHunt() {
    const run = state.hunter.run;
    if (!run) return;
    const win = (Number(run.score) || 0) >= 2;
    let text;
    if (win) {
      const meat = 30 + Math.floor(Math.random() * 31);
      gain({meat});
      const item = Math.random() < .35 ? collectibleById('tusk-huge') : collectibleById('tusk-common');
      const drop = grantCollectibles([item]);
      text = '追踪成功：带回 ' + meat + ' 肉' + (drop ? '，还捡到' + drop : '') + '。3 个族人已回部落。';
    } else {
      text = '追踪失败：野猪从侧翼跑了。没有损失资源，3 个族人回部落休息，30 分钟后脚印再出现。';
    }
    state.hunter.run = null;
    state.hunter.track = null;
    state.hunter.lastAt = Date.now();
    state.hunter.lastResult = text;
    state.hunter.nextAt = Date.now() + (win ? 20 * 60000 : 30 * 60000) + Math.random() * 10 * 60000;
    save(); render(); renderModal();
    toast(text);
  }
  function startCave() {
    const c = state.cave;
    if (!c.unlocked) { toast('先在神龙探索 3 次，拿到洞穴地图'); return; }
    if (c.run) return;
    if (c.lastDay === dayKey()) { toast('今天已经进过洞穴了，明天再来'); return; }
    if (idle() < 5) { toast('洞穴探险需要 5 个空闲族人'); return; }
    if (!pay({meat:30})) { toast('进洞需要 30 肉做火把和干粮'); return; }
    c.run = {step:0, score:0, start:Date.now()};
    c.lastDay = dayKey();
    c.lastResult = '';
    save(); render(); renderModal();
    toast('5 个族人举着火把进洞，沿着 3 间石室做判断');
  }
  function caveStep(index) {
    const run = state.cave.run;
    if (!run) return;
    const room = CAVE_ROOMS[run.step];
    const opt = room?.options[index];
    if (!opt) return;
    run.score = (Number(run.score) || 0) + (Number(opt.score) || 0);
    run.step = (Number(run.step) || 0) + 1;
    if (run.step >= CAVE_ROOMS.length) { finishCave(); return; }
    save(); render(); renderModal();
  }
  function finishCave() {
    const run = state.cave.run;
    if (!run) return;
    const win = (Number(run.score) || 0) >= 2;
    let text;
    if (win) {
      const rewards = {
        wood:15 + Math.floor(Math.random() * 16),
        stone:15 + Math.floor(Math.random() * 16),
        meat:15 + Math.floor(Math.random() * 16),
        egg:15 + Math.floor(Math.random() * 16)
      };
      gain(rewards);
      state.stats.explores++;
      const item = Math.random() < .45 ? collectibleById('amber-small') : collectibleById('tusk-common');
      const drop = grantCollectibles([item]);
      text = '洞穴探险成功：木 +' + rewards.wood + '、石 +' + rewards.stone + '、肉 +' + rewards.meat +
        '、蛋 +' + rewards.egg + (drop ? '，还带回' + drop : '') + '。';
    } else {
      text = '这次在岔路里迷了路，空手而归；没有损失资源，今天的机会已经用掉。';
    }
    state.cave.run = null;
    state.cave.lastResult = text;
    save(); render(); renderModal();
    toast(text);
  }
  function chiefSkill(kind) {
    const inc = state.incoming;
    if (!inc) { toast('现在没有来袭'); return; }
    if (inc.tug) { toast('族人已经在夺回，技能生效太晚'); return; }
    const now = Date.now();
    if (kind === 'stone') {
      if (now < Number(state.skills.stoneUntil || 0)) { toast('投石还在冷却'); return; }
      inc.deadline = Math.max(Number(inc.deadline) + 2000, now + 2000);
      state.skills.stoneUntil = now + 300000;
      save(); render(); renderModal();
      toast('酋长投出一块石头，倒计时往后推了 2 秒');
      return;
    }
    if (kind === 'roar') {
      if (now < Number(state.skills.roarUntil || 0) || Number(inc.skillDefense) > 0) { toast('这次来袭已经战吼过了'); return; }
      inc.skillDefense = (Number(inc.skillDefense) || 0) + 2;
      state.skills.roarUntil = now + 480000;
      save(); render(); renderModal();
      toast('酋长战吼：本次夺回额外 +2 个临时防守位');
    }
  }
  function renderModal() {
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
        const reward = batchReward(slot.key, level), dist = distanceInfo(slotId);
        const leader = job ? {name:job.leaderName || '族人', trait:job.leaderTrait || ''} : bestLeader(slot.key);
        const leaderText = leader ? leader.name + '（' + ((PEOPLE_TRAITS[leader.trait] || {}).name || '无特长') + '）' : '暂无族人';
        const leaderSpeed = leader && leader.trait === slot.key ? '同资源特长，速度 +15%' : '没有匹配特长，按普通速度';
        const enough = free >= req;
        const maxFree = Math.max(1, free);
        ui.workers = Math.min(ui.workers, maxFree);
        if (ui.workers < req) ui.workers = Math.min(req, maxFree);
        const scene = '<div class="gather-scene"><div class="gather-tiles"><img src="' + ASSETS.gather.url +
          '" alt="菱形采集地块"></div>' + gatherPile(slot.key) + (job ? gatherCrew(slot.key, job) : '') +
          '<span class="gather-cover top"></span><span class="gather-cover bottom"></span>' +
          '<span class="gather-count" id="gather-countdown">' +
          (job ? '拖运中 ' + time(remaining(job.end)) : slot.empty ? '资源刷新中' : '资源已成熟，可以采集') + '</span></div>';
        const body = job
          ? '<div style="padding:18px 14px;text-align:center"><div style="font-size:clamp(17px,22px,23px);font-weight:900">' +
            job.workers + ' 人一起拖一车' + r.name + '</div><div class="modal-copy" style="margin:12px 0 16px">' +
            '本车共 +' + jobReward(job) + ' ' + r.name + ' · 拖到部落自动入库<br>人越多拖得越快，单次产量不变<br>带队：' + leaderText + ' · ' + leaderSpeed + '<br>' +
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
            ' · ' + leaderSpeed + '</span><br><span style="color:#8b785a;font-size:.92em">Lv.' + level +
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
        green(d ? '探索中…' : '开始探索', 'start-explore', '', !!d) + '</div>';
      html = screenModal('龙', scene, body);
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
      const direction = plan.stalemate ? '人数相等 · 僵持到 5 分钟' : plan.win ? '我方人多 · 整批上拉' : '对方人多 · 整批下拖';
      const estimate = plan.stalemate ? '僵持 5 分钟' : '预计 ' + shortSeconds(plan.duration);
      const availablePreview = (world.resources[ui.raidPick] || 0) + (activeJob ? jobReward(activeJob) : 0);
      const pulledPreview = Math.min(availablePreview, Math.max(8, Math.round(ui.raidWorkers * 11 + world.level * 4)));
      const status = world.tug
        ? '拔河进行中 · 还剩 ' + remaining(world.tug.end) + ' 秒 · 我方 ' + world.tug.workers + ' 人 vs 对方 ' + world.tug.enemyWorkers + ' 人'
        : activeText + '<br><b>' + direction + '</b> · ' + estimate;
      const body = '<div class="world-body"><div class="modal-copy" style="text-align:center;margin-bottom:4px">点资源点选目标；拖动滑杆决定出战人数</div>' +
        '<div class="world-targets">' + targets + '</div>' +
        '<div id="raid-status" class="world-tug-status' + (world.tug ? ' is-live' : '') + '">' + status + '</div>' +
        '<div class="world-raid-line" style="margin-bottom:2px"><span style="font-size:clamp(12px,16px,17px);font-weight:900">出战 <strong id="raid-workers" style="color:#4d8b23;font-size:clamp(22px,29px,29px)">' + ui.raidWorkers +
        '</strong> 人</span><span style="color:#8b785a;font-size:clamp(10px,12px,13px);font-weight:900">空闲 ' + idle() + ' 人</span></div>' +
        '<div class="raid-range-row">' + green('−', 'raid-minus', '', false, true) +
        '<input id="raid-range" type="range" min="1" max="' + Math.max(1, idle()) + '" value="' + ui.raidWorkers +
        '" aria-label="出战人数" ' + (idle() < 1 ? 'disabled' : '') + '>' + green('＋', 'raid-plus', '', false, true) + '</div>' +
        '<div id="raid-detail" class="modal-copy" style="margin:3px 0 4px;text-align:center">' + (world.tug ? '拔河中拖动滑杆，松手后人数生效；物资实时移动' :
          '成功约抢 <b style="color:#bd6a1f">' + fmt(pulledPreview) + '</b> ' + pick.name + ' · 失败不掉自己的资源') +
        '<br><span style="color:#8b785a;font-size:.88em">对方搬运中边拖边守 · 人数相等会僵持</span></div>' +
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
      const addBox = '<div style="margin-top:10px;padding:9px;border:2px dashed #c9a56b;border-radius:11px;background:#fff8e8"><div style="color:#76522c;font-size:clamp(11px,13px,14px);font-weight:900;margin-bottom:6px">加好友：输入对方 6 位好友码</div>' +
        '<div style="display:flex;gap:6px"><input id="friend-code-input" maxlength="8" placeholder="例如 AB12CD" autocomplete="off" style="min-width:0;flex:1;height:40px;padding:0 9px;border:2px solid #b98a4c;border-radius:9px;background:#fffdf2;color:#5f4226;font:inherit;font-size:16px;font-weight:900;text-transform:uppercase;letter-spacing:.06em">' +
        green('添加', 'add-friend', '', false, true) + '</div></div>';
      const rows = state.friends.map(code => {
        const p = onlineState.friendProfiles[code] || {};
        const worldId = 'friend_' + code;
        const world = state.worlds.find(w => w.isFriend && w.friendCode === code);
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
      const empty = state.friends.length ? '' : '<div style="padding:16px 8px;text-align:center;color:#8a7352;font-size:clamp(11px,13px,14px);font-weight:900;line-height:1.6">还没有好友<br><span style="font-weight:700">把自己的好友码发给朋友，或输入朋友的好友码</span></div>';
      const actions = '<div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:8px">' +
        '<button data-action="sync-now" style="min-height:36px;border:2px solid #8d6a37;border-radius:9px;background:#f0d99b;color:#5e3f24;font:inherit;font-size:clamp(10px,12px,13px);font-weight:900;cursor:pointer">同步我的村庄</button>' +
        '<button data-action="refresh-friends" style="min-height:36px;border:2px solid #8d6a37;border-radius:9px;background:#f0d99b;color:#5e3f24;font:inherit;font-size:clamp(10px,12px,13px);font-weight:900;cursor:pointer">刷新好友资料</button></div>' +
        '<div style="display:flex;justify-content:center;margin-top:6px"><button data-action="online-reconnect" style="border:0;background:none;color:#7d6646;font:inherit;font-size:clamp(10px,12px,13px);font-weight:900;text-decoration:underline;cursor:pointer">' +
        (connected ? '重新连接云同步' : '重新连接 / 检查数据库') + '</button></div>';
      html = centerModal('好友与联机', '<div style="padding:10px 12px 6px"><div style="display:flex;align-items:center;gap:6px;margin-bottom:7px;color:' + statusColor + ';font-size:clamp(10px,12px,13px);font-weight:900"><span style="width:8px;height:8px;border-radius:50%;background:' + statusColor + '"></span>' + escHtml(statusText) + '</div>' +
        ownCard + addBox +
        '<div style="margin:12px 0 5px;color:#6d4c2b;font-size:clamp(13px,16px,17px);font-weight:900">我的好友 ' + state.friends.length + ' 人</div>' +
        '<div style="display:grid;gap:6px;max-height:min(34vh,280px);overflow:auto;padding-right:2px">' + (rows || empty) + '</div>' +
        '<div class="modal-copy" style="margin:8px 0 0;font-size:clamp(9px,11px,12px);line-height:1.5">互访：点“串门”进入好友部落，能看到他的资源和守备。<br>异步抢夺：在好友部落里选资源、拖人数，服务器判定并扣除对方资源；好友下次上线会收到提示。<br>好友码只是身份标识，不是账号密码；请只发给认识的人。</div>' +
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

  function open(type, extra = {}) {
    ui.modal = {type, ...extra};
    renderModal();
    syncWorkerAnimations();
  }
  function close() {
    ui.modal = null;
    $('modal-root').innerHTML = '';
  }
  function startGather(slotId) {
    const slot = state.spots[slotId];
    if (!slot || slot.empty) { toast('这个资源点正在刷新，稍等 30 秒'); return; }
    if (state.jobs[slotId]) return;
    const key = slot.key, r = resourceByKey(key);
    const level = resourceLevel(key), req = requiredCrew(level), free = idle();
    if (free < req) { toast('Lv.' + level + ' 需要至少 ' + req + ' 人，当前只空闲 ' + free + ' 人'); return; }
    const workers = clamp(req, ui.workers, free);
    if (workers < req) { toast('人手不足，拖不动'); return; }
    const dist = distanceInfo(slotId);
    const leader = bestLeader(key);
    const seconds = gatherSeconds(key, workers, dist.factor, leader), start = Date.now();
    state.jobs[slotId] = {
      slot:slotId,
      resource:key,
      workers,
      level,
      start,
      duration:seconds * 1000,
      end:start + seconds * 1000,
      reward:batchReward(key, level),
      distanceFactor:dist.factor,
      distancePct:dist.pct,
      leaderId:leader?.id || '',
      leaderName:leader?.name || '',
      leaderTrait:leader?.trait || ''
    };
    save();
    ui.view = 'field';
    close();
    render();
    toast(workers + ' 位族人一起拖动一车' + r.name + '，预计 ' + shortSeconds(seconds));
  }
  function explore(multi) {
    if (state.dragon) return;
    const e = EXPLORES.find(x => x.cost === Number(multi)) || EXPLORES[0];
    const cost = {meat:30 * e.cost, egg:30 * e.cost};
    if (!pay(cost)) { toast('肉和鸟蛋不足，先采集一些食物'); return; }
    state.dragon = {multi:e.cost, reward:e.reward, start:Date.now(), end:Date.now() + e.seconds * 1000};
    save(); render(); toast('神龙出发探索啦');
  }
  function upgrade(type) {
    const max = type === 'love' ? LOVE_MAX : type === 'house' ? HOUSE_MAX : WAREHOUSE_MAX;
    if (state[type] >= max) return;
    const cost = houseCost(type);
    const mats = type === 'house' ? houseMaterials(state[type] + 1) : {};
    if (!canPay(cost)) { toast('资源不足'); return; }
    if (!hasMaterials(mats)) { toast('收藏品不够：' + materialLabel(mats)); return; }
    if (!pay(cost) || !payMaterials(mats)) { toast('升级材料不足'); return; }
    state[type]++;
    save(); render();
    if (ui.modal?.type === type) renderModal();
    toast(type === 'house' ? '大屋升到 Lv.' + state.house + '，人口上限 ' + popCap() :
      type === 'love' ? '爱的小屋升级！造人食物消耗降到 ' + foodPerPerson() : '仓库升级！容量 ' + cap());
  }
  function resetDailyIfNeeded() {
    const day = new Date().toDateString();
    if (state.dailyDay === day) return false;
    state.dailyDay = day;
    state.claimed = state.claimed.filter(id => !TASKS.find(t => t.id === id && t.type === 'daily'));
    return true;
  }
  function claim(id) {
    const t = TASKS.find(x => x.id === id);
    if (!t || state.claimed.includes(id) || taskProgress(t) < t.target) return;
    gain(t.reward);
    state.claimed.push(id);
    save(); render(); toast('任务奖励已放入仓库');
  }
  function doWorldRaid(worldId, key, workers, forcedWin) {
    const world = worldById(worldId);
    if (!world || !world.resources[key]) return {ok:false, reason:'empty'};
    const was = state.resources[key];
    const chance = worldRaidChance(world, workers);
    const win = typeof forcedWin === 'boolean' ? forcedWin : Math.random() < chance;
    const name = RESOURCES.find(r => r.key === key).name;
    let text = '', loot = 0;
    state.stats[win ? 'wins' : 'losses']++;
    world.cooldownUntil = Date.now() + (win ? 90000 : 60000);
    if (win) {
      const wanted = worldRaidLoot(world, key, workers);
      const room = Math.max(0, cap() - was);
      loot = Math.min(wanted, room);
      world.resources[key] = Math.max(0, world.resources[key] - loot);
      if (loot > 0) gain({[key]:loot});
      const got = state.resources[key] - was;
      world.raids++;
      world.stolen += loot;
      text = loot > 0
        ? '从' + world.name + '抢到 <b>' + got + '</b> ' + name + '，已经运回仓库。' +
          (got < wanted ? '<br><span style="color:#9b5735;font-size:.88em">仓库只剩 ' + room + ' 空间，另外 ' + (wanted - got) + ' 份留在了对方仓库</span>' : '')
        : '打赢了，但仓库已经装满，这次没有带回物资。';
      const muralText = Math.random() < .15 ? grantMuralFragment() : '';
      if (muralText) text += '<br>墙根下发现古画：' + muralText;
    } else {
      text = '对方守住了仓库，这次空手而归。<br><span style="color:#8b785a;font-size:.88em">没有损失资源，' +
        world.name + '会休整 60 秒；换更多人再试更稳。</span>';
    }
    save();
    ui.modal = {type:'reward', result:win ? 'win' : 'loss', text, worldName:world.name, lootKey:key, lootAmount:loot};
    return {ok:true, win, loot, chance, world, key, workers};
  }
  function raidResult(token) {
    if (token !== raidToken || !raidPending) return;
    const pending = raidPending;
    raidPending = null;
    raidBusy = false;
    doWorldRaid(pending.worldId, pending.key, pending.workers, pending.forcedWin);
    render();
  }
  function updateRaidReadout() {
    const world = worldById(ui.raidWorldId);
    const out = $('raid-workers'), range = $('raid-range');
    if (out) out.textContent = ui.raidWorkers;
    if (range && range.value !== String(ui.raidWorkers)) range.value = ui.raidWorkers;
    if (!world || ui.modal?.type !== 'world' || !$('raid-status')) return;
    if (world.tug) {
      const d = $('raid-detail');
      if (d) d.innerHTML = '拖动中人数显示为 ' + ui.raidWorkers + ' 人，松手后重新计算拔河';
      return;
    }
    const plan = worldTugPlan(world, ui.raidPick, ui.raidWorkers);
    const activeJob = plan.active;
    const direction = plan.stalemate ? '人数相等 · 僵持到 5 分钟' : plan.win ? '我方人多 · 整批上拉' : '对方人多 · 整批下拖';
    const estimate = plan.stalemate ? '僵持 5 分钟' : '预计 ' + shortSeconds(plan.duration);
    const availablePreview = (world.resources[ui.raidPick] || 0) + (activeJob ? jobReward(activeJob) : 0);
    const pulledPreview = Math.min(availablePreview, Math.max(8, Math.round(ui.raidWorkers * 11 + world.level * 4)));
    const status = $('raid-status');
    if (status) status.innerHTML = (activeJob ? '对方正在搬运 · ' + activeJob.workers + ' 人 · 已下拖 ' + Math.round(plan.p0 * 100) + '%' :
      '对方空闲 · 守备 ' + worldGuard(world) + ' 人') + '<br><b>' + direction + '</b> · ' + estimate;
    const detail = $('raid-detail');
    if (detail) detail.innerHTML = '成功约抢 <b style="color:#bd6a1f">' + fmt(pulledPreview) + '</b> ' +
      resourceByKey(ui.raidPick).name + ' · 失败不掉自己的资源<br><span style="color:#8b785a;font-size:.88em">对方搬运中边拖边守 · 人数相等会僵持</span>';
    const btn = document.querySelector('[data-action="start-world-raid"]');
    if (btn && !btn.disabled) btn.textContent = '抢夺 ' + fmt(pulledPreview) + ' ' + resourceByKey(ui.raidPick).name;
  }
  function setWorkers(v) {
    const max = Math.max(1, idle());
    let min = 1;
    let key = null;
    if (ui.modal?.type === 'gather') {
      const slot = state.spots[ui.modal.slot];
      if (slot) {
        key = slot.key;
        min = Math.min(requiredCrew(resourceLevel(key)), max);
      }
    }
    ui.workers = clamp(min, v, max);
    const range = $('worker-range'), out = $('worker-value');
    if (range) range.value = ui.workers;
    if (out) out.value = ui.workers;
    if (ui.modal?.type === 'gather' && key) {
      const level = resourceLevel(key);
      const leader = bestLeader(key);
      const eta = $('worker-eta'), reward = $('worker-reward');
      if (eta) eta.textContent = shortSeconds(gatherSeconds(key, ui.workers, undefined, leader));
      if (reward) reward.textContent = batchReward(key, level);
    }
  }

  $('game').addEventListener('input', e => {
    if (e.target.id === 'worker-range') setWorkers(Number(e.target.value));
    if (e.target.id === 'raid-range') {
      ui.raidWorkers = clamp(1, Math.round(Number(e.target.value) || 1), Math.max(1, idle()));
      updateRaidReadout();
    }
    if (e.target.id === 'defend-range') {
      ui.defendWorkers = clamp(0, Math.round(Number(e.target.value) || 0), Math.max(0, idle()));
      const out = $('defend-workers');
      if (out) out.textContent = ui.defendWorkers;
      const hint = $('defend-hint');
      const btn = document.querySelector('[data-action="resolve-defense"]');
      if (hint && state.incoming) {
        const enemies = state.incoming.enemies;
        const support = Math.max(0, Number(state.incoming.guardBless) || 0) + Math.max(0, Number(state.incoming.skillDefense) || 0) + guardTraitBonus();
        const effective = ui.defendWorkers + support;
        const loss = Math.max(0, Math.round(state.incoming.amount * (enemies - effective) / enemies));
        hint.textContent = effective >= enemies ? '人数不少于对方，成功后资源直接入库' :
          '比对方少 ' + (enemies - effective) + ' 人，估计会被抢 ' + loss + ' ' + resourceByKey(state.incoming.key).name;
        hint.style.color = effective >= enemies ? '#4e812a' : '#b1482f';
      }
      if (btn) {
        btn.dataset.n = String(ui.defendWorkers);
        const support = Math.max(0, Number(state.incoming?.guardBless) || 0) + Math.max(0, Number(state.incoming?.skillDefense) || 0) + guardTraitBonus();
        btn.textContent = ui.defendWorkers > 0 ? '派人夺回' : support >= (state.incoming?.enemies || 1) ? '图腾助力夺回' : '先选人数';
        btn.disabled = (Math.max(0, idle()) < 1 && support < (state.incoming?.enemies || 1)) || !!state.incoming?.tug;
      }
    }
  });
  $('game').addEventListener('change', e => {
    if (e.target.id === 'raid-range') {
      const world = worldById(ui.raidWorldId);
      if (world?.tug) {
        const delta = ui.raidWorkers - world.tug.workers;
        if (delta) retuneWorldTug(world, delta);
      } else {
        renderModal();
      }
    }
    if (e.target.id === 'avatar-file') {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) { toast('请选择图片文件'); return; }
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const size = 240, canvas = document.createElement('canvas');
          canvas.width = size; canvas.height = size;
          const ctx = canvas.getContext('2d');
          const side = Math.min(img.width, img.height), sx = (img.width - side) / 2, sy = (img.height - side) * .22;
          ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
          state.chiefAvatar = canvas.toDataURL('image/jpeg', .84);
          save(); render();
          if (ui.modal?.type === 'profile') renderModal();
          toast('头像已更换');
        };
        img.onerror = () => toast('这张图片读不出来，换一张试试');
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    }
    if (e.target.id === 'save-file-input') {
      const file = e.target.files && e.target.files[0];
      if (file) importSaveFile(file);
    }
  });

  $('game').addEventListener('click', e => {
    const stop = e.target.closest('[data-stop]');
    const actionEl = e.target.closest('[data-action]');
    if (stop && actionEl && !stop.contains(actionEl)) return;
    if (!actionEl) return;
    const action = actionEl.dataset.action;
    if (action === 'tutorial') { state.tutorialDone = true; save(); renderTutorial(); return; }
    if (action === 'close') { close(); return; }
    if (action === 'field' || action === 'village') {
      ui.view = action;
      if (action === 'field') state.visitedField = true;
      save(); close(); render(); return;
    }
    if (action === 'gather') {
      const slot = state.spots[actionEl.dataset.slot];
      if (!slot) return;
      if (slot.empty) { toast('这个资源点正在刷新，' + Math.max(1, Math.ceil((slot.respawnAt - Date.now()) / 1000)) + ' 秒后回来'); return; }
      if (state.incoming?.slotId === slot.id) {
        if (state.incoming.tug) { toast('族人正在夺回' + resourceByKey(state.incoming.key).name + '，等他们拉回来'); return; }
        const enemies = Math.max(1, state.incoming.enemies);
        ui.defendWorkers = Math.min(Math.max(0, idle()), enemies);
        open('defend');
        return;
      }
      const level = resourceLevel(slot.key), req = requiredCrew(level);
      ui.workers = Math.max(req, Math.min(2, Math.max(1, idle())));
      open('gather', {slot:slot.id});
      return;
    }
    if (action === 'worker-min') {
      const slot = state.spots[ui.modal?.slot];
      setWorkers(slot ? requiredCrew(resourceLevel(slot.key)) : 1);
      return;
    }
    if (action === 'worker-max') { setWorkers(idle()); return; }
    if (action === 'start-gather') { startGather(actionEl.dataset.slot); return; }
    if (action === 'love') { open('love'); return; }
    if (action === 'profile') { open('profile'); return; }
    if (action === 'set-avatar') {
      const url = actionEl.dataset.url;
      if (!url) return;
      state.chiefAvatar = url;
      save(); render(); renderModal();
      toast('头像已更换');
      return;
    }
    if (action === 'save-name') {
      const input = $('profile-name');
      const name = String(input ? input.value : '').trim().replace(/\s+/g, ' ').slice(0, 12) || '酋长';
      state.chiefName = name;
      save(); render(); renderModal();
      toast('酋长名字已改成「' + name + '」');
      return;
    }
    if (action === 'defend') {
      if (!state.incoming) { toast('这次来袭已经结束'); return; }
      const inc = state.incoming;
      ui.view = 'field';
      state.visitedField = true;
      if (ui.modal) close();
      save(); render();
      return;
    }
    if (action === 'resolve-defense') {
      startInvasionFight(Number(actionEl.dataset.n) || 0);
      return;
    }
    if (action === 'make-elite') {
      if (!(state.eliteUnlocked || state.population >= 1000)) { toast('普通人口先到 1000 人，才能练精锐'); return; }
      if (state.population < 5) { toast('至少留 5 个普通小人才能置换'); return; }
      state.population -= 5;
      state.elites += 1;
      state.eliteUnlocked = true;
      ensurePeople();
      save(); render();
      if (ui.modal?.type === 'house') renderModal();
      toast('5 个小人换成了 1 个精锐，劳力不变、编制更省');
      return;
    }
    if (action === 'make-person') {
      if (state.population >= popCap()) { toast('先升级大屋'); return; }
      if (!pay({meat:foodPerPerson(), egg:foodPerPerson()})) { toast('肉和鸟蛋不足'); return; }
      state.population++; state.stats.births++;
      addPerson();
      if (state.population >= 1000) state.eliteUnlocked = true;
      save(); render();
      if (ui.modal?.type === 'love') renderModal();
      toast('部落迎来了 1 位新族人，特长已记录'); return;
    }
    if (action === 'tasks') { open('tasks'); return; }
    if (action === 'tab') { ui.tab = actionEl.dataset.tab; renderModal(); return; }
    if (action === 'claim') { claim(actionEl.dataset.id); return; }
    if (action === 'warehouse') { open('warehouse'); return; }
    if (action === 'house') { open('house'); return; }
    if (action === 'upgrade-house') { upgrade('house'); return; }
    if (action === 'upgrade-love') { upgrade('love'); return; }
    if (action === 'upgrade-warehouse') { upgrade('warehouse'); return; }
    if (action === 'people') { open('people'); return; }
    if (action === 'totem') { open('totem'); return; }
    if (action === 'mural') { open('mural'); return; }
    if (action === 'hunt') { open('hunt'); return; }
    if (action === 'cave') { open('cave'); return; }
    if (action === 'totem-buy') { buyTotem(actionEl.dataset.kind); return; }
    if (action === 'hunt-start') { startHunt(); return; }
    if (action === 'hunt-step') { huntStep(Number(actionEl.dataset.index) || 0); return; }
    if (action === 'cave-start') { startCave(); return; }
    if (action === 'cave-step') { caveStep(Number(actionEl.dataset.index) || 0); return; }
    if (action === 'chief-skill') { chiefSkill(actionEl.dataset.skill); return; }
    if (action === 'dragon') { ui.exploreMulti = state.dragon ? state.dragon.multi : 1; open('dragon'); return; }
    if (action === 'select-explore') { ui.exploreMulti = Number(actionEl.dataset.multi); renderModal(); return; }
    if (action === 'start-explore') { explore(ui.exploreMulti); return; }
    if (action === 'friends') {
      open('friends');
      markFriendNotify(false);
      if (!onlineState.ready || !onlineState.profileReady) initOnline();
      if (onlineState.profileReady) refreshFriendsData(false).catch(error => {
        onlineState.lastError = friendlyCloudError(error);
        if (ui.modal?.type === 'friends') renderModal();
      });
      return;
    }
    if (action === 'add-friend') {
      const input = $('friend-code-input');
      addFriendByCode(input ? input.value : '');
      return;
    }
    if (action === 'remove-friend') { removeFriendByCode(actionEl.dataset.code); return; }
    if (action === 'copy-friend-code') { copyFriendCode(); return; }
    if (action === 'refresh-friends') {
      if (!onlineState.ready || !onlineState.profileReady) { initOnline(); return; }
      refreshFriendsData(true).catch(error => toast(friendlyCloudError(error)));
      return;
    }
    if (action === 'sync-now') {
      if (!onlineState.ready || !onlineState.profileReady) { initOnline(); return; }
      syncProfile().then(() => { toast('村庄资料已同步到云端'); if (ui.modal?.type === 'friends') renderModal(); })
        .catch(error => toast(friendlyCloudError(error)));
      return;
    }
    if (action === 'online-reconnect') {
      initOnline(true);
      return;
    }
    if (action === 'raid') {
      if (refreshWorlds()) save();
      simulateWorldJobs();
      ui.raidWorkers = Math.min(3, Math.max(1, idle()));
      open('raid');
      return;
    }
    if (action === 'world-enter') {
      const world = worldById(actionEl.dataset.id);
      if (!world) return;
      simulateWorldJobs();
      ensureWorldLive(world);
      ui.raidWorldId = world.id;
      const activeKey = RESOURCES.find(r => worldActiveJob(world, r.key))?.key;
      ui.raidPick = activeKey || RESOURCES.reduce((best, r) => (world.resources[r.key] || 0) > (world.resources[best.key] || 0) ? r : best, RESOURCES[0]).key;
      ui.raidWorkers = Math.min(3, Math.max(1, idle()));
      open('world');
      return;
    }
    if (action === 'raid-target') {
      const world = worldById(ui.raidWorldId);
      const key = actionEl.dataset.key;
      if (!world || world.tug) return;
      if ((world.resources[key] > 0) || worldActiveJob(world, key)) ui.raidPick = key;
      renderModal();
      return;
    }
    if (action === 'raid-minus') {
      const world = worldById(ui.raidWorldId);
      if (world?.tug) { retuneWorldTug(world, -1); return; }
      ui.raidWorkers = Math.max(1, ui.raidWorkers - 1); renderModal(); return;
    }
    if (action === 'raid-plus') {
      const world = worldById(ui.raidWorldId);
      if (world?.tug) { retuneWorldTug(world, 1); return; }
      ui.raidWorkers = Math.max(1, Math.min(idle(), ui.raidWorkers + 1)); renderModal(); return;
    }
    if (action === 'start-world-raid') {
      const world = worldById(ui.raidWorldId);
      if (!world) { toast('请先选择一个部落'); return; }
      if (world.tug) { toast('双方正在拔河'); return; }
      if (idle() < ui.raidWorkers) { toast('空闲族人不足'); return; }
      if (world.resources[ui.raidPick] <= 0 && !worldActiveJob(world, ui.raidPick)) { toast('这个仓库已经空了'); return; }
      if (state.resources[ui.raidPick] >= cap()) { toast('自己仓库已满，先去升级仓库'); return; }
      if (worldCooldownLeft(world) > 0) { toast('对方还在休整'); return; }
      actionEl.disabled = true;
      if (!startWorldTug(world, ui.raidPick, ui.raidWorkers)) { actionEl.disabled = false; return; }
      return;
    }
    if (action === 'export-save') { exportSave(); return; }
    if (action === 'import-save') {
      const input = $('save-file-input');
      if (input) input.click();
      return;
    }
    if (action === 'settings') { open('settings'); return; }
    if (action === 'reset') {
      if (confirm('确定清空部落进度，重新开始吗？')) {
        raidToken++; raidBusy = false; raidPending = null;
        const previousCode = state.friendCode;
        localStorage.removeItem(SAVE_KEY);
        state = DEFAULT();
        state.friendCode = previousCode || '';
        onlineState.profileReady = !!(onlineState.profile && previousCode);
        onlineState.profile = onlineState.profile ? {...onlineState.profile, code:previousCode || ''} : null;
        onlineState.friendProfiles = {};
        onlineState.newRaids = 0;
        markFriendNotify(false);
        ui.view = 'village';
        ensureSpots(); save(); close(); render();
        toast('新部落已经建立');
      }
      return;
    }
  });

  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) save();
    else {
      settle(); render();
      if (onlineState.profileReady) {
        pullRaids().catch(error => { onlineState.lastError = friendlyCloudError(error); updateOnlineUi(); });
        if (ui.modal?.type === 'friends') refreshFriendsData(false).catch(() => {});
      }
    }
  });
  window.addEventListener('pagehide', save);
  window.addEventListener('online', () => { if (!onlineState.profileReady) initOnline(); });

  let lastSize = '';
  function relayout(reason) {
    const w = window.innerWidth, h = window.innerHeight;
    const key = w + 'x' + h;
    if (key === lastSize && reason !== 'init') return;
    lastSize = key;
    measureViewport();
    ensureSpots();
    const dayChanged = resetDailyIfNeeded();
    const messages = settle();
    const worldRefilled = refreshWorlds();
    if (messages.length || dayChanged || worldRefilled) save();
    render();
  }

  const bootNow = Date.now();
  const offlineSeconds = Math.min(4 * 3600, Math.max(0, (bootNow - state.lastSeen) / 1000));
  measureViewport();
  ensureSpots();
  resetDailyIfNeeded();
  refreshWorlds();
  simulateWorldJobs();
  settleWorldTugs();
  if (state.incoming && offlineSeconds > 60 && offlineSeconds <= 1800) {
    const inc = state.incoming;
    const pause = Math.min(offlineSeconds * 1000, 10 * 60 * 1000);
    inc.startedAt += pause;
    inc.deadline += pause;
    if (inc.tug) {
      inc.tug.start += pause;
      inc.tug.end += pause;
    }
    if (inc.deadline < bootNow + 90000) {
      const extra = bootNow + 90000 - inc.deadline;
      inc.deadline += extra;
      if (inc.tug) inc.tug.end += extra;
    }
  }
  const invasionGrace = bootNow + INVASION_RETURN_GRACE_MS + Math.random() * 120000;
  state.nextInvasionAt = Math.max(Number(state.nextInvasionAt) || 0, invasionGrace);
  const expiredInvasion = settleInvasion(bootNow, false);
  const offlineMessages = settle(true);
  if (expiredInvasion) offlineMessages.push(expiredInvasion.lines[0]);
  save();
  render();
  setTimeout(() => initOnline(), 700);

  if (offlineSeconds > 60) {
    const mins = Math.floor(offlineSeconds / 60);
    setTimeout(() => toast(offlineMessages.length ? '离开 ' + mins + ' 分钟：' + offlineMessages.join('；') :
      '欢迎回来，已结算 ' + mins + ' 分钟的离线进度'), 350);
  }

  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => relayout('resize'), 90);
  });
  window.addEventListener('orientationchange', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => relayout('orientation'), 180);
  });

  setInterval(() => {
    const dayChanged = resetDailyIfNeeded();
    const messages = settle();
    const fieldChanged = ensureSpots();
    Object.keys(state.jobs).forEach(slotId => {
      const el = document.querySelector('[data-job-timer="' + slotId + '"]');
      if (el && state.jobs[slotId]) {
        el.textContent = time(remaining(state.jobs[slotId].end));
      }
    });
    updateEmptyFieldTimers();
    if (ui.modal?.type === 'gather' && state.jobs[ui.modal.slot]) {
      const el = $('gather-countdown');
      if (el) el.textContent = '采集中 ' + time(remaining(state.jobs[ui.modal.slot].end));
    }
    if (ui.modal?.type === 'dragon' && state.dragon) {
      const el = $('dragon-status');
      if (el) el.textContent = '探索中 · ' + time(remaining(state.dragon.end));
    }
    if (ui.modal?.type === 'world' && ui.modal.cooldownUntil && Date.now() >= ui.modal.cooldownUntil) {
      ui.modal.cooldownUntil = 0;
      renderModal();
    }
    const worldChanged = simulateWorldJobs();
    settleWorldTugs();
    maybeSpawnInvasion();
    settleInvasion();
    updateInvasionUi();
    if (ui.modal?.type === 'world') {
      if (worldChanged) renderModal();
      else updateWorldTimers();
    }
    if (!document.hidden && (messages.length || dayChanged || fieldChanged)) render();
  }, 1000);

  window.__primitiveDebug = {
    getState: () => JSON.parse(JSON.stringify({spots:state.spots, jobs:state.jobs, view:ui.view, vp:ui.vp, resourceGathers:state.resourceGathers,
      resources:state.resources, population:state.population, house:state.house, warehouse:state.warehouse, love:state.love, dragon:state.dragon})),
    getNodeRects: () => Object.fromEntries(Object.entries(ui.nodePositions).map(([key, r]) => [key, {left:r.left, top:r.top, right:r.right, bottom:r.bottom}])),
    setNodeTop: (ref, top) => {
      const id = state.spots[ref] ? ref : FIELD_SLOT_IDS.find(x => state.spots[x]?.key === ref);
      const pos = ui.nodePositions[id];
      if (!pos) return null;
      pos.top = Number(top) || 0;
      pos.bottom = pos.top + Number(pos.height || 0);
      const dist = distanceInfo(id);
      return {top:pos.top, distanceFactor:dist.factor, distancePct:dist.pct};
    },
    getLevels: () => Object.fromEntries(RESOURCES.map(r => [r.key, resourceLevel(r.key)])),
    getResources: () => JSON.parse(JSON.stringify(state.resources)),
    setResources: values => {
      if (!isPlainObject(values)) return false;
      RESOURCES.forEach(r => { if (Number.isFinite(values[r.key])) state.resources[r.key] = Math.max(0, Math.floor(values[r.key])); });
      save(); render(); return JSON.parse(JSON.stringify(state.resources));
    },
    finishDragon: () => {
      if (!state.dragon) return [];
      state.dragon.end = Date.now() - 1;
      const messages = settle();
      render(); return messages;
    },
    getGatherPlan: (ref, workers) => {
      const id = state.spots[ref] ? ref : (FIELD_SLOT_IDS.find(x => state.spots[x]?.key === ref) || 's0');
      const slot = state.spots[id], key = slot ? slot.key : ref;
      const dist = distanceInfo(id), leader = bestLeader(key);
      return {slot:id, key, level:resourceLevel(key), required:requiredCrew(resourceLevel(key)),
        seconds:gatherSeconds(key, workers, dist.factor, leader), reward:batchReward(key, resourceLevel(key)),
        distanceFactor:dist.factor, distancePct:dist.pct, distanceBand:dist.band,
        leader:leader ? {name:leader.name, trait:leader.trait} : null,
        speedFactor:speedFactorFor(key, leader)};
    },
    getWorlds: () => JSON.parse(JSON.stringify(state.worlds)),
    getWorldDetail: id => JSON.parse(JSON.stringify(worldById(id) || null)),
    worldPlan: (id, key, workers) => {
      const w = worldById(id);
      if (!w) return null;
      const plan = worldTugPlan(w, key, Math.max(1, Number(workers) || 1));
      return {duration:plan.duration, enemyWorkers:plan.enemy, net:plan.net, startP:plan.startP,
        targetP:plan.targetP, win:plan.win, stalemate:plan.stalemate, hasActiveJob:!!plan.active};
    },
    startWorldJob: id => {
      const w = worldById(id);
      return w ? startWorldJob(w, Date.now(), 'wood') : false;
    },
    resolveWorldTug: id => {
      const w = worldById(id);
      const result = w && w.tug ? resolveWorldTug(w, false) : null;
      render();
      return result ? {win:result.win, amount:result.amount} : null;
    },
    getCollectibles: () => JSON.parse(JSON.stringify(state.collectibles)),
    getProgression: () => JSON.parse(JSON.stringify({house:state.house, houseMax:HOUSE_MAX, warehouse:state.warehouse, warehouseMax:WAREHOUSE_MAX,
      warehouseCap:cap(), popCap:popCap(), population:state.population,
      elites:state.elites, eliteUnlocked:state.eliteUnlocked, totalLabor:totalLabor(), idle:idle(), chiefName:state.chiefName,
      chiefAvatar:state.chiefAvatar, incoming:state.incoming, nextInvasionAt:state.nextInvasionAt})),
    getFunState: () => JSON.parse(JSON.stringify({people:state.people, totem:state.totem, skills:state.skills,
      hunter:state.hunter, cave:state.cave, mural:state.mural, idle:idle()})),
    openFun: type => { open(type); return ui.modal?.type || ''; },
    buyTotem: kind => { buyTotem(kind); return JSON.parse(JSON.stringify(state.totem)); },
    startHunt: () => { startHunt(); return JSON.parse(JSON.stringify(state.hunter)); },
    huntStep: index => { huntStep(Number(index) || 0); return JSON.parse(JSON.stringify(state.hunter)); },
    startCave: () => { startCave(); return JSON.parse(JSON.stringify(state.cave)); },
    caveStep: index => { caveStep(Number(index) || 0); return JSON.parse(JSON.stringify(state.cave)); },
    chiefSkill: kind => { chiefSkill(kind); return JSON.parse(JSON.stringify({skills:state.skills, incoming:state.incoming})); },
    startDefend: n => { startInvasionFight(Number(n) || 0); return JSON.parse(JSON.stringify(state.incoming)); },
    startDragon: multi => { explore(Number(multi) || 1); return JSON.parse(JSON.stringify(state.dragon)); },
    grantMural: () => { const text = grantMuralFragment(); save(); render(); return {text, pieces:state.mural.pieces}; },
    unlockCave: () => { state.cave.dragonTrips = 3; state.cave.unlocked = true; save(); render(); return JSON.parse(JSON.stringify(state.cave)); },
    setCaveToday: used => { state.cave.lastDay = used ? dayKey() : ''; save(); render(); return state.cave.lastDay; },
    setWarehouse: level => {
      state.warehouse = clamp(1, Number(level) || 1, WAREHOUSE_MAX);
      save(); render(); return cap();
    },
    setHouse: level => {
      state.house = clamp(1, Number(level) || 1, HOUSE_MAX);
      if (state.house >= HOUSE_MAX && state.population >= 1000) state.eliteUnlocked = true;
      save(); render(); return popCap();
    },
    setPopulation: n => {
      state.population = Math.max(0, Math.floor(Number(n) || 0));
      if (state.population >= 1000) state.eliteUnlocked = true;
      save(); render(); return state.population;
    },
    setElites: n => { state.elites = Math.max(0, Math.floor(Number(n) || 0)); if (state.elites) state.eliteUnlocked = true; save(); render(); return state.elites; },
    grantMaterials: mats => {
      if (!isPlainObject(mats)) return false;
      Object.entries(mats).forEach(([id, n]) => { if (collectibleById(id)) state.collectibles[id] = (state.collectibles[id] || 0) + Math.max(0, Math.floor(Number(n) || 0)); });
      save(); render(); return JSON.parse(JSON.stringify(state.collectibles));
    },
    spawnInvasion: () => {
      state.tutorialDone = true;
      state.nextInvasionAt = Date.now() - 1;
      const ok = maybeSpawnInvasion();
      return {ok, incoming:JSON.parse(JSON.stringify(state.incoming)), tutorialDone:state.tutorialDone, population:state.population,
        resources:JSON.parse(JSON.stringify(state.resources))};
    },
    getInvasion: () => JSON.parse(JSON.stringify(state.incoming)),
    expireInvasion: () => {
      if (!state.incoming) return null;
      state.incoming.deadline = Date.now() - 1;
      const result = settleInvasion(Date.now(), true);
      render();
      return JSON.parse(JSON.stringify(result));
    },
    resolveInvasion: defenders => JSON.parse(JSON.stringify(resolveInvasion(Number(defenders) || 0, false, true))),
    setChief: (name, avatar) => {
      state.chiefName = String(name || '酋长').trim().slice(0, 12) || '酋长';
      if (avatar) state.chiefAvatar = String(avatar);
      save(); render(); return {name:state.chiefName, avatar:state.chiefAvatar};
    },
    grantCollectible: id => {
      const c = COLLECTIBLES.find(x => x.id === id);
      if (!c) return false;
      state.collectibles[id] = (state.collectibles[id] || 0) + 1;
      save(); render();
      return state.collectibles[id];
    },
    openRaid: () => { if (refreshWorlds()) save(); simulateWorldJobs(); open('raid'); return true; },
    openWorld: id => { const w = worldById(id) || state.worlds[0]; simulateWorldJobs(); ensureWorldLive(w); ui.raidWorldId = w.id; open('world'); return w.id; },
    openFriends: () => { open('friends'); return true; },
    getOnline: () => ({ready:onlineState.ready, profileReady:onlineState.profileReady, loading:onlineState.loading, uid:onlineState.uid,
      code:state.friendCode, friends:state.friends.slice(), error:onlineState.lastError, lastSync:onlineState.lastSync,
      friendProfiles:Object.keys(onlineState.friendProfiles), worlds:state.worlds.filter(w => w.isFriend).map(w => ({id:w.id, code:w.friendCode, name:w.name, resources:w.resources, defense:w.defense}))}),
    mockOnline: (my = {}, profiles = {}) => {
      const code = String(my.code || 'ME1234').toUpperCase().slice(0, 8);
      onlineState.ready = true;
      onlineState.profileReady = true;
      onlineState.db = null;
      onlineState.uid = 'mock-uid';
      onlineState.lastError = '';
      state.friendCode = code;
      if (my.name) state.chiefName = String(my.name).slice(0, 12);
      if (my.avatar) state.chiefAvatar = String(my.avatar);
      if (my.resources) RESOURCES.forEach(r => { if (Number.isFinite(Number(my.resources[r.key]))) state.resources[r.key] = Number(my.resources[r.key]); });
      state.friends = Object.keys(profiles).map(k => String(k).toUpperCase());
      onlineState.friendProfiles = profiles;
      onlineState.profile = {code, name:state.chiefName, friends:state.friends.slice()};
      applyFriendWorlds();
      save(); render();
      return JSON.parse(JSON.stringify({code, friends:state.friends, worlds:state.worlds.filter(w => w.isFriend).map(w => w.id)}));
    },
    mockFriendRaidResult: (code, key, win, loot, remaining) => {
      const w = state.worlds.find(x => x.isFriend && x.friendCode === code);
      if (!w) return null;
      w.tug = {key, workers:3, enemyWorkers:w.defense, startP:.5, targetP:win ? 0 : 1, start:Date.now() - 100, end:Date.now() + 1, duration:100, win:!!win, stalemate:false,
        friendResult:{win:!!win, loot:Number(loot) || 0, defender_remaining:Number(remaining) || 0, enemyWorkers:w.defense}};
      const result = resolveWorldTug(w, true);
      render();
      return JSON.parse(JSON.stringify(result));
    },
    raidWorld: (worldId, key, workers, forcedWin) => {
      const result = doWorldRaid(worldId, key, Math.max(1, Number(workers) || 1), forcedWin);
      render();
      return JSON.parse(JSON.stringify(result));
    },
    setWorldStock: (worldId, key, value) => {
      const w = worldById(worldId);
      if (!w || !RESOURCES.some(r => r.key === key)) return false;
      w.resources[key] = Math.max(0, Math.floor(Number(value) || 0));
      save(); return true;
    },
    startGather: (ref, workers) => {
      const id = state.spots[ref] ? ref : (FIELD_SLOT_IDS.find(x => state.spots[x]?.key === ref) || 's0');
      ui.workers = Math.max(1, Number(workers) || 1);
      startGather(id);
      return JSON.parse(JSON.stringify(state.jobs[id] || null));
    },
    setLevel: (key, level) => {
      level = Math.min(20, Math.max(1, Math.floor(Number(level) || 1)));
      state.resourceGathers[key] = (level - 1) * 3;
      save(); render();
      return resourceLevel(key);
    },
    forceSettle: () => { const messages = settle(); render(); return messages; },
    refreshSlotNow: ref => {
      const id = state.spots[ref] ? ref : FIELD_SLOT_IDS.find(x => state.spots[x]?.key === ref);
      const slot = id ? state.spots[id] : null;
      if (!slot) return null;
      slot.empty = false;
      slot.respawnAt = 0;
      slot.v = .12 + Math.random() * .72;
      slot.seed = Math.floor(Math.random() * 2147483647);
      ensureSpots(); save(); render();
      return JSON.parse(JSON.stringify(slot));
    },
    finishJobs: () => {
      Object.values(state.jobs).forEach(job => { job.end = Date.now() - 1; });
      const messages = settle();
      render();
      return messages;
    },
    setView: view => { ui.view = view; render(); return ui.view; },
    reseedAll: () => {
      state.spots = makeFieldSlots();
      save(); render();
      return JSON.parse(JSON.stringify(state.spots));
    }
  };
})();
