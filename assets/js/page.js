/* Page behaviours shared by both games: section links, the Cookie page's big figure, live listeners. */
(function () {
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* listen for an event only while the current page is showing */
  BB.live = (type, fn) => {
    const main = BB.$('#main'), mark = main.firstElementChild;
    const h = () => { if (main.firstElementChild !== mark) return removeEventListener(type, h); fn(); };
    addEventListener(type, h);
  };
  /* section links under a Cookie page's marquee */
  BB.bindJump = () => {
    const nav = BB.$('.jump'); if (!nav) return;
    const btns = BB.$$('.jump button'), secs = btns.map(b => BB.$('#s-' + b.dataset.to));
    nav.addEventListener('click', e => { const b = e.target.closest('button'); if (b) BB.$('#s-' + b.dataset.to)?.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' }); });
    const mark = () => {
      let k = 0; secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < innerHeight * .36) k = i; });
      btns.forEach((b, i) => b.setAttribute('aria-pressed', i === k));
      const b = btns[k];
      if (b && (b.offsetLeft < nav.scrollLeft || b.offsetLeft + b.offsetWidth > nav.scrollLeft + nav.clientWidth)) nav.scrollTo({ left: b.offsetLeft - 20 });
    };
    BB.live('scroll', mark); mark();
  };
  /* the figure on a Cookie page's marquee; get(kind) returns { cut, name } */
  BB.bindMarquee = get => {
    const f = BB.$('#ptf');
    const paint = k => {
      const { cut, name } = get(k) || {};
      f.innerHTML = cut ? `<img src="${BB.esc(cut.src)}" alt="${BB.esc(name)}" decoding="async" style="--ar:${cut.ar}">` : '<span class="nofig">Art not on the wiki yet</span>';
    };
    BB.$('#ptk').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      BB.$$('#ptk button').forEach(x => x.setAttribute('aria-pressed', x === b)); paint(b.dataset.k);
    });
    paint('art');
  };
})();
