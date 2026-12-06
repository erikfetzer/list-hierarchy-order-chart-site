// hierarchy.guide — ranked bar lists. window.RANKED = { sections:[{ id, years?:[{key,label}], scale?:'log', unit, fmt?, items:[{ t, sub?, c?(flag code), v | {key:value}, label?, x?, src?, srcName?, d? }] }] }
(function () {
  const R = window.RANKED; if (!R) return;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let exposed = 0;
  R.sections.forEach((S) => {
    const host = document.getElementById(S.id); if (!host) return;
    S.items.forEach((it) => { if (it.x) exposed++; });
    let key = S.years ? S.years[0].key : 'v';
    const val = (it) => (S.years ? it[key] : it.v);
    const fmt = (n) => (S.fmt === 'int' ? Math.round(n).toLocaleString('en-US') : S.fmt === 'm1' ? n.toFixed(1) : S.fmt === 'm2' ? n.toFixed(2) : n.toLocaleString('en-US'));
    let render = function () {
      const items = S.items.slice();
      if (!S.keepOrder) items.sort((a, b) => val(b) - val(a));
      const vals = items.map(val).filter((v) => v != null);
      const max = Math.max(...vals), min = Math.min(...vals);
      const w = (v) => {
        if (v == null) return 0;
        if (S.scale === 'log') { const lo = Math.log10(Math.max(min, 1e-9)) - 0.3; return 6 + 94 * (Math.log10(v) - lo) / (Math.log10(max) - lo); }
        return Math.max(2, 100 * v / max);
      };
      host.classList.toggle('thumbs', !S.noWiki && window.LX_IMG_OK);
      host.innerHTML = items.map((it, i) => {
        const v = val(it); const idx = S.items.indexOf(it);
        let delta = '';
        if (S.years && S.years.length > 1 && !S.noDelta) {
          const a = it[S.years[0].key], b = it[S.years[1].key];
          const pct = ((b - a) / a) * 100;
          delta = `<span class="delta ${pct < 0 ? 'down' : 'up'}">${pct < 0 ? '▼' : '▲'} ${Math.abs(pct).toFixed(0)}% by ${esc(S.years[1].label.split(' ')[0])}</span>`;
        }
        return `<li><button class="bar-row" type="button" data-i="${idx}"><span class="rk">${S.keepOrder ? esc(it.rk ?? i + 1) : i + 1}</span>` +
          (S.noWiki || it.w === false || it.nopic ? (S.noWiki ? '' : '<span class="th" aria-hidden="true"></span>') : `<span class="th" data-w="${esc(it.w || it.t)}"${it.fu ? ' data-fu="1"' : ''} aria-hidden="true"></span>`) +
          `<span class="who">${it.c ? `<img src="/assets/flags/${esc(it.c)}.svg" alt="" width="24" height="18" loading="lazy">` : ''}<span class="nm">${esc(it.t)}${it.x ? '<span class="dot" aria-hidden="true"></span>' : ''}</span>${it.sub ? `<span class="sb">${esc(it.sub)}</span>` : ''}</span>` +
          `<span class="track" aria-hidden="true"><span class="fill" style="width:${w(v).toFixed(1)}%"></span></span>` +
          `<span class="val">${esc(it.label || (v == null ? '' : fmt(v) + (S.unit ? ' ' + S.unit : '')))}${delta}</span></button></li>`;
      }).join('');
    };
    const io = 'IntersectionObserver' in window ? new IntersectionObserver((ents) => ents.forEach((e) => {
      if (!e.isIntersecting) return; io.unobserve(e.target);
      window.LX_wiki(e.target.dataset.w, e.target.dataset.fu).then((w) => { const src = w && (w.img || (e.target.dataset.fu && w.fair)); if (src) e.target.innerHTML = `<img src="${esc(src)}" alt="" loading="lazy">`; else if (w === null || (w && !src)) e.target.classList.add('none'); });
    }), { rootMargin: '200px' }) : null;
    const origRender = render;
    render = function () { origRender(); if (io && window.LX_IMG_OK && !S.noWiki) host.querySelectorAll('.th[data-w]').forEach((t) => io.observe(t)); };
    render();
    host.addEventListener('click', (e) => {
      const b = e.target.closest('.bar-row'); if (!b) return;
      const it = S.items[+b.dataset.i];
      const v = val(it);
      window.LX_open({ w: S.noWiki || it.w === false ? false : (it.w || it.t), fu: it.fu, nopic: it.nopic, t: it.t, n: [it.sub, it.label || (v == null ? '' : fmt(v) + (S.unit ? ' ' + S.unit : ''))].filter(Boolean).join(' · '), g: it.d || it.g || S.blurb || '', x: it.x, src: it.src, srcName: it.srcName }, S.ctx || '');
    });
    const tog = document.querySelector(`[data-for="${S.id}"]`);
    if (tog) tog.addEventListener('click', (e) => {
      const b = e.target.closest('[data-y]'); if (!b) return;
      key = b.dataset.y;
      tog.querySelectorAll('[data-y]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      render();
      const st = document.getElementById(S.id + '-status'); if (st) st.textContent = 'Showing ' + b.textContent;
    });
  });
  const el = document.getElementById('exposed-count'); if (el) el.textContent = exposed;
})();
