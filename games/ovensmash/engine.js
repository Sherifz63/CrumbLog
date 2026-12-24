/* OvenSmash analysis engine: pure functions over BB_DATA, no DOM.
 * Kit traits are read straight from the wiki skill text with keyword rules, so
 * they update by themselves whenever data.js is rebuilt after a patch. */
(function () {
  const D = window.BB_DATA.ovensmash, M = window.BB_DATA.ovensmashMeta;
  const byId = Object.fromEntries(D.cookies.map(c => [c.id, c]));
  const TRAITS = ['damage', 'burst', 'aoe', 'cc', 'sustain', 'support', 'tank', 'mobility', 'range', 'demolition'];
  const TRAIT_LABEL = { damage: 'Damage', burst: 'Burst', aoe: 'Area', cc: 'Control', sustain: 'Self-sustain', support: 'Team support', tank: 'Durability', mobility: 'Mobility', range: 'Range', demolition: 'Demolition' };
  const RANGE = { melee: 1, mid: 2, 'semi-long': 3, long: 4, extreme: 5 };
  const ROLE_DMG = { assassin: 4, marksman: 4, mage: 4, bomber: 4, bruiser: 3, controller: 2, tank: 1, support: 1 };
  const RULES = {
    cc: /\b(stun|freez|frozen|airborne|launch|knock|pull|charm|bind|root|slow|sleep|silence|taunt)|reduc\w* (?:enemies'? )?mov spd|-mov spd/gi,
    sustain: /\b(restor\w* (?:own )?hp|heal|hp steal|lifesteal|shield|hp\/sec|regenerat|recover)/gi,
    support: /\b(all(?:y|ies)|teammate)/gi,
    mobility: /\b(dash|leap|jump|teleport|stealth|retreat|pounce|charges? forward)|\+mov spd|increas\w* (?:own )?mov spd/gi,
    aoe: /\b(area|cone|circular|nearby enemies|cross pattern|spin|wave|explo|splits|enemies within|enemies in range|continuous)/gi,
    tank: /\b(damage taken|dmg taken|unstoppable|cc immun|immunity|barrier|invulnerab|block)/gi,
    burst: /\b(increased damage|at or below|charge-up|charged|\+atk|mark explosion|execute|ultimate dmg)/gi,
  };
  const count = (re, s) => (s.match(re) || []).length;
  const strip = s => (s || '').replace(/<[^>]+>/g, '');

  function kitText(c) {
    const out = [];
    for (const [k, s] of Object.entries(c.skills)) for (const v of s.variants) {
      out.push(strip(v.desc) + ' ' + v.effects.map(e => e.join(' ')).join(' ') + ' ' + v.name);
    }
    return out.join(' \n ');
  }

  // Raw trait values, then scaled 0-5 against the roster maximum.
  const raw = {};
  for (const c of D.cookies) {
    const t = kitText(c), r = {};
    for (const k in RULES) r[k] = count(RULES[k], t);
    const basicRange = RANGE[c.skills.basic?.variants[0]?.range] || 2;
    r.range = basicRange + 0.3 * Math.max(0, ...['special', 'ultimate'].flatMap(k => (c.skills[k]?.variants || []).map(v => RANGE[v.range] || 0)));
    r.tank += c.base.hp / 900;
    r.damage = ROLE_DMG[c.role] || 2;
    r.burst += c.role === 'assassin' ? 3 : 0;
    r.support += r.sustain && /all(y|ies)/i.test(t) ? 2 : 0;
    r.demolition = Object.values(c.skills).some(s => s.demolition) || /demolition|turret|non-cookie/i.test(t) ? 4 : 0;
    raw[c.id] = r;
  }
  const max = {};
  for (const k of TRAITS) max[k] = Math.max(...Object.values(raw).map(r => r[k] || 0)) || 1;
  const traits = {};
  for (const id in raw) {
    traits[id] = {};
    for (const k of TRAITS) traits[id][k] = Math.round(Math.min(5, 5 * Math.sqrt((raw[id][k] || 0) / max[k])) * 10) / 10;
  }

  const TIER_BONUS = { S: 12, A: 6, B: 0, C: -4 };
  function modeFit(id, modeId) {
    const m = M.modes.find(x => x.id === modeId), t = traits[id];
    let s = 0, w = 0;
    for (const k of TRAITS) { s += (m.w[k] || 0) * t[k]; w += (m.w[k] || 0) * 5; }
    return Math.round((s / w) * 88 + (TIER_BONUS[M.tiers[id]?.t] || 0));
  }
  function bestModes(id, n = 3) {
    return M.modes.map(m => ({ m, s: modeFit(id, m.id) })).sort((a, b) => b.s - a.s).slice(0, n);
  }

  function statAt(base, lv) { return Math.floor(base * (1 + (lv - 1) / 28)); }
  function statsAt(c, lv, passives = []) {
    let hp = statAt(c.base.hp, lv);
    if (passives.includes('hp-boost') && lv >= 8) hp = Math.floor(hp * 1.1);
    return { hp, atk: statAt(c.base.atk, lv) };
  }
  function chipsTo(rarity, from, to) {
    const t = M.soulchips[rarity] || []; let n = 0;
    for (let l = from + 1; l <= to; l++) { if (t[l] == null) return null; n += t[l]; }
    return n;
  }

  function norm(s) { return (s || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
  function findVariant(c, kind, name) {
    if (!name) return -1;
    const vs = c.skills[kind]?.variants || [];
    return vs.findIndex(v => norm(v.name) === norm(name));
  }
  function build(id) {
    const b = M.builds[id], c = byId[id];
    if (!b) return null;
    return Object.assign({}, b, { spIdx: findVariant(c, 'special', b.sp), ulIdx: findVariant(c, 'ultimate', b.ul) });
  }
  const passive = id => M.passives.find(p => p.id === id);

  /* ---------- teams ---------- */
  function teamTraits(ids) {
    const out = {};
    for (const k of TRAITS) {
      const v = ids.map(i => traits[i][k]).sort((a, b) => b - a);
      out[k] = Math.min(5, (v[0] || 0) + 0.45 * (v[1] || 0) + 0.2 * (v[2] || 0) + 0.1 * (v[3] || 0));
    }
    return out;
  }
  function teamScore(ids, modeId) {
    const m = M.modes.find(x => x.id === modeId), t = teamTraits(ids);
    let s = 0, w = 0;
    for (const k of TRAITS) { s += (m.w[k] || 0) * t[k]; w += (m.w[k] || 0) * 5; }
    const tierAvg = ids.reduce((a, i) => a + (TIER_BONUS[M.tiers[i]?.t] || 0), 0) / Math.max(1, ids.length);
    let score = (s / w) * 85 + tierAvg;
    const roles = ids.map(i => byId[i].role);
    const front = roles.filter(r => r === 'tank' || r === 'bruiser').length;
    if (ids.length >= 3 && !front && (m.w.tank || 0) >= 2) score -= 8;
    const dup = Math.max(...Object.values(roles.reduce((a, r) => (a[r] = (a[r] || 0) + 1, a), {})));
    if (dup >= 3) score -= 6;
    return Math.max(0, Math.min(100, Math.round(score)));
  }
  function teamNotes(ids, modeId) {
    const notes = [], good = [];
    if (!ids.length) return { notes, good };
    const cs = ids.map(i => byId[i]), roles = cs.map(c => c.role), t = teamTraits(ids);
    const front = roles.filter(r => r === 'tank' || r === 'bruiser').length;
    const ranges = cs.map(c => RANGE[c.skills.basic?.variants[0]?.range] || 2);
    if (ids.length >= 2 && !front) notes.push('No frontline. Nobody can hold an objective or absorb a dive. Add a Tank or Bruiser.');
    if (ids.length >= 2 && t.sustain < 2.5 && !roles.includes('support')) notes.push('Little healing. Long fights will drain you; consider Peppermint, Melon Soda or Cream Ferret.');
    if (ids.length >= 2 && t.cc < 2.5) notes.push('Low crowd control. Divers and carriers will walk through you.');
    if (ids.length >= 3 && ranges.every(r => r <= 1)) notes.push('All melee. Kiting teams and towers will out-trade you.');
    if (ids.length >= 3 && ranges.every(r => r >= 3)) notes.push('All ranged. Divers will reach your backline with nobody to peel.');
    const dup = roles.find((r, i) => roles.indexOf(r) !== i && roles.filter(x => x === r).length >= 3);
    if (dup) notes.push(`Three ${M.roles[dup].label}s. Overlapping roles leave gaps elsewhere.`);
    if (front && (roles.includes('support') || t.sustain >= 3.5)) good.push('Frontline + sustain: the most reliable shape in objective modes.');
    if (t.cc >= 4) good.push('Heavy crowd control: you choose when fights start.');
    if (t.burst >= 4) good.push('High burst: knockouts come fast.');
    if (t.demolition >= 3) good.push('Demolition damage: towers and summons fall quickly.');
    if (t.mobility >= 4) good.push('Very mobile: great for collect modes.');
    return { notes, good };
  }
  function suggest(ids, modeId, pool) {
    const cands = (pool || D.cookies.map(c => c.id)).filter(i => !ids.includes(i));
    return cands.map(i => ({ id: i, s: teamScore(ids.concat(i), modeId) })).sort((a, b) => b.s - a.s);
  }
  function bestTeam(modeId, pool, size = 3) {
    let team = [];
    for (let k = 0; k < size; k++) {
      const s = suggest(team, modeId, pool)[0];
      if (!s) break; team.push(s.id);
    }
    return team;
  }

  /* ---------- account-aware ---------- */
  function personalFit(id, modeId, acct) {
    const a = acct?.[id]; if (!a?.owned) return 0;
    const lv = a.level || 1;
    return Math.round(modeFit(id, modeId) * (0.65 + 0.35 * (lv / M.maxLevel)));
  }

  /* ---------- patch helpers ---------- */
  function lastChange(c) { return c.changelog[0] || null; }
  function changedIn(c, version) { return c.changelog.some(e => e.version === version); }
  function direction(text) {
    const s = strip(text).toLowerCase();
    const m = s.match(/from ([\d,.]+)\s*(?:sec|s|%)?\s*(?:to|→)\s*([\d,.]+)/) || s.match(/([\d,.]+)\s*(?:sec|%)?\s*→\s*([\d,.]+)/);
    if (/increas|buff|improv|now invulnerable|can now/.test(s) && !/cooldown increas|charge time increas/.test(s)) return 'up';
    if (/reduc|decreas|nerf|lower/.test(s) && !/cooldown reduc|charge time reduc|recovery time/.test(s)) return 'down';
    if (m) {
      const a = parseFloat(m[1].replace(/,/g, '')), b = parseFloat(m[2].replace(/,/g, ''));
      const inverse = /cooldown|cd|charge time|recovery|delay/.test(s);
      if (b > a) return inverse ? 'down' : 'up';
      if (b < a) return inverse ? 'up' : 'down';
    }
    return 'mixed';
  }

  window.BB = window.BB || {};
  window.BB.os = { D, M, byId, TRAITS, TRAIT_LABEL, RANGE, traits, modeFit, bestModes, statAt, statsAt, chipsTo, build, passive, findVariant,
    teamTraits, teamScore, teamNotes, suggest, bestTeam, personalFit, lastChange, changedIn, direction };
})();
