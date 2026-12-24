/* CrumbLog core: tiny helpers shared by every game module.
 * Games register themselves with BB.registerGame({...}); see games/registry.js. */
(function () {
  const BB = window.BB = window.BB || {};

  /* ---------- html ---------- */
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  BB.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ESC[c]);
  // Wiki prose was sanitised at build time to text + <b>/<i> only; this keeps just those.
  BB.rich = s => BB.esc(s).replace(/&lt;(\/?)(b|i)&gt;/g, '<$1$2>').replace(/\n/g, '<br>');
  BB.fmt = n => n == null ? '—' : Number(n).toLocaleString('en-US');
  BB.date = iso => { if (!iso) return '—'; const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); };
  BB.today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  BB.daysSince = iso => { if (!iso) return Infinity; const [y, m, d] = iso.split('-').map(Number); return Math.floor((Date.now() - new Date(y, m - 1, d)) / 864e5); };
  BB.$ = (s, r = document) => r.querySelector(s);
  BB.$$ = (s, r = document) => [...r.querySelectorAll(s)];
  BB.img = (src, alt = '', cls = '') => src
    ? `<img src="${BB.esc(src)}" alt="${BB.esc(alt)}" loading="lazy" decoding="async"${cls ? ` class="${cls}"` : ''} onerror="this.replaceWith(BB.ph(this.alt))">`
    : BB.phHtml(alt, cls);
  BB.phHtml = (alt, cls = '') => `<span class="ph ${cls}" aria-label="${BB.esc(alt)}" style="display:grid;place-items:center;width:100%;height:100%;min-height:40px;font:800 22px var(--display);color:var(--mute);background:var(--soft);border-radius:inherit">${BB.esc((alt || '?').trim()[0] || '?')}</span>`;
  /* Art direction: stage a trimmed figure (cut = {src, ar, fx, fy}) to its own shape inside a
     frame whose height/width ratio is hw. Tall figures scale up and break out of the top,
     wide ones get a cinematic crop that follows the head, square ones sit grounded. */
  BB.art = (cut, alt = '', o = {}) => {
    if (!cut) return o.fallback ?? BB.phHtml(alt);
    const hw = o.hw || 1, A = o.area || .82, ov = o.over || {}, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const ar = cut.ar, shape = ar < .78 ? 'tall' : ar > 1.25 ? 'wide' : 'sq';
    let z = ov.z || clamp(Math.sqrt(A / (ar * hw)), .5, o.zmax || 1.12);
    let wf = z * ar * hw;
    const wmax = o.wmax || 1;   // never crop a figure at the sides: it stands free on the page
    if (wf > wmax && !ov.z) { z = wmax / (ar * hw); wf = wmax; }
    const fx = ov.x ?? cut.fx;
    let left = o.align === 'right' && wf < 1 ? 97 - wf * 100 : wf <= 1 ? clamp(50 - wf * 50 + (fx - .5) * wf * 40, 0, 100 - wf * 100) : clamp(50 - fx * wf * 100, 100 - wf * 100, 0);
    const bottom = ov.y ?? (shape === 'wide' && z < 1 ? (1 - z) * (o.float ?? 50) : 0);
    const r = v => +v.toFixed(2);
    return `<img class="fig ${shape}${z > 1.001 ? ' pops' : ''}" src="${BB.esc(cut.src)}" alt="${BB.esc(alt)}" loading="lazy" decoding="async" style="height:${r(z * 100)}%;width:${r(wf * 100)}%;left:${r(left)}%;bottom:${r(bottom)}%" onerror="this.replaceWith(BB.ph(this.alt))">`;
  };
  /* A card frame that takes the art's own shape (clamped), so the illustration fills it with no empty
     band above or beside it. The box behind covers its lower part; the top stands free. */
  BB.kart = (cut, alt = '', o = {}) => {
    if (!cut) return `<div class="kart none">${o.fallback || ''}</div>`;
    const ar = Math.min(o.max || 1.5, Math.max(o.min || .72, cut.ar));
    return `<div class="kart ${o.cls || ''}" style="--ar:${ar.toFixed(3)}">${o.behind || ''}<img src="${BB.esc(cut.src)}" alt="${BB.esc(alt)}" loading="${o.eager ? 'eager' : 'lazy'}" decoding="async" onerror="this.replaceWith(BB.ph(this.alt))">${o.after || ''}</div>`;
  };
  /* The front page's full-screen showcase of the newest Cookie: art, its name huge behind it, facts and the patch. */
  BB.showcase = o => `<section class="show">
      <div class="show-bg" aria-hidden="true"><span class="show-name">${BB.esc(o.short)}</span></div>
      <a class="show-fig" href="${o.href}" aria-label="${BB.esc(o.name)}"><img src="${BB.esc(o.cut.src)}" alt="${BB.esc(o.name)}" decoding="async" fetchpriority="high" style="--ar:${o.cut.ar}"></a>
      <div class="show-info">
        <span class="eyebrow">${o.eyebrow}</span>
        <h1>${BB.esc(o.name)}</h1>
        <div class="row">${o.pills}</div>
        ${o.quote ? `<p class="show-quote">“${BB.esc(o.quote)}”</p>` : ''}
        ${o.fact ? `<div class="show-fact"><span class="melbl">${BB.icon('spark')} <span>Fun fact</span></span><p>${BB.rich(o.fact)}</p></div>` : ''}
        <div class="row">${o.actions}</div>
      </div>
      <a class="show-patch" href="${o.patchHref}"><span class="pchip">${BB.esc(o.patchTag)}</span><span class="ptxt">${o.patchText}</span>${BB.icon('arrow')}</a>
    </section>`;
  BB.funFact = c => (c.trivia || []).map(t => t.replace(/<[^>]+>/g, '')).find(t => t.length > 30 && t.length < 260) || null;
  BB.artShape = cut => !cut ? 'sq' : cut.ar < .78 ? 'tall' : cut.ar > 1.25 ? 'wide' : 'sq';
  BB.ph = alt => { const t = document.createElement('template'); t.innerHTML = BB.phHtml(alt); return t.content.firstChild; };

  /* ---------- icons (stroke, 24 grid) ---------- */
  const P = {
    home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
    grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
    layers: 'M12 3 2 8l10 5 10-5zM2 13l10 5 10-5M2 17.5l10 5 10-5',
    wrench: 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z',
    users: 'M16 20v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 20v-1a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
    user: 'M20 21v-1a5 5 0 0 0-5-5H9a5 5 0 0 0-5 5v1M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8',
    gem: 'M6 3h12l4 6-10 12L2 9zM2 9h20M12 21 8 9l4-6 4 6z',
    map: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14',
    globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18',
    flag: 'M4 22V4M4 4h13l-2 4 2 4H4',
    box: 'M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8',
    spark: 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6',
    scale: 'M12 3v18M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0zM8 21h8',
    book: 'M4 4.5A2.5 2.5 0 0 1 6.5 2H20v18H6.5A2.5 2.5 0 0 0 4 22.5zM4 19.5A2.5 2.5 0 0 1 6.5 17H20',
    clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20M12 6v6l4 2',
    info: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20M12 16v-5M12 8h.01',
    search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16M21 21l-4.3-4.3',
    menu: 'M3 6h18M3 12h18M3 18h18',
    sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10M12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
    moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8',
    auto: 'M12 22a10 10 0 1 0 0-20zM12 2a10 10 0 0 1 0 20',
    x: 'M18 6 6 18M6 6l12 12',
    plus: 'M12 5v14M5 12h14',
    arrow: 'M5 12h14M13 5l7 7-7 7',
    download: 'M12 3v12M7 10l5 5 5-5M5 21h14',
    upload: 'M12 21V9M7 14l5-5 5 5M5 3h14',
    copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
    chev: 'M6 9l6 6 6-6',
    spark: 'M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8',
    contrast: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 3v18',
    star: 'M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z',
    shirt: 'M8 3 4 5.5 2 10l3.5 1.5L6 21h12l.5-9.5L22 10l-2-4.5L16 3c-.5 1.7-2 3-4 3S8.5 4.7 8 3',
    check: 'M20 6 9 17l-5-5',
    wand: 'M15 4V2M15 10V8M11 6h2M17 6h2M3 21l12-12M17.8 11.8l1.4 1.4M12.2 6.2 10.8 4.8',
  };
  BB.icon = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n] || P.info}"/></svg>`;

  /* ---------- storage: one namespace per game; swap for an account API later ---------- */
  const mem = {};
  /* Game data (keys that start with a game id, e.g. 'toa:collection') belongs to the current
     account; settings such as the theme are shared. The first account keeps the original keys,
     so collections saved before accounts existed stay where they are. */
  const raw = {
    get(k, def) { try { const v = localStorage.getItem('bb:' + k); return v ? JSON.parse(v) : (mem[k] ?? def); } catch { return mem[k] ?? def; } },
    set(k, val) { mem[k] = val; try { localStorage.setItem('bb:' + k, JSON.stringify(val)); } catch { /* private mode: memory only */ } },
    del(k) { delete mem[k]; try { localStorage.removeItem('bb:' + k); } catch { /* ignore */ } },
  };
  const GAME_KEY = /^(ovensmash|toa):/;   // add new game ids here
  const scoped = ns => { const a = BB.accounts?.current(); return GAME_KEY.test(ns) && a && a !== 'main' ? `@${a}:${ns}` : ns; };
  BB.store = {
    get: (ns, def) => raw.get(scoped(ns), def),
    set(ns, val) { raw.set(scoped(ns), val); BB.emit('store:' + ns, val); },
    del: ns => raw.del(scoped(ns)),
  };

  BB.accounts = {
    _s() { const s = raw.get('accounts', null); return s && Array.isArray(s.list) && s.list.length ? s : { list: [{ id: 'main', name: 'My account' }], current: 'main' }; },
    list() { return this._s().list; },
    current() { const s = this._s(); return s.list.some(a => a.id === s.current) ? s.current : s.list[0].id; },
    name(id = this.current()) { return this.list().find(a => a.id === id)?.name || 'My account'; },
    add(name) { const s = this._s(), id = 'a' + Date.now().toString(36); s.list.push({ id, name: name || `Account ${s.list.length + 1}` }); s.current = id; raw.set('accounts', s); BB.emit('account', id); return id; },
    use(id) { const s = this._s(); if (!s.list.some(a => a.id === id)) return; s.current = id; raw.set('accounts', s); BB.emit('account', id); },
    rename(id, name) { const s = this._s(), a = s.list.find(x => x.id === id); if (a && name.trim()) { a.name = name.trim().slice(0, 40); raw.set('accounts', s); BB.emit('account', s.current); } },
    keys(id) {   // every saved key that belongs to this account
      const out = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i).replace(/^bb:/, ''); if (id === 'main' ? GAME_KEY.test(k) : k.startsWith(`@${id}:`)) out.push(k); } } catch { /* ignore */ }
      Object.keys(mem).forEach(k => { if ((id === 'main' ? GAME_KEY.test(k) : k.startsWith(`@${id}:`)) && !out.includes(k)) out.push(k); });
      return out;
    },
    remove(id) {
      const s = this._s(); if (s.list.length < 2) return false;
      this.keys(id).forEach(k => raw.del(k));
      s.list = s.list.filter(a => a.id !== id); if (s.current === id) s.current = s.list[0].id;
      raw.set('accounts', s); BB.emit('account', s.current); return true;
    },
    /* A backup code holds one account's saved data for every game, to move it to another device. */
    exportCode(id = this.current()) {
      const data = {}; this.keys(id).forEach(k => { if (!/:ui:/.test(k)) data[k.replace(/^@[^:]+:/, '')] = raw.get(k); });
      return btoa(unescape(encodeURIComponent(JSON.stringify({ v: 1, app: 'crumblog', name: this.name(id), data }))));
    },
    importCode(code, asNew = true) {
      let j; try { j = JSON.parse(decodeURIComponent(escape(atob(code.trim())))); } catch { throw new Error('That code could not be read.'); }
      if (!['crumblog', 'batchbook'].includes(j?.app) || typeof j.data !== 'object') throw new Error('That is not a CrumbLog backup code.');
      const id = asNew ? this.add(j.name || 'Imported account') : this.current();
      Object.entries(j.data).forEach(([k, v]) => { if (GAME_KEY.test(k) && !/:ui:/.test(k)) BB.store.set(k, v); });
      BB.emit('account', id); return id;
    },
  };

  /* ---------- events ---------- */
  const subs = {};
  BB.on = (e, f) => (subs[e] = subs[e] || []).push(f);
  BB.emit = (e, d) => (subs[e] || []).forEach(f => f(d));

  BB.toast = msg => {
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; t.setAttribute('role', 'status');
    document.body.append(t); setTimeout(() => t.remove(), 2200);
  };
  BB.copy = async (text, ok = 'Copied') => {
    try { await navigator.clipboard.writeText(text); BB.toast(ok); }
    catch { BB.toast('Copy blocked: select the text and copy it manually'); }
  };

  /* ---------- theme: light or dark ----------
     Until the user picks one, follow the device. The choice is a plain data-theme attribute,
     so it works in every browser (no light-dark()). */
  BB.theme = {
    device: () => matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
    chosen: () => { const t = BB.store.get('theme', null); return t === 'light' || t === 'dark' ? t : null; },
    get() { return this.chosen() || this.device(); },
    apply(t = this.get()) {
      document.documentElement.dataset.theme = t;
      document.querySelectorAll('meta[name=theme-color]').forEach(m => { m.content = t === 'dark' ? '#000000' : '#ffffff'; });
    },
    toggle() {
      const next = this.get() === 'dark' ? 'light' : 'dark';
      BB.store.set('theme', next);
      const go = () => this.apply(next);
      if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(go); else go();
      return next;
    },
    /* t: 'light', 'dark' or null to follow the device */
    set(t) {
      BB.store.set('theme', t);
      const go = () => this.apply();
      if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(go); else go();
    },
  };
  BB.theme.apply();

  /* ---------- the returning visitor's home: quick actions, progress, recent and favourite Cookies ----------
     o = { game, eyebrow, actions: [[href, label, icon, primary?]], tiles: [[href, big, label]], recent: [cardHtml], favs: [cardHtml] } */
  BB.dash = o => {
    const n = BB.accounts.name(), named = n && n !== 'My account';
    const row = (title, cards, extra = '') => `<section class="drow"><header><h2>${BB.esc(title)}</h2>${extra}</header><div class="hrow">${cards.join('')}</div></section>`;
    return `<section class="welcome">
      <div class="whead">
        <div class="stack" style="gap:6px"><span class="eyebrow">${o.eyebrow}</span><h2 class="wtitle">${named ? `Welcome back, ${BB.esc(n)}` : 'Welcome back'}</h2></div>
        <div class="row">${o.actions.map(([h, l, ic, pri]) => `<a class="btn ${pri ? 'primary' : ''}" href="${h}">${ic ? BB.icon(ic) : ''}<span>${BB.esc(l)}</span></a>`).join('')}</div>
      </div>
      <div class="qtiles">${o.tiles.map(([h, big, l]) => `<a class="qtile" href="${h}"><b>${big}</b><span>${BB.esc(l)}</span></a>`).join('')}</div>
      ${o.recent.length ? row('Recently viewed', o.recent, `<button class="link small" data-clear-recent="${o.game}">Clear</button>`) : ''}
      ${o.favs.length ? row('Favourites', o.favs) : `<p class="hint">${BB.icon('star')} <span>Tap the star on a Cookie page to pin it here.</span></p>`}
    </section>`;
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-clear-recent]'); if (b) { BB.recent(b.dataset.clearRecent).clear(); b.closest('.drow')?.remove(); } });

  /* ---------- favourites and recently viewed, per game and per account ---------- */
  BB.favs = game => ({
    list: () => BB.store.get(game + ':favs', []),
    has(id) { return this.list().includes(id); },
    toggle(id) { const l = this.list(), on = !l.includes(id); BB.store.set(game + ':favs', on ? [id, ...l] : l.filter(x => x !== id)); return on; },
  });
  BB.recent = game => ({
    list: () => BB.store.get(game + ':recent', []),
    push(id) { BB.store.set(game + ':recent', [id, ...this.list().filter(x => x !== id)].slice(0, 12)); },
    clear() { BB.store.set(game + ':recent', []); },
  });

  /* ---------- games & routes ---------- */
  BB.games = [];
  BB.registerGame = g => BB.games.push(g);
  // Routes are plain hash names (#os-cookie-peach): `prefix` picks the game, the rest the page.
  BB.routes = [];
  BB.route = (re, render, opts = {}) => BB.routes.push({ re, render, ...opts });
})();
