/* App shell: header, routing, hub pages and the search palette. */
(function () {
  const { esc, icon, img, route } = BB;

  /* ---------- hub-level pages (the OvenSmash home answers #, #home and #os) ---------- */
  route(/^about$/, () => {
    const os = BB.os, M = os?.M;
    return `<header class="pagehead"><h1>About Batchbook</h1><p>An unofficial, fan-made companion for the Cookie Run games. It is not affiliated with or endorsed by Devsisters.</p></header>
    <div class="prose">
      <h2>Why it exists</h2>
      <p>Game data is scattered across wikis, patch notes, videos and tier lists that disagree with each other. Batchbook gathers it in one place, keeps track of where each fact came from, and does the tedious maths for you. AI is used the way it should be: to read, organise, cross-check and calculate. Nothing on this site is generated art. Every image is official artwork credited to the Cookie Run Wiki: Cookie illustrations, in-game models and costume illustrations for both games. Cookies and costumes are always shown with their art, never icons. Each figure is trimmed and staged to its own shape, so tall Cookies, wide poses and chibi models each get a frame that suits them.</p>
      <h2>Where the data comes from</h2>
      <ul>${M ? Object.values(M.sources).map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a>: ${esc(s.what)}</li>`).join('') : ''}</ul>
      <p>The OvenSmash database (${os ? os.D.cookies.length : 0} Cookies, generated ${os ? BB.date(os.D.generated) : ''}) and the Tower of Adventures database (${BB.toa ? BB.toa.D.cookies.length : 0} Cookies, ${BB.toa ? BB.toa.D.cookies.reduce((n, c) => n + c.costumes.length, 0) : 0} costumes, generated ${BB.toa ? BB.date(BB.toa.D.generated) : ''}) are rebuilt by scripts that reads the wiki's public API, so after each patch the stats, skills and changelogs update in one step.</p>
      <h2>Where the images come from</h2>
      <p>Illustrations and 3D models currently come from the Cookie Run Wiki. Batchbook is set up to prefer official Devsisters illustration assets and CookieRun Comic Studio 3D models as soon as they are added; every Cookie and outfit page names the source of its images.</p>
      <p>Font: Commissioner by The Commissioner Project Authors, under the SIL Open Font License.</p>
      <h2>How the analysis works</h2>
      <ul>
        <li><b>Kit profile.</b> Each Cookie's skill text is scanned for crowd control (stun, freeze, pull, knock-back, slow…), healing and shields, mobility (dashes, leaps, stealth), area damage, durability (base HP, damage reduction, CC immunity), burst, range and Demolition. Scores are scaled against the whole roster from 0 to 5.</li>
        <li><b>Mode fit.</b> Each mode weights those traits by what wins it (Castle Crasher wants durability, sustain and area damage; Jelly Race wants mobility). Fit = those traits weighted by what the mode rewards.</li>
        <li><b>Team score.</b> The team's best value in each trait counts fully, the second partly, so overlapping kits give diminishing returns. Missing frontline or three of one role costs points.</li>
        <li><b>Tower of Adventures parties.</b> Score out of 100: roles covered (a Fighter fills the Burst gauge, a Tagger sets up STRIKE damage, a Support keeps the party alive) 40, element match with the mode's recommended element 35, and Cookie strength 25. Strength is a rough guide from rarity, how recent the Cookie is and whether it has a signature artifact, not a tier list.</li>
        <li><b>My Cookies advice.</b> Uses your levels: strong Cookies that are still low level, or one level away from a skill or passive unlock, rise to the top of the list.</li>
      </ul>
      <p class="note">These are models, not gospel. They are good at spotting gaps and fits, but they can't see mechanics such as projectile speed or hitbox size. Build guides from human testers are always credited.</p>
      <h2>Your data</h2>
      <p>Your collections are saved in this browser, inside Batchbook accounts. You can keep several accounts on one device (one per game account, or one per person), and move any of them to another device with its backup code on the <a class="link" href="#account">Accounts</a> page. Nothing is sent to a server.</p>
      <h2>Credits</h2>
      <p>CookieRun, OvenSmash, Tower of Adventures and all character art © Devsisters Corp. Text and images via the <a href="https://cookierun.wiki" target="_blank" rel="noopener">Cookie Run Wiki</a> (CC BY-SA) and its editors. Tier and build guides credited where shown.</p>
    </div>`;
  }, { title: 'About' });


  /* ---------- accounts: several on one device, each with its own saved Cookies ---------- */
  route(/^account$/, () => {
    const A = BB.accounts, cur = A.current();
    return `<header class="pagehead"><h1>Accounts</h1><p>Each account keeps its own OvenSmash and Tower of Adventures collection, costumes and teams. Use one per game account, or one for each person sharing this device.</p></header>
    <section class="stack"><h2>Your accounts</h2>
      <div class="stack" id="alist" style="gap:10px">${A.list().map(x => `<div class="card row acct ${x.id === cur ? 'on' : ''}" data-id="${x.id}">
        <span class="av">${esc((x.name.trim()[0] || '?').toUpperCase())}</span>
        <div class="stack" style="gap:2px;flex:1;min-width:0"><b>${esc(x.name)}</b><span class="small mute">${x.id === cur ? 'In use' : 'Saved on this device'}</span></div>
        ${x.id === cur ? '<span class="pill">Current</span>' : '<button class="btn sm primary" data-use>Switch</button>'}
        <button class="btn sm" data-ren>Rename</button>${A.list().length > 1 ? '<button class="btn sm" data-del>Delete</button>' : ''}</div>`).join('')}</div>
      <div class="row"><button class="btn" id="aadd">${icon('plus')} Add an account</button></div></section>
    <section class="sec stack"><h2>Move to another device</h2>
      <p class="mute">Your accounts are saved in this browser. To use one somewhere else, copy its backup code here and paste it on the other device. The code holds both games.</p>
      <div class="grid g2">
        <div class="card stack"><h3>Back up “${esc(A.name())}”</h3><textarea class="input code" id="aexp" readonly rows="5"></textarea><div class="row"><button class="btn sm primary" id="acopy">${icon('copy')} Copy code</button><button class="btn sm" id="afile">Save as file</button></div></div>
        <div class="card stack"><h3>Restore from a code</h3><textarea class="input code" id="aimp" rows="5" placeholder="Paste a Batchbook backup code"></textarea><div class="row"><button class="btn sm primary" id="ago">Add as a new account</button><button class="btn sm" id="ainto">Replace “${esc(A.name())}”</button></div></div>
      </div></section>`;
  }, {
    title: 'Accounts', after() {
      const A = BB.accounts;
      BB.$('#aexp').value = A.exportCode();
      BB.$('#alist').addEventListener('click', e => {
        const row = e.target.closest('[data-id]'); if (!row) return; const id = row.dataset.id;
        if (e.target.closest('[data-use]')) { A.use(id); BB.toast(`Switched to ${A.name(id)}`); render(); }
        if (e.target.closest('[data-ren]')) { const n = prompt('Account name', A.name(id)); if (n) { A.rename(id, n); render(); } }
        if (e.target.closest('[data-del]') && confirm(`Delete “${A.name(id)}” and everything saved in it on this device? Back it up first if you might need it.`)) { A.remove(id); render(); }
      });
      BB.$('#aadd').addEventListener('click', () => { const n = prompt('Name the new account', `Account ${A.list().length + 1}`); if (n === null) return; A.add(n); BB.toast('New account ready. Its collections start empty.'); render(); });
      BB.$('#acopy').addEventListener('click', () => BB.copy(BB.$('#aexp').value, 'Backup code copied'));
      BB.$('#afile').addEventListener('click', () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([BB.$('#aexp').value], { type: 'text/plain' })); a.download = `batchbook-${A.name().replace(/\W+/g, '-').toLowerCase()}.txt`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); });
      const imp = asNew => { try { A.importCode(BB.$('#aimp').value, asNew); BB.toast(asNew ? 'Account restored' : 'Account replaced'); render(); } catch (err) { BB.toast(err.message); } };
      BB.$('#ago').addEventListener('click', () => imp(true));
      BB.$('#ainto').addEventListener('click', () => { if (confirm(`Replace what is saved in “${A.name()}” with the code?`)) imp(false); });
    },
  });

  /* ---------- shell: one quiet top bar (logo, game, pages, search, you); bottom bar below 1024px ---------- */
  const app = document.getElementById('app');
  const themeSeg = () => { const c = BB.theme.chosen(); return [['light', 'Light', 'sun'], ['dark', 'Dark', 'moon'], ['', 'Auto', 'contrast']].map(([v, l, ic]) => `<button data-theme="${v}" aria-pressed="${(c || '') === v}">${icon(ic)}<span>${l}</span></button>`).join(''); };
  app.innerHTML = `
    <header class="hdr">
      <div class="top">
        <a class="brand" href="#home" aria-label="Batchbook home"><i></i><b>batchbook</b></a>
        <div class="pop gamesel">
          <button class="gpill" id="gbtn" aria-haspopup="true" aria-expanded="false"><span id="gname"></span>${icon('chev')}</button>
          <div class="menu" id="gmenu" role="menu" hidden></div>
        </div>
        <nav class="tabs" id="nav" aria-label="Pages"></nav>
        <div class="right">
          <button class="sbtn" data-search aria-label="Search">${icon('search')}<span>Search</span><kbd>/</kbd></button>
          <div class="pop mesel">
            <button class="iconbtn acctbtn" id="me" aria-haspopup="true" aria-expanded="false"></button>
            <div class="menu mepanel" id="mepanel" hidden>
              <a class="merow" href="#account" id="meacct"></a>
              <div class="mesec"><span class="melbl">Theme</span><div class="seg full" id="metheme">${themeSeg()}</div></div>
              <label class="mesec"><span class="melbl">Language</span>
                <select class="input" id="melang" data-noi18n>${BB.lang.list.map(([c, n]) => `<option value="${c}" lang="${c}" ${c === BB.lang.current ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
              <a class="mefoot link small" href="#about">About & sources</a>
            </div>
          </div>
        </div>
      </div>
    </header>
    <main id="main" tabindex="-1"></main>
    <footer class="site"><span>Batchbook is an unofficial fan project, not affiliated with Devsisters. CookieRun and all character art © Devsisters Corp., via the Cookie Run Wiki (CC BY-SA).</span><a class="link" href="#about">About & sources</a></footer>
    <nav class="bbar" id="bbar" aria-label="Pages"></nav>`;

  /* small popovers: one open at a time, closed by a tap outside, Escape or choosing */
  const pops = [['#gbtn', '#gmenu'], ['#me', '#mepanel']].map(([b, m]) => ({ b: BB.$(b), m: BB.$(m) }));
  const setPop = (p, on) => { p.m.hidden = !on; p.b.setAttribute('aria-expanded', on); };
  pops.forEach(p => p.b.addEventListener('click', e => { e.stopPropagation(); const on = p.m.hidden; pops.forEach(q => setPop(q, false)); setPop(p, on); }));
  const closePops = () => pops.forEach(p => setPop(p, false));
  document.addEventListener('click', e => { if (!e.target.closest('.pop')) closePops(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') closePops(); });
  addEventListener('hashchange', closePops);
  BB.$('#gmenu').addEventListener('click', e => { if (e.target.closest('a')) closePops(); });
  BB.$('#mepanel').addEventListener('click', e => { if (e.target.closest('a')) closePops(); });
  BB.$('#metheme').addEventListener('click', e => {
    const b = e.target.closest('[data-theme]'); if (!b) return;
    BB.theme.set(b.dataset.theme || null);
    BB.$$('#metheme button').forEach(x => x.setAttribute('aria-pressed', x === b));
  });
  BB.$('#melang').addEventListener('change', e => BB.lang.set(e.target.value));
  // Follow the device only until the user picks a mode themselves.
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => { if (!BB.theme.chosen()) BB.theme.apply(); });

  function currentGame(h) { return BB.games.find(g => h === g.prefix || h.startsWith(g.prefix + '-')) || null; }
  function navFor(h) {
    if (h === '' || h === 'home') h = 'os';
    const cur = currentGame(h), g = cur || BB.games.find(x => x.id === BB.store.get('lastGame', 'ovensmash')) || BB.games[0];
    if (cur) BB.store.set('lastGame', cur.id);
    const live = BB.games.filter(x => x.status === 'live');
    BB.$('#gname').textContent = g.short || g.name;
    BB.$('#gbtn').title = BB.$('#gbtn').ariaLabel = g.full;
    BB.$('#gmenu').innerHTML = live.map(x => `<a role="menuitemradio" href="#${x.prefix}" aria-checked="${x === g}"><b>${esc(x.full)}</b><span>${esc(x.blurb || '')}</span></a>`).join('');
    const an = BB.accounts.name(), ini = esc((an.trim()[0] || '?').toUpperCase());
    const me = BB.$('#me'); me.innerHTML = `<span class="av">${ini}</span>`; me.title = me.ariaLabel = `Account: ${an}`; me.toggleAttribute('data-current', h === 'account');
    BB.$('#meacct').innerHTML = `<span class="av">${ini}</span><span class="stack" style="gap:0"><b>${esc(an)}</b><span class="small mute">Accounts and backup</span></span>${icon('arrow')}`;
    const items = g.nav.filter(n => n.h);
    const more = (g.more || []).find(n => n.h === h || h.startsWith(n.h + '-'));
    const key = !cur ? null : items.some(n => n.h === h) ? h : more ? more.parent
      : h.startsWith(g.prefix + '-cookie-') ? g.prefix + '-cookies' : h === 'os-advisor' ? 'os-collection' : null;
    const link = n => `<a href="#${n.h}" ${n.h === key ? 'aria-current="page"' : ''}>${icon(n.icon)}<span>${esc(n.label)}</span></a>`;
    BB.$('#nav').innerHTML = items.map(link).join('');
    BB.$('#bbar').innerHTML = items.map(link).join('');
    BB.$('#bbar').hidden = items.length < 2;
  }

  function render() {
    const h = decodeURIComponent(location.hash.replace(/^#/, ''));
    navFor(h);
    const main = BB.$('#main');
    let html = null, r, m;
    for (r of BB.routes) { m = h.match(r.re); if (m) { html = r.render(m); if (html != null) break; } }
    if (html == null) { r = null; html = `<div class="empty stack" style="justify-items:center"><h2>Page not found</h2><a class="btn" href="#home">Go home</a></div>`; }
    main.classList.remove('enter'); main.innerHTML = html; void main.offsetWidth; main.classList.add('enter');
    const t = r && (typeof r.title === 'function' ? r.title(m) : r.title);
    document.title = t ? `${BB.t(t)} · Batchbook` : 'Batchbook: Cookie Run companion';
    if (r?.after) r.after(m);
    window.scrollTo(0, 0);
  }
  /* ---------- switching games: a black panel sweeps across with a moving pattern, then away ---------- */
  const gameOf = h => (h === '' || h === 'home') ? BB.games[0] : currentGame(h);
  let shown = gameOf(decodeURIComponent(location.hash.replace(/^#/, ''))), swiping = false;
  const ELEVATOR = `<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="7" y="7" width="34" height="34" rx="4" fill="none" stroke="currentColor" stroke-width="2.2"/><path class="door l" d="M12 12h11v24H12z"/><path class="door r" d="M25 12h11v24H25z"/></svg>`;
  function swipe(from, to, done) {
    const fi = BB.games.indexOf(from) + 1, ti = BB.games.indexOf(to) + 1, up = ti > fi;
    const floor = n => String(n).padStart(2, '0');
    const el = document.createElement('div');
    el.className = `gswipe ${up ? 'up' : 'down'}`; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<div class="pat"></div>
      <div class="hud">
        <div class="hud-top">${ELEVATOR}<span class="dir"><i class="arr">${up ? '▲' : '▼'}</i><i class="arr">${up ? '▲' : '▼'}</i></span><span class="lbl">${BB.t(up ? 'Going up' : 'Going down')}</span></div>
        <div class="floors">
          <div class="fl from"><b>${floor(fi)}</b><span><small>${BB.t('Leaving')}</small>${esc(from.full || from.name)}</span></div>
          <div class="fl to"><b>${floor(ti)}</b><span><small>${BB.t('Arriving')}</small>${esc(to.full || to.name)}</span></div>
        </div>
      </div>`;
    document.body.append(el);
    swiping = true;
    void el.offsetWidth; el.classList.add('in');   // start from the hidden state so every part animates
    setTimeout(() => { done(); el.classList.add('out'); }, 1350);
    setTimeout(() => { el.remove(); swiping = false; }, 2050);
  }
  addEventListener('hashchange', () => {
    const g = gameOf(decodeURIComponent(location.hash.replace(/^#/, '')));
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (g && shown && g !== shown && !calm && !swiping) { const from = shown; shown = g; swipe(from, g, render); return; }
    if (g) shown = g;
    if (!swiping) render(); else setTimeout(render, 1360);
  });
  // Re-render list pages if storage changes in another tab.
  addEventListener('storage', e => { if (/collection|accounts/.test(e.key || '')) render(); });
  BB.on('account', () => navFor(decodeURIComponent(location.hash.replace(/^#/, ''))));

  /* ---------- search palette ---------- */
  function palette() {
    if (BB.$('.pal')) return;
    const pages = BB.games.flatMap(g => g.nav.concat(g.more || []).filter(n => n.h).map(n => ({ label: n.label, sub: g.name, href: '#' + n.h }))).concat([{ label: 'About & sources', sub: 'Batchbook', href: '#about' }, { label: 'Accounts and backup', sub: 'Batchbook', href: '#account' }]);
    const all = (BB.searchIndex || []).concat(pages);
    const box = document.createElement('div'); box.className = 'pal';
    box.innerHTML = `<div class="box" role="dialog" aria-label="Search"><input placeholder="Search Cookies, skills and pages" aria-label="Search"><ul role="listbox"></ul></div>`;
    document.body.append(box);
    const inp = box.querySelector('input'), ul = box.querySelector('ul'); let sel = 0, res = [];
    const draw = () => {
      const q = inp.value.trim().toLowerCase();
      res = (q ? all.filter(x => (x.label + ' ' + (x.extra || '') + ' ' + x.sub).toLowerCase().includes(q)) : all).slice(0, 12);
      sel = Math.min(sel, Math.max(0, res.length - 1));
      ul.innerHTML = res.map((x, i) => `<li role="option" aria-selected="${i === sel}"><a href="${x.href}"${x.focus ? ` data-ofocus="${esc(x.focus)}"` : ''}${x.tfocus ? ` data-tfocus="${esc(x.tfocus)}"` : ''}>${x.img ? `<img src="${esc(x.img)}" alt="">` : `<span style="width:28px;color:var(--mute)">${icon('arrow')}</span>`}${esc(x.label)}<span>${esc(x.sub)}</span></a></li>`).join('') || '<li class="mute small" style="padding:12px">No matches</li>';
    };
    const close = () => box.remove();
    box.addEventListener('click', e => { if (e.target === box || e.target.closest('a')) close(); });
    inp.addEventListener('input', () => { sel = 0; draw(); });
    inp.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { sel = Math.min(res.length - 1, sel + 1); draw(); e.preventDefault(); }
      if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); draw(); e.preventDefault(); }
      if (e.key === 'Enter' && res[sel]) { if (res[sel].focus) BB.store.set('ovensmash:ui:ofocus', res[sel].focus); if (res[sel].tfocus) BB.store.set('toa:ui:ofocus', res[sel].tfocus); location.hash = res[sel].href; if ((res[sel].focus || res[sel].tfocus) && location.hash === res[sel].href) dispatchEvent(new HashChangeEvent('hashchange')); close(); }
      if (e.key === 'Escape') close();
    });
    draw(); inp.focus();
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-search]')) palette(); });
  addEventListener('keydown', e => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);
    if ((e.key === '/' && !typing) || (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey))) { e.preventDefault(); palette(); }
  });

  render();
})();
