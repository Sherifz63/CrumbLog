/* Tower of Adventures pages. Five tabs: Home, Cookies, Costumes, Teams, My Cookies.
   Gear guide and Game modes are reached from links. Same building blocks as OvenSmash. */
(function () {
  const { esc, rich, img, icon, route, store } = BB;
  const T = BB.toa, { D, M, byId } = T;
  const ROLE = M.roles, EL = M.elements;
  const COOKIES = D.cookies;
  const newest = [...COOKIES].sort((a, b) => (b.released || '').localeCompare(a.released || ''));
  const cap = s => (s || '').charAt(0).toUpperCase() + (s || '').slice(1);
  const SRC = D.imageSources || {};
  const madeBy = by => { by = by || {}; const a = SRC[by.art || 'wiki'], m = SRC[by.stand || by.img || 'wiki']; return a === m ? `Images: ${esc(a)}` : `Illustration: ${esc(a)} · 3D model: ${esc(m)}`; };

  /* ---------- this account's data ---------- */
  const KEY = 'toa:collection', CKEY = 'toa:costumes', TKEY = 'toa:team';
  const acct = () => store.get(KEY, {});
  const mine = id => acct()[id] || {};
  const setMine = (id, patch) => { const a = acct(); a[id] = Object.assign({ owned: false, level: 1, stars: 1, skill: 1 }, a[id], patch); store.set(KEY, a); };
  const owned = () => COOKIES.filter(c => acct()[c.id]?.owned);
  const costumesOwned = () => store.get(CKEY, {});
  const toggleCostume = id => { const o = costumesOwned(); if (o[id]) delete o[id]; else o[id] = true; store.set(CKEY, o); return !!o[id]; };
  const COSTUMES = COOKIES.flatMap(c => c.costumes.map(o => Object.assign({ cookie: c }, o)));
  const costumeById = Object.fromEntries(COSTUMES.map(o => [o.id, o]));
  const ui = (k, d) => store.get('toa:ui:' + k, d);
  const setUi = (k, v) => store.set('toa:ui:' + k, v);

  /* ---------- small renderers ---------- */
  const RAR = ['legendary', 'epic', 'rare', 'common'];
  const rarityImg = r => D.rarityIcons?.[r] ? `<img class="rimg" src="${esc(D.rarityIcons[r])}" alt="${esc(cap(r))}" title="${esc(cap(r))}">` : `<span class="rtext">${esc(cap(r || ''))}</span>`;
  const rarity = r => `<span class="pill rpill">${rarityImg(r)}</span>`;
  const elIcon = e => D.elementIcons?.[e] ? `<img class="elimg el-${e}" src="${esc(D.elementIcons[e])}" alt="">` : '';
  const element = e => `<span class="pill">${elIcon(e)}${esc(EL[e] || cap(e))}</span>`;
  const role = r => `<span class="pill" title="${esc(ROLE[r]?.blurb || '')}">${esc(ROLE[r]?.label || cap(r))}</span>`;
  const ck = (c, sub, cls = '') => `<a class="ck ${cls}" href="#toa-cookie-${c.id}">${img(c.img.head, '')}<div><b>${esc(c.name)}</b>${sub ? `<span>${sub}</span>` : ''}</div></a>`;
  const isNew = c => BB.daysSince(c.released) <= 45;
  const crumbs = (...parts) => [`<a href="#toa">Home</a>`, ...parts].join('<span>/</span>');
  const links = list => `<p class="links">${list.map(([h, t, attrs = '']) => `<a href="${h}" ${attrs}>${esc(t)} ${icon('arrow')}</a>`).join('')}</p>`;
  const sets = e => D.equipment?.[e] || [];

  /* ---------- a Cookie on the counter ---------- */
  const artOf = c => c.img.cut?.art || c.img.cut?.stand;
  const what = c => `${esc(EL[c.element])} ${esc(ROLE[c.role]?.label)}`;
  const seatOf = (c, a = acct()) => { const m = a[c.id]; return { id: c.id, href: `#toa-cookie-${c.id}`, name: c.short, cut: artOf(c), none: 'Art not on the wiki yet',
    sub: `${elIcon(c.element)}<span>${esc(ROLE[c.role]?.label)}</span>${m?.owned ? ` <span class="lv">${m.stars || 1}★</span>` : ''}`,
    hint: esc(c.artifact ? c.artifact.name : M.types[c.type] || ''), tag: isNew(c) ? 'New' : '' }; };
  const openCookie = (id, from, ids) => BB.theatre({ ids: ids || newest.map(c => c.id), id, from, view: cookieView, pre: x => byId[x] && artOf(byId[x]), onclose: () => dispatchEvent(new Event('bb:closed')) });
  const crewOf = (list, attr) => BB.crew(list.map(c => ({ id: c.id, href: `#toa-cookie-${c.id}`, name: c.short, sub: what(c), cut: artOf(c) })), attr);
  const SK_ORDER = ['passive', 'basic', 'charge', 'enhanced', 'special', 'special2', 'ultimate', 'extra', 'chain', 'dash'];
  const skillsOf = c => [...c.skills].sort((a, b) => SK_ORDER.indexOf(a.kind) - SK_ORDER.indexOf(b.kind));
  const effs = s => s.effects.length ? `<div class="eff">${s.effects.map(([l, v]) => `<span>${rich(l)} <b>${rich(v)}</b></span>`).join('')}</div>` : '';
  const artifactBox = art => art ? `<div class="artifact"><span class="pic">${img(art.img, '')}</span><div><b>${esc(art.name)}</b> ${rarityImg(art.rarity)}<p><b>${esc(art.stat)} ${esc(art.value)}</b></p><p>${rich(art.ability.replace(/_%/g, '…%'))}</p>${art.ability.includes('_%') ? `<p class="small mute">…% depends on the artifact's level: <a class="link" href="${esc(art.wiki)}" target="_blank" rel="noopener">values on the wiki</a>.</p>` : ''}</div></div>` : '';
  const rungs = (c, stars) => `<ol class="rungs">${c.promotions.map(p => `<li class="${p.stars <= stars ? 'done' : ''}"><span class="st">${'★'.repeat(p.stars)}</span><b>${esc(p.name)}</b><p>${rich(p.desc)}</p></li>`).join('')}</ol>`;
  const firstSkill = c => { const ult = c.skills.find(s => s.kind === 'ultimate')?.name || 'Ultimate', sp = c.skills.find(s => s.kind === 'special')?.name || 'Special skill'; return c.role === 'support' ? [ult, sp] : [sp, ult]; };
  const recipe = c => { const art = c.artifact, gear = sets(c.element), [a, b] = firstSkill(c), four = c.promotions.find(p => p.stars === 4); return `<ol class="recipe">
      <li><span>Artifact</span><b>${art ? esc(art.name) : 'Best stat artifact'}</b><small>${art ? 'Signature artifact' : 'No signature artifact yet'}</small></li>
      <li><span>Equipment</span><b>${gear.length ? esc(gear[0].name) : `${esc(EL[c.element])} set`}</b><small>${gear.length > 1 ? `or ${gear.slice(1).map(g => esc(g.name)).join(', ')}` : `${esc(EL[c.element])} element set`}</small></li>
      <li><span>Level skills first</span><b>${esc(a)}</b><small>then ${esc(b)}</small></li>
      <li><span>Promote to</span><b>${four ? '4 stars' : 'max stars'}</b><small>${esc(four?.name || '')}</small></li></ol>`; };

  /* ---------- the pop-up for one Cookie ---------- */
  function cookieView(id) {
    const c = byId[id]; if (!c) return null;
    const m = mine(id), worn = c.costumes.filter(o => o.cut?.art), last = c.changelog[0];
    return {
      name: c.name, back: c.short,
      looks: [['Illustration', c.img.cut?.art], ['In game', c.img.cut?.stand]].filter(x => x[1]).map(([label, cut]) => ({ label, cut })),
      strip: worn.length ? { label: 'Costumes', items: worn.map(o => ({ id: o.id, name: o.name, cut: o.cut.art })) } : null,
      acts: favBtn(id),
      html: `<header class="th-h"><div class="row">${rarityImg(c.rarity)}<span class="row" style="gap:6px">${elIcon(c.element)}${what(c)}</span>${isNew(c) ? '<span class="tag new">New</span>' : ''}</div><h2 id="th-name">${esc(c.name)}</h2>
          ${c.quote ? `<p class="lead">“${esc(c.quote)}”</p>` : ''}</header>
        <dl class="factgrid"><div><dt>Role</dt><dd>${esc(ROLE[c.role]?.label)}</dd></div><div><dt>Element</dt><dd>${esc(EL[c.element])}</dd></div><div><dt>Attack type</dt><dd>${esc(M.types[c.type] || cap(c.type))}</dd></div><div><dt>Released</dt><dd>${BB.date(c.released)}</dd></div></dl>
        <section><h3>Build</h3>${recipe(c)}${artifactBox(c.artifact)}</section>
        ${c.skills.length ? `<section><h3>Skills</h3>${BB.kit(skillsOf(c).map(s => ({ kind: s.label, name: s.name, side: esc(s.cd || ''), open: s.kind === 'special', body: `${s.desc ? `<p>${rich(s.desc)}</p>` : ''}${effs(s)}` })), 'th-kit')}</section>` : ''}
        <section><h3>Good teammates</h3>${crewOf(T.partners(c, 4))}</section>
        ${c.promotions.length ? `<section><h3>Promotions</h3>${rungs(c, m.owned ? m.stars || 1 : 0)}</section>` : ''}
        ${last ? `<section><div class="th-sh"><h3>Last balance change</h3><span class="small mute">${esc(last.update)} · ${BB.date(last.date)}</span></div><ul class="prose">${last.changes.slice(0, 4).map(ch => `<li>${rich(ch)}</li>`).join('')}</ul></section>` : ''}
        ${mineForm(c, m)}
        <footer class="th-f"><a class="btn primary" href="#toa-cookie-${id}">Open full page</a><a class="btn" href="#toa-team" data-tadd="${id}">Build a party</a></footer>`,
      after(root) { REC.push(id); bindFav(id); bindMine(c, root); },
    };
  }
  /* "I have this", level, stars and skill level: shared by the pop-up and the Cookie page */
  const mineForm = (c, m) => `<section class="minebox"><label class="switch"><input type="checkbox" data-m="own" ${m.owned ? 'checked' : ''}><i></i><b>I have this Cookie</b></label>
      <div class="minerow"><label><span>Level</span><input class="input" data-m="lv" type="number" min="1" max="99" inputmode="numeric" value="${esc(m.level || 1)}"></label>
      <label><span>Stars</span><select class="input" data-m="st">${[1, 2, 3, 4, 5].map(n => `<option value="${n}" ${(m.stars || 1) === n ? 'selected' : ''}>${'★'.repeat(n)}</option>`).join('')}</select></label>
      <label><span>Skill level</span><input class="input" data-m="sk" type="number" min="1" max="12" inputmode="numeric" value="${esc(m.skill || 1)}"></label></div>
      <p class="minestats" data-m="next"></p></section>`;
  function bindMine(c, root) {
    const q = k => root.querySelector(`[data-m="${k}"]`), own = q('own'), id = c.id;
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, parseInt(v, 10) || lo));
    const next = () => { const m = mine(id), s = m.stars || 1, p = c.promotions.find(x => x.stars === s + 1); q('next').innerHTML = p ? `<span>Next promotion</span> <b>${'★'.repeat(s + 1)} ${esc(p.name)}</b>` : '<span>Fully promoted.</span>'; };
    const save = patch => { own.checked = true; setMine(id, { owned: true, ...patch }); next(); };
    own.addEventListener('change', () => { setMine(id, { owned: own.checked }); BB.toast(own.checked ? 'Added to My Cookies' : 'Removed from My Cookies'); });
    q('lv').addEventListener('change', e => save({ level: +(e.target.value = clamp(e.target.value, 1, 99)) }));
    q('sk').addEventListener('change', e => save({ skill: +(e.target.value = clamp(e.target.value, 1, 12)) }));
    q('st').addEventListener('change', e => save({ stars: +e.target.value }));
    next();
  }

  const FAV = BB.favs('toa'), REC = BB.recent('toa');
  const returning = () => owned().length > 0 || FAV.list().length > 0 || REC.list().length > 0;
  const favBtn = id => `<button class="iconbtn favbtn" id="favbtn" aria-pressed="${FAV.has(id)}" title="${FAV.has(id) ? 'Remove from favourites' : 'Add to favourites'}" aria-label="${FAV.has(id) ? 'Remove from favourites' : 'Add to favourites'}">${icon('star')}</button>`;
  const bindFav = id => BB.$('#favbtn')?.addEventListener('click', e => { const on = FAV.toggle(id), b = e.currentTarget; b.setAttribute('aria-pressed', on); b.title = b.ariaLabel = on ? 'Remove from favourites' : 'Add to favourites'; BB.toast(on ? 'Added to favourites' : 'Removed from favourites'); });
  function dash() {
    const a = acct(), list = owned(), cards = ids => ids.map(id => byId[id]).filter(Boolean).slice(0, 10).map((c, i) => BB.seat(seatOf(c, a), i));
    const last = byId[REC.list()[0]], st = store.get(TKEY, {}), mode = M.modes.find(m => m.id === st.mode);
    return BB.dash({ game: 'toa', eyebrow: `CookieRun: Tower of Adventures${D.version ? ` · Version ${esc(D.version)}` : ''}`,
      actions: [['#toa-team', 'Build a party', 'users', true], ['#toa-cookies', 'Browse Cookies', 'grid']],
      tiles: [
        last ? [`#toa-cookie-${last.id}`, esc(last.short), 'Continue where you left off'] : ['#toa-cookies', COOKIES.length, 'Cookies to explore'],
        ['#toa-collection', `${list.length}/${COOKIES.length}`, 'Cookies owned'],
        [`#toa-cookie-${newest[0].id}`, esc(newest[0].short), 'Newest Cookie'],
        mode ? ['#toa-team', esc(mode.name), 'Your last party'] : ['#toa-costumes', `${Object.keys(costumesOwned()).length}/${COSTUMES.length}`, 'Costumes owned'],
      ],
      recent: cards(REC.list()), favs: cards(FAV.list()) });
  }

  /* =========================================================== home */
  route(/^toa$/, () => {
    const latest = newest[0], list = owned();
    const steps = [
      ['#toa-cookies', 'Find your Cookie', `Browse all ${COOKIES.length} Cookies by rarity and element. Each page shows the skills, the signature artifact and the gear to use.`, 'Browse Cookies'],
      ['#toa-team', 'Build a party', 'Pick a mode and its element, then add Cookies, or let CrumbLog find the best party from the Cookies you have.', 'Build a party'],
      ['#toa-collection', 'Track your Cookies', 'Tick the Cookies you have with their level and stars. Everything is saved to your CrumbLog account.', 'Add my Cookies'],
    ];
    const stepsHtml = `<div class="steps">${steps.map(([h, t, d, go], i) => `<a class="step" href="${h}"><span class="n">${i + 1}</span><h3>${t}</h3><p>${d}</p><span class="go">${go} ${icon('arrow')}</span></a>`).join('')}</div>`;
    // the latest balance update across every Cookie, for the strip at the bottom
    const ups = COOKIES.flatMap(c => (c.changelog || []).filter(e => e.date).map(e => ({ ...e, c })));
    const topDate = ups.reduce((m, e) => e.date > m ? e.date : m, '');
    const lastUp = ups.filter(e => e.date === topDate), upName = lastUp[0]?.update;
    const fact = BB.funFact(latest) || (latest.log?.loves?.length ? `${latest.short}'s favourite gifts: ${latest.log.loves.join(', ')}.` : null) || (latest.artifact ? `${latest.short}'s signature artifact is ${latest.artifact.name}.` : null) || ROLE[latest.role]?.blurb;
    const show = BB.showcase({ href: `#toa-cookie-${latest.id}`, cut: latest.img.cut?.art || latest.img.cut?.stand, name: latest.name, short: latest.short,
      eyebrow: `<span>${isNew(latest) ? 'New Cookie' : 'Newest Cookie'}</span> · <span>Released</span> ${BB.date(latest.released)}`,
      pills: rarity(latest.rarity) + element(latest.element) + role(latest.role), quote: latest.quote, fact,
      actions: `<a class="btn primary" href="#toa-cookie-${latest.id}"><span>How to build</span><span>${esc(latest.short)}</span></a><a class="btn" href="#toa-cookies">All Cookies</a>`,
      patchHref: lastUp.length ? `#toa-cookie-${lastUp[0].c.id}` : '#toa-cookies', patchTag: D.version ? `Version ${D.version}` : 'Latest update',
      patchText: lastUp.length ? `<b>${esc(upName)}</b> <span class="mute">· ${BB.date(topDate)} ·</span> <span>Cookies changed</span> <span class="mute">${[...new Set(lastUp.map(e => e.c.short))].slice(0, 4).map(esc).join(', ')}</span>` : `<span>${COOKIES.length} Cookies and ${COSTUMES.length} costumes</span>` });
    return show + (returning() ? dash() : `<section class="band"><header class="band-h"><h2>New here? Start with these</h2></header>${stepsHtml}</section>`) + `
    <section class="band"><header class="band-h"><h2>Which element today?</h2><p>Most stages recommend one. This is the best party for each.</p></header><div class="explore" id="mx">
      <nav class="ex-list" aria-label="Elements">${ELS.map((e, i) => `<button data-x="${e}" aria-pressed="${!i}">${elIcon(e)}${esc(EL[e])}</button>`).join('')}</nav><div id="mxo"></div></div></section>
    <section class="band"><header class="band-h"><h2>Newest Cookies</h2><a class="link" href="#toa-cookies">All Cookies</a></header><div id="hnew"></div></section>
    ${lastUp.length ? `<section class="band"><header class="band-h"><h2>Latest balance changes</h2><p>${esc(upName)} · ${BB.date(topDate)}</p></header>
      <div class="ledger">${lastUp.slice(0, 6).map(e => `<a class="led" href="#toa-cookie-${e.c.id}" data-peek="${e.c.id}"><span class="seat-art">${BB.figure(artOf(e.c), '')}</span><div><h3>${esc(e.c.name)}</h3><ul class="prose">${e.changes.slice(0, 5).map(ch => `<li>${rich(ch)}</li>`).join('')}</ul></div></a>`).join('')}</div></section>` : ''}
    ${list.length ? `<section class="band">${summary(list)}</section>` : ''}
    <a class="lift" href="#os"><div class="pat" aria-hidden="true"></div><span>Also on CrumbLog</span><b>OvenSmash</b>${icon('arrow')}</a>`;
  }, { title: 'Tower of Adventures', after() {
    BB.lineup(BB.$('#hnew'), { groups: [{ items: newest.slice(0, 9).map(c => seatOf(c)) }], min: 150, fill: true });
    BB.onSeat(BB.$('#hnew'), (id, s) => openCookie(id, s));
    const all = COOKIES.map(c => c.id);
    const draw = e => {
      const ids = T.bestTeam(all, 3, [e]), n = COOKIES.filter(c => c.element === e).length;
      BB.$$('#mx .ex-list button').forEach(b => b.setAttribute('aria-pressed', b.dataset.x === e));
      BB.$('#mxo').innerHTML = BB.arena({ big: n, slots: ids.map(i => { const c = byId[i]; return { id: i, href: `#toa-cookie-${i}`, name: c.short, sub: what(c), cut: artOf(c) }; }),
        note: `<p><b>${esc(EL[e])}</b> · ${n} Cookies${sets(e).length ? ` · ${sets(e).map(s => esc(s.name)).join(', ')}` : ''}</p><a class="btn" href="#toa-cookies" data-el="${e}">See them all</a>` });
    };
    BB.$('#mx .ex-list').addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (b) { draw(b.dataset.x); b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); } });
    BB.onSeat(BB.$('#mxo'), (id, s) => openCookie(id, s));
    draw(ELS[0]); bindPeek();
  } });
  const ELS = Object.keys(EL);
  const bindPeek = () => BB.$$('#main [data-peek]').forEach(x => x.addEventListener('click', e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); openCookie(x.dataset.peek, x); }));

  function summary(list, here) {
    const a = acct(), n = list.length, avg = list.reduce((s, c) => s + (+a[c.id].level || 1), 0) / Math.max(1, n);
    return `${here ? '' : '<header class="band-h"><h2>Your Cookies</h2><a class="link" href="#toa-collection">My Cookies</a></header>'}
    <div class="tally"><div class="tally-big"><b class="num">${n}</b><span>/ ${COOKIES.length}</span><small>Cookies owned</small><i><u style="width:${n / COOKIES.length * 100}%"></u></i></div>
      <div><b class="num">${n ? avg.toFixed(1) : '–'}</b><small>Average level</small></div><div><b class="num">${list.filter(c => (a[c.id].stars || 1) >= 5).length}</b><small>Fully promoted</small></div><a href="#toa-costumes"><b class="num">${Object.keys(costumesOwned()).length}</b><small>Costumes owned</small></a></div>`;
  }

  /* =========================================================== cookies: the counter */
  const GROUPS = [['rarity', 'Rarity'], ['element', 'Element'], ['role', 'Role'], ['new', 'Newest']];
  const endcap = (list, by) => {
    const key = by === 'element' ? 'role' : 'element', n = {}; list.forEach(c => { n[c[key]] = (n[c[key]] || 0) + 1; });
    const top = Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 4), mx = top[0]?.[1] || 1;
    return `<b class="ec-n num">${list.length}</b><div class="ec-b">${top.map(([k, v]) => `<span><em>${esc(key === 'role' ? ROLE[k]?.label : EL[k])}</em><i><u style="width:${v / mx * 100}%"></u></i><b class="num">${v}</b></span>`).join('')}</div>`;
  };
  route(/^toa-cookies$/, () => {
    const anyOwned = owned().length > 0, anyFav = FAV.list().length > 0;
    return BB.masthead('Cookies', 'Tap a Cookie for its skills, build and best teammates.', { count: COOKIES.length, side: `
      <label class="find">${icon('search')}<input id="ck-q" type="search" placeholder="Search by name or skill" aria-label="Search Cookies"></label>` }) + `
    <div class="rail"><div class="rail-in">${BB.segHtml('ck-by', GROUPS, 'rarity')}
      <div class="chips" id="ck-el"><button class="chip" data-v="">All elements</button>${ELS.map(e => `<button class="chip" data-v="${e}">${elIcon(e)}${esc(EL[e])} <sup class="num">${COOKIES.filter(c => c.element === e).length}</sup></button>`).join('')}</div>
      ${anyOwned || anyFav ? BB.segHtml('ck-own', [['all', 'All'], ...(anyFav ? [['fav', 'Favourites']] : []), ...(anyOwned ? [['owned', 'Mine'], ['missing', 'Not yet']] : [])], 'all') : ''}</div></div>
    <div class="rail loose"><div class="rail-in"><div class="chips" id="ck-role"><button class="chip" data-v="">All roles</button>${Object.entries(ROLE).map(([k, r]) => `<button class="chip" data-v="${k}">${esc(r.label)} <sup class="num">${COOKIES.filter(c => c.role === k).length}</sup></button>`).join('')}</div></div></div>
    <div id="ck-groups" class="lineup"></div>
    ${links([['#toa-gear', 'Gear guide: artifacts and equipment by element'], ['#toa-modes', 'Game modes guide']])}`;
  }, {
    title: 'Cookies', after() {
      const f = Object.assign({ q: '', el: '', role: '', own: 'all', by: 'rarity' }, ui('kfilters', {}));
      const pre = ui('kel', null); if (pre !== null) { f.el = pre; setUi('kel', null); }
      if (!BB.$(`#ck-own [data-v="${f.own}"]`)) f.own = 'all';
      BB.$('#ck-q').value = f.q;
      let order = [];
      const draw = () => {
        setUi('kfilters', f); BB.press('#ck-el', f.el); BB.press('#ck-role', f.role); BB.press('#ck-own', f.own); BB.press('#ck-by', f.by);
        const a = acct(), q = f.q.trim().toLowerCase();
        const list = newest.filter(c => (!q || (c.name + ' ' + c.skills.map(s => s.name).join(' ')).toLowerCase().includes(q)) && (!f.el || c.element === f.el) && (!f.role || c.role === f.role) && (f.own === 'all' || (f.own === 'fav' ? FAV.has(c.id) : (f.own === 'owned') === !!a[c.id]?.owned)));
        const pack = (title, g, note) => ({ title, note, items: g.map(c => seatOf(c, a)), ids: g.map(c => c.id), end: endcap(g, f.by) });
        const groups = f.by === 'element' ? ELS.map(e => pack(`${elIcon(e)}<span>${esc(EL[e])}</span>`, list.filter(c => c.element === e)))
          : f.by === 'role' ? Object.entries(ROLE).map(([k, r]) => pack(`<span>${esc(r.label)}</span>`, list.filter(c => c.role === k), esc(r.blurb)))
          : f.by === 'new' ? [pack('<span>Newest first</span>', list)] : RAR.map(r => pack(rarityImg(r), list.filter(c => c.rarity === r), f.role ? esc(ROLE[f.role].blurb) : ''));
        order = groups.flatMap(g => g.ids);
        BB.lineup(BB.$('#ck-groups'), { groups, minCols: innerWidth < 330 ? 2 : 3 });
      };
      BB.$('#ck-q').addEventListener('input', e => { f.q = e.target.value; draw(); });
      for (const [sel, k] of [['#ck-el', 'el'], ['#ck-role', 'role'], ['#ck-own', 'own'], ['#ck-by', 'by']]) BB.$(sel)?.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; f[k] = (k === 'el' || k === 'role') && f[k] === b.dataset.v ? '' : b.dataset.v; draw(); });
      BB.onSeat(BB.$('#ck-groups'), (id, s) => openCookie(id, s, order));
      draw(); if (f.el) BB.$('#ck-el [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    },
  });

  /* =========================================================== cookie page */
  const skillBlock = s => `<div class="card skill"><div class="hd"><span class="kind">${esc(s.label)}</span><h3>${esc(s.name)}</h3>${s.cd ? `<span class="tag">${icon('clock')} ${esc(s.cd)}</span>` : ''}</div>
    ${s.desc ? `<p>${rich(s.desc)}</p>` : ''}${effs(s)}</div>`;
  route(/^toa-cookie-([a-z0-9-]+)$/, ([, id]) => {
    const c = byId[id]; if (!c) return null;
    const m = mine(id), withArt = c.costumes.filter(o => o.cut?.art || o.cut?.img), log = c.log && (c.log.loves.length || c.log.likes.length);
    const tabs = [['build', 'Build'], ['skills', 'Skills'], ...(c.promotions.length ? [['promo', 'Promotions']] : []), ['fit', 'Good teammates'], ['yours', 'My Cookies'], ...(withArt.length ? [['outfits', 'Costumes']] : []), ['more', 'Details']];
    return `<section class="marquee"><div class="pat" aria-hidden="true"></div><div class="spot" aria-hidden="true"></div>${BB.backname(c.short, 'mq-word')}
        <div class="mq-in"><div class="mq-txt"><nav class="crumbs">${crumbs('<a href="#toa-cookies">Cookies</a>', esc(c.short))}</nav>
          <div class="row mq-tags">${rarityImg(c.rarity)}<span class="row" style="gap:6px">${elIcon(c.element)}${what(c)}</span><span class="tag">${esc(M.types[c.type] || cap(c.type))}</span>${isNew(c) ? '<span class="tag new">New</span>' : ''}</div>
          <div class="titlerow"><h1>${esc(c.name)}</h1>${favBtn(id)}</div>
          ${c.quote ? `<p class="quote">“${esc(c.quote)}”</p>` : ''}${c.story ? `<p class="story">${rich(c.story)}</p>` : ''}</div>
        <div class="mq-fig" id="ptf"></div></div>
        <div class="mq-dock"><div class="seg" id="ptk"><button data-k="art" aria-pressed="true">Illustration</button>${c.img.cut?.stand ? '<button data-k="stand" aria-pressed="false">In game</button>' : ''}</div></div></section>
      <nav class="jump" aria-label="On this page">${tabs.map(([k, l]) => `<button data-to="${k}">${esc(l)}</button>`).join('')}</nav>

      <section class="psec" id="s-build"><header><h2>Build</h2><p>Four pieces of equipment and one artifact.</p><a class="link small" href="#toa-gear">Gear guide</a></header>
        <div>${recipe(c)}${artifactBox(c.artifact)}
          <p class="small mute" style="margin-top:12px">${c.role === 'fighter' ? 'Fighters fill the Burst gauge, so stack ATK and CRIT.' : c.role === 'tagger' ? 'Taggers set up STRIKE damage, so they want ATK and elemental damage and to stay alive to keep tags up.' : 'Supports keep the party alive and buffed, so HP and DEF keep them in the fight long enough to recast.'} Picks here follow the wiki's signature artifacts and element sets.</p></div></section>
      <section class="psec" id="s-skills"><header><h2>Skills</h2></header><div class="stack">${skillsOf(c).map(skillBlock).join('') || '<p class="mute">Skills not on the wiki yet.</p>'}</div></section>
      ${c.promotions.length ? `<section class="psec" id="s-promo"><header><h2>Promotions</h2><p>Promoting a Cookie adds a star and unlocks these effects.</p></header><div>${rungs(c, m.owned ? m.stars || 1 : 0)}</div></section>` : ''}
      <section class="psec" id="s-fit"><header><h2>Good teammates</h2><p>Same element, covering the roles ${esc(c.short)} doesn't.</p><a class="btn sm" href="#toa-team" data-tadd="${c.id}">Build a party</a></header><div>${crewOf(T.partners(c, 4), 'data-peek')}</div></section>
      <section class="psec" id="s-yours"><header><h2>Your ${esc(c.short)}</h2></header><div id="mine">${mineForm(c, m)}</div></section>
      ${withArt.length ? `<section class="psec" id="s-outfits"><header><h2>Costumes</h2><a class="link small" href="#toa-costumes" data-tcookie="${c.id}">See all in Costumes</a></header><div id="cof"></div></section>` : ''}
      <section class="psec" id="s-more"><header><h2>Details</h2></header><div class="stack">
        <dl class="factgrid"><div><dt>Released</dt><dd>${BB.date(c.released)}</dd></div>${c.move ? `<div><dt>Movement speed</dt><dd>${c.move}</dd></div>` : ''}${c.ascension ? `<div><dt>Ascension bonus</dt><dd>${esc(c.ascension)}</dd></div>` : ''}${c.ko ? `<div><dt>Korean</dt><dd>${esc(c.ko)}</dd></div>` : ''}${c.va.ko ? `<div><dt>Korean VA</dt><dd>${esc(c.va.ko)}</dd></div>` : ''}${c.va.ja ? `<div><dt>Japanese VA</dt><dd>${esc(c.va.ja)}</dd></div>` : ''}</dl>
        ${log ? `<details class="more" open><summary>Favourite gifts</summary><dl class="kv small">${c.log.loves.length ? `<dt>Loves</dt><dd>${c.log.loves.map(esc).join(', ')}</dd>` : ''}${c.log.likes.length ? `<dt>Likes</dt><dd>${c.log.likes.map(esc).join(', ')}</dd>` : ''}${c.log.dislikes.length ? `<dt>Dislikes</dt><dd>${c.log.dislikes.map(esc).join(', ')}</dd>` : ''}${c.log.bonus['9'] ? `<dt>Affection bonus</dt><dd>Up to +${c.log.bonus['9'].hp} HP, +${c.log.bonus['9'].atk} ATK, +${c.log.bonus['9'].def} DEF</dd>` : ''}</dl></details>` : ''}
        ${c.changelog.length ? `<details class="more"><summary>Balance history</summary><div class="timeline">${c.changelog.map(e => `<div class="ev"><b>${esc(e.update)}</b> <span class="mute small">${BB.date(e.date)}</span><ul>${e.changes.map(ch => `<li>${rich(ch)}</li>`).join('')}</ul></div>`).join('')}</div></details>` : ''}
        ${c.trivia.length ? `<details class="more"><summary>Trivia and details</summary><ul class="prose">${c.trivia.map(x => `<li>${rich(x)}</li>`).join('')}</ul></details>` : ''}
        <p class="small mute">${madeBy(c.img.by)}. Skills and stats: <a class="link" href="${esc(c.wiki)}" target="_blank" rel="noopener">${esc(c.name)} on the Cookie Run Wiki</a>.</p></div></section>`;
  }, {
    title: ([, id]) => byId[id]?.name, after([, id]) {
      REC.push(id); bindFav(id); bindPeek(); BB.bindJump();
      const c = byId[id];
      BB.bindMarquee(k => ({ cut: k === 'art' ? artOf(c) : c.img.cut?.stand, name: c.name }));
      if (BB.$('#cof')) { const ids = c.costumes.map(o => o.id); BB.lineup(BB.$('#cof'), { groups: [{ items: c.costumes.map(o => costumeSeat(costumeById[o.id])), end: `<b class="ec-n num">${c.costumes.length}</b><small>Costumes</small>` }], min: 150, minCols: 2 }); bindCostumes(BB.$('#cof'), () => ids); }
      bindMine(c, BB.$('#mine'));
    },
  });

  /* =========================================================== costumes: the same counter */
  const oArt = o => o.cut?.art || o.cut?.img;
  const costumeSeat = (o, own = costumesOwned()) => ({ id: o.id, href: '#toa-costumes', name: o.name, back: o.cookie.short, cut: oArt(o), ghost: oArt(o) ? null : artOf(o.cookie), none: 'No picture released yet', cls: 'wear', own: !!own[o.id], ownLabel: `I have ${o.name}`,
    sub: `<span>${esc(o.cookie.short)}</span>`, tag: o.released && BB.daysSince(o.released) <= 30 ? 'New' : '' });
  function costumeView(id) {
    const o = costumeById[id]; if (!o) return null;
    const c = o.cookie, sibs = COSTUMES.filter(x => x.cookie === c && oArt(x)), own = costumesOwned(), near = COSTUMES.filter(x => x.cookie !== c && x.released && x.released === o.released).slice(0, 4);
    const looks = [['Illustration', o.cut?.art], ['In game', o.cut?.img], ['Original look', artOf(c)]].filter(x => x[1]).map(([label, cut]) => ({ label, cut }));
    return {
      name: o.name, back: c.short, looks: oArt(o) ? looks : [], ghost: oArt(o) ? null : artOf(c), strip: sibs.length > 1 ? { label: `${c.short}'s wardrobe`, items: sibs.map(x => ({ id: x.id, name: x.name, cut: oArt(x), go: true })) } : null,
      html: `<header class="th-h"><div class="row">${o.rarity ? rarityImg(o.rarity) : ''}${o.limited ? '<span class="tag">Limited</span>' : ''}</div><h2 id="th-name">${esc(o.name)}</h2>${o.story ? `<p class="lead story">${esc(o.story)}</p>` : ''}</header>
        <section class="minebox"><label class="switch"><input type="checkbox" data-m="oown" ${own[id] ? 'checked' : ''}><i></i><b>I have this costume</b></label></section>
        <dl class="factgrid"><div><dt>Cookie</dt><dd>${esc(c.name)}</dd></div><div><dt>Released</dt><dd>${o.released ? BB.date(o.released) : '—'}</dd></div><div><dt>Wardrobe</dt><dd>${c.costumes.filter(x => own[x.id]).length} / ${c.costumes.length}</dd></div></dl>
        <section><h3>Who's wearing it</h3><a class="led" href="#toa-cookie-${c.id}"><span class="seat-art">${BB.figure(artOf(c), '')}</span><div><h3>${esc(c.name)}</h3><p>${cap(c.rarity)} ${what(c)}</p><p>${esc(ROLE[c.role]?.blurb || '')}</p></div></a></section>
        ${near.length ? `<section><h3>Released the same day</h3>${BB.crew(near.map(x => ({ id: x.id, href: '#toa-costumes', name: x.name, sub: esc(x.cookie.short), cut: oArt(x) })))}</section>` : ''}
        <p class="small mute">Costumes are cosmetic: they never change stats.</p>
        <p class="small mute">${madeBy(o.by)}. Text: <a class="link" href="${esc(c.wiki)}/Costumes" target="_blank" rel="noopener">${esc(c.name)} costumes on the Cookie Run Wiki</a>. © Devsisters.</p>`,
      after(root) { root.querySelector('[data-m="oown"]').addEventListener('change', () => { toggleCostume(id); dispatchEvent(new Event('bb:outfits')); }); },
    };
  }
  const openCostume = (id, from, ids) => BB.theatre({ ids: ids || COSTUMES.map(o => o.id), id, from, view: costumeView, pre: x => costumeById[x] && oArt(costumeById[x]) });
  function bindCostumes(root, order, after) {
    root.addEventListener('click', e => { const t = e.target.closest('[data-own]'); if (!t) return; e.stopPropagation(); t.setAttribute('aria-pressed', toggleCostume(t.dataset.own)); after?.(); }, true);
    BB.onSeat(root, (id, s) => openCostume(id, s, order()));
  }
  const rars = ['epic', 'rare', 'common'].filter(r => COSTUMES.some(o => o.rarity === r));
  route(/^toa-costumes$/, () => BB.masthead('Costumes', 'Tap a costume to see it up close and compare it with the original look.', { count: COSTUMES.length, side: `<label class="find">${icon('search')}<input id="oq" type="search" placeholder="Search costumes or Cookies" aria-label="Search costumes"></label>` }) + `
    <div class="tally one" id="otally"></div>
    <div class="rail"><div class="rail-in">${BB.segHtml('oby', [['rarity', 'Rarity'], ['cookie', 'Cookie'], ['new', 'Newest']], 'rarity')}
      <div class="chips" id="orar"><button class="chip" data-v="">All rarities</button>${rars.map(r => `<button class="chip" data-v="${r}" aria-label="${cap(r)}">${rarityImg(r)}</button>`).join('')}</div>
      ${BB.segHtml('oown', [['all', 'All'], ['owned', 'Mine'], ['missing', 'Not yet']], 'all')}</div></div>
    <div id="ogrid" class="lineup"></div>`, {
    title: 'Costumes', after() {
      const f = Object.assign({ q: '', rar: '', own: 'all', by: 'rarity' }, ui('ofilters', {})); delete f.ck;
      const pre = ui('ocookie', ''); if (pre) { f.q = byId[pre]?.short || ''; f.rar = ''; f.own = 'all'; setUi('ocookie', ''); }
      BB.$('#oq').value = f.q; let order = [];
      const tally = () => { const n = Object.keys(costumesOwned()).filter(x => costumeById[x]).length; BB.$('#otally').innerHTML = `<div class="tally-big"><b class="num">${n}</b><span>/ ${COSTUMES.length}</span><small>Costumes owned</small><i><u style="width:${n / COSTUMES.length * 100}%"></u></i></div>`; };
      const draw = () => {
        setUi('ofilters', f); BB.press('#orar', f.rar); BB.press('#oown', f.own); BB.press('#oby', f.by);
        const own = costumesOwned(), q = f.q.trim().toLowerCase(), byDate = (a, b) => (b.released || '').localeCompare(a.released || '');
        const list = COSTUMES.filter(o => (!q || (o.name + ' ' + o.cookie.name).toLowerCase().includes(q)) && (!f.rar || o.rarity === f.rar) && (f.own === 'all' || (f.own === 'owned') === !!own[o.id])).sort((a, b) => (!a.cut?.art - !b.cut?.art) || byDate(a, b));
        const pack = (title, g) => ({ title, ids: g.map(o => o.id), items: g.map(o => costumeSeat(o, own)), end: `<b class="ec-n num">${g.filter(o => own[o.id]).length}/${g.length}</b><small>Costumes owned</small>` });
        const rest = list.filter(o => !rars.includes(o.rarity));
        const groups = f.by === 'cookie' ? [...new Set(list.map(o => o.cookie))].sort((a, b) => a.name.localeCompare(b.name)).map(c => pack(`<span>${esc(c.short)}</span>`, list.filter(o => o.cookie === c)))
          : f.by === 'new' ? [pack('<span>Newest first</span>', [...list].sort(byDate))] : [...rars.map(r => pack(rarityImg(r), list.filter(o => o.rarity === r))), pack('<span>Other</span>', rest)];
        order = groups.flatMap(g => g.ids);
        BB.lineup(BB.$('#ogrid'), { groups, min: 176, minCols: 2 }); tally();
      };
      BB.$('#oq').addEventListener('input', e => { f.q = e.target.value; draw(); });
      for (const [sel, k] of [['#orar', 'rar'], ['#oown', 'own'], ['#oby', 'by']]) BB.$(sel).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; f[k] = b.dataset.v; draw(); });
      bindCostumes(BB.$('#ogrid'), () => order, () => f.own === 'all' ? tally() : draw());
      BB.live('bb:outfits', draw);
      draw();
      const focus = ui('ofocus', ''); if (focus) { setUi('ofocus', ''); openCostume(focus, null, order); }
    },
  });

  /* =========================================================== teams: the arena */
  route(/^toa-team$/, () => BB.masthead('Teams', 'Choose a mode and element, fill the stage, read the score.') + `
    <div class="rail"><div class="rail-in">${BB.segHtml('tmode', M.modes.map(m => [m.id, esc(m.name)]), 'story')}
      <div class="chips" id="tel"><button class="chip" data-v="">Any element</button>${ELS.map(e => `<button class="chip" data-v="${e}">${elIcon(e)}${esc(EL[e])}</button>`).join('')}</div></div></div>
    <div id="tstage"></div>
    <div class="tbar"><button class="btn primary" id="tauto">${icon('wand')} Pick the best party for me</button><label class="switch"><input type="checkbox" id="town"><i></i><span>Only Cookies I have</span></label><span class="grow"></span><button class="btn" id="tcopy">${icon('copy')} Copy this party</button><button class="btn" id="tclear">Clear</button></div>
    <div id="tscore" class="verdict"></div>
    <section class="band"><header class="band-h"><h2>Choose your Cookies</h2><label class="find">${icon('search')}<input id="tq" type="search" placeholder="Search Cookies" aria-label="Search Cookies"></label></header><p class="hint" id="tsort"></p><div id="tpick" class="lineup"></div></section>`, {
    title: 'Teams', after() {
      const st = Object.assign({ ids: [], mode: 'story', els: [], own: false }, store.get(TKEY, {}));
      if (!M.modes.some(m => m.id === st.mode)) st.mode = 'story';
      const mode = () => M.modes.find(m => m.id === st.mode), pool = () => (st.own ? owned() : COOKIES).map(c => c.id);
      BB.$('#town').checked = st.own;
      const draw = () => {
        const m = mode(), n = m.size, p = pool();
        st.ids = st.ids.filter(i => byId[i]).slice(0, n); store.set(TKEY, st);
        BB.press('#tmode', st.mode);
        BB.$$('#tel button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v ? st.els.includes(b.dataset.v) : !st.els.length));
        const elHelp = { daily: `Today's element rotates daily: ${M.riftCycle.map(e => EL[e] || 'All').join(' → ')}. Pick today's.`, weekly: 'Pick this week\'s two recommended elements (they change every Wednesday).', stage: 'Pick the element the stage recommends.' }[m.el];
        const s = T.teamScore(st.ids, n, st.els);
        BB.$('#tstage').innerHTML = BB.arena({ cls: 'tall', big: st.ids.length ? s.total : '', pick: true, slots: Array.from({ length: n }, (_, i) => { const c = byId[st.ids[i]]; return c ? { id: c.id, href: `#toa-cookie-${c.id}`, name: c.short, sub: what(c), cut: artOf(c), x: true } : null; }),
          note: `<p><b>${esc(m.name)}</b> ${esc(m.tip)} ${esc(elHelp || '')} <a class="link" href="#toa-modes">All modes</a></p>` });
        BB.$('#tcopy').disabled = BB.$('#tclear').disabled = !st.ids.length;
        BB.$('#tscore').innerHTML = st.ids.length ? `<div class="v-score"><b class="num">${s.total}</b><span>${s.total >= 85 ? 'Excellent' : s.total >= 70 ? 'Strong' : s.total >= 50 ? 'Okay' : 'Needs work'}</span></div>
          <div class="v-bars">${BB.meter('Roles covered', s.parts.roles, s.parts.roles / 40 * 100, '/ 40')}${BB.meter('Element match', s.parts.element, s.parts.element / 35 * 100, '/ 35')}${BB.meter('Cookie strength', s.parts.strength, s.parts.strength / 25 * 100, '/ 25')}</div>
          <ul class="v-notes">${s.notes.map(([k, t]) => `<li>${icon(k === 'good' ? 'check' : 'info')}<span>${esc(t)}</span></li>`).join('')}</ul>` : '';
        const q = (BB.$('#tq').value || '').toLowerCase(), full = st.ids.length >= n;
        const val = Object.fromEntries(COOKIES.map(c => [c.id, full || st.ids.includes(c.id) ? 0 : T.teamScore([...st.ids, c.id], n, st.els).total]));
        const list = COOKIES.filter(c => !q || c.name.toLowerCase().includes(q)).sort((a, b) => (T.matches(b, st.els) - T.matches(a, st.els)) || val[b.id] - val[a.id] || T.strength(b) - T.strength(a));
        BB.$('#tsort').textContent = full ? 'The stage is full. Remove a Cookie to swap it.' : 'Sorted by the score your team would reach.';
        BB.lineup(BB.$('#tpick'), { cls: 'mini', min: 118, groups: [{ items: list.map(c => ({ ...seatOf(c), tag: '', hint: '', sub: `${elIcon(c.element)}<span>${esc(ROLE[c.role]?.label)}</span>`, pressed: st.ids.includes(c.id), cls: st.ids.includes(c.id) ? 'on' : '', dim: !p.includes(c.id) || (full && !st.ids.includes(c.id)) })), end: `<b class="ec-n num">${list.length}</b><small>Cookies</small>` }] });
      };
      const toggle = id => { if (st.ids.includes(id)) st.ids = st.ids.filter(x => x !== id); else if (st.ids.length < mode().size && pool().includes(id)) st.ids = [...st.ids, id]; else return; draw(); };
      const toStage = () => BB.$('#tstage').scrollIntoView({ behavior: 'smooth', block: 'center' });
      BB.$('#tstage').addEventListener('click', e => {
        const r = e.target.closest('[data-rm]'); if (r) { e.stopPropagation(); return toggle(r.dataset.rm); }
        if (e.target.closest('[data-pick]')) BB.$('#tpick').scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
      BB.onSeat(BB.$('#tstage'), (id, s) => openCookie(id, s, st.ids));
      BB.onSeat(BB.$('#tpick'), id => toggle(id));
      BB.$('#tmode').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st.mode = b.dataset.v; if (mode().el !== 'weekly') st.els = st.els.slice(0, 1); draw(); });
      BB.$('#tel').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const v = b.dataset.v; if (!v) st.els = []; else if (st.els.includes(v)) st.els = st.els.filter(x => x !== v); else st.els = mode().el === 'weekly' ? [...st.els, v].slice(-2) : [v]; draw(); });
      BB.$('#tauto').addEventListener('click', () => { const p = pool(); if (!p.length) { BB.toast('Tick some Cookies in My Cookies first'); return; } st.ids = T.bestTeam(p, mode().size, st.els); draw(); toStage(); });
      BB.$('#tclear').addEventListener('click', () => { st.ids = []; draw(); });
      BB.$('#town').addEventListener('change', e => { st.own = e.target.checked; if (st.own) st.ids = st.ids.filter(i => pool().includes(i)); draw(); });
      BB.$('#tq').addEventListener('input', draw);
      BB.$('#tcopy').addEventListener('click', () => { const m = mode(); BB.copy(`${m.name}${st.els.length ? ' (' + st.els.map(e => EL[e]).join(', ') + ')' : ''}: ${st.ids.map(i => byId[i].name).join(', ')}`, 'Party copied'); });
      draw();
    },
  });

  /* =========================================================== game modes */
  route(/^toa-modes$/, () => BB.masthead('Game modes', 'What each mode asks of your party, and which elements it rewards.', { crumbs: crumbs('<a href="#toa-team">Teams</a>', 'Game modes') }) + `
    ${M.modes.map(m => `<section class="psec"><header><h2>${esc(m.name)}</h2><p>${m.size} Cookie${m.size > 1 ? 's' : ''}</p><a class="btn sm" href="#toa-team" data-tmode="${m.id}">Build a party</a></header>
      <div class="modebody"><div><p class="lead">${esc(m.blurb)}</p><p>${esc(m.tip)}</p></div>${m.img && D.promo?.[m.img] ? `<div class="mimg">${img(D.promo[m.img], '')}</div>` : ''}</div></section>`).join('')}
    <section class="band"><header class="band-h"><h2>More modes</h2></header><div class="spells">${M.guide.map(g => `<div class="spellrow" style="grid-template-columns:minmax(0,1fr)"><div><b>${esc(g.name)}</b> <span class="tag">${esc(g.unlock)}</span><p>${esc(g.text)}</p></div></div>`).join('')}</div></section>
    <p class="small mute" style="margin-top:24px">Source: <a class="link" href="${esc(M.sources.wiki.url)}" target="_blank" rel="noopener">Cookie Run Wiki</a>.</p>`, { title: 'Game modes' });

  /* =========================================================== gear guide */
  route(/^toa-gear$/, () => {
    const sig = COOKIES.filter(c => c.artifact).sort((a, b) => a.name.localeCompare(b.name));
    return BB.masthead('Gear guide', 'Each Cookie wears four pieces of equipment and one artifact. Use the equipment set of the Cookie\'s element, and its signature artifact if it has one.', { crumbs: crumbs('<a href="#toa-cookies">Cookies</a>', 'Gear guide') }) + `
    ${ELS.filter(e => sets(e).length).map(e => `<section class="psec"><header><h2 class="row" style="gap:10px">${elIcon(e)}${esc(EL[e])}</h2></header><div class="grid g2">${sets(e).map(s => `<div class="stack" style="gap:8px"><b>${esc(s.name)}</b><div class="gearrow">${s.pieces.map(p => `<span title="${esc(p.name)}">${img(p.img, p.name)}</span>`).join('')}</div><span class="small mute">${s.pieces.map(p => esc(p.name)).join(' · ')}</span></div>`).join('')}</div></section>`).join('')}
    <section class="band"><header class="band-h"><h2>Signature artifacts</h2><label class="find">${icon('search')}<input id="aq" type="search" placeholder="Find a Cookie or artifact" aria-label="Find a Cookie or artifact"></label></header>
      <div class="ledger two" id="atb">${sig.map(c => `<a class="led" href="#toa-cookie-${c.id}" data-peek="${c.id}" data-s="${esc((c.name + ' ' + c.artifact.name).toLowerCase())}"><span class="seat-art">${BB.figure(artOf(c), '')}</span><div><h3>${esc(c.artifact.name)}</h3><p>${esc(c.short)} · ${esc(c.artifact.stat)} ${esc(c.artifact.value)}</p>${rarityImg(c.artifact.rarity)}</div></a>`).join('')}</div></section>
    <p class="small mute" style="margin-top:24px">Source: Cookie Run Wiki artifact and element pages.</p>`;
  }, { title: 'Gear guide', after() { bindPeek(); BB.$('#aq').addEventListener('input', e => { const q = e.target.value.toLowerCase(); BB.$$('#atb [data-s]').forEach(r => r.hidden = !!q && !r.dataset.s.includes(q)); }); } });

  /* =========================================================== my cookies: tick them on the counter */
  function advice(list) {
    const a = acct();
    const promote = list.filter(c => (a[c.id].stars || 1) < 5).map(c => ({ c, p: c.promotions.find(x => x.stars === (a[c.id].stars || 1) + 1) })).filter(x => x.p)
      .sort((x, y) => T.strength(y.c) - T.strength(x.c)).slice(0, 4);
    const have = new Set(list.map(c => c.id));
    const gaps = ELS.map(e => ({ e, n: list.filter(c => c.element === e).length })).sort((x, y) => x.n - y.n);
    const want = gaps.slice(0, 4).map(g => COOKIES.filter(c => c.element === g.e && !have.has(c.id)).sort((x, y) => T.strength(y) - T.strength(x))[0]).filter(Boolean);
    const row = (c, line) => `<a class="led" href="#toa-cookie-${c.id}" data-peek="${c.id}"><span class="seat-art">${BB.figure(artOf(c), '')}</span><div><h3>${esc(c.short)}</h3><p>${line}</p></div></a>`;
    return `<section class="band"><header class="band-h"><h2>Promote these next</h2></header>${promote.length ? `<div class="ledger two">${promote.map(({ c, p }) => row(c, `${'★'.repeat(p.stars)} ${esc(p.name)}`)).join('')}</div>` : '<p class="mute">Everything you own is fully promoted.</p>'}</section>
      ${want.length ? `<section class="band"><header class="band-h"><h2>Worth getting</h2><p>Your thinnest elements: ${gaps.slice(0, 3).map(g => `${esc(EL[g.e])} (${g.n})`).join(', ')}.</p></header><div class="ledger two">${want.map(c => row(c, `${cap(c.rarity)} ${what(c)}`)).join('')}</div></section>` : ''}`;
  }
  route(/^toa-collection$/, () => BB.masthead('My Cookies', 'Tap every Cookie you have, then set its stars with − and +. Levels and skills are on each Cookie\'s page.', { side: `<a class="btn" href="#account">${icon('user')} Account and backup</a>` }) + `
    <div id="csum"></div>
    <div class="rail"><div class="rail-in">${BB.segHtml('cshow', [['all', 'All'], ['owned', 'Mine'], ['missing', 'Not yet']], 'all')}
      <label class="find">${icon('search')}<input id="cq" type="search" placeholder="Find a Cookie" aria-label="Find a Cookie"></label></div></div>
    <div id="cgrid" class="lineup collect"></div><div id="cadv"></div>`, {
    title: 'My Cookies', after() {
      let show = 'all';
      const sum = () => { const l = owned(); BB.$('#csum').innerHTML = summary(l, true); BB.$('#cadv').innerHTML = l.length ? advice(l) : ''; BB.$$('#cadv [data-peek]').forEach(x => x.addEventListener('click', e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); openCookie(x.dataset.peek, x); })); };
      const lab = m => m?.owned ? `<span class="stepper"><button data-lv="-1" aria-label="Remove a star" ${(m.stars || 1) <= 1 ? 'disabled' : ''}>−</button><b class="num">${m.stars || 1}★</b><button data-lv="1" aria-label="Add a star" ${(m.stars || 1) >= 5 ? 'disabled' : ''}>+</button></span>` : '<span class="stepper off">Not yet</span>';
      const count = r => { const a = acct(), all = COOKIES.filter(c => c.rarity === r); return `${all.filter(c => a[c.id]?.owned).length} / ${all.length}`; };
      const draw = () => {
        const a = acct(), q = BB.$('#cq').value.toLowerCase();
        const list = newest.filter(c => (!q || c.name.toLowerCase().includes(q)) && (show === 'all' || (show === 'owned') === !!a[c.id]?.owned));
        BB.lineup(BB.$('#cgrid'), { min: 150, groups: RAR.map(r => { const g = list.filter(c => c.rarity === r); return { title: rarityImg(r), note: `<b class="num">${count(r)}</b>`, items: g.map(c => ({ ...seatOf(c, a), hint: '', tag: '', sub: `${elIcon(c.element)}<span>${esc(ROLE[c.role]?.label)}</span>`, dim: !a[c.id]?.owned, pressed: !!a[c.id]?.owned, extra: lab(a[c.id]) })), end: endcap(g, 'rarity') }; }), minCols: innerWidth < 330 ? 2 : 3 });
        sum();
      };
      BB.$('#cgrid').addEventListener('click', e => {
        const s = e.target.closest('[data-id]'); if (!s) return; const id = s.dataset.id, m = mine(id), st = e.target.closest('[data-lv]');
        if (st) setMine(id, { owned: true, stars: Math.min(5, Math.max(1, (m.stars || 1) + +st.dataset.lv)) });
        else if (e.target.closest('[data-hit]')) { e.preventDefault(); setMine(id, { owned: !m.owned }); } else return;
        if (!st && show !== 'all') return draw();
        const now = mine(id); s.classList.toggle('dim', !now.owned); s.querySelector('.hit').setAttribute('aria-pressed', !!now.owned); s.querySelector('.stepper').outerHTML = lab(now);
        const n = s.closest('.shelf').querySelector('.shelf-h p b'); if (n) n.textContent = count(byId[id].rarity);
        sum();
      });
      BB.$('#cq').addEventListener('input', draw);
      BB.$('#cshow').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; show = b.dataset.v; BB.press('#cshow', show); draw(); });
      draw();
    },
  });

  /* ---------- links that carry a choice to the next page ---------- */
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-el]'); if (el) setUi('kel', el.dataset.el);
    const tc = e.target.closest('[data-tcookie]'); if (tc) setUi('ocookie', tc.dataset.tcookie);
    const tf = e.target.closest('[data-tfocus]'); if (tf) setUi('ofocus', tf.dataset.tfocus);
    const tm = e.target.closest('[data-tmode]'); if (tm) { const st = store.get(TKEY, {}); if (st.mode !== tm.dataset.tmode) st.ids = []; st.mode = tm.dataset.tmode; store.set(TKEY, st); }
    const ta = e.target.closest('[data-tadd]'); if (ta) { const c = byId[ta.dataset.tadd]; const st = Object.assign({ mode: 'story', own: false }, store.get(TKEY, {})); const n = M.modes.find(m => m.id === st.mode)?.size || 3; st.els = [c.element]; st.ids = T.bestTeam(COOKIES.map(x => x.id), n, st.els, [c.id]); store.set(TKEY, st); }
  }, true);

  BB.searchIndex = (BB.searchIndex || []).concat(
    COOKIES.map(c => ({ label: c.name, sub: `Tower of Adventures · ${EL[c.element]} ${ROLE[c.role]?.label}`, href: '#toa-cookie-' + c.id, img: c.img.head, extra: c.skills.map(s => s.name).join(' ') + (c.artifact ? ' ' + c.artifact.name : '') })),
    COSTUMES.map(o => ({ label: o.name, sub: `Costume · ${o.cookie.short} (Tower of Adventures)`, href: '#toa-costumes', img: o.cut?.art?.src || o.cookie.img.head, tfocus: o.id })));
})();
