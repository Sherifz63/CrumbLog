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

  /* ---------- figures (no icons: Cookies and costumes always show their art) ---------- */
  const CARD = { hw: 1, area: .78, zmax: 1.12 };
  const NOART = (c, label = 'Art not on the wiki yet') => `<div class="noart"><b>${esc(c.short)}</b><span>${label}</span></div>`;
  const fig = (cut, alt, opt) => BB.art(cut, alt, opt);
  const nameSide = cut => cut && cut.fx < .5 ? 'r' : '';
  const thumb = (cut, alt) => `<span class="frame thumb">${fig(cut, alt, { hw: 1, area: .9, zmax: 1 })}</span>`;
  const replay = el => { el.classList.remove('anim'); void el.offsetWidth; el.classList.add('anim'); };
  let repaint = null;
  addEventListener('resize', () => { clearTimeout(repaint?.t); if (repaint) repaint.t = setTimeout(() => repaint?.(), 120); });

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
  const elIcon = e => D.elementIcons?.[e] ? `<img class="elimg" src="${esc(D.elementIcons[e])}" alt="">` : '';
  const element = e => `<span class="pill">${elIcon(e)}${esc(EL[e] || cap(e))}</span>`;
  const role = r => `<span class="pill" title="${esc(ROLE[r]?.blurb || '')}">${esc(ROLE[r]?.label || cap(r))}</span>`;
  const ck = (c, sub, cls = '') => `<a class="ck ${cls}" href="#toa-cookie-${c.id}">${img(c.img.head, '')}<div><b>${esc(c.name)}</b>${sub ? `<span>${sub}</span>` : ''}</div></a>`;
  const isNew = c => BB.daysSince(c.released) <= 45;
  const head = (title, sub, crumbs) => `<header class="pagehead">${crumbs ? `<nav class="crumbs">${crumbs}</nav>` : ''}<h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</header>`;
  const crumbs = (...parts) => [`<a href="#toa">Home</a>`, ...parts].join('<span>/</span>');
  const links = list => `<p class="links">${list.map(([h, t, attrs = '']) => `<a href="${h}" ${attrs}>${esc(t)} ${icon('arrow')}</a>`).join('')}</p>`;
  const elChips = (id, cur, withAll) => `<div class="chips" id="${id}">${withAll ? `<button class="chip" data-v="" aria-pressed="${!cur}">All elements</button>` : ''}${Object.keys(EL).map(e => `<button class="chip" data-v="${e}" aria-pressed="${cur === e}">${elIcon(e)}${esc(EL[e])}</button>`).join('')}</div>`;
  const sets = e => D.equipment?.[e] || [];

  const cookieCard = (c, i, a) => { const m = a[c.id]; return `<a class="kcard" href="#toa-cookie-${c.id}" style="--i:${i}">
    ${BB.kart(c.img.cut?.art || c.img.cut?.stand, c.name, { fallback: NOART(c) })}
    <div class="kbadges">${isNew(c) ? '<span class="tag new">New</span>' : ''}${m?.owned ? `<span class="tag own">${'★'.repeat(m.stars || 1)}</span>` : ''}</div>
    <div class="kmeta"><b>${esc(c.name)}</b><span>${elIcon(c.element)}<i>${esc(EL[c.element])} ${esc(ROLE[c.role]?.label)}</i></span></div></a>`; };

  const FAV = BB.favs('toa'), REC = BB.recent('toa');
  const returning = () => owned().length > 0 || FAV.list().length > 0 || REC.list().length > 0;
  const favBtn = id => `<button class="iconbtn favbtn" id="favbtn" aria-pressed="${FAV.has(id)}" title="${FAV.has(id) ? 'Remove from favourites' : 'Add to favourites'}" aria-label="${FAV.has(id) ? 'Remove from favourites' : 'Add to favourites'}">${icon('star')}</button>`;
  const bindFav = id => BB.$('#favbtn')?.addEventListener('click', e => { const on = FAV.toggle(id), b = e.currentTarget; b.setAttribute('aria-pressed', on); b.title = b.ariaLabel = on ? 'Remove from favourites' : 'Add to favourites'; BB.toast(on ? 'Added to favourites' : 'Removed from favourites'); });
  function dash() {
    const a = acct(), list = owned(), cards = ids => ids.map(id => byId[id]).filter(Boolean).slice(0, 10).map((c, i) => cookieCard(c, i, a));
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
      ['#toa-team', 'Build a party', 'Pick a mode and its element, then add Cookies, or let Batchbook find the best party from the Cookies you have.', 'Build a party'],
      ['#toa-collection', 'Track your Cookies', 'Tick the Cookies you have with their level and stars. Everything is saved to your Batchbook account.', 'Add my Cookies'],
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
    if (returning()) return show + `${dash()}<details class="more sec"><summary>New to Batchbook? Quick guide</summary>${stepsHtml}</details>` + rest();
    if (show) return show + `<section class="sec"><header><h2>New here? Start with these</h2><p>Every Cookie in Tower of Adventures: skills, promotions, signature artifacts, gear by element and the party that suits each mode.</p></header>${stepsHtml}</section>` + rest();
    return `
    <section class="hero">
      <div class="in">
        <div class="row"><span class="tag">CookieRun: Tower of Adventures</span>${D.version ? `<span class="tag">Version ${esc(D.version)}</span>` : ''}</div>
        <h1>Climb the Tower with the right party.</h1>
        <p>Every Cookie in Tower of Adventures: skills, promotions, signature artifacts, gear by element and the party that suits each mode.</p>
        <div class="row"><a class="btn primary" href="#toa-cookies">Browse Cookies</a><a class="btn" href="#toa-team">Build a party</a></div>
      </div>
      <div class="stage" aria-hidden="true">${BB.os?.trio ? BB.os.trio(newest.slice(0, 3)) : ''}</div>
    </section>
    <section class="sec"><header><h2>New here? Start with these</h2></header>${stepsHtml}</section>` + rest();
    function rest() { return `
    <section class="sec"><header><h2>Cookies by element</h2><p>Most stages and modes recommend an element. Matching Cookies hit harder.</p></header>
      <div class="tiles">${Object.keys(EL).map(e => `<a class="tile" href="#toa-cookies" data-el="${e}"><b class="row" style="gap:8px">${elIcon(e)}${COOKIES.filter(c => c.element === e).length}</b><span>${esc(EL[e])} Cookies →</span></a>`).join('')}</div></section>
    ${list.length ? `<section class="sec">${summary(list)}</section>` : ''}`; }
  }, { title: 'Tower of Adventures' });

  function summary(list, here) {
    const a = acct();
    const avg = list.reduce((s, c) => s + (+a[c.id].level || 1), 0) / list.length;
    return `<header style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:14px;flex-wrap:wrap;gap:8px"><h2>Your Cookies</h2>${here ? '' : '<a class="link small" href="#toa-collection">Open My Cookies →</a>'}</header>
    <div class="tiles"><div class="tile"><b>${list.length}/${COOKIES.length}</b><span>Cookies owned</span></div><div class="tile"><b>${avg.toFixed(1)}</b><span>Average level</span></div>
    <div class="tile"><b>${list.filter(c => (a[c.id].stars || 1) >= 5).length}</b><span>Fully promoted</span></div><a class="tile" href="#toa-costumes"><b>${Object.keys(costumesOwned()).length}/${COSTUMES.length}</b><span>Costumes owned →</span></a></div>`;
  }

  /* =========================================================== cookies */
  route(/^toa-cookies$/, () => head('Cookies', `All ${COOKIES.length} Cookies, grouped by their in-game rarity. Filter by element or role, then tap a Cookie to see how to build it.`) + `
    <div class="toolbar"><input id="kq" class="input" type="search" placeholder="Search by name or skill" aria-label="Search Cookies">
      ${owned().length || FAV.list().length ? `<div class="seg" id="kown"><button data-v="all">All</button>${FAV.list().length ? `<button data-v="fav">${icon('star')} Favourites</button>` : ''}${owned().length ? '<button data-v="owned">Mine</button><button data-v="missing">Not yet</button>' : ''}</div>` : ''}</div>
    <div class="toolbar">${elChips('kel', '', true)}</div>
    <div class="toolbar"><div class="chips" id="krole"><button class="chip" data-v="">All roles</button>${Object.entries(ROLE).map(([k, r]) => `<button class="chip" data-v="${k}">${esc(r.label)}</button>`).join('')}</div><span class="small mute" id="krhint"></span></div>
    <div id="kgrid"></div>
    ${links([['#toa-gear', 'Gear guide: artifacts and equipment by element'], ['#toa-modes', 'Game modes guide']])}`, {
    title: 'Cookies', after() {
      const f = Object.assign({ q: '', el: '', role: '', own: 'all' }, ui('kfilters', {}));
      const pre = ui('kel', null); if (pre !== null) { f.el = pre; setUi('kel', null); }
      const press = (sel, v) => BB.$$(sel + ' button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
      if (!BB.$(`#kown [data-v="${f.own}"]`)) f.own = 'all';
      BB.$('#kq').value = f.q;
      const draw = () => {
        setUi('kfilters', f); press('#kel', f.el); press('#krole', f.role); press('#kown', f.own);
        BB.$('#krhint').textContent = f.role ? ROLE[f.role].blurb : '';
        const a = acct(), q = f.q.trim().toLowerCase();
        const list = COOKIES.filter(c => (!q || (c.name + ' ' + c.skills.map(s => s.name).join(' ')).toLowerCase().includes(q)) && (!f.el || c.element === f.el) && (!f.role || c.role === f.role) && (f.own === 'all' || (f.own === 'fav' ? FAV.has(c.id) : (f.own === 'owned') === !!a[c.id]?.owned)));
        let i = 0;
        BB.$('#kgrid').innerHTML = RAR.map(r => { const g = list.filter(c => c.rarity === r).sort((x, y) => (y.released || '').localeCompare(x.released || '')); return g.length ? `<section class="rgroup"><h2>${rarityImg(r)} <span class="mute small">${g.length}</span></h2><div class="cgrid">${g.map(c => cookieCard(c, i++, a)).join('')}</div></section>` : ''; }).join('') || '<p class="empty">No Cookies match. Try another filter.</p>';
      };
      BB.$('#kq').addEventListener('input', e => { f.q = e.target.value; draw(); });
      for (const [sel, k] of [['#kel', 'el'], ['#krole', 'role'], ['#kown', 'own']]) BB.$(sel)?.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; f[k] = b.dataset.v; draw(); });
      draw();
    },
  });

  /* =========================================================== cookie page */
  const SK_ORDER = ['passive', 'basic', 'charge', 'enhanced', 'special', 'special2', 'ultimate', 'extra', 'chain', 'dash'];
  const skillBlock = s => `<div class="card skill"><div class="hd"><span class="kind">${esc(s.label)}</span><h3>${esc(s.name)}</h3>${s.cd ? `<span class="tag">${icon('clock')} ${esc(s.cd)}</span>` : ''}</div>
    ${s.desc ? `<p>${rich(s.desc)}</p>` : ''}${s.effects.length ? `<div class="eff">${s.effects.map(([l, v]) => `<span>${esc(l)} <b>${esc(v)}</b></span>`).join('')}</div>` : ''}</div>`;

  route(/^toa-cookie-([a-z0-9-]+)$/, ([, id]) => {
    const c = byId[id]; if (!c) return null;
    const m = mine(id), pals = T.partners(c, 4), art = c.artifact, gear = sets(c.element);
    const ult = c.skills.find(s => s.kind === 'ultimate'), sp = c.skills.find(s => s.kind === 'special');
    const withArt = c.costumes.filter(o => o.cut?.art || o.cut?.img);
    return `<div class="cd ${BB.artShape(c.img.cut?.art) === 'wide' ? 'wide' : ''}">
      <div class="portrait">
        <div class="vframe" id="ptf"></div>
        <div class="seg" id="ptk"><button data-k="art" aria-pressed="true">Illustration</button>${c.img.cut?.stand ? '<button data-k="stand" aria-pressed="false">In game</button>' : ''}</div>
        ${withArt.length ? `<div class="stack" style="gap:6px"><span class="small mute">Costumes · tap to try one on</span><div class="ostrip" id="pto"><button data-o="" aria-pressed="true" title="Default">${thumb(c.img.cut?.art || c.img.cut?.stand, c.short)}</button>${withArt.map(o => `<button data-o="${esc(o.id)}" aria-pressed="false" title="${esc(o.name)}">${thumb(o.cut?.art || o.cut?.img, o.name)}</button>`).join('')}</div><p class="small" id="pton" hidden></p></div>` : ''}
      </div>
      <div class="stack" style="gap:34px">
        <div class="stack">
          <nav class="crumbs">${crumbs('<a href="#toa-cookies">Cookies</a>', esc(c.short))}</nav>
          <div class="titlerow"><h1>${esc(c.name)}</h1>${favBtn(id)}</div>
          <div class="row">${rarity(c.rarity)}${element(c.element)}${role(c.role)}<span class="pill">${esc(M.types[c.type] || cap(c.type))}</span>${isNew(c) ? '<span class="tag new">New</span>' : ''}</div>
          ${c.quote ? `<p class="quote">“${esc(c.quote)}”</p>` : ''}
          <div class="glance">
            <div><span>Role</span><b>${esc(ROLE[c.role]?.label)}</b><p>${esc(ROLE[c.role]?.blurb || '')}</p></div>
            <div><span>Element</span><b class="row" style="gap:6px">${elIcon(c.element)}${esc(EL[c.element])}</b><p>Use it where ${esc(EL[c.element])} is recommended</p></div>
            <div><span>Artifact</span><b>${art ? esc(art.name) : 'No signature yet'}</b><p>${art ? `Signature · ${esc(art.stat)} ${esc(art.value)}` : 'Use a stat artifact for its role'}</p></div>
            <div><span>Team up with</span><b><a href="#toa-cookie-${pals[0].id}">${esc(pals[0].name)}</a></b><p>or ${pals.slice(1, 3).map(p => esc(p.short)).join(', ')}</p></div>
          </div>
          ${c.story ? `<p class="story">${rich(c.story)}</p>` : ''}
        </div>

        <section class="stack"><h2>How to build ${esc(c.short)}</h2>
          <p class="hint">Every Cookie wears four pieces of equipment (weapon, headwear, bodywear, legwear) and one artifact. <a class="link" href="#toa-gear">Gear guide</a></p>
          <div class="loadout">
            <div class="slot"><span>Artifact</span><b>${art ? esc(art.name) : 'Best stat artifact'}</b><span>${art ? 'Signature artifact' : 'No signature artifact yet'}</span></div>
            <div class="slot"><span>Equipment</span><b>${gear.length ? esc(gear[0].name) : `${esc(EL[c.element])} set`}</b><span>${gear.length > 1 ? `or ${gear.slice(1).map(g => esc(g.name)).join(', ')}` : `${esc(EL[c.element])} element set`}</span></div>
            <div class="slot"><span>Level skills first</span><b>${esc(c.role === 'support' ? ult?.name || 'Ultimate' : sp?.name || 'Special skill')}</b><span>then ${esc(c.role === 'support' ? sp?.name || 'Special skill' : ult?.name || 'Ultimate')}</span></div>
            <div class="slot"><span>Promote to</span><b>${c.promotions.some(p => p.stars === 4) ? '4 stars' : 'max stars'}</b><span>${esc(c.promotions.find(p => p.stars === 4)?.name || '')}</span></div>
          </div>
          ${art ? `<div class="card row" style="flex-wrap:nowrap;align-items:flex-start;gap:14px"><span class="spell">${img(art.img, '')}</span><div class="stack" style="gap:6px"><div class="row"><b>${esc(art.name)}</b>${rarity(art.rarity)}<span class="pill">${esc(art.stat)} ${esc(art.value)}</span></div><p class="small">${rich(art.ability.replace(/_%/g, '…%'))}</p>${art.ability.includes('_%') ? `<p class="small mute">…% depends on the artifact's level: <a class="link" href="${esc(art.wiki)}" target="_blank" rel="noopener">values on the wiki</a>.</p>` : ''}</div></div>` : ''}
          <p class="small mute">${c.role === 'fighter' ? 'Fighters fill the Burst gauge, so stack ATK and CRIT.' : c.role === 'tagger' ? 'Taggers set up STRIKE damage, so they want ATK and elemental damage and to stay alive to keep tags up.' : 'Supports keep the party alive and buffed, so HP and DEF keep them in the fight long enough to recast.'} Picks here follow the wiki's signature artifacts and element sets.</p>
        </section>

        <section class="stack"><h2>Skills</h2>${[...c.skills].sort((a, b) => SK_ORDER.indexOf(a.kind) - SK_ORDER.indexOf(b.kind)).map(skillBlock).join('') || '<p class="mute">Skills not on the wiki yet.</p>'}</section>

        ${c.promotions.length ? `<section class="stack"><h2>Promotions</h2><p class="hint">Promoting a Cookie adds a star and unlocks these effects.</p><div class="stack" style="gap:10px">${c.promotions.map(p => `<div class="card stack" style="gap:6px"><div class="row"><span class="tag">${'★'.repeat(p.stars)}</span><b>${esc(p.name)}</b></div><p class="small">${rich(p.desc)}</p></div>`).join('')}</div></section>` : ''}

        <section class="stack"><h2>Who ${esc(c.short)} works with</h2>
          <div class="card stack"><div class="stack" style="gap:8px">${pals.map(p => ck(p, `${esc(EL[p.element])} ${esc(ROLE[p.role]?.label)}`, 'sm')).join('')}</div>
          <p class="small mute">Same element, covering the roles ${esc(c.short)} doesn't. <a class="link" href="#toa-team" data-tadd="${c.id}">Build a party with ${esc(c.short)}</a></p></div></section>

        <section class="card stack" id="mine">
          <div class="row" style="justify-content:space-between"><h3>Your ${esc(c.short)}</h3><label class="row small"><input type="checkbox" id="m-own" ${m.owned ? 'checked' : ''}> I have this Cookie</label></div>
          <div class="grid g3" style="gap:12px">
            <label class="field">Level<input class="input" id="m-lv" type="number" min="1" max="99" inputmode="numeric" value="${esc(m.level || 1)}"></label>
            <label class="field">Stars (promotion)<select class="input" id="m-st">${[1, 2, 3, 4, 5].map(n => `<option value="${n}" ${(m.stars || 1) === n ? 'selected' : ''}>${'★'.repeat(n)}</option>`).join('')}</select></label>
            <label class="field">Skill level<input class="input" id="m-sk" type="number" min="1" max="12" inputmode="numeric" value="${esc(m.skill || 1)}"></label>
          </div>
          <p class="small mute" id="m-next"></p>
        </section>

        ${c.costumes.length ? `<section class="stack"><div class="row" style="justify-content:space-between"><h2>Costumes <span class="mute" style="font-size:16px">${c.costumes.length}</span></h2><a class="link small" href="#toa-costumes" data-tcookie="${c.id}">See all costumes</a></div><div class="costumes">${c.costumes.map(x => `<figure><a href="#toa-costumes" data-tfocus="${esc(x.id)}">${BB.kart(x.cut?.art || x.cut?.img, x.name, { fallback: NOART(c) })}</a><figcaption><b>${esc(x.name)}</b><span>${x.rarity ? rarityImg(x.rarity) : ''}</span></figcaption></figure>`).join('')}</div></section>` : ''}

        ${c.log && (c.log.loves.length || c.log.likes.length) ? `<details class="more"><summary>Favourite gifts</summary><dl class="kv small">${c.log.loves.length ? `<dt>Loves</dt><dd>${c.log.loves.map(esc).join(', ')}</dd>` : ''}${c.log.likes.length ? `<dt>Likes</dt><dd>${c.log.likes.map(esc).join(', ')}</dd>` : ''}${c.log.dislikes.length ? `<dt>Dislikes</dt><dd>${c.log.dislikes.map(esc).join(', ')}</dd>` : ''}${c.log.bonus['9'] ? `<dt>Affection bonus</dt><dd>Up to +${c.log.bonus['9'].hp} HP, +${c.log.bonus['9'].atk} ATK, +${c.log.bonus['9'].def} DEF</dd>` : ''}</dl></details>` : ''}
        ${c.changelog.length ? `<details class="more"><summary>Balance history <span class="mute small">${c.changelog.length} update${c.changelog.length > 1 ? 's' : ''}</span></summary><div class="timeline">${c.changelog.map(e => `<div class="ev"><b>${esc(e.update)}</b> <span class="mute small">${BB.date(e.date)}</span><ul>${e.changes.map(ch => `<li>${rich(ch)}</li>`).join('')}</ul></div>`).join('')}</div></details>` : ''}
        <details class="more"><summary>Trivia and details</summary><div class="stack"><dl class="kv small"><dt>Released</dt><dd>${BB.date(c.released)}</dd>${c.move ? `<dt>Movement speed</dt><dd>${c.move}</dd>` : ''}${c.ascension ? `<dt>Ascension bonus</dt><dd>${esc(c.ascension)}</dd>` : ''}${c.ko ? `<dt>Korean</dt><dd>${esc(c.ko)}</dd>` : ''}${c.va.ko ? `<dt>Korean VA</dt><dd>${esc(c.va.ko)}</dd>` : ''}${c.va.ja ? `<dt>Japanese VA</dt><dd>${esc(c.va.ja)}</dd>` : ''}</dl>${c.trivia.length ? `<ul class="prose">${c.trivia.map(x => `<li>${rich(x)}</li>`).join('')}</ul>` : ''}</div></details>
        <p class="small mute">${madeBy(c.img.by)}. Skills and stats: <a class="link" href="${esc(c.wiki)}" target="_blank" rel="noopener">${esc(c.name)} on the Cookie Run Wiki</a>.</p>
      </div></div>`;
  }, {
    title: ([, id]) => byId[id]?.name, after([, id]) {
      REC.push(id); bindFav(id);
      const c = byId[id], pv = { k: 'art', o: '' };
      const paint = animate => {
        const o = pv.o && costumeById[pv.o];
        const cut = o ? (pv.k === 'art' ? o.cut?.art || o.cut?.img : o.cut?.img || o.cut?.art) : (pv.k === 'art' ? c.img.cut?.art : c.img.cut?.stand);
        const f = BB.$('#ptf'); if (!f) return;
        const wide = f.closest('.cd').classList.contains('wide'), hw = f.clientHeight / f.clientWidth || 1.25, banner = wide && f.clientWidth > 640;
        f.innerHTML = cut ? BB.kart(cut, o ? o.name : c.name, { cls: 'big', min: .78, max: 1.7, eager: true, behind: `<span class="kname" aria-hidden="true">${esc(c.short)}</span>` }) : `<div class="kart none">${NOART(c)}</div>`;
        if (animate !== false) replay(f);
        const on = BB.$('#pton');
        if (on) { on.hidden = !o; if (o) on.innerHTML = `<b>${esc(o.name)}</b> ${o.rarity ? rarityImg(o.rarity) : ''} · <a class="link" href="#toa-costumes" data-tfocus="${esc(o.id)}">Details</a>`; }
      };
      paint(); repaint = () => paint(false);
      BB.$('#ptk').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; pv.k = b.dataset.k; BB.$$('#ptk button').forEach(x => x.setAttribute('aria-pressed', x === b)); paint(); });
      BB.$('#pto')?.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; pv.o = b.dataset.o; BB.$$('#pto button').forEach(x => x.setAttribute('aria-pressed', x === b)); paint(); });
      const next = () => {
        const m = mine(id), s = m.stars || 1, p = c.promotions.find(x => x.stars === s + 1);
        BB.$('#m-next').innerHTML = !m.owned ? 'Tick “I have this Cookie” to add it to your account.' : p ? `Next promotion (${'★'.repeat(s + 1)}): <b>${esc(p.name)}</b>` : 'Fully promoted.';
      };
      const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, parseInt(v, 10) || lo));
      BB.$('#m-own').onchange = e => { setMine(id, { owned: e.target.checked }); next(); };
      BB.$('#m-lv').onchange = e => { e.target.value = clamp(e.target.value, 1, 99); setMine(id, { level: +e.target.value, owned: true }); BB.$('#m-own').checked = true; next(); };
      BB.$('#m-st').onchange = e => { setMine(id, { stars: +e.target.value, owned: true }); BB.$('#m-own').checked = true; next(); };
      BB.$('#m-sk').onchange = e => { e.target.value = clamp(e.target.value, 1, 12); setMine(id, { skill: +e.target.value, owned: true }); BB.$('#m-own').checked = true; next(); };
      next();
    },
  });

  /* =========================================================== costumes */
  const costumeFig = o => {
    const a = o.cut?.art, m = o.cut?.img;
    if (!a && !m) return `<div class="kart none">${NOART(o.cookie)}</div>`;
    return BB.kart(a || m, o.name);
  };
  route(/^toa-costumes$/, () => {
    const rars = ['epic', 'rare', 'common'].filter(r => COSTUMES.some(o => o.rarity === r));
    return head('Costumes', `All ${COSTUMES.length} Tower of Adventures costumes with their official illustrations. Tap one for details and tick the ones you have. Costumes are cosmetic: they never change stats.`) + `
    <div class="toolbar">
      <input id="oq" class="input" type="search" placeholder="Search costumes or Cookies" aria-label="Search costumes">
      <select id="ock" class="input" style="width:auto;flex:0 1 240px" aria-label="Cookie"><option value="">All Cookies</option>${[...COOKIES].sort((a, b) => a.name.localeCompare(b.name)).filter(c => c.costumes.length).map(c => `<option value="${c.id}">${esc(c.name)} (${c.costumes.length})</option>`).join('')}</select>
      <div class="seg" id="oown"><button data-v="all">All</button><button data-v="owned">Mine</button><button data-v="missing">Not yet</button></div>
    </div>
    <div class="toolbar"><div class="chips" id="orar"><button class="chip" data-v="">All rarities</button>${rars.map(r => `<button class="chip" data-v="${r}">${rarityImg(r)}</button>`).join('')}</div><span class="small mute" id="ocount"></span></div>
    <div class="cgrid" id="ogrid"></div>
    <dialog id="odlg" class="wide" aria-labelledby="odn"><div id="obody"></div></dialog>`;
  }, {
    title: 'Costumes', after() {
      const f = Object.assign({ q: '', ck: '', rar: '', own: 'all' }, ui('ofilters', {}));
      const pre = ui('ocookie', ''); if (pre) { f.ck = pre; setUi('ocookie', ''); }
      const press = (sel, v) => BB.$$(sel + ' button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
      BB.$('#oq').value = f.q; BB.$('#ock').value = f.ck;
      const draw = () => {
        setUi('ofilters', f); press('#orar', f.rar); press('#oown', f.own);
        const own = costumesOwned(), q = f.q.trim().toLowerCase();
        const list = COSTUMES.filter(o => (!q || (o.name + ' ' + o.cookie.name).toLowerCase().includes(q)) && (!f.ck || o.cookie.id === f.ck) && (!f.rar || o.rarity === f.rar) && (f.own === 'all' || (f.own === 'owned') === !!own[o.id]))
          .sort((a, b) => (!(a.cut?.art) - !(b.cut?.art)) || (b.released || '').localeCompare(a.released || ''));
        BB.$('#ocount').textContent = `${list.length} shown · ${Object.keys(own).length} ticked`;
        BB.$('#ogrid').innerHTML = list.map((o, i) => `<div class="kcard" data-open="${esc(o.id)}" role="button" tabindex="0" aria-label="${esc(o.name)}" style="--i:${i}">
          ${costumeFig(o)}
          <button class="chk" data-own="${esc(o.id)}" aria-pressed="${!!own[o.id]}" aria-label="I have ${esc(o.name)}" title="I have this">${icon('check')}</button>
          <div class="kmeta"><b>${esc(o.name)}</b><span>${o.rarity ? rarityImg(o.rarity) : ''}<i>${esc(o.cookie.short)}</i></span></div></div>`).join('') || '<p class="empty" style="grid-column:1/-1">No costumes match. Try another search or filter.</p>';
      };
      const dlg = BB.$('#odlg');
      const open = id => {
        const o = costumeById[id]; if (!o) return;
        const views = [['art', 'Illustration'], ['img', 'In game']].filter(([k]) => o.cut?.[k]);
        BB.$('#obody').innerHTML = `<div class="oview">
          <div class="stack" style="gap:10px"><div class="vframe" id="ovf"></div>
            ${views.length > 1 ? `<div class="seg" id="ovk" style="justify-self:center">${views.map(([k, l], i) => `<button data-k="${k}" aria-pressed="${i === 0}">${l}</button>`).join('')}</div>` : ''}</div>
          <div class="stack">
            <div class="row" style="justify-content:space-between;flex-wrap:nowrap"><h2 id="odn">${esc(o.name)}</h2><button class="iconbtn" id="ox" aria-label="Close">${icon('x')}</button></div>
            <p><a class="link" href="#toa-cookie-${o.cookie.id}">${esc(o.cookie.name)}</a> <span class="mute small">· ${esc(EL[o.cookie.element])} ${esc(ROLE[o.cookie.role]?.label)}</span></p>
            <div class="row">${o.rarity ? rarity(o.rarity) : ''}${o.limited ? '<span class="pill">Limited</span>' : ''}${o.released ? `<span class="pill">${BB.date(o.released)}</span>` : ''}</div>
            ${o.story ? `<p class="story">${esc(o.story)}</p>` : ''}
            <label class="row small" style="min-height:44px"><input type="checkbox" id="oown1" ${costumesOwned()[o.id] ? 'checked' : ''}> I have this costume</label>
            <p class="small mute">${madeBy(o.by)}. Text: <a class="link" href="${esc(o.cookie.wiki)}/Costumes" target="_blank" rel="noopener">${esc(o.cookie.name)} costumes on the Cookie Run Wiki</a>. © Devsisters.</p>
          </div></div>`;
        BB.$('#ox').onclick = () => dlg.close();
        const show = k => { const fr = BB.$('#ovf'), cut = o.cut?.[k], hw = fr.clientHeight / fr.clientWidth || 1.25; fr.innerHTML = !cut ? `<div class="kart none">${NOART(o.cookie)}</div>` : BB.kart(cut, o.name, { cls: 'big', min: .8, max: 1.6, eager: true, behind: `<span class="kname" aria-hidden="true">${esc(o.cookie.short)}</span>` }); replay(fr); };
        BB.$('#ovk')?.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; BB.$$('#ovk button').forEach(x => x.setAttribute('aria-pressed', x === b)); show(b.dataset.k); });
        BB.$('#oown1').onchange = () => { toggleCostume(o.id); draw(); };
        dlg.showModal(); show(views[0]?.[0]);
      };
      dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
      const grid = BB.$('#ogrid');
      let hold = null;
      const unpeek = () => { clearTimeout(hold); BB.$$('#ogrid .peek').forEach(x => x.classList.remove('peek')); };
      grid.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; const c = e.target.closest('.ccard'); if (!c || e.target.closest('[data-own]') || !c.querySelector('.swap')) return; hold = setTimeout(() => { c.classList.add('peek'); c.dataset.peeked = '1'; }, 280); });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => grid.addEventListener(t, unpeek));
      grid.addEventListener('click', e => {
        const own = e.target.closest('[data-own]');
        if (own) { e.stopPropagation(); own.setAttribute('aria-pressed', toggleCostume(own.dataset.own)); if (f.own !== 'all') draw(); else BB.$('#ocount').textContent = BB.$('#ocount').textContent.replace(/\d+ ticked/, `${Object.keys(costumesOwned()).length} ticked`); return; }
        const c = e.target.closest('[data-open]'); if (!c) return;
        if (c.dataset.peeked) { delete c.dataset.peeked; return; }
        open(c.dataset.open);
      });
      grid.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[data-open]')) open(e.target.dataset.open); });
      BB.$('#oq').addEventListener('input', e => { f.q = e.target.value; draw(); });
      BB.$('#ock').addEventListener('change', e => { f.ck = e.target.value; draw(); });
      for (const [sel, k] of [['#orar', 'rar'], ['#oown', 'own']]) BB.$(sel).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; f[k] = b.dataset.v; draw(); });
      draw();
      const focus = ui('ofocus', ''); if (focus) { setUi('ofocus', ''); open(focus); }
    },
  });

  /* =========================================================== teams */
  route(/^toa-team$/, () => head('Teams', 'Three steps: choose a mode and its element, pick your Cookies, and see how well the party works together.') + `
    <section class="stack"><h2 class="stepline"><span class="n">1</span>Choose a mode and element</h2>
      <div class="toolbar" style="margin:0"><div class="chips" id="tmode">${M.modes.map(m => `<button class="chip" data-v="${m.id}">${esc(m.name)}</button>`).join('')}</div></div>
      <div class="toolbar" style="margin:0"><div class="chips" id="tel"><button class="chip" data-v="">Any element</button>${Object.keys(EL).map(e => `<button class="chip" data-v="${e}">${elIcon(e)}${esc(EL[e])}</button>`).join('')}</div></div>
      <p class="hint" id="tinfo"></p></section>
    <div class="grid" id="tlay" style="gap:24px;margin-top:34px">
      <section class="stack"><h2 class="stepline"><span class="n">2</span><span>Pick up to <span id="tn">3</span> Cookies</span></h2>
        <div class="row"><button class="btn primary sm" id="tauto">${icon('wand')} Pick the best party for me</button><label class="row small"><input type="checkbox" id="town"> Only Cookies I have</label><button class="btn sm" id="tclear">Clear</button></div>
        <div class="slots" id="tslots"></div>
        <div class="card stack"><input id="tq" class="input" type="search" placeholder="Search Cookies" aria-label="Search Cookies"><div class="picker" id="tpick"></div></div></section>
      <section class="stack"><h2 class="stepline"><span class="n">3</span>See how good it is</h2><div class="card stack" id="tscore"></div></section>
    </div>`, {
    title: 'Teams', after() {
      const st = Object.assign({ ids: [], mode: 'story', els: [], own: false }, store.get(TKEY, {}));
      if (!M.modes.some(m => m.id === st.mode)) st.mode = 'story';
      const mode = () => M.modes.find(m => m.id === st.mode);
      const pool = () => (st.own ? owned() : COOKIES).map(c => c.id);
      const save = () => store.set(TKEY, st);
      BB.$('#town').checked = st.own;
      const draw = () => {
        const m = mode(), n = m.size;
        st.ids = st.ids.filter(i => byId[i]).slice(0, n); save();
        BB.$$('#tmode button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === st.mode));
        BB.$$('#tel button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v ? st.els.includes(b.dataset.v) : !st.els.length));
        const elHelp = { daily: `Today's element rotates daily: ${M.riftCycle.map(e => EL[e] || 'All').join(' → ')}. Pick today's.`, weekly: 'Pick this week\'s two recommended elements (they change every Wednesday).', stage: 'Pick the element the stage recommends.' }[m.el];
        BB.$('#tinfo').innerHTML = `<b style="color:var(--ink)">${esc(m.name)} (${n} Cookie${n > 1 ? 's' : ''}):</b> ${esc(m.tip)} ${esc(elHelp || '')} <a class="link" href="#toa-modes">All modes</a>`;
        BB.$('#tslots').style.setProperty('--slots', n);
        BB.$('#tslots').innerHTML = Array.from({ length: n }, (_, i) => { const c = byId[st.ids[i]]; return c ? `<div class="tslot full"><a href="#toa-cookie-${c.id}"><div class="frame">${fig(c.img.cut?.art || c.img.cut?.stand, c.name, CARD)}</div><div class="lbl"><b>${esc(c.short)}</b><span class="small mute">${elIcon(c.element)}${esc(ROLE[c.role]?.label)}</span></div><button class="iconbtn x" data-rm="${c.id}" aria-label="Remove ${esc(c.name)}">${icon('x')}</button></a></div>` : '<div class="tslot"><span class="mute small">Empty slot</span></div>'; }).join('');
        const q = (BB.$('#tq').value || '').toLowerCase(), p = pool();
        const list = COOKIES.filter(c => !q || c.name.toLowerCase().includes(q)).sort((a, b) => (T.matches(b, st.els) - T.matches(a, st.els)) || T.strength(b) - T.strength(a));
        BB.$('#tpick').innerHTML = list.map(c => { const dis = !p.includes(c.id) || (!st.ids.includes(c.id) && st.ids.length >= n); return `<button data-add="${c.id}" class="${st.ids.includes(c.id) ? 'sel' : ''}" ${dis ? 'disabled' : ''} title="${esc(c.name)} · ${esc(EL[c.element])} ${esc(ROLE[c.role]?.label)}">${img(c.img.head, '')}${esc(c.short)}</button>`; }).join('');
        BB.$('#tn').textContent = n;
        const s = T.teamScore(st.ids, n, st.els);
        const best = T.bestTeam(p, n, st.els);
        BB.$('#tscore').innerHTML = st.ids.length ? `<div class="row" style="justify-content:space-between;align-items:end"><div><span class="small mute">Party score for ${esc(m.name)}</span><div class="score num">${s.total}</div></div><span class="pill">${s.total >= 85 ? 'Excellent' : s.total >= 70 ? 'Strong' : s.total >= 50 ? 'Okay' : 'Needs work'}</span></div>
          <div class="bars"><div class="bar"><span>Roles covered</span><i><b style="width:${s.parts.roles / 40 * 100}%"></b></i><span class="num">${s.parts.roles}/40</span></div><div class="bar"><span>Element match</span><i><b style="width:${s.parts.element / 35 * 100}%"></b></i><span class="num">${s.parts.element}/35</span></div><div class="bar"><span>Cookie strength</span><i><b style="width:${s.parts.strength / 25 * 100}%"></b></i><span class="num">${s.parts.strength}/25</span></div></div>
          ${s.notes.map(([k, t]) => `<p class="small">${k === 'good' ? '✓' : k === 'warn' ? '!' : '·'} ${esc(t)}</p>`).join('')}
          <div class="row"><button class="btn sm" id="tcopy">${icon('copy')} Copy this party</button></div>`
          : `<p class="mute">Add Cookies on the left, or tap <b>Pick the best party for me</b>.</p>${best.length ? `<div class="stack"><h3>Best ${st.own ? 'from your Cookies' : 'overall'}</h3><div class="stack" style="gap:8px">${best.map(i => ck(byId[i], `${esc(EL[byId[i].element])} ${esc(ROLE[byId[i].role]?.label)}`, 'sm')).join('')}</div><span class="pill">Score ${T.teamScore(best, n, st.els).total}</span></div>` : ''}`;
        BB.$('#tcopy')?.addEventListener('click', () => BB.copy(`${m.name}${st.els.length ? ' (' + st.els.map(e => EL[e]).join(', ') + ')' : ''}: ${st.ids.map(i => byId[i].name).join(', ')}`, 'Party copied'));
      };
      BB.$('#tmode').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st.mode = b.dataset.v; if (mode().el !== 'weekly') st.els = st.els.slice(0, 1); draw(); });
      BB.$('#tel').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const v = b.dataset.v; if (!v) st.els = []; else if (st.els.includes(v)) st.els = st.els.filter(x => x !== v); else st.els = mode().el === 'weekly' ? [...st.els, v].slice(-2) : [v]; draw(); });
      BB.$('#tauto').addEventListener('click', () => { const p = pool(); if (!p.length) { BB.toast('Tick some Cookies in My Cookies first'); return; } st.ids = T.bestTeam(p, mode().size, st.els); draw(); });
      BB.$('#tclear').addEventListener('click', () => { st.ids = []; draw(); });
      BB.$('#town').addEventListener('change', e => { st.own = e.target.checked; if (st.own) st.ids = st.ids.filter(i => pool().includes(i)); draw(); });
      BB.$('#tq').addEventListener('input', draw);
      BB.$('#tpick').addEventListener('click', e => { const b = e.target.closest('[data-add]'); if (!b || b.disabled) return; const id = b.dataset.add; st.ids = st.ids.includes(id) ? st.ids.filter(x => x !== id) : [...st.ids, id]; draw(); });
      BB.$('#tslots').addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (!b) return; e.preventDefault(); st.ids = st.ids.filter(x => x !== b.dataset.rm); draw(); });
      draw();
    },
  });

  /* =========================================================== game modes */
  route(/^toa-modes$/, () => head('Game modes', 'What each mode asks of your party, and which elements it rewards.', crumbs('<a href="#toa-team">Teams</a>', 'Game modes')) + `
    <div class="grid g2">${M.modes.map(m => `<section class="card stack">${m.img && D.promo?.[m.img] ? `<div class="mimg">${img(D.promo[m.img], '')}</div>` : ''}<div class="row" style="justify-content:space-between"><h2>${esc(m.name)}</h2><span class="pill">${m.size} Cookie${m.size > 1 ? 's' : ''}</span></div><p>${esc(m.blurb)}</p><p class="small"><b>Tip:</b> ${esc(m.tip)}</p><a class="link small" href="#toa-team" data-tmode="${m.id}">Build a party for ${esc(m.name)} →</a></section>`).join('')}</div>
    <section class="sec"><header><h2>More modes</h2></header><div class="grid g2">${M.guide.map(g => `<div class="card stack"><div class="row" style="justify-content:space-between"><h3>${esc(g.name)}</h3><span class="tag">${esc(g.unlock)}</span></div><p class="small">${esc(g.text)}</p></div>`).join('')}</div></section>
    <p class="small mute">Source: <a class="link" href="${esc(M.sources.wiki.url)}" target="_blank" rel="noopener">Cookie Run Wiki</a>.</p>`, { title: 'Game modes' });

  /* =========================================================== gear guide */
  route(/^toa-gear$/, () => {
    const sig = COOKIES.filter(c => c.artifact);
    return head('Gear guide', 'Each Cookie wears four pieces of equipment and one artifact. Use the equipment set of the Cookie\'s element, and its signature artifact if it has one.', crumbs('<a href="#toa-cookies">Cookies</a>', 'Gear guide')) + `
    <section class="sec"><header><h2>Equipment sets by element</h2></header><div class="grid g2">${Object.keys(EL).filter(e => sets(e).length).map(e => `<div class="card stack"><h3 class="row" style="gap:8px">${elIcon(e)}${esc(EL[e])}</h3>${sets(e).map(s => `<div class="stack" style="gap:6px"><b>${esc(s.name)}</b><div class="gearrow">${s.pieces.map(p => `<span title="${esc(p.name)}">${img(p.img, p.name)}</span>`).join('')}</div><span class="small mute">${s.pieces.map(p => esc(p.name)).join(' · ')}</span></div>`).join('')}</div>`).join('')}</div></section>
    <section class="sec"><header><h2>Signature artifacts</h2><p>${sig.length} Cookies have an artifact made for them.</p></header>
      <div class="toolbar"><input id="aq" class="input" type="search" placeholder="Find a Cookie or artifact" aria-label="Find a Cookie or artifact"></div>
      <div class="tbl scroll"><table class="stk"><thead><tr><th>Cookie</th><th>Artifact</th><th>Stat</th></tr></thead><tbody id="atb">${sig.sort((a, b) => a.name.localeCompare(b.name)).map(c => `<tr data-s="${esc((c.name + ' ' + c.artifact.name).toLowerCase())}"><td data-l="Cookie">${ck(c, `${esc(EL[c.element])} ${esc(ROLE[c.role]?.label)}`, 'sm')}</td><td data-l="Artifact"><a class="link" href="${esc(c.artifact.wiki)}" target="_blank" rel="noopener">${esc(c.artifact.name)}</a> ${rarityImg(c.artifact.rarity)}</td><td data-l="Stat">${esc(c.artifact.stat)} ${esc(c.artifact.value)}</td></tr>`).join('')}</tbody></table></div></section>
    <p class="small mute">Source: Cookie Run Wiki artifact and element pages.</p>`;
  }, { title: 'Gear guide', after() { BB.$('#aq').addEventListener('input', e => { const q = e.target.value.toLowerCase(); BB.$$('#atb tr').forEach(r => r.hidden = !!q && !r.dataset.s.includes(q)); }); } });

  /* =========================================================== my cookies */
  function advice(list) {
    const a = acct();
    const promote = list.filter(c => (a[c.id].stars || 1) < 5).map(c => ({ c, p: c.promotions.find(x => x.stars === (a[c.id].stars || 1) + 1) })).filter(x => x.p)
      .sort((x, y) => T.strength(y.c) - T.strength(x.c)).slice(0, 4);
    const have = new Set(list.map(c => c.id));
    const gaps = Object.keys(EL).map(e => ({ e, n: list.filter(c => c.element === e).length })).sort((x, y) => x.n - y.n);
    const want = gaps.slice(0, 3).map(g => COOKIES.filter(c => c.element === g.e && !have.has(c.id)).sort((x, y) => T.strength(y) - T.strength(x))[0]).filter(Boolean);
    return `<div class="grid g2" style="margin-top:18px">
      <div class="card stack"><h3>Promote these next</h3>${promote.map(({ c, p }) => ck(c, `${'★'.repeat(p.stars)}: ${esc(p.name)}`, 'sm')).join('') || '<p class="small mute">Everything you own is fully promoted.</p>'}</div>
      <div class="card stack"><h3>Worth getting</h3><p class="small mute">Your thinnest elements: ${gaps.slice(0, 3).map(g => `${esc(EL[g.e])} (${g.n})`).join(', ')}.</p>${want.map(c => ck(c, `${esc(EL[c.element])} ${esc(ROLE[c.role]?.label)}`, 'sm')).join('')}</div></div>`;
  }
  route(/^toa-collection$/, () => head('My Cookies', `Tick the Cookies you have, with their level, stars and skill level. They're saved to your Batchbook account (${esc(BB.accounts.name())}).`) + `
    <div id="csum"></div>
    <section class="sec stack" style="margin-top:28px"><h2>All Cookies</h2>
    <div class="toolbar">
      <input id="cq" class="input" type="search" placeholder="Find a Cookie" aria-label="Find a Cookie">
      <div class="seg" id="cshow"><button data-v="all" aria-pressed="true">All</button><button data-v="owned" aria-pressed="false">Mine</button><button data-v="missing" aria-pressed="false">Not yet</button></div>
      <a class="btn sm" href="#account">${icon('user')} Account and backup</a>
    </div>
    <div class="tbl scroll"><table class="stk"><thead><tr><th>Have it</th><th>Cookie</th><th>Level</th><th>Stars</th><th>Skill level</th></tr></thead><tbody id="ctb"></tbody></table></div></section>`, {
    title: 'My Cookies', after() {
      let show = 'all';
      const sum = () => { const l = owned(); BB.$('#csum').innerHTML = l.length ? summary(l, true) + advice(l) : '<div class="empty stack" style="justify-items:center;gap:10px"><b style="color:var(--ink)">Start by ticking the Cookies you have</b><span>Use the list below. You can set levels and stars now or later.</span></div>'; };
      const draw = () => {
        const a = acct(), q = (BB.$('#cq').value || '').toLowerCase();
        BB.$('#ctb').innerHTML = [...COOKIES].sort((x, y) => RAR.indexOf(x.rarity) - RAR.indexOf(y.rarity) || x.name.localeCompare(y.name))
          .filter(c => (!q || c.name.toLowerCase().includes(q)) && (show === 'all' || (show === 'owned') === !!a[c.id]?.owned)).map(c => { const m = a[c.id] || {}; return `<tr data-id="${c.id}" class="${m.owned ? '' : 'dim'}">
            <td data-l="Have it"><input type="checkbox" data-k="owned" ${m.owned ? 'checked' : ''} aria-label="I have ${esc(c.name)}"></td>
            <td data-l="Cookie">${ck(c, `${rarityImg(c.rarity)} ${esc(EL[c.element])} ${esc(ROLE[c.role]?.label)}`, 'sm')}</td>
            <td data-l="Level"><input class="input sm" type="number" min="1" max="99" inputmode="numeric" data-k="level" value="${m.level || 1}" aria-label="Level"></td>
            <td data-l="Stars"><select class="input sm" data-k="stars" aria-label="Stars">${[1, 2, 3, 4, 5].map(n => `<option value="${n}" ${(m.stars || 1) === n ? 'selected' : ''}>${'★'.repeat(n)}</option>`).join('')}</select></td>
            <td data-l="Skill level"><input class="input sm" type="number" min="1" max="12" inputmode="numeric" data-k="skill" value="${m.skill || 1}" aria-label="Skill level"></td></tr>`; }).join('');
      };
      BB.$('#ctb').addEventListener('change', e => {
        const tr = e.target.closest('tr'), k = e.target.dataset.k; if (!tr || !k) return;
        const lim = { level: 99, skill: 12, stars: 5 }[k];
        const v = k === 'owned' ? e.target.checked : Math.max(1, Math.min(lim, parseInt(e.target.value, 10) || 1));
        if (k !== 'owned') e.target.value = v;
        setMine(tr.dataset.id, k === 'owned' ? { owned: v } : { [k]: v, owned: true });
        tr.classList.toggle('dim', !mine(tr.dataset.id).owned); tr.querySelector('[data-k=owned]').checked = mine(tr.dataset.id).owned; sum();
      });
      BB.$('#cq').addEventListener('input', draw);
      BB.$('#cshow').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; show = b.dataset.v; BB.$$('#cshow button').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); });
      sum(); draw();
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
