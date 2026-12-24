/* Tower of Adventures: strength estimate, team scoring and the best-team search.
   Team score (0-100) = roles covered (40) + element match (35) + Cookie strength (25). */
(function () {
  const D = window.BB_DATA.toa, M = BB.toaMeta;
  const byId = Object.fromEntries(D.cookies.map(c => [c.id, c]));
  const RW = { legendary: 4, epic: 3, rare: 2, common: 1 };

  /* Rough strength: rarity first, then how recent the Cookie is (newer kits tend to hit harder),
     plus a little for having a signature artifact. No published tier list is used. */
  const order = [...D.cookies].sort((a, b) => (a.released || '').localeCompare(b.released || ''));
  const recency = Object.fromEntries(order.map((c, i) => [c.id, i / Math.max(1, order.length - 1)]));
  const strength = c => Math.round(Math.min(100, (RW[c.rarity] || 1) * 20 + recency[c.id] * 16 + (c.artifact ? 4 : 0)));

  const matches = (c, els) => !els?.length || els.includes('all') || els.includes(c.element);

  function teamScore(ids, size, els = []) {
    const list = ids.map(id => byId[id]).filter(Boolean);
    const notes = [];
    if (!list.length) return { total: 0, parts: { roles: 0, element: 0, strength: 0 }, notes };
    const has = r => list.some(c => c.role === r);
    // roles
    let roles;
    if (size >= 3) roles = (has('fighter') ? 16 : 0) + (has('tagger') ? 12 : 0) + (has('support') ? 12 : 0);
    else if (size === 2) roles = (has('fighter') ? 20 : 0) + (has('tagger') || has('support') ? 20 : 0);
    else roles = { fighter: 40, tagger: 34, support: 26 }[list[0].role] || 20;
    if (size >= 2 && !has('fighter')) notes.push(['warn', 'No Fighter: nobody fills the Elemental Burst gauge quickly.']);
    if (size >= 3 && !has('tagger')) notes.push(['warn', 'No Tagger: enemies won\'t be tagged, so you lose the extra STRIKE damage.']);
    if (size >= 3 && !has('support')) notes.push(['tip', 'No Support: a healer or buffer makes long fights much safer.']);
    // element
    let element;
    if (els.length) {
      const n = list.filter(c => matches(c, els)).length;
      element = 35 * n / size;
      if (n < list.length) notes.push(['tip', `${list.length - n} of your Cookies don't match the recommended element, so they miss its damage bonus.`]);
    } else {
      const counts = {}; list.forEach(c => counts[c.element] = (counts[c.element] || 0) + 1);
      const best = Math.max(...Object.values(counts));
      element = 35 * best / size;
      if (best < list.length && size > 1) notes.push(['tip', 'Mixed elements: the Tagger\'s STRIKE meter fills fastest when everyone shares its element.']);
    }
    const str = 25 * list.reduce((a, c) => a + strength(c), 0) / list.length / 100 * Math.min(1, list.length / size);
    const total = Math.round(Math.min(100, roles + element + str));
    if (list.length < size) notes.unshift(['tip', `${size - list.length} slot${size - list.length > 1 ? 's' : ''} still empty.`]);
    if (total >= 85 && list.length === size) notes.unshift(['good', 'Well balanced: every job is covered.']);
    return { total, parts: { roles: Math.round(roles), element: Math.round(element), strength: Math.round(str) }, notes };
  }

  /* Exhaustive search (the roster is small): the best team of `size` from `pool`, keeping `fixed`. */
  function bestTeam(pool, size, els = [], fixed = []) {
    const ids = pool.filter(id => !fixed.includes(id));
    const need = size - fixed.length;
    if (need <= 0) return fixed.slice(0, size);
    // trim the pool: per role, the strongest matching Cookies are enough
    const ranked = ids.map(id => byId[id]).sort((a, b) => (matches(b, els) - matches(a, els)) || strength(b) - strength(a));
    const cand = [];
    for (const r of ['fighter', 'tagger', 'support']) cand.push(...ranked.filter(c => c.role === r).slice(0, 8).map(c => c.id));
    let best = null, bestS = -1;
    const pick = (start, cur) => {
      if (cur.length === need) { const s = teamScore([...fixed, ...cur], size, els).total + cur.reduce((a, id) => a + strength(byId[id]) / 1000, 0); if (s > bestS) { bestS = s; best = [...fixed, ...cur]; } return; }
      for (let i = start; i < cand.length; i++) pick(i + 1, [...cur, cand[i]]);
    };
    pick(0, []);
    return best || fixed;
  }

  /* Best partners for one Cookie: same element, covering the roles it lacks. */
  function partners(c, n = 3) {
    const others = D.cookies.filter(x => x.id !== c.id);
    const team = bestTeam(others.map(x => x.id), 3, [c.element], [c.id]);
    const rest = others.filter(x => x.element === c.element && !team.includes(x.id)).sort((a, b) => strength(b) - strength(a));
    return [...team.filter(id => id !== c.id), ...rest.map(x => x.id)].slice(0, n).map(id => byId[id]);
  }

  BB.toa = { D, M, byId, strength, teamScore, bestTeam, partners, matches };
})();
