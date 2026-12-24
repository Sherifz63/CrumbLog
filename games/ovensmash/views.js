/* OvenSmash pages. Each route returns HTML and may bind events after render.
   Five tabs: Home, Cookies, Outfits, Teams, My Cookies. Builds, Compare, Power Biscuits,
   Game modes and Patch history are reached from links on those pages. */
(function () {
  const { esc, rich, fmt, img, icon, route, store } = BB;
  const E = BB.os, { D, M, byId } = E;
  const ROLE = M.roles, MODES = M.modes;
  const COOKIES = D.cookies;
  const newest = [...COOKIES].sort((a, b) => (b.released || '').localeCompare(a.released || ''));
  const cap = s => (s || '').charAt(0).toUpperCase() + (s || '').slice(1);
  const SRCNAME = Object.assign({ wiki: 'Cookie Run Wiki', models: 'CookieRun Comic Studio', illustrations: 'Devsisters (official OvenSmash fan kit)' }, D.imageSources);
  const madeBy = by => { by = by || {}; const art = SRCNAME[by.art || 'wiki'], model = SRCNAME[by.stand || by.img || 'wiki']; return art === model ? `Images: ${esc(art)}` : `Illustration: ${esc(art)} · 3D model: ${esc(model)}`; };

  /* ---------- account state (BB.store keeps it per CrumbLog account) ---------- */
  const KEY = 'ovensmash:collection';
  const acct = () => store.get(KEY, {});
  const mine = id => acct()[id] || {};
  const setMine = (id, patch) => { const a = acct(); a[id] = Object.assign({ owned: false, level: 1, crowns: 0 }, a[id], patch); store.set(KEY, a); };
  const owned = () => COOKIES.filter(c => acct()[c.id]?.owned);
  const OKEY = 'ovensmash:outfits';
  const outfitsOwned = () => store.get(OKEY, {});
  const toggleOutfit = id => { const o = outfitsOwned(); if (o[id]) delete o[id]; else o[id] = true; store.set(OKEY, o); return !!o[id]; };
  // An "Original" outfit is the Cookie's default look, so its illustration is the Cookie's own.
  COOKIES.forEach(c => c.costumes.forEach(o => { if (o.rarity === 'original' && !o.cut?.art && c.img.cut?.art) { o.cut = { ...o.cut, art: c.img.cut.art }; o.by = { ...o.by, art: c.img.by?.art || 'wiki' }; } }));
  const OUTFITS = COOKIES.flatMap(c => c.costumes.map(o => Object.assign({ cookie: c }, o)));
  const outfitById = Object.fromEntries(OUTFITS.map(o => [o.id, o]));
  const outfitSrc = o => o.cookie.wiki + '/Costumes#' + encodeURIComponent(o.name.replace(/ /g, '_'));
  const ui = (k, d) => store.get('ovensmash:ui:' + k, d);
  const setUi = (k, v) => store.set('ovensmash:ui:' + k, v);
  const TKEY = 'ovensmash:team';

  /* ---------- small renderers ---------- */
  const RAR = ['legendary', 'epic', 'rare', 'common'];          // display order, rarest first
  const RIMG = D.rarityIcons || {};
  const rarityImg = r => RIMG[r] ? `<img class="rimg" src="${esc(RIMG[r])}" alt="${esc(cap(r))}" title="${esc(cap(r))}">` : `<span class="rtext">${esc(cap(r || ''))}</span>`;
  const rarity = r => `<span class="pill rpill">${rarityImg(r)}</span>`;
  const role = r => `<span class="pill" title="${esc(ROLE[r]?.blurb || '')}">${esc(ROLE[r]?.label || cap(r))}</span>`;
  const ck = (c, sub, cls = '') => `<a class="ck ${cls}" href="#os-cookie-${c.id}">${img(c.img.head, c.short)}<div><b>${esc(c.name)}</b>${sub ? `<span>${sub}</span>` : ''}</div></a>`;
  const isNew = c => BB.daysSince(c.released) <= 30;
  const changedLatest = c => E.changedIn(c, M.patch.version);
  const modeName = id => MODES.find(m => m.id === id)?.name || id;
  const bars = (t, keys = E.TRAITS) => `<div class="bars">${keys.map(k => `<div class="bar"><span>${E.TRAIT_LABEL[k]}</span><i><b style="width:${(t[k] / 5) * 100}%"></b></i><span class="num">${t[k].toFixed(1)}</span></div>`).join('')}</div>`;
  const srcTag = s => s === 'bb' ? '<span class="tag" title="No published guide yet: picked by CrumbLog from the skill numbers">CrumbLog pick</span>' : `<a class="tag" href="${esc(M.sources.pgb.url)}" target="_blank" rel="noopener">Pocket Gamer guide</a>`;
  const passiveChip = id => { const p = E.passive(id); return p ? `<span class="pill" title="${esc(p.effect)}">${esc(p.name)}</span>` : ''; };
  const avgFit = id => Math.round(MODES.filter(m => !m.size4).reduce((a, m) => a + E.modeFit(id, m.id), 0) / MODES.filter(m => !m.size4).length);
  const head = (title, sub, crumbs) => BB.masthead(title, sub, { crumbs });
  const crumbs = (...parts) => [`<a href="#os">Home</a>`, ...parts].join('<span>/</span>');
  const links = list => `<p class="links">${list.map(([h, t, attrs = '']) => `<a href="${h}" ${attrs}>${esc(t)} ${icon('arrow')}</a>`).join('')}</p>`;
  function dirTag(text) { const d = E.direction(text); return d === 'up' ? '<span class="tag up" title="Buff">▲</span>' : d === 'down' ? '<span class="tag down" title="Nerf">▼</span>' : '<span class="tag" title="Adjustment">●</span>'; }

  /* ---------- a Cookie on the counter ---------- */
  const artOf = c => c.img.cut?.art || c.img.cut?.stand;
  const bestOf = Object.fromEntries(COOKIES.map(c => [c.id, E.bestModes(c.id, 4)]));
  const seatOf = (c, a = acct(), byRole) => { const m = a[c.id]; return { id: c.id, href: `#os-cookie-${c.id}`, name: c.short, cut: artOf(c),
    sub: `<span>${esc(byRole ? cap(c.rarity) : ROLE[c.role]?.label)}</span>${m?.owned ? ` <span class="lv">Lv ${m.level || 1}</span>` : ''}`,
    hint: `${esc(bestOf[c.id][0].m.name)} ${bestOf[c.id][0].s}`, tag: isNew(c) ? 'New' : '' }; };
  const openCookie = (id, from, ids) => BB.theatre({ ids: ids || newest.map(c => c.id), id, from, view: cookieView, pre: x => byId[x] && artOf(byId[x]), onclose: () => dispatchEvent(new Event('bb:closed')) });
  const crewOf = list => BB.crew(list.map(({ c, sub }) => ({ id: c.id, href: `#os-cookie-${c.id}`, name: c.short, sub, cut: artOf(c) })));

  /* where a Cookie's numbers stand in the roster */
  const rank = (id, f) => COOKIES.filter(c => f(c) > f(byId[id])).length + 1;
  const avgTrait = Object.fromEntries(E.TRAITS.map(k => [k, COOKIES.reduce((s, c) => s + E.traits[c.id][k], 0) / COOKIES.length]));
  const radarOf = id => BB.radar(E.TRAITS.filter(k => k !== 'demolition').map(k => ({ label: E.TRAIT_LABEL[k], v: E.traits[id][k], avg: avgTrait[k] })));
  const maxHp = Math.max(...COOKIES.map(c => c.base.hp));
  const partnersOf = id => COOKIES.filter(x => x.id !== id).map(x => ({ x, s: E.teamScore([id, x.id], bestOf[id][0].m.id) })).sort((p, q) => q.s - p.s).slice(0, 4);
  const cdOf = v => v.cd ? esc(/sec/.test(v.cd) ? v.cd : v.cd + ' sec') : '';
  const effs = v => v.effects.length ? `<div class="eff">${v.effects.map(([k, val]) => `<span>${esc(k)} <b>${esc(val)}</b></span>`).join('')}</div>` : '';

  /* the whole build as rows that open: what it is called, how long it takes, what it does */
  function kitOf(c, group) {
    const b = E.build(c.id), rows = [];
    for (const [k, label] of [['special', 'Special'], ['ultimate', 'Ultimate'], ['basic', 'Basic attack']]) {
      const s = c.skills[k]; if (!s) continue;
      const rec = k === 'special' ? b?.spIdx : k === 'ultimate' ? b?.ulIdx : 0, v = s.variants[rec >= 0 ? rec : 0], rest = s.variants.filter(x => x !== v);
      rows.push({ kind: label, name: v.name, side: cdOf(v), open: k === 'special', body: `<p>${rich(v.desc)}</p>${effs(v)}${rest.length ? `<p class="small mute">${rest.map(x => `<b>${esc(x.name)}</b>`).join(', ')}</p>` : ''}` });
    }
    (b?.p || []).forEach((p, i) => { const x = E.passive(p); if (x) rows.push({ kind: 'Passive', name: x.name, side: `Lv ${i ? 10 : 8}`, body: `<p>${esc(x.effect)}</p><p class="small mute">${esc(x.best)}</p>` }); });
    return BB.kit(rows, group);
  }

  /* ---------- the pop-up for one Cookie ---------- */
  function cookieView(id) {
    const c = byId[id]; if (!c) return null;
    const b = E.build(id), m = mine(id), best = bestOf[id], hr = rank(id, x => x.base.hp), pals = partnersOf(id);
    const worn = c.costumes.filter(o => o.cut?.art && o.rarity !== 'original');
    const last = c.changelog[0];
    return {
      name: c.name, back: c.short,
      looks: [['Illustration', c.img.cut?.art], ['In game', c.img.cut?.stand]].filter(x => x[1]).map(([label, cut]) => ({ label, cut })),
      strip: worn.length ? { label: 'Outfits', items: worn.map(o => ({ id: o.id, name: o.name, cut: o.cut.art })) } : null,
      acts: favBtn(id),
      html: `<header class="th-h"><div class="row">${rarityImg(c.rarity)}<span>${esc(ROLE[c.role]?.label)}</span>${isNew(c) ? '<span class="tag new">New</span>' : ''}</div><h2 id="th-name">${esc(c.name)}</h2>
          ${b?.note ? `<p class="lead">${esc(b.note)}</p>` : c.quote ? `<p class="lead">“${esc(c.quote)}”</p>` : ''}</header>
        <section class="meters">
          ${BB.meter('HP at max level', fmt(E.statsAt(c, M.maxLevel).hp), c.base.hp / maxHp * 100, `#${hr} / ${COOKIES.length}`)}
          ${BB.meter(best[0].m.name, best[0].s, best[0].s, 'Best mode')}
          ${BB.meter(best[1].m.name, best[1].s, best[1].s, 'Second best')}
        </section>
        <section class="th-two"><div><h3>Strengths</h3>${radarOf(id)}<p class="key"><i></i><span>${esc(c.short)}</span><i class="avg"></i><span>Average Cookie</span></p></div>
          <div><h3>Good teammates</h3>${crewOf(pals.map(p => ({ c: p.x, sub: esc(ROLE[p.x.role]?.label) })))}</div></section>
        <section><div class="th-sh"><h3>Build</h3>${b ? srcTag(b.src) : ''}</div>${kitOf(c, 'th-kit')}</section>
        ${last ? `<section><div class="th-sh"><h3>Last balance change</h3><span class="small mute">${esc(last.version)} · ${esc(last.date)}</span></div><ul class="chg">${last.changes.slice(0, 4).map(ch => `<li>${dirTag(ch)} <span>${rich(ch)}</span></li>`).join('')}</ul></section>` : ''}
        ${mineForm(c, m)}
        <footer class="th-f"><a class="btn primary" href="#os-cookie-${id}">Open full page</a><a class="btn" href="#os-team" data-teamup="${id}">Build a team</a><a class="btn" href="#os-compare" data-cmp="${id}">Compare</a></footer>`,
      after(root) { REC.push(id); bindFav(id); bindMine(c, root); },
    };
  }
  /* "I have this" and level, shared by the pop-up and the Cookie page */
  const mineForm = (c, m) => `<section class="minebox"><label class="switch"><input type="checkbox" data-m="own" ${m.owned ? 'checked' : ''}><i></i><b>I have this Cookie</b></label>
      <div class="minerow"><label><span>Level</span><input type="range" data-m="lv" min="1" max="${M.maxLevel}" value="${m.level || 1}"><b class="num" data-m="lvv">${m.level || 1}</b></label>
      <label><span>Oven Crowns</span><input class="input" data-m="cr" type="number" min="0" inputmode="numeric" value="${esc(m.crowns || '')}" placeholder="0"></label></div>
      <div class="minestats" data-m="stats"></div></section>`;
  function bindMine(c, root) {
    const q = k => root.querySelector(`[data-m="${k}"]`), own = q('own'), lv = q('lv'), cr = q('cr'), b = E.build(c.id);
    const stats = () => {
      const L = +lv.value, s = E.statsAt(c, L, b?.p || []), next = E.chipsTo(c.rarity, L, L + 1), un = M.unlocks.find(u => u.lv > L);
      q('lvv').textContent = L;
      q('stats').innerHTML = `<span>HP <b class="num">${fmt(s.hp)}</b></span><span>ATK <b class="num">${fmt(s.atk)}</b></span><span>${L >= M.maxLevel ? '<b>Max level</b>' : `Next level <b class="num">${next == null ? '?' : fmt(next)}</b> Soulchips`}</span>${un ? `<span>Lv ${un.lv}: ${esc(un.what)}</span>` : ''}`;
    };
    const save = () => setMine(c.id, { owned: own.checked, level: +lv.value, crowns: Math.max(0, +cr.value || 0) });
    lv.addEventListener('input', stats);
    lv.addEventListener('change', () => { own.checked = true; save(); });
    cr.addEventListener('change', () => { own.checked = true; save(); });
    own.addEventListener('change', () => { save(); BB.toast(own.checked ? 'Added to My Cookies' : 'Removed from My Cookies'); });
    stats();
  }

  const FAV = BB.favs('ovensmash'), REC = BB.recent('ovensmash');
  const returning = () => owned().length > 0 || FAV.list().length > 0 || REC.list().length > 0;
  const favBtn = id => `<button class="iconbtn favbtn" id="favbtn" aria-pressed="${FAV.has(id)}" title="${FAV.has(id) ? 'Remove from favourites' : 'Add to favourites'}" aria-label="${FAV.has(id) ? 'Remove from favourites' : 'Add to favourites'}">${icon('star')}</button>`;
  const bindFav = id => BB.$('#favbtn')?.addEventListener('click', e => { const on = FAV.toggle(id), b = e.currentTarget; b.setAttribute('aria-pressed', on); b.title = b.ariaLabel = on ? 'Remove from favourites' : 'Add to favourites'; BB.toast(on ? 'Added to favourites' : 'Removed from favourites'); });
  function dash() {
    const a = acct(), mineList = owned(), cards = ids => ids.map(id => byId[id]).filter(Boolean).slice(0, 10).map((c, i) => BB.seat(seatOf(c, a), i));
    const last = byId[REC.list()[0]], st = store.get(TKEY, {}), mode = MODES.find(m => m.id === st.mode);
    return BB.dash({ game: 'ovensmash', eyebrow: `CookieRun: OvenSmash · Patch ${esc(M.patch.version)}`,
      actions: [['#os-team', 'Build a team', 'users', true], ['#os-cookies', 'Browse Cookies', 'grid']],
      tiles: [
        last ? [`#os-cookie-${last.id}`, esc(last.short), 'Continue where you left off'] : ['#os-cookies', COOKIES.length, 'Cookies to explore'],
        ['#os-collection', `${mineList.length}/${COOKIES.length}`, 'Cookies owned'],
        ['#os-patches', COOKIES.filter(changedLatest).length, `Changed in ${M.patch.version}`],
        mode ? ['#os-team', esc(mode.name), 'Your last team'] : ['#os-outfits', `${Object.keys(outfitsOwned()).length}/${OUTFITS.length}`, 'Outfits owned'],
      ],
      recent: cards(REC.list()), favs: cards(FAV.list()) });
  }

  /* =========================================================== home */
  route(/^(os|home)?$/, () => {
    const latest = newest[0];
    const patched = COOKIES.filter(changedLatest);
    const mineList = owned();
    const steps = [
      ['#os-cookies', 'Find your Cookie', `Browse all ${COOKIES.length} Cookies by rarity. Open one to see how to build it, its skills and the modes it's good at.`, 'Browse Cookies'],
      ['#os-team', 'Build a team', 'Pick a game mode and add Cookies, or let CrumbLog put together the strongest team for you.', 'Build a team'],
      ['#os-collection', 'Track your Cookies', 'Tick the Cookies you own and their levels to get advice on what to level up next.', 'Add my Cookies'],
    ];
    const ret = returning();
    const stepsHtml = `<div class="steps">${steps.map(([h, t, d, go], i) => `<a class="step" href="${h}"><span class="n">${i + 1}</span><h3>${t}</h3><p>${d}</p><span class="go">${go} ${icon('arrow')}</span></a>`).join('')}</div>`;
    const b0 = E.build(latest.id);
    const show = BB.showcase({ href: `#os-cookie-${latest.id}`, cut: latest.img.cut?.art || latest.img.cut?.stand, name: latest.name, short: latest.short,
      eyebrow: `<span>${isNew(latest) ? 'New Cookie' : 'Newest Cookie'}</span> · <span>Released</span> ${BB.date(latest.released)}`,
      pills: rarity(latest.rarity) + role(latest.role), quote: latest.quote, fact: BB.funFact(latest) || (latest.ko && latest.ko !== 'TBA' ? `In Korean, ${latest.short} is called ${latest.ko}.` : null) || b0?.note,
      actions: `<a class="btn primary" href="#os-cookie-${latest.id}"><span>How to play</span><span>${esc(latest.short)}</span></a><a class="btn" href="#os-cookies">All Cookies</a>`,
      patchHref: '#os-patches', patchTag: `Patch ${M.patch.version}`,
      patchText: patched.length ? `<b>${patched.length}</b> <span>Cookies changed</span> <span class="mute">· ${patched.slice(0, 4).map(x => esc(x.short)).join(', ')}${patched.length > 4 ? '…' : ''}</span>` : '<span>Every balance change since launch</span>' });
    return show + (ret ? dash() : `<section class="band"><header class="band-h"><h2>New here? Start with these</h2></header>${stepsHtml}</section>`) + rest();
    function rest() { return `
    <section class="band"><header class="band-h"><h2>What are you playing?</h2><p>Pick a mode to see who wins it and why.</p></header><div class="explore" id="mx">
      <nav class="ex-list" aria-label="Game modes">${MODES.map((m, i) => `<button data-x="${m.id}" aria-pressed="${!i}">${esc(m.name)}</button>`).join('')}</nav><div id="mxo"></div></div></section>

    <section class="band"><header class="band-h"><h2>Newest Cookies</h2><a class="link" href="#os-cookies">All Cookies</a></header><div id="hnew"></div></section>

    <section class="band"><header class="band-h"><h2>Latest balance changes</h2><a class="link" href="#os-patches">Every patch since launch</a></header>
      <div class="ledger">${patched.map(c => { const e = c.changelog.find(x => x.version === M.patch.version); return `<a class="led" href="#os-cookie-${c.id}" data-peek="${c.id}"><span class="seat-art">${BB.figure(artOf(c), '')}</span><div><h3>${esc(c.name)}</h3><ul class="chg">${e.changes.map(ch => `<li>${dirTag(ch)} <span>${rich(ch)}</span></li>`).join('')}</ul></div></a>`; }).join('') || '<p class="empty">No balance changes recorded for this patch yet.</p>'}</div></section>
    ${mineList.length ? `<section class="band">${collectionSummary(mineList)}</section>` : ''}
    <a class="lift" href="#toa"><div class="pat" aria-hidden="true"></div><span>Also on CrumbLog</span><b>Tower of Adventures</b>${icon('arrow')}</a>`; }
  }, { title: 'OvenSmash', after() {
    const strip = () => BB.lineup(BB.$('#hnew'), { groups: [{ items: newest.slice(0, 9).map(c => seatOf(c)) }], min: 150, fill: true });
    strip(); BB.onSeat(BB.$('#hnew'), (id, s) => openCookie(id, s));
    const draw = v => {
      const m = MODES.find(x => x.id === v), n = m.size4 ? 4 : 3, top = COOKIES.map(c => ({ c, s: E.modeFit(c.id, v) })).sort((a, b) => b.s - a.s).slice(0, n);
      BB.press('#mx .ex-list', v); BB.$$('#mx .ex-list button').forEach(b => b.setAttribute('aria-pressed', b.dataset.x === v));
      BB.$('#mxo').innerHTML = BB.arena({ big: m.size, slots: top.map(({ c, s }) => ({ id: c.id, href: `#os-cookie-${c.id}`, name: c.short, sub: `${esc(ROLE[c.role]?.label)} · ${s}`, cut: artOf(c) })),
        note: `<p><b>${esc(m.kind)}.</b> ${esc(m.rules)}</p><p>${esc(m.tips[0])}</p><a class="btn" href="#os-team" data-mode="${m.id}">Build a team</a>` });
    };
    BB.$('#mx .ex-list').addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (b) { draw(b.dataset.x); b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); } });
    BB.onSeat(BB.$('#mxo'), (id, s) => openCookie(id, s));
    draw(MODES[0].id); bindPeek();
  } });

  /* any element with data-peek="<Cookie id>" opens the pop-up */
  const bindPeek = () => BB.$$('#main [data-peek]').forEach(x => x.addEventListener('click', e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); openCookie(x.dataset.peek, x); }));

  function collectionSummary(list, here) {
    const a = acct(), n = list.length, avg = list.reduce((s, c) => s + (a[c.id].level || 1), 0) / Math.max(1, n), crowns = list.reduce((s, c) => s + (+a[c.id].crowns || 0), 0);
    return `${here ? '' : '<header class="band-h"><h2>Your Cookies</h2><a class="link" href="#os-collection">My Cookies</a></header>'}
    <div class="tally"><div class="tally-big"><b class="num">${n}</b><span>/ ${COOKIES.length}</span><small>Cookies owned</small><i><u style="width:${n / COOKIES.length * 100}%"></u></i></div>
      <div><b class="num">${n ? avg.toFixed(1) : '–'}</b><small>Average level</small></div><div><b class="num">${fmt(crowns)}</b><small>Oven Crowns</small></div><a href="#os-outfits"><b class="num">${Object.keys(outfitsOwned()).length}</b><small>Outfits owned</small></a></div>`;
  }

  /* =========================================================== cookies: the counter */
  const GROUPS = [['rarity', 'Rarity'], ['role', 'Role'], ['new', 'Newest']];
  const endcap = (list, by) => {   // what the end of each shelf tells you
    if (list.length === 1) return `<div class="ec-b">${bestOf[list[0].id].slice(0, 3).map(x => `<span><em>${esc(x.m.name)}</em><i><u style="width:${x.s}%"></u></i><b class="num">${x.s}</b></span>`).join('')}</div>`;
    const key = by === 'role' ? 'rarity' : 'role', n = {}; list.forEach(c => { n[c[key]] = (n[c[key]] || 0) + 1; });
    const top = Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 4), mx = top[0]?.[1] || 1;
    return `<b class="ec-n num">${list.length}</b><div class="ec-b">${top.map(([k, v]) => `<span><em>${esc(key === 'role' ? ROLE[k]?.label : cap(k))}</em><i><u style="width:${v / mx * 100}%"></u></i><b class="num">${v}</b></span>`).join('')}</div>`;
  };
  route(/^os-cookies$/, () => {
    const anyOwned = owned().length > 0, anyFav = FAV.list().length > 0;
    return BB.masthead('Cookies', 'Tap a Cookie for its stats, build and best teammates.', { count: COOKIES.length, side: `
      <label class="find">${icon('search')}<input id="ck-q" type="search" placeholder="Search by name or skill" aria-label="Search Cookies"></label>` }) + `
    <div class="rail"><div class="rail-in">${BB.segHtml('ck-by', GROUPS, 'rarity')}
      <div class="chips" id="ck-role"><button class="chip" data-v="">All roles</button>${Object.entries(ROLE).map(([k, r]) => `<button class="chip" data-v="${k}">${esc(r.label)} <sup class="num">${COOKIES.filter(c => c.role === k).length}</sup></button>`).join('')}</div>
      ${anyOwned || anyFav ? BB.segHtml('ck-own', [['all', 'All'], ...(anyFav ? [['fav', 'Favourites']] : []), ...(anyOwned ? [['owned', 'Mine'], ['missing', 'Not yet']] : [])], 'all') : ''}</div></div>
    <div id="ck-groups" class="lineup"></div>
    ${links([['#os-builds', 'Every build on one page'], ['#os-compare', 'Compare Cookies'], ['#os-systems', 'How Power Biscuits work']])}`;
  }, {
    title: 'Cookies', after() {
      const f = Object.assign({ q: '', role: '', own: 'all', by: 'rarity' }, ui('cfilters', {}));
      if (!BB.$(`#ck-own [data-v="${f.own}"]`)) f.own = 'all';
      BB.$('#ck-q').value = f.q;
      let order = [];
      const draw = () => {
        setUi('cfilters', f); BB.press('#ck-role', f.role); BB.press('#ck-own', f.own); BB.press('#ck-by', f.by);
        const a = acct(), q = f.q.trim().toLowerCase();
        const list = newest.filter(c => (!f.role || c.role === f.role) && (f.own === 'all' || (f.own === 'fav' ? FAV.has(c.id) : (f.own === 'owned') === !!a[c.id]?.owned))
          && (!q || (c.name + ' ' + Object.values(c.skills).flatMap(s => s.variants.map(v => v.name)).join(' ')).toLowerCase().includes(q)));
        const pack = (title, g, note) => ({ title, note, items: g.map(c => seatOf(c, a, f.by === 'role')), ids: g.map(c => c.id), end: endcap(g, f.by) });
        const groups = f.by === 'role' ? Object.entries(ROLE).map(([k, r]) => pack(`<span>${esc(r.label)}</span>`, list.filter(c => c.role === k), esc(r.blurb)))
          : f.by === 'new' ? [pack('<span>Newest first</span>', list)] : RAR.map(r => pack(rarityImg(r), list.filter(c => c.rarity === r), f.role ? esc(ROLE[f.role].blurb) : ''));
        order = groups.flatMap(g => g.ids);
        BB.lineup(BB.$('#ck-groups'), { groups, minCols: innerWidth < 330 ? 2 : 3 });
      };
      BB.$('#ck-q').addEventListener('input', e => { f.q = e.target.value; draw(); });
      for (const [sel, k] of [['#ck-role', 'role'], ['#ck-own', 'own'], ['#ck-by', 'by']]) BB.$(sel)?.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; f[k] = k === 'role' && f.role === b.dataset.v ? '' : b.dataset.v; draw(); });
      BB.onSeat(BB.$('#ck-groups'), (id, s) => openCookie(id, s, order));
      draw();
    },
  });

  /* =========================================================== cookie page */
  route(/^os-cookie-([a-z0-9-]+)$/, ([, id]) => {
    const c = byId[id]; if (!c) return null;
    const b = E.build(id), m = mine(id), best = bestOf[id], partners = partnersOf(id), withArt = c.costumes.filter(o => o.cut?.art || o.cut?.img);
    const tabs = [['build', 'Build'], ['skills', 'Skills'], ['fit', 'Best game modes'], ['yours', 'My Cookies'], ...(withArt.length ? [['outfits', 'Outfits']] : []), ['more', 'Details']];
    return `<section class="marquee"><div class="pat" aria-hidden="true"></div><div class="spot" aria-hidden="true"></div>${BB.backname(c.short, 'mq-word')}
        <div class="mq-in"><div class="mq-txt"><nav class="crumbs">${crumbs('<a href="#os-cookies">Cookies</a>', esc(c.short))}</nav>
          <div class="row mq-tags">${rarityImg(c.rarity)}<span>${esc(ROLE[c.role]?.label)}</span>${isNew(c) ? '<span class="tag new">New</span>' : ''}${changedLatest(c) ? `<span class="tag">Changed in ${esc(M.patch.version)}</span>` : ''}</div>
          <div class="titlerow"><h1>${esc(c.name)}</h1>${favBtn(id)}</div>
          ${c.quote ? `<p class="quote">“${esc(c.quote)}”</p>` : ''}${c.story ? `<p class="story">${rich(c.story)}</p>` : ''}</div>
        <div class="mq-fig" id="ptf"></div></div>
        <div class="mq-dock"><div class="seg" id="ptk"><button data-k="art" aria-pressed="true">Illustration</button>${c.img.cut?.stand ? '<button data-k="stand" aria-pressed="false">In game</button>' : ''}</div><span id="pton" class="th-cap" data-noi18n></span></div></section>
      <nav class="jump" aria-label="On this page">${tabs.map(([k, l]) => `<button data-to="${k}">${esc(l)}</button>`).join('')}</nav>

      <section class="psec" id="s-build"><header><h2>Build</h2>${b ? srcTag(b.src) : ''}<a class="link small" href="#os-systems">What are Power Biscuits?</a></header>
        <div>${b ? `<p class="lead">${esc(b.note)}</p><ol class="recipe">
          <li><span>Special</span><b>${esc(b.sp || 'TBA')}</b>${b.spAlt ? `<small>or ${esc(b.spAlt)}</small>` : ''}</li><li><span>Ultimate</span><b>${esc(b.ul || 'TBA')}</b>${b.ulAlt ? `<small>or ${esc(b.ulAlt)}</small>` : ''}</li>
          ${b.p.map((p, i) => `<li><span>Passive · Lv ${i ? 10 : 8}</span><b>${esc(E.passive(p)?.name)}</b><small>${esc(E.passive(p)?.effect || '')}</small></li>`).join('')}</ol>
          ${b.alt ? `<p class="small mute">Also good: ${b.alt.map(x => esc(E.passive(x)?.name)).join(', ')}.</p>` : ''}` : '<p class="mute">No build yet.</p>'}</div></section>

      <section class="psec" id="s-skills"><header><h2>Skills</h2></header><div class="stack">${['basic', 'special', 'ultimate'].map(k => skillBlock(c, k, b)).join('')}
        ${!c.skills.special ? '<p class="note">The wiki has not documented this Cookie\'s Special and Ultimate yet. They will appear after the next data refresh.</p>' : ''}</div></section>

      <section class="psec" id="s-fit"><header><h2>Where ${esc(c.short)} shines</h2><p>Out of 100. Tap a mode to build a team for it.</p></header>
        <div class="fit3"><div><h3>Strengths</h3>${radarOf(id)}<p class="key"><i></i><span>${esc(c.short)}</span><i class="avg"></i><span>Average Cookie</span></p></div>
          <div><h3>Best game modes</h3><div class="bigbars">${best.map(x => `<a href="#os-team" data-mode="${x.m.id}"><span>${esc(x.m.name)}</span><b class="num">${x.s}</b><i><u style="width:${x.s}%"></u></i></a>`).join('')}</div></div>
          <div><h3>Good teammates</h3>${BB.crew(partners.map(p => ({ id: p.x.id, href: `#os-cookie-${p.x.id}`, name: p.x.short, sub: esc(ROLE[p.x.role]?.label), cut: artOf(p.x) })), 'data-peek')}</div></div></section>

      <section class="psec" id="s-yours"><header><h2>Your ${esc(c.short)}</h2></header><div id="mine">${mineForm(c, m)}</div></section>

      ${withArt.length ? `<section class="psec" id="s-outfits"><header><h2>Outfits</h2><a class="link small" href="#os-outfits" data-ocookie="${c.id}">See all in Outfits</a></header><div id="cof"></div></section>` : ''}

      <section class="psec" id="s-more"><header><h2>Details</h2></header><div class="stack">
        <dl class="factgrid"><div><dt>Released</dt><dd>${BB.date(c.released)}</dd></div>${c.ko && c.ko !== 'TBA' ? `<div><dt>Korean</dt><dd>${esc(c.ko)}</dd></div>` : ''}${c.va.en ? `<div><dt>English VA</dt><dd>${esc(c.va.en)}</dd></div>` : ''}${c.va.ko ? `<div><dt>Korean VA</dt><dd>${esc(c.va.ko)}</dd></div>` : ''}</dl>
        ${c.changelog.length ? `<details class="more" open><summary>Balance history</summary><div class="timeline">${c.changelog.map(e => `<div class="ev"><b>${esc(e.version)}</b> <span class="mute small">${esc(e.date)}</span><ul class="chg">${e.changes.map(ch => `<li>${dirTag(ch)} <span>${rich(ch)}</span></li>`).join('')}</ul></div>`).join('')}</div></details>` : ''}
        ${c.trivia.length ? `<details class="more"><summary>Trivia and details</summary><ul class="prose">${c.trivia.map(x => `<li>${rich(x)}</li>`).join('')}</ul></details>` : ''}
        ${links([['#os-compare', `Compare ${c.short} with other Cookies`, `data-cmp="${c.id}"`], ['#os-builds', 'Every build on one page']])}
        <p class="small mute">${madeBy(c.img.by)}. Stats and skills: <a class="link" href="${esc(c.wiki)}" target="_blank" rel="noopener">${esc(c.name)} on the Cookie Run Wiki</a>, scaled by level with the wiki formula.</p></div></section>`;
  }, {
    title: ([, id]) => byId[id]?.name, after([, id]) {
      REC.push(id); bindFav(id); bindPeek(); BB.bindJump();
      const c = byId[id];
      BB.bindMarquee(k => ({ cut: k === 'art' ? artOf(c) : c.img.cut?.stand, name: c.name }));
      if (BB.$('#cof')) { const ids = c.costumes.map(o => o.id); BB.lineup(BB.$('#cof'), { groups: [{ items: c.costumes.map(o => outfitSeat(outfitById[o.id])), end: `<b class="ec-n num">${c.costumes.length}</b><small>Outfits</small>` }], min: 150, minCols: 2 }); bindOutfits(BB.$('#cof'), () => ids); }
      bindMine(c, BB.$('#mine'));
      BB.$$('.vtabs').forEach(v => v.addEventListener('click', e => {
        const btn = e.target.closest('button'); if (!btn) return;
        const box = v.closest('.skill'); box.querySelectorAll('.vtabs button').forEach(x => x.setAttribute('aria-pressed', x === btn));
        box.querySelectorAll('.vbody').forEach((x, i) => x.hidden = String(i) !== btn.dataset.i);
      }));
    },
  });

  function skillBlock(c, kind, b) {
    const s = c.skills[kind]; if (!s) return '';
    const rec = kind === 'special' ? b?.spIdx : kind === 'ultimate' ? b?.ulIdx : 0;
    const open = rec >= 0 ? rec : 0;
    const label = { basic: 'Basic attack', special: 'Special', ultimate: 'Ultimate' }[kind];
    return `<div class="card skill"><div class="hd"><span class="kind">${label}</span>${s.demolition ? `<span class="tag" title="${esc(M.traits[0].effect)}">Demolition</span>` : ''}
      ${s.variants.length > 1 ? `<div class="vtabs" style="margin-left:auto">${s.variants.map((v, i) => `<button data-i="${i}" aria-pressed="${i === open}">${i === rec ? '<span class="rec" title="Recommended"></span>' : ''}${esc(v.name)}</button>`).join('')}</div>` : ''}</div>
      ${s.variants.map((v, i) => `<div class="vbody stack" ${i === open ? '' : 'hidden'} style="gap:8px">
        <div class="row" style="justify-content:space-between"><h3>${esc(v.name)}${i === rec && s.variants.length > 1 ? ' <span class="tag">Recommended</span>' : ''}</h3>
        <div class="facts">${v.cd ? `<span class="pill">${esc(v.cd)} s cooldown</span>` : ''}${v.range ? `<span class="pill">${esc(cap(v.range))} range</span>` : ''}${v.charge ? `<span class="pill">${esc(v.charge)} charge${v.charge === '1' ? '' : 's'}</span>` : ''}</div></div>
        <p>${rich(v.desc)}</p>
        ${v.effects.length ? `<div class="eff">${v.effects.map(([k, val]) => `<span>${esc(k)} <b>${esc(val)}</b></span>`).join('')}</div>` : ''}
      </div>`).join('')}</div>`;
  }

  /* =========================================================== builds (linked from Cookies) */
  route(/^os-builds$/, () => head('All builds', 'Every Cookie\'s recommended loadout on one page: which Special and Ultimate to use, plus two passive Power Biscuits. Guides come from Pocket Gamer; newer Cookies without a guide get a CrumbLog pick based on the skill numbers.', crumbs('<a href="#os-cookies">Cookies</a>', 'All builds')) + `
    <div class="toolbar"><input id="bq" class="input" type="search" placeholder="Filter by Cookie, skill or passive" aria-label="Filter builds"><button class="btn sm" id="bcopy">${icon('copy')} Copy all as text</button></div>
    <div class="tbl scroll"><table class="stk"><thead><tr><th>Cookie</th><th>Special</th><th>Ultimate</th><th>Passives</th><th>Source</th></tr></thead><tbody id="btb"></tbody></table></div>
    <p class="note" style="margin-top:14px">${esc(M.biscuitCost)} Passive slots open at Lv 8 and Lv 10. <a class="link" href="#os-systems">How Power Biscuits work</a></p>`, {
    title: 'All builds', after() {
      const rows = COOKIES.map(c => ({ c, b: E.build(c.id) })).filter(x => x.b).sort((x, y) => x.c.name.localeCompare(y.c.name));
      const draw = q => {
        q = q.toLowerCase();
        BB.$('#btb').innerHTML = rows.filter(({ c, b }) => !q || [c.name, b.sp, b.ul, ...b.p.map(p => E.passive(p)?.name)].join(' ').toLowerCase().includes(q)).map(({ c, b }) => `<tr>
          <td>${ck(c, `${esc(ROLE[c.role]?.label)} · ${cap(c.rarity)}`, 'sm')}</td>
          <td data-l="Special">${esc(b.sp || 'TBA')}</td><td data-l="Ultimate">${esc(b.ul || 'TBA')}</td>
          <td data-l="Passives"><div class="chips">${b.p.map(passiveChip).join('')}</div></td><td data-l="Source">${srcTag(b.src)}</td></tr>`).join('');
      };
      BB.$('#bq').addEventListener('input', e => draw(e.target.value)); draw('');
      BB.$('#bcopy').addEventListener('click', () => BB.copy(rows.map(({ c, b }) => `${c.name}: ${b.sp || 'TBA'} / ${b.ul || 'TBA'} / ${b.p.map(p => E.passive(p)?.name).join(' + ')}`).join('\n'), 'Builds copied'));
    },
  });

  /* =========================================================== teams: the arena */
  route(/^os-team$/, () => BB.masthead('Teams', 'Choose a mode, fill the stage, read the score.') + `
    <div class="rail"><div class="rail-in"><div class="chips" id="tmode">${MODES.map(m => `<button class="chip" data-v="${m.id}">${esc(m.name)}</button>`).join('')}</div></div></div>
    <div id="tstage"></div>
    <div class="tbar"><button class="btn primary" id="tauto">${icon('wand')} Pick the best team for me</button><label class="switch"><input type="checkbox" id="town"><i></i><span>Only Cookies I have</span></label><span class="grow"></span><button class="btn" id="tcopy">${icon('copy')} Copy this team</button><button class="btn" id="tclear">Clear</button></div>
    <div id="tscore" class="verdict"></div>
    <section class="band"><header class="band-h"><h2>Choose your Cookies</h2><label class="find">${icon('search')}<input id="tq" type="search" placeholder="Search Cookies" aria-label="Search Cookies"></label></header><p class="hint" id="tsort"></p><div id="tpick" class="lineup"></div></section>
    <section class="band"><header class="band-h"><h2>Ready-made teams</h2></header><div class="comps" id="tcomps"></div></section>`, {
    title: 'Teams', after() {
      const st = store.get(TKEY, { ids: [], mode: 'castle-crasher', own: false });
      if (!MODES.some(m => m.id === st.mode)) st.mode = MODES[0].id;
      const M1 = () => MODES.find(m => m.id === st.mode), size = () => M1()?.size4 ? 4 : 3, pool = () => st.own ? owned().map(c => c.id) : null;
      BB.$('#town').checked = st.own;
      const draw = () => {
        const n = size(), m = M1(), p = pool();
        st.ids = st.ids.filter(i => byId[i]).slice(0, n); store.set(TKEY, st);
        BB.press('#tmode', st.mode);
        const s = st.ids.length ? E.teamScore(st.ids, st.mode) : '';
        BB.$('#tstage').innerHTML = BB.arena({ cls: 'tall', big: s, pick: true, slots: Array.from({ length: n }, (_, i) => { const c = byId[st.ids[i]]; return c ? { id: c.id, href: `#os-cookie-${c.id}`, name: c.short, sub: esc(ROLE[c.role]?.label), cut: artOf(c), x: true } : null; }),
          note: `<p><b>${esc(m.name)} · ${esc(m.size)}</b> ${esc(m.rules)} <a class="link" href="#os-modes">Tips for every mode</a></p>` });
        const notes = E.teamNotes(st.ids, st.mode), tt = E.teamTraits(st.ids);
        BB.$('#tcopy').disabled = BB.$('#tclear').disabled = !st.ids.length;
        BB.$('#tscore').innerHTML = st.ids.length ? `<div class="v-score"><b class="num">${s}</b><span>${s >= 75 ? 'Excellent' : s >= 62 ? 'Strong' : s >= 50 ? 'Okay' : 'Needs work'}</span></div>
          <div class="v-bars">${Object.entries(m.w).filter(([, w]) => w >= 2).sort((a, b) => b[1] - a[1]).map(([k]) => BB.meter(E.TRAIT_LABEL[k], tt[k].toFixed(1), tt[k] / 5 * 100)).join('')}</div>
          <ul class="v-notes">${notes.good.map(g => `<li class="ok">${icon('check')}<span>${esc(g)}</span></li>`).join('')}${notes.notes.map(g => `<li>${icon('info')}<span>${esc(g)}</span></li>`).join('')}</ul>` : '';
        const q = (BB.$('#tq').value || '').toLowerCase(), full = st.ids.length >= n;
        const gain = Object.fromEntries((full ? [] : E.suggest(st.ids, st.mode, p)).map(x => [x.id, x.s]));
        const list = COOKIES.filter(c => !q || c.name.toLowerCase().includes(q)).sort((a, b) => (gain[b.id] ?? E.modeFit(b.id, st.mode)) - (gain[a.id] ?? E.modeFit(a.id, st.mode)));
        BB.$('#tsort').textContent = full ? 'The stage is full. Remove a Cookie to swap it.' : st.ids.length ? 'Sorted by the score your team would reach.' : 'Sorted by how well they fit this mode.';
        BB.lineup(BB.$('#tpick'), { cls: 'mini', min: 118, groups: [{ items: list.map(c => ({ ...seatOf(c), tag: '', hint: '', sub: `${esc(ROLE[c.role]?.label)} <b class="num">${gain[c.id] ?? E.modeFit(c.id, st.mode)}</b>`, pressed: st.ids.includes(c.id), cls: st.ids.includes(c.id) ? 'on' : '', dim: (p && !p.includes(c.id)) || (full && !st.ids.includes(c.id)) })), end: `<b class="ec-n num">${list.length}</b><small>Cookies</small>` }] });
        BB.$('#tcomps').innerHTML = M.comps.map((cp, i) => ({ cp, i })).sort((a, b) => b.cp.modes.includes(st.mode) - a.cp.modes.includes(st.mode)).map(({ cp, i }) => `<button class="comp" data-comp="${i}"><span class="comp-f">${cp.ids.filter(x => byId[x]).map(x => `<span class="seat-art">${BB.figure(artOf(byId[x]), '')}</span>`).join('')}</span><b>${esc(cp.name)}</b><small>${esc(cp.why)}</small></button>`).join('');
      };
      const toggle = id => { if (st.ids.includes(id)) st.ids = st.ids.filter(x => x !== id); else if (st.ids.length < size() && (!pool() || pool().includes(id))) st.ids = st.ids.concat(id); else return; draw(); };
      BB.$('#tstage').addEventListener('click', e => {
        const r = e.target.closest('[data-rm]'); if (r) { e.stopPropagation(); return toggle(r.dataset.rm); }
        if (e.target.closest('[data-pick]')) { BB.$('#tpick').scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      });
      BB.onSeat(BB.$('#tstage'), (id, s) => openCookie(id, s, st.ids));
      BB.onSeat(BB.$('#tpick'), id => toggle(id));
      BB.$('#tcomps').addEventListener('click', e => { const b = e.target.closest('[data-comp]'); if (!b) return; const cp = M.comps[+b.dataset.comp]; if (!cp.modes.includes(st.mode)) st.mode = cp.modes[0]; st.ids = cp.ids.slice(); draw(); BB.$('#tstage').scrollIntoView({ behavior: 'smooth', block: 'center' }); });
      BB.$('#tmode').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st.mode = b.dataset.v; draw(); });
      BB.$('#town').addEventListener('change', e => { st.own = e.target.checked; if (st.own && !owned().length) BB.toast('Tick the Cookies you have in My Cookies first'); st.ids = st.ids.filter(i => !st.own || mine(i).owned); draw(); });
      BB.$('#tq').addEventListener('input', draw);
      BB.$('#tauto').addEventListener('click', () => { st.ids = E.bestTeam(st.mode, pool(), size()); draw(); BB.$('#tstage').scrollIntoView({ behavior: 'smooth', block: 'center' }); });
      BB.$('#tclear').addEventListener('click', () => { st.ids = []; draw(); });
      BB.$('#tcopy').addEventListener('click', () => BB.copy(`${modeName(st.mode)} team (score ${E.teamScore(st.ids, st.mode)}): ${st.ids.map(i => byId[i].name).join(', ')}`, 'Team copied'));
      draw();
      BB.$('#tmode [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    },
  });

  /* =========================================================== game modes guide (linked from Teams) */
  route(/^os-modes$/, () => {
    const mineIds = owned().map(c => c.id);
    return BB.masthead('Game modes', 'How each mode works, what wins it, and who to bring.', { count: MODES.length, crumbs: crumbs('<a href="#os-team">Teams</a>', 'Game modes') }) +
      `<nav class="jump" aria-label="On this page">${MODES.map(m => `<button data-to="${m.id}">${esc(m.name)}</button>`).join('')}</nav>` +
      MODES.map(m => {
        const n = m.size4 ? 4 : 3, top = COOKIES.map(c => ({ c, s: E.modeFit(c.id, m.id) })).sort((a, b) => b.s - a.s).slice(0, 4), yours = mineIds.length >= n ? E.bestTeam(m.id, mineIds, n) : null;
        return `<section class="psec" id="s-${m.id}"><header><h2>${esc(m.name)}</h2><p>${esc(m.size)} · ${esc(m.kind)}</p><a class="btn sm" href="#os-team" data-mode="${m.id}">Build a team</a></header>
          <div class="modebody"><div class="stack"><p class="lead">${esc(m.rules)}</p><ul class="prose">${m.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
            <div class="chips">${Object.entries(m.w).filter(([, w]) => w >= 2).sort((a, b) => b[1] - a[1]).map(([k]) => `<span class="pill">${E.TRAIT_LABEL[k]}</span>`).join('')}</div>
            ${yours ? `<div><h3>Your best team</h3><div class="row" style="margin-top:8px">${yours.map(i => ck(byId[i], 'Lv ' + (mine(i).level || 1), 'sm')).join('')}<span class="pill">${E.teamScore(yours, m.id)}</span></div></div>` : ''}</div>
          <div><h3>Best Cookies for it</h3>${BB.crew(top.map(x => ({ id: x.c.id, href: `#os-cookie-${x.c.id}`, name: x.c.short, sub: x.s, cut: artOf(x.c) })), 'data-peek')}</div></div></section>`;
      }).join('') + `<section class="band"><header class="band-h"><h2>Spell cards</h2><p>Six random cards per match. Pick up spawned cards, or take them from enemies who hold them.</p></header><div class="spells">${D.spells.map(spellCard).join('')}</div></section>`;
  }, { title: 'Game modes', after() { BB.bindJump(); bindPeek(); } });
  const spellCard = s => `<div class="spellrow"><span class="spell">${img(s.img, s.name)}</span><div><b>${esc(s.name)}</b> <span class="tag">${esc(s.rarity)}</span><p>${esc(s.desc)}</p>${s.note ? `<p><b>${esc(s.note)}</b></p>` : ''}</div></div>`;

  /* =========================================================== my cookies: tick them on the counter */
  route(/^os-advisor$/, () => { location.replace('#os-collection'); return ''; }, { title: 'My Cookies' });
  route(/^os-collection$/, () => BB.masthead('My Cookies', 'Tap every Cookie you have, then set its level with − and +.', { side: `<div class="row"><button class="btn" id="cexp">${icon('copy')} Export</button><button class="btn" id="cimp">${icon('upload')} Import</button></div>` }) + `
    <div id="csum"></div>
    <div class="rail"><div class="rail-in">${BB.segHtml('cshow', [['all', 'All'], ['owned', 'Mine'], ['missing', 'Not yet']], 'all')}
      <label class="find">${icon('search')}<input id="cq" type="search" placeholder="Find a Cookie" aria-label="Find a Cookie"></label><button class="btn sm" id="call">I have them all</button></div></div>
    <div id="cgrid" class="lineup collect"></div>
    <div id="cadv"></div>
    <dialog id="cdlg">
      <form method="dialog" class="stack" id="cform"><h3 id="cdt">Import</h3><p class="small mute" id="cdd">Paste a CrumbLog export (JSON), or choose the file.</p>
      <textarea id="cta" class="input" style="height:180px;padding:10px;font:13px ui-monospace,monospace"></textarea>
      <input type="file" id="cfile" accept=".json,application/json">
      <div class="row" style="justify-content:flex-end"><button class="btn" value="cancel">Close</button><button class="btn primary" id="cgo" value="ok">Import</button></div></form></dialog>`, {
    title: 'My Cookies', after() {
      let show = 'all';
      const sum = () => { const l = owned(); BB.$('#csum').innerHTML = collectionSummary(l, true); BB.$('#cadv').innerHTML = l.length ? advice(l) : ''; bindPeek(); };
      const lab = (m, id) => m?.owned ? `<span class="stepper"><button data-lv="-1" aria-label="Lower level" ${(m.level || 1) <= 1 ? 'disabled' : ''}>−</button><b class="num">Lv ${m.level || 1}</b><button data-lv="1" aria-label="Raise level" ${(m.level || 1) >= M.maxLevel ? 'disabled' : ''}>+</button></span>` : `<span class="stepper off">Not yet</span>`;
      const seat = (c, a) => ({ ...seatOf(c, a), hint: '', tag: '', sub: esc(ROLE[c.role]?.label), dim: !a[c.id]?.owned, pressed: !!a[c.id]?.owned, extra: lab(a[c.id]) });
      const draw = () => {
        const a = acct(), q = BB.$('#cq').value.toLowerCase();
        const list = newest.filter(c => (!q || c.name.toLowerCase().includes(q)) && (show === 'all' || (show === 'owned') === !!a[c.id]?.owned));
        BB.lineup(BB.$('#cgrid'), { min: 150, groups: RAR.map(r => { const g = list.filter(c => c.rarity === r), all = COOKIES.filter(c => c.rarity === r); return { title: rarityImg(r), note: `<b class="num">${all.filter(c => a[c.id]?.owned).length} / ${all.length}</b>`, items: g.map(c => seat(c, a)), end: endcap(g, 'rarity') }; }), minCols: innerWidth < 330 ? 2 : 3 });
        sum();
      };
      const redo = id => {   // update one seat in place so nothing jumps
        const a = acct(), s = BB.$(`#cgrid [data-id="${id}"]`), on = !!a[id]?.owned; if (!s) return;
        s.classList.toggle('dim', !on); s.querySelector('.hit').setAttribute('aria-pressed', on); s.querySelector('.stepper').outerHTML = lab(a[id]);
        const r = byId[id].rarity, all = COOKIES.filter(c => c.rarity === r), n = s.closest('.shelf').querySelector('.shelf-h p b'); if (n) n.textContent = `${all.filter(c => a[c.id]?.owned).length} / ${all.length}`;
        sum();
      };
      BB.$('#cgrid').addEventListener('click', e => {
        const s = e.target.closest('[data-id]'); if (!s) return; const id = s.dataset.id, m = mine(id), st = e.target.closest('[data-lv]');
        if (st) setMine(id, { owned: true, level: Math.min(M.maxLevel, Math.max(1, (m.level || 1) + +st.dataset.lv)) });
        else if (e.target.closest('[data-hit]')) { e.preventDefault(); setMine(id, { owned: !m.owned }); } else return;
        redo(id); if (!st && show !== 'all') draw();
      });
      BB.$('#csum').addEventListener('click', e => { if (e.target.closest('[data-myteams]')) { const st = store.get(TKEY, { ids: [], mode: 'castle-crasher' }); st.own = true; st.ids = []; store.set(TKEY, st); } });
      BB.$('#cq').addEventListener('input', draw);
      BB.$('#cshow').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; show = b.dataset.v; BB.press('#cshow', show); draw(); });
      BB.$('#call').addEventListener('click', () => { COOKIES.forEach(c => { if (!mine(c.id).owned) setMine(c.id, { owned: true }); }); draw(); BB.toast('All Cookies ticked'); });
      const dlg = BB.$('#cdlg');
      BB.$('#cexp').addEventListener('click', () => {
        const json = JSON.stringify({ app: 'crumblog', game: 'ovensmash', v: 2, exported: BB.today(), collection: acct(), outfits: Object.keys(outfitsOwned()) }, null, 1);
        BB.$('#cdt').textContent = 'Export'; BB.$('#cdd').textContent = 'Copy this text and keep it somewhere safe, or paste it into CrumbLog on another device.';
        BB.$('#cta').value = json; BB.$('#cfile').hidden = true; BB.$('#cgo').textContent = 'Copy'; dlg.dataset.mode = 'exp'; dlg.showModal();
      });
      BB.$('#cimp').addEventListener('click', () => { BB.$('#cdt').textContent = 'Import'; BB.$('#cdd').textContent = 'Paste a CrumbLog export (JSON), or choose the file.'; BB.$('#cta').value = ''; BB.$('#cfile').hidden = false; BB.$('#cgo').textContent = 'Import'; dlg.dataset.mode = 'imp'; dlg.showModal(); });
      BB.$('#cfile').addEventListener('change', async e => { const f = e.target.files[0]; if (f) BB.$('#cta').value = await f.text(); });
      BB.$('#cform').addEventListener('submit', e => {
        if (e.submitter?.value !== 'ok') return;
        if (dlg.dataset.mode === 'exp') { e.preventDefault(); BB.copy(BB.$('#cta').value, 'Export copied'); return; }
        try {
          const j = JSON.parse(BB.$('#cta').value), col = j.collection || j, clean = {};
          for (const [id, v] of Object.entries(col)) if (byId[id] && v && typeof v === 'object') clean[id] = { owned: !!v.owned, level: Math.min(M.maxLevel, Math.max(1, parseInt(v.level, 10) || 1)), crowns: Math.max(0, parseInt(v.crowns, 10) || 0) };
          store.set(KEY, clean);
          if (Array.isArray(j.outfits)) store.set(OKEY, Object.fromEntries(j.outfits.filter(id => outfitById[id]).map(id => [id, true])));
          draw(); BB.toast(`Imported ${Object.keys(clean).length} Cookies`);
        } catch { e.preventDefault(); BB.toast('That does not look like a CrumbLog export'); }
      });
      draw();
    },
  });
  function advice(list) {
    const a = acct();
    const upgrades = list.filter(c => (a[c.id].level || 1) < M.maxLevel).map(c => { const L = a[c.id].level || 1, un = M.unlocks.find(u => u.lv > L); return { c, L, un, nx: E.chipsTo(c.rarity, L, L + 1), pr: avgFit(c.id) * (1 + (M.maxLevel - L) / M.maxLevel) + (un && un.lv - L <= 1 ? 12 : 0) }; }).sort((x, y) => y.pr - x.pr).slice(0, 4);
    const gaps = Object.keys(ROLE).filter(r => !list.some(c => c.role === r));
    const wish = COOKIES.filter(c => !a[c.id]?.owned).map(c => ({ c, gap: gaps.includes(c.role), s: avgFit(c.id) + (gaps.includes(c.role) ? 12 : 0) })).sort((x, y) => y.s - x.s).slice(0, 4);
    const row = (c, line) => `<a class="led" href="#os-cookie-${c.id}" data-peek="${c.id}"><span class="seat-art">${BB.figure(artOf(c), '')}</span><div><h3>${esc(c.short)}</h3><p>${line}</p></div></a>`;
    return `<section class="band"><header class="band-h"><h2>Level these up next</h2><a class="link" href="#os-team" data-myteams>See your best teams</a></header>
      ${upgrades.length ? `<div class="ledger two">${upgrades.map(u => row(u.c, `Lv ${u.L} → ${u.L + 1}${u.nx != null ? ` · ${fmt(u.nx)} Soulchips` : ''}${u.un && u.un.lv - u.L <= 1 ? ` · unlocks: ${esc(u.un.what)}` : ''}`)).join('')}</div>` : '<p class="mute">Every Cookie you have is at max level.</p>'}</section>
      ${wish.length ? `<section class="band"><header class="band-h"><h2>Worth getting</h2>${gaps.length ? `<p>Roles you're missing: ${gaps.map(g => ROLE[g].label).join(', ')}</p>` : ''}</header>
      <div class="ledger two">${wish.map(w => row(w.c, `${cap(w.c.rarity)} ${esc(ROLE[w.c.role].label)}${w.gap ? ' · fills a missing role' : ''}`)).join('')}</div></section>` : ''}`;
  }

  /* =========================================================== compare (linked from Cookie pages) */
  route(/^os-compare$/, () => head('Compare Cookies', 'Put up to three Cookies side by side at any level.', crumbs('<a href="#os-cookies">Cookies</a>', 'Compare')) + `
    <div class="toolbar">${[0, 1, 2].map(i => `<select class="input" id="cmp${i}" style="width:auto" aria-label="Cookie ${i + 1}"><option value="">Choose…</option>${[...COOKIES].sort((a, b) => a.name.localeCompare(b.name)).map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select>`).join('')}
    <label class="field" style="min-width:200px">Level <span class="row"><input type="range" id="cmplv" min="1" max="${M.maxLevel}" value="${M.maxLevel}" style="flex:1"><b id="cmplvv" style="color:var(--ink)">${M.maxLevel}</b></span></label></div>
    <div id="cmpout"></div>`, {
    title: 'Compare', after() {
      const sel = store.get('ovensmash:compare', ['dark-choco', 'cream-soda', 'madeleine']);
      sel.forEach((v, i) => { BB.$('#cmp' + i).value = v || ''; });
      const draw = () => {
        const ids = [0, 1, 2].map(i => BB.$('#cmp' + i).value).filter(Boolean), L = +BB.$('#cmplv').value;
        BB.$('#cmplvv').textContent = L; store.set('ovensmash:compare', [0, 1, 2].map(i => BB.$('#cmp' + i).value));
        if (!ids.length) { BB.$('#cmpout').innerHTML = '<p class="empty">Choose Cookies to compare.</p>'; return; }
        const cs = ids.map(i => byId[i]);
        const sk = (c, k, f) => c.skills[k]?.variants[0]?.[f] || '—';
        const rows = [
          ['Rarity', c => rarityImg(c.rarity)], ['Role', c => esc(ROLE[c.role]?.label)],
          [`HP at Lv ${L}`, c => fmt(E.statsAt(c, L).hp)], [`ATK at Lv ${L}`, c => fmt(E.statsAt(c, L).atk)],
          ['Basic range', c => esc(cap(sk(c, 'basic', 'range')))], ['Basic cooldown', c => esc(sk(c, 'basic', 'cd')) + ' s'], ['Special cooldown', c => esc(sk(c, 'special', 'cd')) + ' s'], ['Ultimate cooldown', c => esc(sk(c, 'ultimate', 'cd')) + ' s'],
          ['Best mode', c => esc(E.bestModes(c.id, 1)[0].m.name)], ['Build', c => { const b = E.build(c.id); return b ? esc([b.sp, b.ul].filter(Boolean).join(' / ')) : '—'; }],
        ];
        BB.$('#cmpout').innerHTML = BB.arena({ slots: cs.map(c => ({ id: c.id, href: `#os-cookie-${c.id}`, name: c.short, sub: esc(ROLE[c.role]?.label), cut: artOf(c) })) }) + `<div class="tbl scroll" style="margin-top:24px"><table><thead><tr><th></th>${cs.map(c => `<th>${ck(c, '', 'sm')}</th>`).join('')}</tr></thead><tbody>${rows.map(([l, f]) => `<tr><td class="mute small">${l}</td>${cs.map(c => `<td class="num">${f(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
        <div class="grid g3" style="margin-top:14px">${cs.map(c => `<div class="stack"><h3>${esc(c.short)}</h3>${radarOf(c.id)}</div>`).join('')}</div>
        <p class="note" style="margin-top:12px">ATK is the wiki's base value. For Cookies added after July 2026 the wiki lists 1,000 ATK as a placeholder, so compare skill damage on their pages instead.</p>`;
      };
      [0, 1, 2].forEach(i => BB.$('#cmp' + i).addEventListener('change', draw)); BB.$('#cmplv').addEventListener('input', draw); draw();
    },
  });

  /* =========================================================== power biscuits (linked from Cookie pages) */
  route(/^os-systems$/, () => head('Power Biscuits explained', 'How Cookies grow in OvenSmash: levels, Soulchips, skill versions and the shared passive pool.', crumbs('<a href="#os-cookies">Cookies</a>', 'Power Biscuits')) + `
    <section class="stack"><h2>How a loadout works</h2><div class="prose"><p>Every Cookie has a Basic attack, a Special and an Ultimate. Specials and Ultimates each come in three versions (Power Biscuits) that unlock as the Cookie levels up. You equip one of each, plus two passives from a pool every Cookie shares.</p><p class="note">${esc(M.biscuitCost)}</p></div>
      <div class="timeline" style="margin-top:8px">${M.unlocks.map(u => `<div class="ev"><b>Level ${u.lv}</b><p class="small mute">${esc(u.what)}</p></div>`).join('')}</div></section>
    <section class="sec stack"><h2>Passive Power Biscuits</h2><div class="grid g2">${M.passives.map(p => `<div class="card stack" style="gap:6px"><div class="row" style="justify-content:space-between"><h3>${esc(p.name)}</h3>${p.unverified ? '<span class="tag">Partly documented</span>' : ''}</div><p>${esc(p.effect)}</p>${p.aka.length ? `<p class="small mute">Also called: ${p.aka.map(esc).join(', ')}</p>` : ''}${p.history ? `<p class="small mute">History: ${esc(p.history)}</p>` : ''}<p class="small"><b>Best on:</b> ${esc(p.best)}</p><p class="small mute">Used in ${Object.values(M.builds).filter(b => b.p.includes(p.id)).length} of our builds</p></div>`).join('')}</div>
      <p class="note">${esc(M.passiveNote)}</p>
      ${M.traits.map(t => `<div class="card"><b>${esc(t.name)}</b><p class="small mute">${esc(t.effect)} Found on: ${COOKIES.filter(c => Object.values(c.skills).some(s => s.demolition)).map(c => esc(c.short)).join(', ') || '—'}.</p></div>`).join('')}</section>
    <section class="sec stack"><h2>Levels and Soulchips</h2><p class="mute">HP and ATK grow by 1/28 of the base value per level (Lv 12 = +39%). Soulchips needed per level, by rarity:</p>
      <div class="tbl scroll"><table><thead><tr><th>Level</th>${['common', 'rare', 'epic', 'legendary'].map(r => `<th>${rarityImg(r)}</th>`).join('')}</tr></thead><tbody>${Array.from({ length: M.maxLevel - 1 }, (_, i) => i + 2).map(l => `<tr><td>${l}</td>${['common', 'rare', 'epic', 'legendary'].map(r => `<td class="num">${M.soulchips[r][l] == null ? '—' : fmt(M.soulchips[r][l])}</td>`).join('')}</tr>`).join('')}<tr><td><b>Total to 11</b></td>${['common', 'rare', 'epic', 'legendary'].map(r => `<td class="num"><b>${fmt(E.chipsTo(r, 1, 11)) || '—'}</b></td>`).join('')}</tr></tbody></table></div></section>
    <section class="sec stack"><h2>Oven Crowns and matchmaking</h2><div class="prose"><p>Oven Crowns are earned per Cookie. Since May 7, 2026, matchmaking looks at both your individual Cookie's Oven Crowns and your total, and balances teams when crown gaps exist. That's why My Cookies tracks crowns per Cookie.</p></div></section>`, { title: 'Power Biscuits' });

  /* =========================================================== patch history (linked from Home) */
  route(/^os-patches$/, () => {
    const map = {};
    COOKIES.forEach(c => c.changelog.forEach(e => { const k = e.version + '|' + e.date; (map[k] = map[k] || { v: e.version, d: e.date, list: [] }).list.push({ c, ch: e.changes }); }));
    const toIso = d => { const m = (d || '').match(/([A-Z][a-z]+) (\d+),? (\d{4})/); return m ? new Date(`${m[1]} ${m[2]} ${m[3]}`).getTime() : 0; };
    const pts = Object.values(map).sort((a, b) => toIso(b.d) - toIso(a.d));
    return head('Patch history', `Every recorded balance change since launch, newest first: ${pts.length} patches, ${pts.reduce((s, p) => s + p.list.reduce((t, x) => t + x.ch.length, 0), 0)} changes. ▲ stronger ▼ weaker ● changed.`, crumbs('Patch history')) + `
    <div class="timeline">${pts.map(p => `<div class="ev"><div class="row"><h3>${esc(p.v)}</h3><span class="mute small">${esc(p.d)}</span><span class="tag">${p.list.length} Cookie${p.list.length > 1 ? 's' : ''}</span></div>
      <div class="grid g2" style="margin-top:10px">${p.list.map(x => `<div class="card stack" style="gap:8px;padding:14px">${ck(x.c, '', 'sm')}<ul class="small" style="margin:0;padding-left:16px;display:grid;gap:3px">${x.ch.map(ch => `<li>${dirTag(ch)} ${rich(ch)}</li>`).join('')}</ul></div>`).join('')}</div></div>`).join('')}</div>`;
  }, { title: 'Patch history' });

  /* old tier list address: send people to Cookies */
  route(/^os-tiers$/, () => { location.replace('#os-cookies'); return ''; }, { title: 'Cookies' });

  /* =========================================================== outfits: the same counter, sorted like a wardrobe */
  const oArt = o => o.cut?.art || o.cut?.img;
  const outfitSeat = (o, own = outfitsOwned(), byCookie) => ({ id: o.id, href: `#os-outfits`, name: o.name, back: o.cookie.short, cut: oArt(o), ghost: oArt(o) ? null : artOf(o.cookie), none: 'No picture released yet', cls: 'wear', own: !!own[o.id], ownLabel: `I have ${o.name}`,
    sub: byCookie ? esc(o.series || cap(o.rarity || '')) : esc(o.cookie.short), tag: o.released && BB.daysSince(o.released) <= 30 ? 'New' : '' });
  const siblings = o => OUTFITS.filter(x => x.cookie === o.cookie && oArt(x));
  function outfitView(id) {
    const o = outfitById[id]; if (!o) return null;
    const c = o.cookie, sibs = siblings(o), set = o.series ? OUTFITS.filter(x => x.series === o.series && x.id !== o.id) : [], have = !!outfitsOwned()[id];
    const looks = [['Illustration', o.cut?.art], ['In game', o.cut?.img], ...(o.rarity !== 'original' && artOf(c) ? [['Original look', artOf(c)]] : [])].filter(x => x[1]).map(([label, cut]) => ({ label, cut }));
    return {
      name: o.name, back: c.short, looks: oArt(o) ? looks : [], ghost: oArt(o) ? null : artOf(c), strip: sibs.length > 1 ? { label: `${c.short}'s wardrobe`, items: sibs.map(x => ({ id: x.id, name: x.name, cut: oArt(x), go: true })) } : null,
      html: `<header class="th-h"><div class="row">${o.rarity === 'original' ? '<span>Original outfit</span>' : o.rarity ? rarityImg(o.rarity) : ''}</div><h2 id="th-name">${esc(o.name)}</h2>${o.desc ? `<p class="lead story">${esc(o.desc)}</p>` : ''}</header>
        <section class="minebox"><label class="switch"><input type="checkbox" data-m="oown" ${have ? 'checked' : ''}><i></i><b>I have this outfit</b></label></section>
        <dl class="factgrid"><div><dt>Cookie</dt><dd>${esc(c.name)}</dd></div><div><dt>Series</dt><dd>${esc(o.series || '—')}</dd></div><div><dt>Released</dt><dd>${o.released ? BB.date(o.released) : '—'}</dd></div><div><dt>Wardrobe</dt><dd>${c.costumes.filter(x => outfitsOwned()[x.id]).length} / ${c.costumes.length}</dd></div></dl>
        ${set.length ? `<section><div class="th-sh"><h3>Same series</h3><span class="small mute">${esc(o.series)}</span></div>${BB.crew(set.slice(0, 8).map(x => ({ id: x.id, href: '#os-outfits', name: x.name, sub: esc(x.cookie.short), cut: oArt(x) })))}</section>` : ''}
        <section><h3>Who's wearing it</h3><a class="led" href="#os-cookie-${c.id}"><span class="seat-art">${BB.figure(artOf(c), '')}</span><div><h3>${esc(c.name)}</h3><p>${cap(c.rarity)} ${esc(ROLE[c.role]?.label)} · ${esc(bestOf[c.id][0].m.name)}</p><p>${esc(E.build(c.id)?.note || ROLE[c.role]?.blurb || '')}</p></div></a></section>
        <p class="small mute">${madeBy(o.by)}. Text: <a class="link" href="${esc(outfitSrc(o))}" target="_blank" rel="noopener">${esc(c.name)} outfits on the Cookie Run Wiki</a>. © Devsisters.</p>`,
      after(root) { root.querySelector('[data-m="oown"]').addEventListener('change', () => { toggleOutfit(id); dispatchEvent(new Event('bb:outfits')); }); },
    };
  }
  const openOutfit = (id, from, ids) => BB.theatre({ ids: ids || OUTFITS.map(o => o.id), id, from, view: outfitView, pre: x => outfitById[x] && oArt(outfitById[x]) });
  function bindOutfits(root, order, after) {
    root.addEventListener('click', e => { const t = e.target.closest('[data-own]'); if (!t) return; e.stopPropagation(); t.setAttribute('aria-pressed', toggleOutfit(t.dataset.own)); after?.(); }, true);
    BB.onSeat(root, (id, s) => openOutfit(id, s, order()));
  }
  const rars = ['epic', 'rare', 'common', 'original'].filter(r => OUTFITS.some(o => o.rarity === r));
  route(/^os-outfits$/, () => {
    return BB.masthead('Outfits', 'Tap an outfit to see it up close, compare it with the original look and find the rest of its series.', { count: OUTFITS.length, side: `<label class="find">${icon('search')}<input id="oq" type="search" placeholder="Search outfits, Cookies or series" aria-label="Search outfits"></label>` }) + `
    <div class="tally one" id="otally"></div>
    <div class="rail"><div class="rail-in">${BB.segHtml('oby', [['rarity', 'Rarity'], ['series', 'Series'], ['cookie', 'Cookie'], ['new', 'Newest']], 'rarity')}
      <div class="chips" id="orar"><button class="chip" data-v="">All rarities</button>${rars.map(r => `<button class="chip" data-v="${r}" aria-label="${cap(r)}">${r === 'original' ? 'Original' : rarityImg(r)}</button>`).join('')}</div>
      ${BB.segHtml('oown', [['all', 'All'], ['owned', 'Mine'], ['missing', 'Not yet']], 'all')}</div></div>
    <div id="ogrid" class="lineup"></div>`;
  }, {
    title: 'Outfits', after() {
      const f = Object.assign({ q: '', rar: '', own: 'all', by: 'rarity' }, ui('ofilters', {})); delete f.ck;
      const pre = ui('ocookie', ''); if (pre) { f.q = byId[pre]?.short || ''; f.by = 'rarity'; f.rar = ''; f.own = 'all'; setUi('ocookie', ''); }
      BB.$('#oq').value = f.q; let order = [];
      const tally = () => { const n = Object.keys(outfitsOwned()).filter(x => outfitById[x]).length; BB.$('#otally').innerHTML = `<div class="tally-big"><b class="num">${n}</b><span>/ ${OUTFITS.length}</span><small>Outfits owned</small><i><u style="width:${n / OUTFITS.length * 100}%"></u></i></div>`; };
      const draw = () => {
        setUi('ofilters', f); BB.press('#orar', f.rar); BB.press('#oown', f.own); BB.press('#oby', f.by);
        const own = outfitsOwned(), q = f.q.trim().toLowerCase();
        const list = OUTFITS.filter(o => (!q || (o.name + ' ' + o.cookie.name + ' ' + (o.series || '')).toLowerCase().includes(q)) && (!f.rar || o.rarity === f.rar) && (f.own === 'all' || (f.own === 'owned') === !!own[o.id]))
          .sort((a, b) => (!oArt(a) - !oArt(b)) || (!a.cut?.art - !b.cut?.art) || (b.released || '').localeCompare(a.released || ''));
        const pack = (title, g, note) => ({ title, note, ids: g.map(o => o.id), items: g.map(o => outfitSeat(o, own, f.by === 'cookie')), end: `<b class="ec-n num">${g.filter(o => own[o.id]).length}/${g.length}</b><small>Outfits owned</small>` });
        const by = k => [...new Set(list.map(k))].map(v => [v, list.filter(o => k(o) === v)]);
        const groups = f.by === 'series' ? by(o => o.series || '').sort((a, b) => !a[0] - !b[0] || (b[1][0].released || '').localeCompare(a[1][0].released || '')).map(([v, g]) => pack(`<span>${v ? esc(v) : 'No series'}</span>`, g))
          : f.by === 'cookie' ? by(o => o.cookie).sort((a, b) => a[0].name.localeCompare(b[0].name)).map(([c, g]) => pack(`<span>${esc(c.short)}</span>`, g))
          : f.by === 'new' ? [pack('<span>Newest first</span>', [...list].sort((a, b) => (b.released || '').localeCompare(a.released || '')))]
          : rars.map(r => pack(r === 'original' ? '<span>Original</span>' : rarityImg(r), list.filter(o => o.rarity === r)));
        order = groups.flatMap(g => g.ids);
        BB.lineup(BB.$('#ogrid'), { groups, min: 176, minCols: 2 }); tally();
      };
      BB.$('#oq').addEventListener('input', e => { f.q = e.target.value; draw(); });
      for (const [sel, k] of [['#orar', 'rar'], ['#oown', 'own'], ['#oby', 'by']]) BB.$(sel).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; f[k] = b.dataset.v; draw(); });
      bindOutfits(BB.$('#ogrid'), () => order, () => f.own === 'all' ? tally() : draw());
      BB.live('bb:outfits', draw);
      draw();
      const focus = ui('ofocus', ''); if (focus) { setUi('ofocus', ''); openOutfit(focus, null, order); }
    },
  });

  /* ---------- links that carry a choice to the next page ---------- */
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-ocookie]'); if (a) setUi('ocookie', a.dataset.ocookie);
    const f = e.target.closest('[data-ofocus]'); if (f) setUi('ofocus', f.dataset.ofocus);
    const m = e.target.closest('[data-mode]'); if (m) { const st = store.get(TKEY, { ids: [], own: false }); if (st.mode !== m.dataset.mode) st.ids = []; st.mode = m.dataset.mode; store.set(TKEY, st); }
    const t = e.target.closest('[data-teamup]'); if (t) { const st = store.get(TKEY, { own: false }), id = t.dataset.teamup, md = bestOf[id][0].m; st.mode = md.id; st.ids = [id]; while (st.ids.length < (md.size4 ? 4 : 3)) { const n = E.suggest(st.ids, st.mode)[0]; if (!n) break; st.ids.push(n.id); } st.own = false; store.set(TKEY, st); }
    const c = e.target.closest('[data-cmp]'); if (c) { const cur = store.get('ovensmash:compare', []); store.set('ovensmash:compare', [c.dataset.cmp, ...cur.filter(x => x && x !== c.dataset.cmp)].slice(0, 3)); }
  }, true);

  /* ---------- search index for the command palette ---------- */
  BB.searchIndex = (BB.searchIndex || []).concat(COOKIES.map(c => ({ label: c.name, sub: `${ROLE[c.role]?.label} · ${cap(c.rarity)}`, href: '#os-cookie-' + c.id, img: c.img.head, extra: Object.values(c.skills).flatMap(s => s.variants.map(v => v.name)).join(' ') })),
    OUTFITS.map(o => ({ label: o.name, sub: `Outfit · ${o.cookie.short}`, href: '#os-outfits', img: o.cut?.art?.src || o.cut?.img?.src || o.cookie.img.head, focus: o.id })));
})();
