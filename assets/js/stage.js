/* The counter, the theatre and the arena: the big shared pieces both games are built from.
 *   BB.lineup   Cookies side by side on one continuous counter, all the same size on the same line
 *   BB.theatre  the pop-up: the art on a lit stage, everything worth knowing beside it, arrows to the next one
 *   BB.arena    a stage with a team standing on it (Teams, home)
 *   BB.radar / BB.meter / BB.kit   small readouts used inside them */
(function () {
  const { esc, icon } = BB;
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- one figure on the counter ----------
     Every figure gets the same visual area and the same floor, so a wide pose and a tall one weigh the same. */
  const AREA = .76, MAXW = 1, MAXH = 1.02;
  const size = ar => { let w = Math.sqrt(AREA * ar), h = w / ar; if (w > MAXW) { w = MAXW; h = w / ar; } if (h > MAXH) { h = MAXH; w = h * ar; } return [w, h]; };
  const pct = v => (v * 100).toFixed(1) + '%';
  /* shelves load the small copy (tools/make_minis.py); if one is missing the full art steps in */
  const mini = src => src.startsWith('assets/') ? src.replace('/cut-', '/mini/cut-') : src;
  BB.figure = (cut, alt = '', o = {}) => {
    if (!cut) return `<span class="nofig">${esc(o.none || 'Art not on the wiki yet')}</span>`;
    const [w, h] = size(cut.ar);
    const src = o.eager ? cut.src : mini(cut.src);
    return `<img src="${esc(src)}"${src === cut.src ? '' : ` data-full="${esc(cut.src)}" onerror="this.onerror=null;this.src=this.dataset.full"`} alt="${esc(alt)}" loading="${o.eager ? 'eager' : 'lazy'}" decoding="async" draggable="false" style="width:${pct(w)};height:${pct(h)}">`;
  };
  /* The name behind a figure: one word per line, sized so the longest word spans the space. */
  BB.backname = (text, cls = 'seat-name') => {
    const words = String(text || '').replace(/[()]/g, '').split(/\s+/).filter(Boolean).slice(0, 2), L = Math.max(...words.map(x => [...x.toUpperCase()].reduce((n, ch) => n + (/[IJ1]/.test(ch) ? .42 : /[MW]/.test(ch) ? .98 : /[NOUGQDHA]/.test(ch) ? .8 : .7), 0)), 2.2);
    const fs = Math.min(90 / L, words.length > 1 ? 25 : 34);
    return `<span class="${cls}" aria-hidden="true" data-noi18n style="--fs:${fs.toFixed(1)}">${words.map(x => `<i>${esc(x)}</i>`).join('')}</span>`;
  };

  /* seat: { id, href, name, back, sub, hint, cut, tag, dim, own (true/false/undefined), ownLabel, extra } */
  BB.seat = (s, i = 0) => `<div class="seat${s.dim ? ' dim' : ''}${!s.cut && s.ghost ? ' ghost' : ''}${s.cls ? ' ' + s.cls : ''}" data-id="${esc(s.id)}" style="--i:${Math.min(i, 14)}">
      <div class="seat-art">${BB.backname(s.back || s.name)}${BB.figure(s.cut || s.ghost, '', { none: s.none })}${!s.cut && s.ghost ? `<span class="nofig">${esc(s.none)}</span>` : ''}</div>
      <div class="seat-lbl"><b>${esc(s.name)}</b><span class="seat-sub"><span>${s.sub || ''}</span>${s.hint ? `<span class="hint2">${s.hint}</span>` : ''}</span>${s.extra || ''}</div>
      ${s.tag ? `<span class="seat-tag">${s.tag}</span>` : ''}
      <a class="hit" href="${s.href}" data-hit aria-label="${esc(s.name)}"${s.pressed === undefined ? '' : ` role="button" aria-pressed="${s.pressed}"`}></a>
      ${s.own === undefined ? '' : `<button class="tick" data-own="${esc(s.id)}" aria-pressed="${!!s.own}" aria-label="${esc(s.ownLabel || 'I have this')}" title="I have this">${icon('check')}</button>`}
    </div>`;

  /* groups: [{ title, count, note, items: [seat], end }]. The end cap fills what is left of the last row,
     so every group is a clean rectangle whatever the screen width. */
  BB.lineup = (el, { groups, min = 164, minCols = 3, empty = 'Nothing matches. Try another filter.', cls = '', fill = false }) => {
    let i = 0;
    el.innerHTML = groups.filter(g => g.items.length).map(g => `<section class="shelf ${cls}">
        ${g.title ? `<header class="shelf-h"><h2>${g.title}</h2><span class="shelf-n">${g.items.length}</span>${g.note ? `<p>${g.note}</p>` : ''}</header>` : ''}
        <div class="counter">${g.items.map(s => BB.seat(s, i++)).join('')}<div class="endcap" hidden data-has="${g.end ? 1 : ''}"><div class="pat" aria-hidden="true"></div><div class="endcap-in">${g.end || ''}</div></div></div>
      </section>`).join('') || `<p class="empty">${esc(empty)}</p>`;
    const fit = () => {
      const w = el.clientWidth; if (!w) return;
      const cols = Math.max(minCols, Math.floor(w / min));
      if (el._cols === cols && el._fit) return;
      el._cols = cols; el._fit = true; el.style.setProperty('--cols', cols);
      el.querySelectorAll('.counter').forEach(c => {
        const seats = [...c.children].filter(x => x.classList.contains('seat')), cap = c.lastElementChild, last = fill ? Math.max(cols, seats.length - seats.length % cols) : seats.length, rest = fill ? 0 : (cols - seats.length % cols) % cols;
        if (fill) seats.forEach((s, k) => { s.hidden = k >= last; });
        seats.forEach((s, k) => { s.classList.toggle('rs', k % cols === 0); s.classList.toggle('re', k % cols === cols - 1 || (!cap.dataset.has && k === last - 1)); });
        cap.hidden = !rest || !cap.dataset.has; cap.style.gridColumn = `span ${rest || 1}`; cap.style.setProperty("--span", rest || 1);
        cap.classList.toggle('slim', rest === 1 || rest * w / cols < 230);
      });
    };
    el._fit = false; fit();
    if (!el._ro) { el._ro = new ResizeObserver(() => el._refit?.()); el._ro.observe(el); }
    el._refit = fit;
  };

  /* ---------- readouts ---------- */
  BB.meter = (label, value, share, note = '') => `<div class="meter"><span>${esc(label)}</span><b class="num">${value}</b><i><u style="width:${Math.max(3, Math.min(100, share))}%"></u></i>${note ? `<small>${note}</small>` : ''}</div>`;
  /* points: [{ label, v, avg }], all 0 to 5 */
  BB.radar = points => {
    const cx = 170, cy = 128, R = 88, n = points.length, at = (i, r) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
    const poly = f => points.map((p, i) => at(i, R * Math.max(.04, f(p) / 5)).map(x => x.toFixed(1)).join(',')).join(' ');
    return `<svg class="radar" viewBox="0 0 340 262" role="img" aria-label="${esc(points.map(p => `${p.label} ${p.v.toFixed(1)}`).join(', '))}">
      ${[1, 2, 3, 4, 5].map(k => `<polygon class="rg" points="${points.map((_, i) => at(i, R * k / 5).map(x => x.toFixed(1)).join(',')).join(' ')}"/>`).join('')}
      <polygon class="ra" points="${poly(p => p.avg)}"/><polygon class="rv" points="${poly(p => p.v)}"/>
      ${points.map((p, i) => { const [x, y] = at(i, R + 15), a = Math.abs(x - cx) < 12 ? 'middle' : x > cx ? 'start' : 'end'; return `<text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="${a}">${esc(BB.t(p.label))}</text>`; }).join('')}</svg>`;
  };
  /* rows that open to explain themselves: [{ kind, name, side, body, open }] */
  BB.kit = (rows, group = 'kit') => `<div class="kitlist">${rows.map(r => `<details class="kitrow" name="${group}" ${r.open ? 'open' : ''}><summary><span class="kind">${esc(r.kind)}</span><b>${esc(r.name)}</b>${r.side ? `<span class="side">${r.side}</span>` : ''}<em aria-hidden="true"></em></summary><div class="kitbody">${r.body}</div></details>`).join('')}</div>`;

  /* ---------- the arena: a team on stage ----------
     slots: [{ id, name, sub, cut, x: removable } | null] */
  BB.arena = ({ slots, big = '', note = '', cls = '', pick }) => `<div class="arena ${cls}"><div class="pat" aria-hidden="true"></div><div class="spot" aria-hidden="true"></div>
      ${big !== '' ? `<span class="arena-big" aria-hidden="true">${esc(big)}</span>` : ''}
      <div class="arena-row" style="--n:${slots.length}">${slots.map((s, i) => s ? `<div class="spotfig" data-id="${esc(s.id)}" style="--i:${i}"><div class="seat-art">${BB.figure(s.cut, s.name, { eager: true })}</div><div class="spotlbl"><b>${esc(s.name)}</b><span>${s.sub || ''}</span></div>
        <a class="hit" href="${s.href}" data-hit aria-label="${esc(s.name)}"></a>${s.x ? `<button class="iconbtn x" data-rm="${esc(s.id)}" aria-label="Remove ${esc(s.name)}">${icon('x')}</button>` : ''}</div>`
        : `<button class="spotempty" ${pick ? `data-pick` : 'tabindex="-1"'}>${icon('plus')}<span>Empty slot</span></button>`).join('')}</div>
      ${note ? `<div class="arena-note">${note}</div>` : ''}</div>`;

  /* ---------- the theatre (pop-up) ----------
     BB.theatre({ ids, id, view, from }): view(id) returns
     { name, back, looks: [{ label, cut }], strip: { label, items: [{ id, name, cut, go }] }, html, after(root), page } */
  let dlg, S = null, skipPop = false;
  const $ = (q, r = dlg) => r.querySelector(q);
  function build() {
    dlg = document.createElement('dialog'); dlg.className = 'th'; dlg.setAttribute('aria-labelledby', 'th-name');
    dlg.innerHTML = `<div class="th-in">
        <div class="th-stage"><div class="pat" aria-hidden="true"></div><div class="spot" aria-hidden="true"></div>
          <div class="th-back"></div><div class="th-fig"></div>
          <button class="th-nav prev" data-step="-1" aria-label="Previous">${icon('chev')}</button><button class="th-nav next" data-step="1" aria-label="Next">${icon('chev')}</button>
          <div class="th-dock"></div></div>
        <div class="th-info"><div class="th-body"></div></div>
        <div class="th-top"><span class="th-count num"></span><span class="th-acts"></span><button class="iconbtn" data-close aria-label="Close">${icon('x')}</button></div>
      </div>`;
    document.body.append(dlg);
    dlg.addEventListener('click', e => {
      if (e.target === dlg || e.target.closest('[data-close]')) return close();
      const st = e.target.closest('[data-step]'); if (st) return step(+st.dataset.step);
      const go = e.target.closest('[data-go]'); if (go) { e.preventDefault(); return show(go.dataset.go, 1); }
      const lk = e.target.closest('[data-look]'); if (lk) { S.look = +lk.dataset.look; S.on = null; return paint(); }
      const tr = e.target.closest('[data-try]'); if (tr) { S.on = S.on === tr.dataset.try ? null : tr.dataset.try || null; return paint(); }
      const a = e.target.closest('a[href^="#"]');
      if (a && !e.metaKey && !e.ctrlKey) {   // follow the link in place of the pop-up's own history entry
        e.preventDefault(); const h = a.getAttribute('href'); shut();
        setTimeout(() => { if (location.hash === h) dispatchEvent(new HashChangeEvent('hashchange')); else if (history.state?.th) location.replace(h); else location.hash = h; }, 0);
      }
    });
    dlg.addEventListener('cancel', e => { e.preventDefault(); close(); });
    dlg.addEventListener('keydown', e => {
      if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1);
    });
    let x0 = null, y0 = 0; const stage = $('.th-stage');
    stage.addEventListener('pointerdown', e => { if (!e.target.closest('button')) { x0 = e.clientX; y0 = e.clientY; } });
    stage.addEventListener('pointerup', e => { if (x0 === null) return; const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null; if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1); });
    stage.addEventListener('pointercancel', () => { x0 = null; });
  }
  addEventListener('popstate', () => { if (skipPop) { skipPop = false; return; } if (dlg?.open) shut(); });
  addEventListener('hashchange', () => { if (dlg?.open) shut(); });
  const shut = () => { if (!dlg?.open) return; dlg.close(); document.documentElement.classList.remove('locked'); const f = S?.onclose; S = null; f?.(); };
  const close = () => { const mine = history.state?.th; shut(); if (mine) { skipPop = true; history.back(); } };
  const step = d => { const l = S.ids; if (l.length < 2) return; const i = l.indexOf(S.id); show(l[(i + d + l.length) % l.length], d); };
  function paint(dir = 0) {
    const v = S.v, worn = S.on && v.strip?.items.find(x => x.id === S.on), look = v.looks[S.look] || v.looks[0];
    const cut = worn ? worn.cut : look?.cut || v.ghost, f = $('.th-fig'), ghost = !!cut && cut === v.ghost;
    f.innerHTML = cut ? `<img src="${esc(cut.src)}" alt="${esc(worn ? worn.name : v.name)}" decoding="async" draggable="false" style="--ar:${cut.ar};background:url('${esc(mini(cut.src))}') 50% 100%/contain no-repeat" onload="this.style.background='none'">${ghost ? '<span class="nofig">No picture released yet</span>' : ''}` : `<span class="nofig">Art not on the wiki yet</span>`;
    f.classList.toggle('ghost', ghost); f.style.setProperty('--dir', dir); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
    dlg.querySelectorAll('[data-look]').forEach(b => b.setAttribute('aria-pressed', !worn && +b.dataset.look === S.look));
    dlg.querySelectorAll('[data-try]').forEach(b => b.setAttribute('aria-pressed', (S.on || '') === b.dataset.try));
    const cap = $('.th-cap'); if (cap) cap.textContent = worn ? worn.name : '';
  }
  function show(id, dir = 0) {
    const v = S.view(id); if (!v) return;
    S.id = id; S.v = v; S.look = 0; S.on = null;
    if (!S.ids.includes(id)) S.ids = [id, ...S.ids];
    $('.th-back').innerHTML = BB.backname(v.back || v.name, 'th-word');
    const st = v.strip;
    $('.th-dock').innerHTML = `${v.looks.length > 1 ? `<div class="seg th-looks">${v.looks.map((l, i) => `<button data-look="${i}" aria-pressed="${!i}">${esc(l.label)}</button>`).join('')}</div>` : ''}
      ${st?.items.length ? `<div class="th-strip"><span class="th-striplbl"><span>${esc(st.label)}</span> <b class="th-cap" data-noi18n></b></span><div class="th-strips">${st.items.map(x => `<button ${x.go ? `data-go="${esc(x.id)}" aria-pressed="${x.id === id}"` : `data-try="${esc(x.id)}" aria-pressed="false"`} title="${esc(x.name)}" aria-label="${esc(x.name)}"><img src="${esc(mini(x.cut.src))}" alt="" decoding="async"></button>`).join('')}</div></div>` : ''}`;
    $('.th-count').textContent = S.ids.length > 1 ? `${S.ids.indexOf(id) + 1} / ${S.ids.length}` : '';
    $('.th-acts').innerHTML = v.acts || '';
    const b = $('.th-body'); b.innerHTML = v.html; b.classList.remove('go'); void b.offsetWidth; b.classList.add('go');
    dlg.classList.toggle('solo', S.ids.length < 2);
    $('.th-info').scrollTop = 0; $('.th-in').scrollTop = 0;
    paint(dir); v.after?.(b, { redo: () => { const t = $('.th-info').scrollTop, u = $('.th-in').scrollTop; show(id); $('.th-info').scrollTop = t; $('.th-in').scrollTop = u; } });
    [1, -1].forEach(d => { const n = S.ids[(S.ids.indexOf(id) + d + S.ids.length) % S.ids.length], c = n !== id && S.pre?.(n); if (c) new Image().src = c.src; });
  }
  BB.theatre = o => {
    if (!dlg) build(); if (dlg.open) return;
    const open = () => {
      S = { ids: o.ids.slice(), view: o.view, pre: o.pre, onclose: o.onclose };
      document.documentElement.classList.add('locked'); dlg.showModal(); show(o.id);
      try { if (!history.state?.th) history.pushState({ th: 1 }, ''); } catch { /* sandboxed: the pop-up still works without a history entry */ }
      dlg.focus?.();
    };
    const img = o.from?.querySelector?.('.seat-art img');
    if (!img || !document.startViewTransition || calm()) { dlg.classList.remove('vt'); return open(); }
    /* the figure itself walks from the counter onto the stage */
    dlg.classList.add('vt'); img.style.viewTransitionName = 'figure';
    const t = document.startViewTransition(() => { img.style.viewTransitionName = ''; open(); const n = $('.th-fig img'); if (n) n.style.viewTransitionName = 'figure'; });
    /* a tap while the figure is still walking lands on the page root: end the walk and pass the tap on */
    const early = e => {
      if (e.target !== document.documentElement) return;
      e.stopPropagation(); t.skipTransition();
      setTimeout(() => { const r = dlg.getBoundingClientRect(), out = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; if (out) close(); else document.elementFromPoint(e.clientX, e.clientY)?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); }, 60);
    };
    addEventListener('click', early, true);
    const done = () => { removeEventListener('click', early, true); img.style.viewTransitionName = ''; const n = dlg && $('.th-fig img'); if (n) n.style.viewTransitionName = ''; };
    t.finished.then(done, done); t.ready?.catch?.(() => {});
  };
  BB.theatre.close = close;

  /* a plain click on a seat opens the pop-up; Ctrl, Cmd or middle click still opens the page */
  BB.onSeat = (root, open) => root.addEventListener('click', e => {
    const h = e.target.closest('[data-hit]'); if (!h || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const s = h.closest('[data-id]'); e.preventDefault(); open(s.dataset.id, s);
  });

  /* figures standing next to each other inside the pop-up (teammates and so on) */
  BB.crew = (list, attr = 'data-go') => `<div class="crew">${list.map(c => `<a href="${c.href}" ${attr}="${esc(c.id)}"><span class="seat-art">${BB.figure(c.cut, '')}</span><b>${esc(c.name)}</b><small>${c.sub || ''}</small></a>`).join('')}</div>`;

  /* a page heading with its count, and the controls beside it */
  BB.masthead = (title, sub, { count, crumbs, side = '' } = {}) => `<header class="mast">${crumbs ? `<nav class="crumbs">${crumbs}</nav>` : ''}<div class="mast-t"><h1>${title}${count != null ? `<sup class="num">${count}</sup>` : ''}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${side ? `<div class="mast-s">${side}</div>` : ''}</header>`;
  BB.segHtml = (id, list, cur) => `<div class="seg" id="${id}">${list.map(([v, l]) => `<button data-v="${v}" aria-pressed="${v === cur}">${l}</button>`).join('')}</div>`;
  BB.press = (sel, v) => BB.$$(sel + ' button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
})();
