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
  const SRCNAME = Object.assign({ wiki: 'Cookie Run Wiki', models: 'CookieRun Comic Studio', illustrations: 'Devsisters (official assets)' }, D.imageSources);
  const madeBy = by => { by = by || {}; const art = SRCNAME[by.art || 'wiki'], model = SRCNAME[by.stand || by.img || 'wiki']; return art === model ? `Images: ${esc(art)}` : `Illustration: ${esc(art)} · 3D model: ${esc(model)}`; };

  /* ---------- figures ----------
     Every figure stands in a frame; a box covers its lower part and the top stands free. */
  const ART = M.art || {};                         // optional hand-tuned overrides per Cookie
  const CARD = { hw: 1, area: .78, zmax: 1.12 };   // card frames are square
  const NOART = (c, label = 'Art not on the wiki yet') => `<div class="noart"><b>${esc(c.short)}</b><span>${label}</span></div>`;
  const fig = (cut, alt, opt) => BB.art(cut, alt, opt);
  const nameSide = cut => cut && cut.fx < .5 ? 'r' : '';
  const thumb = (cut, alt) => `<span class="frame thumb">${fig(cut, alt, { hw: 1, area: .9, zmax: 1 })}</span>`;
  const trio = list => list.map((c, i) => {
    const k = c.img.cut?.stand || c.img.cut?.art; if (!k) return '';
    let h = (i ? 66 : 86) * Math.min(1.1, Math.max(.6, Math.sqrt(.8 / k.ar)));
    h = Math.min(h, (i ? 46 : 62) / (k.ar * .8));   // stage is 5:4, keep wide poses from crowding
    return `<img class="h" src="${esc(k.src)}" alt="${esc(c.name)}" style="height:${h.toFixed(1)}%">`;
  }).join('');
  E.trio = trio;
  let repaint = null;
  addEventListener('resize', () => { clearTimeout(repaint?.t); if (repaint) repaint.t = setTimeout(() => repaint?.(), 120); });
  const replay = el => { el.classList.remove('anim'); void el.offsetWidth; el.classList.add('anim'); };

  /* ---------- account state (BB.store keeps it per Batchbook account) ---------- */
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
  const fitBar = (label, s, href, mode) => `<div class="bar"><span>${href ? `<a href="${href}"${mode ? ` data-mode="${mode}"` : ''}>${esc(label)}</a>` : esc(label)}</span><i><b style="width:${Math.min(100, s)}%"></b></i><span class="num">${s}</span></div>`;
  const srcTag = s => s === 'bb' ? '<span class="tag" title="No published guide yet: picked by Batchbook from the skill numbers">Batchbook pick</span>' : `<a class="tag" href="${esc(M.sources.pgb.url)}" target="_blank" rel="noopener">Pocket Gamer guide</a>`;
  const passiveChip = id => { const p = E.passive(id); return p ? `<span class="pill" title="${esc(p.effect)}">${esc(p.name)}</span>` : ''; };
  const avgFit = id => Math.round(MODES.filter(m => !m.size4).reduce((a, m) => a + E.modeFit(id, m.id), 0) / MODES.filter(m => !m.size4).length);
  const head = (title, sub, crumbs) => `<header class="pagehead">${crumbs ? `<nav class="crumbs">${crumbs}</nav>` : ''}<h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</header>`;
  const crumbs = (...parts) => [`<a href="#os">Home</a>`, ...parts].join('<span>/</span>');
  const links = list => `<p class="links">${list.map(([h, t, attrs = '']) => `<a href="${h}" ${attrs}>${esc(t)} ${icon('arrow')}</a>`).join('')}</p>`;
  function dirTag(text) { const d = E.direction(text); return d === 'up' ? '<span class="tag up" title="Buff">▲</span>' : d === 'down' ? '<span class="tag down" title="Nerf">▼</span>' : '<span class="tag" title="Adjustment">●</span>'; }

  const cookieCard = (c, i, a, dimUnowned) => { const m = a[c.id]; return `<a class="kcard ${dimUnowned && !m?.owned ? 'unowned' : ''}" href="#os-cookie-${c.id}" style="--i:${i}">
    ${BB.kart(c.img.cut?.art || c.img.cut?.stand, c.name, { fallback: NOART(c) })}
    <div class="kbadges">${isNew(c) ? '<span class="tag new">New</span>' : ''}${m?.owned ? `<span class="tag own">Lv ${m.level || 1}</span>` : ''}</div>
    <div class="kmeta"><b>${esc(c.name)}</b><span>${rarityImg(c.rarity)}<i>${esc(ROLE[c.role]?.label)}</i></span></div></a>`; };

  const FAV = BB.favs('ovensmash'), REC = BB.recent('ovensmash');
  const returning = () => owned().length > 0 || FAV.list().length > 0 || REC.list().length > 0;
  const favBtn = id => `<button class="iconbtn favbtn" id="favbtn" aria-pressed="${FAV.has(id)}" title="${FAV.has(id) ? 'Remove from favourites' : 'Add to favourites'}" aria-label="${FAV.has(id) ? 'Remove from favourites' : 'Add to favourites'}">${icon('star')}</button>`;
  const bindFav = id => BB.$('#favbtn')?.addEventListener('click', e => { const on = FAV.toggle(id), b = e.currentTarget; b.setAttribute('aria-pressed', on); b.title = b.ariaLabel = on ? 'Remove from favourites' : 'Add to favourites'; BB.toast(on ? 'Added to favourites' : 'Removed from favourites'); });
  function dash() {
    const a = acct(), mineList = owned(), cards = ids => ids.map(id => byId[id]).filter(Boolean).slice(0, 10).map((c, i) => cookieCard(c, i, a));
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
      ['#os-team', 'Build a team', 'Pick a game mode and add Cookies, or let Batchbook put together the strongest team for you.', 'Build a team'],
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
    if (show) return show + (ret ? `${dash()}<details class="more sec"><summary>New to Batchbook? Quick guide</summary>${stepsHtml}</details>` : `<section class="sec"><header><h2>New here? Start with these</h2><p>A simple guide to every Cookie in OvenSmash: how to build them, which game modes they're best at, and who to team them with.</p></header>${stepsHtml}</section>`) + rest();
    return ret ? `${dash()}<details class="more sec"><summary>New to Batchbook? Quick guide</summary>${stepsHtml}</details>` + rest() : `
    <section class="hero">
      <div class="in">
        <div class="row"><span class="tag">CookieRun: OvenSmash</span><span class="tag">Patch ${esc(M.patch.version)}</span></div>
        <h1>Find your Cookie. Build your team.</h1>
        <p>A simple guide to every Cookie in OvenSmash: how to build them, which game modes they're best at, and who to team them with.</p>
        <div class="row"><a class="btn primary" href="#os-cookies">Browse Cookies</a><a class="btn" href="#os-team">Build a team</a></div>
      </div>
      <a class="stage" href="#os-cookie-${latest.id}" aria-label="${esc(latest.name)}">${trio([latest, newest[1], newest[2]])}<span class="cap tag new">New: ${esc(latest.short)}</span></a>
    </section>

    <section class="sec"><header><h2>New here? Start with these</h2></header>${stepsHtml}</section>` + rest();
    function rest() { return `

    <section class="sec"><header><h2>Latest balance changes</h2><p>${patched.length} Cookies changed in ${esc(M.patch.version)} · ▲ stronger ▼ weaker ● changed</p></header>
      <div class="grid g2">${patched.map(c => { const e = c.changelog.find(x => x.version === M.patch.version); return `<div class="card stack">${ck(c, `${esc(ROLE[c.role]?.label)} · ${cap(c.rarity)}`)}<ul class="small" style="margin:0;padding-left:18px;display:grid;gap:4px">${e.changes.map(ch => `<li>${dirTag(ch)} ${rich(ch)}</li>`).join('')}</ul></div>`; }).join('') || '<p class="empty">No balance changes recorded for this patch yet.</p>'}</div>
      ${links([['#os-patches', 'Every patch since launch']])}
    </section>

    ${mineList.length ? `<section class="sec">${collectionSummary(mineList)}</section>` : ''}
    <section class="sec"><div class="card row" style="justify-content:space-between;gap:16px"><div class="stack" style="gap:4px"><h3>Also on Batchbook: Tower of Adventures</h3><p class="small mute">Every Tower of Adventures Cookie with skills, signature artifacts, gear by element and a party builder. Your account keeps both games.</p></div><a class="btn sm" href="#toa">Open Tower of Adventures</a></div></section>`; }
  }, { title: 'OvenSmash' });

  function collectionSummary(list, here) {
    const a = acct();
    const avg = list.reduce((s, c) => s + (a[c.id].level || 1), 0) / list.length;
    const crowns = list.reduce((s, c) => s + (+a[c.id].crowns || 0), 0);
    return `<header style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:14px;flex-wrap:wrap;gap:8px"><h2>Your Cookies</h2>${here ? '' : '<a class="link small" href="#os-collection">Open My Cookies →</a>'}</header>
    <div class="tiles"><div class="tile"><b>${list.length}/${COOKIES.length}</b><span>Cookies owned</span></div><div class="tile"><b>${avg.toFixed(1)}</b><span>Average level</span></div><div class="tile"><b>${fmt(crowns)}</b><span>Oven Crowns</span></div><a class="tile" href="#os-outfits"><b>${Object.keys(outfitsOwned()).length}/${OUTFITS.length}</b><span>Outfits owned →</span></a></div>`;
  }

  /* =========================================================== cookies, grouped by rarity */
  route(/^os-cookies$/, () => {
    const anyOwned = owned().length > 0, anyFav = FAV.list().length > 0;
    return head('Cookies', `All ${COOKIES.length} Cookies, grouped by their in-game rarity. Tap a Cookie to see how to build it and what it's good at.`) + `
    <div class="toolbar">
      <input id="ck-q" class="input" type="search" placeholder="Search by name or skill" aria-label="Search Cookies">
      ${anyOwned || anyFav ? `<div class="seg" id="ck-own"><button data-v="all">All</button>${anyFav ? `<button data-v="fav">${icon('star')} Favourites</button>` : ''}${anyOwned ? '<button data-v="owned">Mine</button><button data-v="missing">Not yet</button>' : ''}</div>` : ''}
    </div>
    <div class="toolbar"><div class="chips" id="ck-role"><button class="chip" data-v="">All roles</button>${Object.entries(ROLE).map(([k, r]) => `<button class="chip" data-v="${k}" title="${esc(r.blurb)}">${esc(r.label)}</button>`).join('')}</div></div>
    <p class="hint rolehint" id="ck-hint"></p>
    <div id="ck-groups"></div>
    ${links([['#os-builds', 'Every build on one page'], ['#os-compare', 'Compare Cookies side by side'], ['#os-systems', 'How Power Biscuits work']])}`;
  }, {
    title: 'Cookies', after() {
      const f = Object.assign({ q: '', role: '', own: 'all' }, ui('cfilters', {}));
      if (!BB.$(`#ck-own [data-v="${f.own}"]`)) f.own = 'all';
      const press = (sel, v) => BB.$$(sel + ' button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
      BB.$('#ck-q').value = f.q; press('#ck-role', f.role); press('#ck-own', f.own);
      const draw = () => {
        setUi('cfilters', f);
        const a = acct(), q = f.q.trim().toLowerCase();
        BB.$('#ck-hint').textContent = f.role ? `${ROLE[f.role].label}: ${ROLE[f.role].blurb}` : 'Tip: pick a role to see only Tanks, Mages, Supports and so on.';
        const list = COOKIES.filter(c => (!f.role || c.role === f.role) && (f.own === 'all' || (f.own === 'fav' ? FAV.has(c.id) : (f.own === 'owned') === !!a[c.id]?.owned))
          && (!q || (c.name + ' ' + Object.values(c.skills).flatMap(s => s.variants.map(v => v.name)).join(' ')).toLowerCase().includes(q)))
          .sort((x, y) => (y.released || '').localeCompare(x.released || '') || x.name.localeCompare(y.name));
        let i = 0;
        BB.$('#ck-groups').innerHTML = RAR.map(r => { const g = list.filter(c => c.rarity === r); return g.length ? `<section class="rgroup"><h2>${rarityImg(r)}<span>${g.length} Cookie${g.length > 1 ? 's' : ''}</span></h2><div class="cgrid">${g.map(c => cookieCard(c, i++, a, false)).join('')}</div></section>` : ''; }).join('')
          || '<p class="empty">No Cookies match. Try another search or role.</p>';
      };
      BB.$('#ck-q').addEventListener('input', e => { f.q = e.target.value; draw(); });
      BB.$('#ck-role').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; f.role = b.dataset.v; press('#ck-role', f.role); draw(); });
      BB.$('#ck-own')?.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; f.own = b.dataset.v; press('#ck-own', f.own); draw(); });
      draw();
    },
  });

  /* =========================================================== cookie page */
  route(/^os-cookie-([a-z0-9-]+)$/, ([, id]) => {
    const c = byId[id]; if (!c) return null;
    const b = E.build(id), t = E.traits[id], m = mine(id);
    const best = E.bestModes(id, 4);
    const partners = COOKIES.filter(x => x.id !== id).map(x => ({ x, s: E.teamScore([id, x.id], best[0].m.id) })).sort((p, q) => q.s - p.s).slice(0, 4);
    const lv = m.owned ? (m.level || 1) : 1;
    return `<div class="cd ${BB.artShape(c.img.cut?.art) === 'wide' ? 'wide' : ''}">
      <div class="portrait" id="pt">
        <div class="vframe" id="ptf"></div>
        <div class="seg" id="ptk"><button data-k="art" aria-pressed="true">Illustration</button>${c.img.cut?.stand ? '<button data-k="stand" aria-pressed="false">In game</button>' : ''}</div>
        ${c.costumes.some(o => o.cut?.art || o.cut?.img) ? `<div class="stack" style="gap:6px"><span class="small mute">Outfits · tap to try one on</span><div class="ostrip" id="pto"><button data-o="" aria-pressed="true" title="Default">${thumb(c.img.cut?.stand || c.img.cut?.art, c.short)}</button>${c.costumes.filter(o => o.cut?.art || o.cut?.img).map(o => `<button data-o="${esc(o.id)}" aria-pressed="false" title="${esc(o.name)}">${thumb(o.cut?.art || o.cut?.img, o.name)}</button>`).join('')}</div><p class="small" id="pton" hidden></p></div>` : ''}
      </div>
      <div class="stack" style="gap:34px">
        <div class="stack">
          <nav class="crumbs">${crumbs('<a href="#os-cookies">Cookies</a>', esc(c.short))}</nav>
          <div class="titlerow"><h1>${esc(c.name)}</h1>${favBtn(id)}</div>
          <div class="row">${rarity(c.rarity)}${role(c.role)}${isNew(c) ? '<span class="tag new">New</span>' : ''}${changedLatest(c) ? `<span class="tag">Changed in ${esc(M.patch.version)}</span>` : ''}</div>
          ${c.quote ? `<p class="quote">“${esc(c.quote)}”</p>` : ''}
          <div class="glance">
            <div><span>Role</span><b>${esc(ROLE[c.role]?.label)}</b><p>${esc(ROLE[c.role]?.blurb || '')}</p></div>
            <div><span>Best at</span><b><a href="#os-team" data-mode="${best[0].m.id}">${esc(best[0].m.name)}</a></b><p>Scores ${best[0].s} out of 100 there</p></div>
            <div><span>Build</span><b>${esc(b?.sp || 'TBA')} + ${esc(b?.ul || 'TBA')}</b><p>${b ? b.p.map(x => esc(E.passive(x)?.name)).join(' and ') : 'No build yet'}</p></div>
            <div><span>Team up with</span><b><a href="#os-cookie-${partners[0].x.id}">${esc(partners[0].x.name)}</a></b><p>or ${partners.slice(1, 3).map(p => esc(p.x.short)).join(', ')}</p></div>
          </div>
          ${c.story ? `<p class="story">${rich(c.story)}</p>` : ''}
        </div>

        <section class="stack"><div class="row" style="justify-content:space-between"><h2>How to build ${esc(c.short)}</h2>${b ? srcTag(b.src) : ''}</div>
          <p class="hint">In the game, pick one Special and one Ultimate version, then two passive Power Biscuits (they unlock at Lv 8 and Lv 10). <a class="link" href="#os-systems">What are Power Biscuits?</a></p>
          ${b ? `<div class="loadout">
            <div class="slot"><span>Special</span><b>${esc(b.sp || 'TBA')}</b>${b.spAlt ? `<span>or ${esc(b.spAlt)}</span>` : ''}</div>
            <div class="slot"><span>Ultimate</span><b>${esc(b.ul || 'TBA')}</b>${b.ulAlt ? `<span>or ${esc(b.ulAlt)}</span>` : ''}</div>
            <div class="slot"><span>Passive · Lv 8</span><b>${esc(E.passive(b.p[0])?.name)}</b></div>
            <div class="slot"><span>Passive · Lv 10</span><b>${esc(E.passive(b.p[1])?.name)}</b></div>
          </div>
          <p>${esc(b.note)}</p>${b.alt ? `<p class="small mute">Also good: ${b.alt.map(x => esc(E.passive(x)?.name)).join(', ')}.</p>` : ''}` : '<p class="mute">No build yet.</p>'}
        </section>

        <section class="stack"><h2>Skills</h2>${['basic', 'special', 'ultimate'].map(k => skillBlock(c, k, b)).join('')}
          ${!c.skills.special ? '<p class="note">The wiki has not documented this Cookie\'s Special and Ultimate yet. They will appear after the next data refresh.</p>' : ''}</section>

        <section class="stack"><h2>Where ${esc(c.short)} shines</h2>
          <div class="grid g2">
            <div class="card stack"><h3>Best game modes</h3><div class="bars">${best.map(x => fitBar(x.m.name, x.s, '#os-team', x.m.id)).join('')}</div><p class="small mute">Out of 100. Tap a mode to build a team for it.</p></div>
            <div class="card stack"><h3>Good teammates</h3><div class="stack" style="gap:8px">${partners.map(p => ck(p.x, `Works well together in ${esc(best[0].m.name)}`, 'sm')).join('')}</div></div>
          </div>
          <div class="card stack"><h3>Strengths</h3>${bars(t)}<p class="small mute">Scored 0 to 5 from the skill text and base stats, compared with every other Cookie. <a class="link" href="#about">How this works</a></p></div>
        </section>

        <section class="card stack" id="mine">
          <div class="row" style="justify-content:space-between"><h3>Your ${esc(c.short)}</h3><label class="row small"><input type="checkbox" id="m-own" ${m.owned ? 'checked' : ''}> I have this Cookie</label></div>
          <div class="grid g2" style="gap:12px">
            <label class="field">Level <span class="row"><input type="range" id="m-lv" min="1" max="${M.maxLevel}" value="${lv}" style="flex:1"><b id="m-lvv" class="num" style="color:var(--ink);width:28px">${lv}</b></span></label>
            <label class="field">Oven Crowns on this Cookie<input class="input" id="m-cr" type="number" min="0" inputmode="numeric" value="${esc(m.crowns || '')}" placeholder="0"></label>
          </div>
          <div class="tiles" id="m-stats"></div>
          <p class="small mute" id="m-chips"></p>
        </section>

        ${c.costumes.length ? `<section class="stack"><div class="row" style="justify-content:space-between"><h2>Outfits <span class="mute" style="font-size:16px">${c.costumes.length}</span></h2><a class="link small" href="#os-outfits" data-ocookie="${c.id}">See all in Outfits</a></div><div class="costumes">${c.costumes.map(x => `<figure><a href="#os-outfits" data-ofocus="${esc(x.id)}">${BB.kart(x.cut?.art || x.cut?.img, x.name, { fallback: NOART(c) })}</a><figcaption><b>${esc(x.name)}</b><span>${x.rarity ? rarityImg(x.rarity) : ''}</span></figcaption></figure>`).join('')}</div></section>` : ''}

        ${c.changelog.length ? `<details class="more"><summary>Balance history <span class="mute small">${c.changelog.length} patch${c.changelog.length > 1 ? 'es' : ''}</span></summary><div class="timeline">${c.changelog.map(e => `<div class="ev"><b>${esc(e.version)}</b> <span class="mute small">${esc(e.date)}</span><ul>${e.changes.map(ch => `<li>${dirTag(ch)} ${rich(ch)}</li>`).join('')}</ul></div>`).join('')}</div></details>` : ''}
        ${c.trivia.length || c.released ? `<details class="more"><summary>Trivia and details</summary><div class="stack"><dl class="kv small"><dt>Released</dt><dd>${BB.date(c.released)}</dd>${c.ko && c.ko !== 'TBA' ? `<dt>Korean</dt><dd>${esc(c.ko)}</dd>` : ''}${c.va.en ? `<dt>English VA</dt><dd>${esc(c.va.en)}</dd>` : ''}${c.va.ko ? `<dt>Korean VA</dt><dd>${esc(c.va.ko)}</dd>` : ''}</dl>${c.trivia.length ? `<ul class="prose">${c.trivia.map(x => `<li>${rich(x)}</li>`).join('')}</ul>` : ''}</div></details>` : ''}
        ${links([['#os-compare', `Compare ${c.short} with other Cookies`, `data-cmp="${c.id}"`], ['#os-builds', 'Every build on one page']])}
        <p class="small mute">${madeBy(c.img.by)}. Stats and skills: <a class="link" href="${esc(c.wiki)}" target="_blank" rel="noopener">${esc(c.name)} on the Cookie Run Wiki</a>, scaled by level with the wiki formula.</p>
      </div></div>`;
  }, {
    title: ([, id]) => byId[id]?.name, after([, id]) {
      REC.push(id); bindFav(id);
      const c = byId[id], b = E.build(id);
      const pv = { k: 'art', o: '' };
      const paint = (animate) => {
        const o = pv.o && outfitById[pv.o];
        const cut = o ? (pv.k === 'art' ? o.cut?.art || o.cut?.img : o.cut?.img || o.cut?.art) : (pv.k === 'art' ? c.img.cut?.art : c.img.cut?.stand);
        const f = BB.$('#ptf'); if (!f) return;
        const wide = f.closest('.cd').classList.contains('wide'), hw = f.clientHeight / f.clientWidth || 1.25;
        const banner = wide && f.clientWidth > 640;
        f.innerHTML = cut ? BB.kart(cut, o ? o.name : c.name, { cls: 'big', min: .78, max: 1.7, eager: true, behind: `<span class="kname" aria-hidden="true">${esc(c.short)}</span>` }) : `<div class="kart none">${NOART(c)}</div>`;
        if (animate !== false) replay(f);
        const on = BB.$('#pton');
        if (on) { on.hidden = !o; if (o) on.innerHTML = `<b>${esc(o.name)}</b> ${o.rarity ? rarityImg(o.rarity) : ''}${o.series ? ' · ' + esc(o.series) : ''} · <a class="link" href="#os-outfits" data-ofocus="${esc(o.id)}">Details</a>`; }
      };
      paint(); repaint = () => paint(false);
      BB.$('#ptk').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; pv.k = b.dataset.k; BB.$$('#ptk button').forEach(x => x.setAttribute('aria-pressed', x === b)); paint(); });
      BB.$('#pto')?.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; pv.o = b.dataset.o; BB.$$('#pto button').forEach(x => x.setAttribute('aria-pressed', x === b)); paint(); });
      BB.$$('.vtabs').forEach(v => v.addEventListener('click', e => {
        const btn = e.target.closest('button'); if (!btn) return;
        const box = v.closest('.skill'); box.querySelectorAll('.vtabs button').forEach(x => x.setAttribute('aria-pressed', x === btn));
        box.querySelectorAll('.vbody').forEach((x, i) => x.hidden = String(i) !== btn.dataset.i);
      }));
      const lv = BB.$('#m-lv'), own = BB.$('#m-own'), cr = BB.$('#m-cr');
      const stats = () => {
        const L = +lv.value; BB.$('#m-lvv').textContent = L;
        const s = E.statsAt(c, L, b?.p || []), s12 = E.statsAt(c, M.maxLevel, b?.p || []);
        BB.$('#m-stats').innerHTML = `<div class="tile"><b class="num">${fmt(s.hp)}</b><span>HP at Lv ${L}${L >= 8 && b?.p.includes('hp-boost') ? ' (with HP Boost)' : ''}</span></div><div class="tile"><b class="num">${fmt(s.atk)}</b><span>ATK at Lv ${L}</span></div><div class="tile"><b class="num">${fmt(s12.hp)}</b><span>HP at max level</span></div>`;
        const next = E.chipsTo(c.rarity, L, L + 1), toMax = E.chipsTo(c.rarity, L, 11);
        const un = M.unlocks.filter(u => u.lv > L)[0];
        BB.$('#m-chips').innerHTML = (L < M.maxLevel ? `Next level costs <b>${next == null ? 'an unknown number of' : fmt(next)} Soulchips</b>${toMax ? ` (${fmt(toMax)} to reach Lv 11)` : ''}. ` : 'Max level. ') + (un ? `At Lv ${un.lv}: ${esc(un.what)}.` : '');
      };
      const save = () => setMine(id, { owned: own.checked, level: +lv.value, crowns: +cr.value || 0 });
      lv.addEventListener('input', stats); lv.addEventListener('change', () => { if (!own.checked) own.checked = true; save(); BB.toast('Saved to My Cookies'); });
      own.addEventListener('change', () => { save(); BB.toast(own.checked ? 'Added to My Cookies' : 'Removed from My Cookies'); });
      cr.addEventListener('change', save);
      stats();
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
  route(/^os-builds$/, () => head('All builds', 'Every Cookie\'s recommended loadout on one page: which Special and Ultimate to use, plus two passive Power Biscuits. Guides come from Pocket Gamer; newer Cookies without a guide get a Batchbook pick based on the skill numbers.', crumbs('<a href="#os-cookies">Cookies</a>', 'All builds')) + `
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

  /* =========================================================== teams */
  route(/^os-team$/, () => head('Teams', 'Three steps: choose a game mode, pick your Cookies, and see how well they work together.') + `
    <section class="stack"><h2 class="stepline"><span class="n">1</span>Choose a game mode</h2>
      <div class="toolbar" style="margin:0"><div class="chips" id="tmode">${MODES.map(m => `<button class="chip" data-v="${m.id}">${esc(m.name)}</button>`).join('')}</div></div>
      <p class="hint" id="tmodeinfo"></p></section>
    <div class="grid" id="tlay" style="gap:24px;margin-top:34px">
      <section class="stack"><h2 class="stepline"><span class="n">2</span><span>Pick up to <span id="tn">3</span> Cookies</span></h2>
        <div class="row"><button class="btn primary sm" id="tauto">${icon('wand')} Pick the best team for me</button><label class="row small"><input type="checkbox" id="town"> Only Cookies I have</label><button class="btn sm" id="tclear">Clear</button></div>
        <div class="slots" id="tslots"></div>
        <div class="card stack"><input id="tq" class="input" type="search" placeholder="Search Cookies" aria-label="Search Cookies"><div class="picker" id="tpick"></div></div></section>
      <section class="stack"><h2 class="stepline"><span class="n">3</span>See how good it is</h2>
        <div class="card stack" id="tscore"></div>
        <details class="more"><summary>Ready-made teams</summary><div class="stack" id="tcomps" style="gap:10px"></div></details></section>
    </div>`, {
    title: 'Teams', after() {
      const st = store.get(TKEY, { ids: [], mode: 'castle-crasher', own: false });
      if (!MODES.some(m => m.id === st.mode)) st.mode = MODES[0].id;
      const size = () => MODES.find(m => m.id === st.mode)?.size4 ? 4 : 3;
      const pool = () => st.own ? owned().map(c => c.id) : null;
      const save = () => store.set(TKEY, st);
      BB.$('#town').checked = st.own;
      const draw = () => {
        st.ids = st.ids.filter(i => byId[i]).slice(0, size()); save();
        const n = size(), m = MODES.find(x => x.id === st.mode);
        BB.$$('#tmode button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === st.mode));
        BB.$('#tslots').innerHTML = Array.from({ length: n }, (_, i) => { const c = byId[st.ids[i]]; return c ? `<div class="tslot full"><a href="#os-cookie-${c.id}"><div class="frame">${fig(c.img.cut?.art || c.img.cut?.stand, c.name, CARD)}</div><div class="lbl"><b>${esc(c.short)}</b><span class="small mute">${esc(ROLE[c.role]?.label)}</span></div><button class="iconbtn x" data-rm="${c.id}" aria-label="Remove ${esc(c.name)}">${icon('x')}</button></a></div>` : `<div class="tslot"><span class="mute small">Empty slot</span></div>`; }).join('');
        const q = (BB.$('#tq').value || '').toLowerCase(), p = pool();
        BB.$('#tpick').innerHTML = COOKIES.filter(c => !q || c.name.toLowerCase().includes(q)).map(c => { const dis = (p && !p.includes(c.id)) || (!st.ids.includes(c.id) && st.ids.length >= n); return `<button data-add="${c.id}" class="${st.ids.includes(c.id) ? 'sel' : ''}" ${dis ? 'disabled' : ''} title="${esc(c.name)}">${img(c.img.head, c.short)}${esc(c.short)}</button>`; }).join('');
        BB.$('#tn').textContent = n;
        BB.$('#tslots').style.setProperty('--slots', n);
        BB.$('#tmodeinfo').innerHTML = `<b style="color:var(--ink)">${esc(m.name)} (${esc(m.size)}):</b> ${esc(m.rules)} <a class="link" href="#os-modes">Tips for every mode</a>`;
        const s = E.teamScore(st.ids, st.mode), notes = E.teamNotes(st.ids, st.mode), tt = E.teamTraits(st.ids);
        const sug = st.ids.length < n ? E.suggest(st.ids, st.mode, p).slice(0, 4) : [];
        BB.$('#tscore').innerHTML = st.ids.length ? `<div class="row" style="justify-content:space-between;align-items:end"><div><span class="small mute">Team score for ${esc(m.name)}</span><div class="score num">${s}</div></div><span class="pill">${s >= 75 ? 'Excellent' : s >= 62 ? 'Strong' : s >= 50 ? 'Okay' : 'Needs work'}</span></div>
          ${bars(tt, Object.entries(m.w).filter(([, w]) => w >= 2).map(([k]) => k))}
          ${notes.good.map(g => `<p class="small">✓ ${esc(g)}</p>`).join('')}${notes.notes.map(g => `<p class="small">! ${esc(g)}</p>`).join('')}
          <div class="row"><button class="btn sm" id="tcopy">${icon('copy')} Copy this team</button></div>
          ${sug.length ? `<h3>Who to add next</h3><div class="stack" style="gap:8px">${sug.map(x => `<div class="row" style="justify-content:space-between">${ck(byId[x.id], `${esc(ROLE[byId[x.id].role]?.label)} · team score ${x.s}`, 'sm')}<button class="btn sm" data-add="${x.id}">${icon('plus')} Add</button></div>`).join('')}</div>` : ''}`
          : `<h3>No Cookies yet</h3><p class="small mute">Add a Cookie in step 2, or tap “Pick the best team for me”${st.own ? ' to use only the Cookies you have' : ''}. The score and tips appear here.</p>`;
        const comps = M.comps.map((cp, i) => ({ cp, i })).sort((a, b) => b.cp.modes.includes(st.mode) - a.cp.modes.includes(st.mode));
        BB.$('#tcomps').innerHTML = comps.map(({ cp, i }) => `<div class="stack" style="gap:6px;border-bottom:1px solid var(--line);padding-bottom:10px"><div class="row" style="justify-content:space-between"><b>${esc(cp.name)}</b><button class="btn sm" data-comp="${i}">Use this team</button></div><div class="row" style="gap:4px">${cp.ids.map(i2 => byId[i2] ? `<span title="${esc(byId[i2].name)}" style="width:30px;height:30px;border-radius:50%;overflow:hidden;display:block;background:var(--soft)">${img(byId[i2].img.head, byId[i2].short)}</span>` : '').join('')}<span class="small mute" style="margin-left:6px">${cp.modes.map(modeName).map(esc).join(', ')}</span></div><p class="small mute">${esc(cp.why)}</p></div>`).join('');
      };
      BB.$('#tlay').addEventListener('click', e => {
        if (e.target.closest('#tcopy')) { BB.copy(`${modeName(st.mode)} team (score ${E.teamScore(st.ids, st.mode)}): ${st.ids.map(i => byId[i].name).join(', ')}`, 'Team copied'); return; }
        const a = e.target.closest('[data-add]'), r = e.target.closest('[data-rm]'), cp = e.target.closest('[data-comp]');
        if (r) { e.preventDefault(); st.ids = st.ids.filter(x => x !== r.dataset.rm); draw(); return; }
        if (a && !a.disabled) { const id = a.dataset.add; st.ids = st.ids.includes(id) ? st.ids.filter(x => x !== id) : st.ids.concat(id); draw(); }
        if (cp) { const comp = M.comps[+cp.dataset.comp]; st.mode = comp.modes[0]; st.ids = comp.ids.slice(); draw(); }
      });
      BB.$('#tmode').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st.mode = b.dataset.v; draw(); });
      BB.$('#town').addEventListener('change', e => { st.own = e.target.checked; if (st.own && !owned().length) BB.toast('Tick the Cookies you have in My Cookies first'); st.ids = st.ids.filter(i => !st.own || mine(i).owned); draw(); });
      BB.$('#tq').addEventListener('input', draw);
      BB.$('#tauto').addEventListener('click', () => { st.ids = E.bestTeam(st.mode, pool(), size()); draw(); });
      BB.$('#tclear').addEventListener('click', () => { st.ids = []; draw(); });
      draw();
      BB.$('#tmode [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    },
  });

  /* =========================================================== game modes guide (linked from Teams) */
  route(/^os-modes$/, () => {
    const mineIds = owned().map(c => c.id);
    return head('Game modes guide', 'How each mode works, tips, and the Cookies whose kits suit it best.', crumbs('<a href="#os-team">Teams</a>', 'Game modes')) +
      `<nav class="toolbar"><div class="chips">${MODES.map(m => `<a class="chip" href="#os-modes" data-jump="${m.id}">${esc(m.name)}</a>`).join('')}</div></nav>` +
      MODES.map(m => {
        const top = COOKIES.map(c => ({ c, s: E.modeFit(c.id, m.id) })).sort((a, b) => b.s - a.s).slice(0, 6);
        const n = m.size4 ? 4 : 3;
        const yours = mineIds.length >= n ? E.bestTeam(m.id, mineIds, n) : null;
        return `<section class="sec card stack" id="mode-${m.id}" style="gap:16px">
          <div class="row" style="justify-content:space-between"><div><h2>${esc(m.name)}</h2><p class="mute small">${esc(m.size)} · ${esc(m.kind)}</p></div><a class="btn sm" href="#os-team" data-mode="${m.id}">Build a team for this</a></div>
          <p>${esc(m.rules)}</p>
          <div class="grid g2"><div class="stack"><h3>Tips</h3><ul class="prose small" style="padding-left:18px">${m.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
            <h3>What wins here</h3><div class="chips">${Object.entries(m.w).filter(([, w]) => w >= 2).sort((a, b) => b[1] - a[1]).map(([k]) => `<span class="pill">${E.TRAIT_LABEL[k]}</span>`).join('')}</div></div>
          <div class="stack"><h3>Best Cookies for it</h3><div class="bars">${top.map(x => fitBar(x.c.name, x.s, '#os-cookie-' + x.c.id)).join('')}</div></div></div>
          ${yours ? `<div class="stack"><h3>Your best team</h3><div class="row">${yours.map(i => ck(byId[i], 'Lv ' + (mine(i).level || 1), 'sm')).join('')}<span class="pill">Score ${E.teamScore(yours, m.id)}</span></div></div>` : ''}
        </section>`;
      }).join('') + `<section class="sec"><header><h2>Spell cards</h2><p>Six random cards per match. Pick up spawned cards, or take them from enemies who hold them.</p></header><div class="grid g3">${D.spells.map(spellCard).join('')}</div></section>`;
  }, {
    title: 'Game modes', after() {
      BB.$$('[data-jump]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); BB.$('#mode-' + a.dataset.jump)?.scrollIntoView({ behavior: 'smooth' }); }));
    },
  });
  const spellCard = s => `<div class="card row" style="flex-wrap:nowrap;align-items:flex-start;gap:12px"><span class="spell">${img(s.img, s.name)}</span><div><b>${esc(s.name)}</b> <span class="tag">${esc(s.rarity)}</span><p class="small mute">${esc(s.desc)}</p>${s.note ? `<p class="small"><b>${esc(s.note)}</b></p>` : ''}</div></div>`;

  /* =========================================================== my cookies (collection + advice) */
  route(/^os-advisor$/, () => { location.replace('#os-collection'); return ''; }, { title: 'My Cookies' });
  route(/^os-collection$/, () => head('My Cookies', 'Tick the Cookies you have and set their levels. Batchbook then suggests what to level up next and which Cookies would help you most. Everything stays on this device.') + `
    <div id="csum"></div>
    <section class="sec stack" style="margin-top:28px"><h2>All Cookies</h2>
    <div class="toolbar">
      <input id="cq" class="input" type="search" placeholder="Find a Cookie" aria-label="Find a Cookie">
      <div class="seg" id="cshow"><button data-v="all" aria-pressed="true">All</button><button data-v="owned" aria-pressed="false">Mine</button><button data-v="missing" aria-pressed="false">Not yet</button></div>
      <button class="btn sm" id="call">I have them all</button>
      <button class="btn sm" id="cexp">${icon('copy')} Export</button>
      <button class="btn sm" id="cimp">${icon('upload')} Import</button>
    </div>
    <div class="tbl scroll"><table class="stk"><thead><tr><th>Have it</th><th>Cookie</th><th>Level</th><th>Oven Crowns</th><th>HP / ATK</th><th>Next level</th></tr></thead><tbody id="ctb"></tbody></table></div></section>
    <dialog id="cdlg">
      <form method="dialog" class="stack" id="cform"><h3 id="cdt">Import</h3><p class="small mute" id="cdd">Paste a Batchbook export (JSON), or choose the file.</p>
      <textarea id="cta" class="input" style="height:180px;padding:10px;font:13px ui-monospace,monospace"></textarea>
      <input type="file" id="cfile" accept=".json,application/json">
      <div class="row" style="justify-content:flex-end"><button class="btn" value="cancel">Close</button><button class="btn primary" id="cgo" value="ok">Import</button></div></form></dialog>`, {
    title: 'My Cookies', after() {
      let show = 'all';
      const sum = () => {
        const l = owned();
        BB.$('#csum').innerHTML = l.length ? collectionSummary(l, true) + advice(l) : `<div class="empty stack" style="justify-items:center;gap:10px"><b style="color:var(--ink)">Start by ticking the Cookies you have</b><span>Use the list below. You can set levels now or later.</span></div>`;
      };
      const draw = () => {
        const a = acct(), q = BB.$('#cq').value.toLowerCase();
        BB.$('#ctb').innerHTML = COOKIES.filter(c => (!q || c.name.toLowerCase().includes(q)) && (show === 'all' || (show === 'owned') === !!a[c.id]?.owned)).map(c => {
          const m = a[c.id] || {}, L = m.level || 1, s = E.statsAt(c, L), nx = E.chipsTo(c.rarity, L, L + 1);
          return `<tr data-id="${c.id}"><td><input type="checkbox" data-f="owned" ${m.owned ? 'checked' : ''} aria-label="I have ${esc(c.name)}"></td><td>${ck(c, `${cap(c.rarity)} ${esc(ROLE[c.role]?.label)}`, 'sm')}</td>
          <td data-l="Level"><select class="input" data-f="level" style="width:76px;height:36px" aria-label="Level">${Array.from({ length: M.maxLevel }, (_, i) => `<option ${i + 1 === L ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></td>
          <td data-l="Oven Crowns"><input class="input" data-f="crowns" type="number" min="0" inputmode="numeric" value="${m.crowns || ''}" placeholder="0" style="width:96px;height:36px" aria-label="Oven Crowns"></td>
          <td data-l="HP / ATK" class="num">${fmt(s.hp)} / ${fmt(s.atk)}</td><td data-l="Next level" class="num small">${L >= M.maxLevel ? 'Max' : nx == null ? '—' : fmt(nx) + ' Soulchips'}</td></tr>`;
        }).join('');
        sum();
      };
      BB.$('#ctb').addEventListener('change', e => {
        const tr = e.target.closest('tr'), f = e.target.dataset.f; if (!tr || !f) return;
        const v = f === 'owned' ? e.target.checked : +e.target.value || (f === 'level' ? 1 : 0);
        setMine(tr.dataset.id, f === 'owned' ? { owned: v } : { [f]: v, owned: true }); draw();
      });
      BB.$('#csum').addEventListener('click', e => { if (e.target.closest('[data-myteams]')) { const st = store.get(TKEY, { ids: [], mode: 'castle-crasher' }); st.own = true; st.ids = []; store.set(TKEY, st); } });
      BB.$('#cq').addEventListener('input', draw);
      BB.$('#cshow').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; show = b.dataset.v; BB.$$('#cshow button').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); });
      BB.$('#call').addEventListener('click', () => { COOKIES.forEach(c => { if (!mine(c.id).owned) setMine(c.id, { owned: true }); }); draw(); BB.toast('All Cookies ticked'); });
      const dlg = BB.$('#cdlg');
      BB.$('#cexp').addEventListener('click', () => {
        const json = JSON.stringify({ app: 'batchbook', game: 'ovensmash', v: 2, exported: BB.today(), collection: acct(), outfits: Object.keys(outfitsOwned()) }, null, 1);
        BB.$('#cdt').textContent = 'Export'; BB.$('#cdd').textContent = 'Copy this text and keep it somewhere safe, or paste it into Batchbook on another device.';
        BB.$('#cta').value = json; BB.$('#cfile').hidden = true; BB.$('#cgo').textContent = 'Copy'; dlg.dataset.mode = 'exp'; dlg.showModal();
      });
      BB.$('#cimp').addEventListener('click', () => { BB.$('#cdt').textContent = 'Import'; BB.$('#cdd').textContent = 'Paste a Batchbook export (JSON), or choose the file.'; BB.$('#cta').value = ''; BB.$('#cfile').hidden = false; BB.$('#cgo').textContent = 'Import'; dlg.dataset.mode = 'imp'; dlg.showModal(); });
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
        } catch { e.preventDefault(); BB.toast('That does not look like a Batchbook export'); }
      });
      draw();
    },
  });
  function advice(list) {
    const a = acct();
    const upgrades = list.filter(c => (a[c.id].level || 1) < M.maxLevel).map(c => { const L = a[c.id].level || 1, un = M.unlocks.find(u => u.lv > L); return { c, L, un, nx: E.chipsTo(c.rarity, L, L + 1), pr: avgFit(c.id) * (1 + (M.maxLevel - L) / M.maxLevel) + (un && un.lv - L <= 1 ? 12 : 0) }; }).sort((x, y) => y.pr - x.pr).slice(0, 4);
    const gaps = Object.keys(ROLE).filter(r => !list.some(c => c.role === r));
    const wish = COOKIES.filter(c => !a[c.id]?.owned).map(c => ({ c, gap: gaps.includes(c.role), s: avgFit(c.id) + (gaps.includes(c.role) ? 12 : 0) })).sort((x, y) => y.s - x.s).slice(0, 4);
    const tile = (c, line) => `<a class="card row" href="#os-cookie-${c.id}" style="flex-wrap:nowrap;gap:12px;padding:14px">${img(c.img.head, c.short).replace('<img ', '<img style="width:44px;height:44px;border-radius:50%;object-fit:cover;background:var(--soft);flex:none" ')}<div class="stack" style="gap:2px"><b>${esc(c.name)}</b><span class="small mute">${line}</span></div></a>`;
    return `<section class="sec stack" style="margin-top:28px"><div class="row" style="justify-content:space-between"><h2>Level these up next</h2><a class="link small" href="#os-team" data-myteams>See your best teams →</a></div>
      <p class="hint">Strong Cookies that are still low level, or one level away from a new skill or passive.</p>
      ${upgrades.length ? `<div class="grid g2">${upgrades.map(u => tile(u.c, `Lv ${u.L} → ${u.L + 1}${u.nx != null ? ` · ${fmt(u.nx)} Soulchips` : ''}${u.un && u.un.lv - u.L <= 1 ? ` · unlocks: ${esc(u.un.what)}` : ''}`)).join('')}</div>` : '<p class="mute">Every Cookie you have is at max level.</p>'}</section>
      ${wish.length ? `<section class="sec stack" style="margin-top:28px"><h2>Worth getting</h2><p class="hint">Strong all-rounders you don't have yet${gaps.length ? `, and roles you're missing (${gaps.map(g => ROLE[g].label).join(', ')})` : ''}.</p>
      <div class="grid g2">${wish.map(w => tile(w.c, `${cap(w.c.rarity)} ${esc(ROLE[w.c.role].label)}${w.gap ? ' · fills a missing role' : ''}`)).join('')}</div></section>` : ''}`;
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
        BB.$('#cmpout').innerHTML = `<div class="tbl scroll"><table><thead><tr><th></th>${cs.map(c => `<th>${ck(c, '', 'sm')}</th>`).join('')}</tr></thead><tbody>${rows.map(([l, f]) => `<tr><td class="mute small">${l}</td>${cs.map(c => `<td class="num">${f(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
        <div class="grid g3" style="margin-top:14px">${cs.map(c => `<div class="card stack"><b>${esc(c.short)}: strengths</b>${bars(E.traits[c.id])}</div>`).join('')}</div>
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

  /* =========================================================== outfits */
  // Card shows the outfit's illustration; hovering (or pressing and holding) swaps to its in-game model.
  const outfitFig = o => {
    const a = o.cut?.art, m = o.cut?.img;
    if (!a && !m) return `<div class="kart none">${NOART(o.cookie)}</div>`;
    return BB.kart(a || m, o.name, { after: a ? '' : '<span class="kflag">No illustration yet</span>' });
  };
  route(/^os-outfits$/, () => {
    const rars = ['epic', 'rare', 'common', 'original'].filter(r => OUTFITS.some(o => o.rarity === r));
    return head('Outfits', `All ${OUTFITS.length} OvenSmash outfits with their official illustrations. Tap one for details and tick the ones you have.`) + `
    <div class="toolbar">
      <input id="oq" class="input" type="search" placeholder="Search outfits, Cookies or series" aria-label="Search outfits">
      <select id="ock" class="input" style="width:auto;flex:0 1 240px" aria-label="Cookie"><option value="">All Cookies</option>${[...COOKIES].sort((a, b) => a.name.localeCompare(b.name)).filter(c => c.costumes.length).map(c => `<option value="${c.id}">${esc(c.name)} (${c.costumes.length})</option>`).join('')}</select>
      <div class="seg" id="oown"><button data-v="all">All</button><button data-v="owned">Mine</button><button data-v="missing">Not yet</button></div>
    </div>
    <div class="toolbar"><div class="chips" id="orar"><button class="chip" data-v="">All rarities</button>${rars.map(r => `<button class="chip" data-v="${r}">${r === 'original' ? 'Original' : rarityImg(r)}</button>`).join('')}</div><span class="small mute" id="ocount"></span></div>
    <div class="cgrid" id="ogrid"></div>
    <p class="note" style="margin-top:20px">${OUTFITS.filter(o => o.cut?.art || o.cut?.img).length} of ${OUTFITS.length} outfits have art on the wiki so far. The rest show a placeholder until it's uploaded.</p>
    <dialog id="odlg" class="wide" aria-labelledby="odn"><div id="obody"></div></dialog>`;
  }, {
    title: 'Outfits', after() {
      const f = Object.assign({ q: '', ck: '', rar: '', own: 'all' }, ui('ofilters', {}));
      const pre = ui('ocookie', ''); if (pre) { f.ck = pre; setUi('ocookie', ''); }
      const press = (sel, v) => BB.$$(sel + ' button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
      BB.$('#oq').value = f.q; BB.$('#ock').value = f.ck; press('#orar', f.rar); press('#oown', f.own);
      const draw = () => {
        setUi('ofilters', f);
        const own = outfitsOwned(), q = f.q.trim().toLowerCase();
        const list = OUTFITS.filter(o => (!q || (o.name + ' ' + o.cookie.name + ' ' + (o.series || '')).toLowerCase().includes(q)) && (!f.ck || o.cookie.id === f.ck) && (!f.rar || o.rarity === f.rar) && (f.own === 'all' || (f.own === 'owned') === !!own[o.id]))
          .sort((a, b) => (!a.cut?.art - !b.cut?.art) || (!(a.cut?.art || a.cut?.img) - !(b.cut?.art || b.cut?.img)) || (b.released || '').localeCompare(a.released || ''));
        BB.$('#ocount').textContent = `${list.length} shown · ${Object.keys(own).length} ticked`;
        BB.$('#ogrid').innerHTML = list.map((o, i) => `<div class="kcard" data-open="${esc(o.id)}" role="button" tabindex="0" aria-label="${esc(o.name)}" style="--i:${i}">
          ${outfitFig(o)}
          <button class="chk" data-own="${esc(o.id)}" aria-pressed="${!!own[o.id]}" aria-label="I have ${esc(o.name)}" title="I have this">${icon('check')}</button>
          <div class="kmeta"><b>${esc(o.name)}</b><span>${o.rarity === 'original' ? '<span class="rtext">Original</span>' : o.rarity ? rarityImg(o.rarity) : ''}<i>${esc(o.cookie.short)}</i></span></div></div>`).join('') || '<p class="empty" style="grid-column:1/-1">No outfits match. Try another search or filter.</p>';
      };
      const dlg = BB.$('#odlg');
      const open = id => {
        const o = outfitById[id]; if (!o) return;
        const views = [['art', 'Illustration'], ['img', 'In game']].filter(([k]) => o.cut?.[k]);
        BB.$('#obody').innerHTML = `<div class="oview">
          <div class="stack" style="gap:10px"><div class="vframe" id="ovf"></div>
            ${views.length > 1 ? `<div class="seg" id="ovk" style="justify-self:center">${views.map(([k, l], i) => `<button data-k="${k}" aria-pressed="${i === 0}">${l}</button>`).join('')}</div>` : ''}</div>
          <div class="stack">
            <div class="row" style="justify-content:space-between;flex-wrap:nowrap"><h2 id="odn">${esc(o.name)}</h2><button class="iconbtn" id="ox" aria-label="Close">${icon('x')}</button></div>
            <p><a class="link" href="#os-cookie-${o.cookie.id}">${esc(o.cookie.name)}</a> <span class="mute small">· ${esc(ROLE[o.cookie.role]?.label)}</span></p>
            <div class="row">${o.rarity === 'original' ? '<span class="pill">Original outfit</span>' : o.rarity ? rarity(o.rarity) : ''}${o.series ? `<span class="pill">${esc(o.series)}</span>` : ''}${o.released ? `<span class="pill">${BB.date(o.released)}</span>` : ''}</div>
            ${o.desc ? `<p class="story">${esc(o.desc)}</p>` : ''}
            <label class="row small" style="min-height:44px"><input type="checkbox" id="oown1" ${outfitsOwned()[o.id] ? 'checked' : ''}> I have this outfit</label>
            <p class="small mute">${madeBy(o.by)}. Text: <a class="link" href="${esc(outfitSrc(o))}" target="_blank" rel="noopener">${esc(o.cookie.name)} outfits on the Cookie Run Wiki</a>. © Devsisters.</p>
          </div></div>`;
        BB.$('#ox').onclick = () => dlg.close();
        const show = k => {
          const fr = BB.$('#ovf'), cut = o.cut?.[k], hw = fr.clientHeight / fr.clientWidth || 1.25;
          fr.innerHTML = !k || !cut ? `<div class="kart none">${NOART(o.cookie)}</div>` : BB.kart(cut, o.name, { cls: 'big', min: .8, max: 1.6, eager: true, behind: `<span class="kname" aria-hidden="true">${esc(o.cookie.short)}</span>` });
          replay(fr);
        };
        BB.$('#ovk')?.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; BB.$$('#ovk button').forEach(x => x.setAttribute('aria-pressed', x === b)); show(b.dataset.k); });
        BB.$('#oown1').onchange = () => { toggleOutfit(o.id); draw(); };
        dlg.showModal(); show(views[0]?.[0]);
      };
      dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
      const grid = BB.$('#ogrid');
      // Press and hold on touch screens shows the in-game model, like hovering with a mouse.
      let hold = null;
      const unpeek = () => { clearTimeout(hold); BB.$$('#ogrid .peek').forEach(x => x.classList.remove('peek')); };
      grid.addEventListener('pointerdown', () => {});
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => grid.addEventListener(t, unpeek));
      grid.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[data-open]')) open(e.target.dataset.open); });
      grid.addEventListener('click', e => {
        const own = e.target.closest('[data-own]');
        if (own) { e.stopPropagation(); const on = toggleOutfit(own.dataset.own); own.setAttribute('aria-pressed', on); BB.$('#ocount').textContent = BB.$('#ocount').textContent.replace(/\d+ ticked/, `${Object.keys(outfitsOwned()).length} ticked`); if (f.own !== 'all') draw(); return; }
        const c = e.target.closest('[data-open]'); if (!c) return;
        if (c.dataset.peeked) { delete c.dataset.peeked; return; }
        open(c.dataset.open);
      });
      grid.addEventListener('keydown', e => { const c = e.target.closest('[data-open]'); if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(c.dataset.open); } });
      BB.$('#oq').addEventListener('input', e => { f.q = e.target.value; draw(); });
      BB.$('#ock').addEventListener('change', e => { f.ck = e.target.value; draw(); });
      BB.$('#orar').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; f.rar = b.dataset.v; press('#orar', f.rar); draw(); });
      BB.$('#oown').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; f.own = b.dataset.v; press('#oown', f.own); draw(); });
      draw();
      const focus = ui('ofocus', ''); if (focus) { setUi('ofocus', ''); open(focus); }
    },
  });

  /* ---------- links that carry a choice to the next page ---------- */
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-ocookie]'); if (a) setUi('ocookie', a.dataset.ocookie);
    const f = e.target.closest('[data-ofocus]'); if (f) setUi('ofocus', f.dataset.ofocus);
    const m = e.target.closest('[data-mode]'); if (m) { const st = store.get(TKEY, { ids: [], own: false }); if (st.mode !== m.dataset.mode) st.ids = []; st.mode = m.dataset.mode; store.set(TKEY, st); }
    const c = e.target.closest('[data-cmp]'); if (c) { const cur = store.get('ovensmash:compare', []); store.set('ovensmash:compare', [c.dataset.cmp, ...cur.filter(x => x && x !== c.dataset.cmp)].slice(0, 3)); }
  }, true);

  /* ---------- search index for the command palette ---------- */
  BB.searchIndex = (BB.searchIndex || []).concat(COOKIES.map(c => ({ label: c.name, sub: `${ROLE[c.role]?.label} · ${cap(c.rarity)}`, href: '#os-cookie-' + c.id, img: c.img.head, extra: Object.values(c.skills).flatMap(s => s.variants.map(v => v.name)).join(' ') })),
    OUTFITS.map(o => ({ label: o.name, sub: `Outfit · ${o.cookie.short}`, href: '#os-outfits', img: o.cut?.art?.src || o.cut?.img?.src || o.cookie.img.head, focus: o.id })));
})();
