// people.ts — auto-split from monolithic index.html (behavior preserved)
import { MURALS, MURAL_TOTAL, PEOPLE_NAMES, PEOPLE_TRAITS } from './config.ts';
import { state } from './state.ts';
import { resourceByKey } from './core.ts';

export function randomTrait() {
  const keys = Object.keys(PEOPLE_TRAITS);
  return keys[Math.floor(Math.random() * keys.length)];
}
export function addPerson(trait) {
  const key = PEOPLE_TRAITS[trait] ? trait : randomTrait();
  const person = {
    id:'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name:PEOPLE_NAMES[Math.floor(Math.random() * PEOPLE_NAMES.length)],
    trait:key
  };
  state.people.push(person);
  return person;
}
export function ensurePeople() {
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
export function bestLeader(key) {
  return state.people.find(p => p.trait === key) || state.people[0] || null;
}
export function guardTraitBonus() {
  return state.people.some(p => p.trait === 'guard') ? 1 : 0;
}
export function raidPowerBonus(key) {
  const now = Date.now();
  const match = state.people.filter(p => p.trait === key).length;
  const trait = Math.min(2, Math.floor(match / 2));
  const totem = state.totem.active === 'war' && Number(state.totem.until) > now ? 2 : 0;
  const horn = Number(state.skills.hornUntil) > now ? 2 : 0;
  return {trait, totem, horn, total:trait + totem + horn};
}
export function raidPowerText(b) {
  const parts = [];
  if (b.trait) parts.push('特长+' + b.trait);
  if (b.totem) parts.push('战意图腾+' + b.totem);
  if (b.horn) parts.push('号角+' + b.horn);
  return parts.join(' ');
}
export function totemHarvestActive() {
  return state.totem.active === 'harvest' && Number(state.totem.until) > Date.now();
}
export function muralCompleted() {
  return Math.floor((Number(state.mural?.pieces) || 0) / 2);
}
export function muralSpeedBonus(key) {
  return MURALS.slice(0, muralCompleted()).filter(m => m.key === key).length * .02;
}
export function speedFactorFor(key, leader, own = true) {
  if (!own) return 1;
  let speed = 1;
  if (leader && leader.trait === key) speed += .15;
  if (totemHarvestActive()) speed += .20;
  speed += muralSpeedBonus(key);
  return speed;
}
export function grantMuralFragment() {
  if (!state.mural || state.mural.pieces >= MURAL_TOTAL) return '';
  state.mural.pieces++;
  const n = state.mural.pieces;
  if (n % 2 === 0) {
    const m = MURALS[n / 2 - 1];
    return '壁画拼成「' + m.name + '」：' + resourceByKey(m.key).name + '采集永久 +2%';
  }
  return '获得壁画碎片 ' + n + '/' + MURAL_TOTAL;
}
export function ensureHunter(now = Date.now()) {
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
    h.nextAt = state.dragon && now < state.dragon.end
      ? now + 600000 + Math.random() * 300000
      : now + 1200000 + Math.random() * 600000;
    return true;
  }
  return false;
}
export function ensureCaveUnlocked() {
  if (state.cave.dragonTrips >= 3 && !state.cave.unlocked) {
    state.cave.unlocked = true;
    return true;
  }
  return false;
}
