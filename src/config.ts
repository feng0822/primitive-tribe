// config.ts — auto-split from monolithic index.html (behavior preserved)

'use strict';

export const SAVE_KEY = 'primitiveTribeReboot_v1';
export const CLOUD_ENV = 'cultural-sparrow-d5ey9ed15916270';
export const CLOUD_REGION = 'ap-shanghai';
export const CLOUD_SDK_URL = 'https://static.cloudbase.net/cloudbase-js-sdk/3.11.2/cloudbase.full.js';
export const FRIEND_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const FRIEND_DEFAULT_AVATAR = 'https://aka.doubaocdn.com/s/4UxcgLrjEj';
export let onlineState = {
  ready:false, loading:false, profileReady:false, app:null, auth:null, db:null,
  uid:'', profile:null, friendProfiles:{}, pendingIn:[], pendingOut:{}, activeRaids:[],
  lastError:'', lastSync:0, syncTimer:0, pollTimer:0, activePollTimer:0,
  friendNotify:false, newRaids:0
};
export const FOOD_PER_PERSON = 15;
export const ASSETS = {
  main: {url:'https://aka.doubaocdn.com/s/Tm15VtHTUo', w:640, h:1138},
  field: {url:'https://aka.doubaocdn.com/s/XUgl2rIIuf', w:900, h:1400},
  worker: {url:'https://aka.doubaocdn.com/s/I6LHoXaVsV', w:640, h:1138},
  workerCutout: {url:'https://aka.doubaocdn.com/s/1pVhRiKN2e', w:192, h:420},
  guide: {url:'https://aka.doubaocdn.com/s/YCm2lzNBlP', w:1536, h:1536},
  gather: {url:'https://aka.doubaocdn.com/s/II0PG8VmpB', w:504, h:896},
  tasks: {url:'https://aka.doubaocdn.com/s/0XHYW7wgsY', w:504, h:896},
  love: {url:'https://aka.doubaocdn.com/s/cnAu2tP82k', w:400, h:711},
  dragon: {url:'https://aka.doubaocdn.com/s/khwhMGlVVo', w:400, h:711},
  warehouse: {url:'https://aka.doubaocdn.com/s/3ev8fFVqtV', w:640, h:1138}
};
export const RESOURCE_SPRITES = {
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
export const RESOURCES = [
  {key:'wood', name:'木材', seconds:12, unit:10},
  {key:'stone', name:'石头', seconds:15, unit:10},
  {key:'meat', name:'肉', seconds:18, unit:10},
  {key:'egg', name:'鸟蛋', seconds:21, unit:10}
];
export const FIELD_SLOT_TYPES = ['wood','egg','meat','stone','egg','wood','stone','meat'];
export const FIELD_SLOT_IDS = FIELD_SLOT_TYPES.map((_, i) => 's' + i);
export const FIELD_REFRESH_MS = 30000;
export const WORLD_LANES = {wood:5, stone:3, meat:2, egg:1};
export const LOVE_MAX = 5;
export const HOUSE_MAX = 10;
export const WAREHOUSE_MAX = 50;
export const WAREHOUSE_CAP_STEP = 500;
export const HOUSE_CAPS = [10,20,30,40,50,100,200,400,700,1000];
export const HOUSE_MATERIALS = {
  7: {'feather-pretty':2, 'tusk-common':2},
  8: {'feather-bright':1, 'tusk-huge':1, 'amber-small':1},
  9: {'feather-bright':2, 'amber-small':2, 'tusk-huge':1},
  10:{'amber-whole':1, 'feather-bright':2, 'tusk-huge':2}
};
export const INVASION_MIN_MS = 600000;
export const INVASION_MAX_MS = 960000;
export const INVASION_WINDOW_MS = 150000;
export const INVASION_RETURN_GRACE_MS = 180000;
export const TOTEM_MS = 600000;
export const TOTEM_CD_MS = 600000;
export const TOTEM_BLESSINGS = [
  {kind:'harvest', name:'丰收', mark:'丰', cost:{wood:60, stone:40}, desc:'10 分钟内，四种采集速度 +20%'},
  {kind:'guard', name:'守夜', mark:'守', cost:{meat:50, egg:30}, desc:'下一次被抢时，临时多 2 个防守族人'},
  {kind:'seek', name:'寻宝', mark:'寻', cost:{wood:40, stone:30}, desc:'接下来 3 次采集，稀有掉落提升 1 档'},
  {kind:'war', name:'战意', mark:'战', cost:{meat:40, egg:40}, desc:'10 分钟内，抢夺邻居的战力 +2'}
];
export const CHECKIN_REWARDS = [
  {label:'木石各60', res:{wood:60, stone:60}},
  {label:'肉蛋各80', res:{meat:80, egg:80}},
  {label:'木120石100', res:{wood:120, stone:100}},
  {label:'肉蛋各150', res:{meat:150, egg:150}},
  {label:'木100+漂亮羽毛', res:{wood:100}, item:'feather-pretty'},
  {label:'木石各200', res:{wood:200, stone:200}},
  {label:'四资源各200+巨大獠牙', res:{wood:200, stone:200, meat:200, egg:200}, item:'tusk-huge'}
];
export const WORLD_GROW_MS = 45 * 60000;
export const PEOPLE_TRAITS = {
  wood:{name:'伐木', mark:'木', desc:'在木材点带队，采集速度 +15%'},
  stone:{name:'采石', mark:'石', desc:'在石头点带队，采集速度 +15%'},
  meat:{name:'狩猎', mark:'猎', desc:'在肉点带队，采集速度 +15%'},
  egg:{name:'拾蛋', mark:'蛋', desc:'在鸟蛋点带队，采集速度 +15%'},
  guard:{name:'守夜', mark:'守', desc:'被抢时，额外提供 1 个临时防守位'}
};
export const PEOPLE_NAMES = ['阿木','阿石','阿猎','阿蛋','阿守','小禾','石头','木芽','鹿角','灰尾','火苗','果果','岩岩','羽羽','阿川','阿岩','阿果','阿叶','阿星','阿土'];
export const MURAL_TOTAL = 12;
export const MURALS = [
  {name:'狩猎图', key:'meat', story:'猎人围住野猪，部落第一次吃饱。'},
  {name:'火种图', key:'wood', story:'雷火落下，族人学会把火带回山洞。'},
  {name:'洪水图', key:'stone', story:'洪水退去，石滩留给部落新的石料。'},
  {name:'群星图', key:'egg', story:'夜空下的鸟蛋，被画成一圈星。'},
  {name:'图腾图', key:'wood', story:'第一根图腾立起，部落有了共同的名字。'},
  {name:'丰收图', key:'meat', story:'篝火旁堆满食物，族人围着火跳舞。'}
];
export const HUNT_STEPS = [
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
export const CAVE_ROOMS = [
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
export const EXPLORE_BASE = {wood:60, stone:45, meat:70, egg:70};
export const EXPLORES = [
  {seconds:120, name:'2分钟', reward:1, cost:1},
  {seconds:600, name:'10分钟', reward:2.2, cost:2},
  {seconds:3600, name:'1小时', reward:4.5, cost:3},
  {seconds:14400, name:'4小时', reward:9, cost:4},
  {seconds:28800, name:'8小时', reward:18, cost:5}
];
export const COLLECTIBLES = [
  {id:'feather-plain', name:'平凡的羽毛', row:0, col:0, min:1, weight:30, rarity:'普通'},
  {id:'feather-pretty', name:'漂亮的羽毛', row:0, col:1, min:4, weight:16, rarity:'少见'},
  {id:'feather-bright', name:'艳丽的羽毛', row:1, col:0, min:8, weight:8, rarity:'稀有'},
  {id:'tusk-small', name:'短小的獠牙', row:1, col:1, min:1, weight:26, rarity:'普通'},
  {id:'tusk-common', name:'普通的獠牙', row:2, col:0, min:5, weight:14, rarity:'少见'},
  {id:'tusk-huge', name:'巨大的獠牙', row:2, col:1, min:10, weight:7, rarity:'稀有'},
  {id:'amber-small', name:'小粒琥珀', row:3, col:0, min:8, weight:8, rarity:'稀有'},
  {id:'amber-whole', name:'整颗琥珀', row:3, col:1, min:14, weight:3, rarity:'传说'}
];
export const TASKS = [
  {id:'gather5', type:'daily', name:'众人拾柴 I', desc:'累计采集 5 次', target:5, value:s=>s.stats.gathers, reward:{wood:60, stone:60}},
  {id:'grow3', type:'daily', name:'高朋满座 I', desc:'累计新增 3 位族人', target:3, value:s=>s.stats.births, reward:{meat:60, egg:60}},
  {id:'explore1', type:'daily', name:'探索之路 I', desc:'完成 1 次探索', target:1, value:s=>s.stats.explores, reward:{meat:100, egg:100}},
  {id:'win1', type:'all', name:'初战告捷 I', desc:'赢得 1 次部落抢夺', target:1, value:s=>s.stats.wins, reward:{wood:120, stone:120}},
  {id:'win3', type:'all', name:'部落卫士 II', desc:'赢得 3 次部落抢夺', target:3, value:s=>s.stats.wins, reward:{meat:150, egg:150}},
  {id:'defend3', type:'all', name:'守家小能手', desc:'累计守住 3 次被抢（防守成功有奖励）', target:3, value:s=>s.stats.defended, reward:{wood:150, stone:150}},
  {id:'streak3', type:'all', name:'守家勇士', desc:'连续防住 3 次被抢，获得称号', target:3, value:s=>s.stats.bestStreak, reward:{meat:200, egg:200}}
];
export const WORLD_BLUEPRINTS = [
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
