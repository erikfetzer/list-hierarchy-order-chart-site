// hierarchy.guide — renders a list (matrix or tree) and the "expose" drawer.
// Matrix pages: window.LIST = { caption, corner, cols:[{name,sub}], rows:[{num,label,sub,cells:[item]}] }
// Tree pages:   window.TREE = { caption, root: item & { children:[item] } }
// item = { t, n?, g, d?, x?, src?, srcName? }  — x is the hidden "exposed" fact.
(function () {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // ---------- Wikipedia summaries + Commons images (fetched at view time) ----------
  const IMG_OK = window.LX_IMAGES !== false;
  const wcache = new Map();
  const API = 'https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&redirects=1' +
    '&prop=extracts%7Cpageimages%7Cinfo%7Cpageprops&ppprop=disambiguation&exintro=1&explaintext=1&exsentences=4' +
    '&piprop=thumbnail&pithumbsize=320&inprop=url&titles=';
  const queues = { 0: [], 1: [] }, timers = { 0: null, 1: null };
  function shape(pg) {
    if (!pg || pg.missing || pg.invalid || (pg.pageprops && 'disambiguation' in pg.pageprops)) return null;
    let img = pg.thumbnail && pg.thumbnail.source, fair = null;
    // en.wikipedia-local files are usually non-free: kept apart, shown only on rows flagged fu (fair use)
    if (img && img.includes('/wikipedia/en/')) { fair = img; img = null; }
    const fm = fair && fair.match(/\/wikipedia\/en\/(?:thumb\/)?[0-9a-f]\/[0-9a-f]{2}\/([^/]+)/);
    const m = img && img.match(/\/commons\/(?:thumb\/)?[0-9a-f]\/[0-9a-f]{2}\/([^/]+)/);
    return { title: pg.title, extract: pg.extract || '', url: pg.fullurl || ('https://en.wikipedia.org/wiki/' + encodeURIComponent(pg.title)),
      img, big: img ? img.replace(/\/\d+px-/, '/500px-') : null, file: m ? 'https://commons.wikimedia.org/wiki/File:' + m[1] : null,
      fair, fairFile: fm ? 'https://en.wikipedia.org/wiki/File:' + fm[1] : null };
  }
  function flush(fu) {
    const queue = queues[fu]; timers[fu] = null;
    const batch = queue.splice(0, 50);
    if (queue.length) timers[fu] = setTimeout(() => flush(fu), 0);
    fetch(API.replace('&inprop=url', fu ? '&pilicense=any&inprop=url' : '&inprop=url') + batch.map((q) => encodeURIComponent(q.title)).join('%7C'))
      .then((r) => r.json())
      .then((j) => {
        const q = j.query || {}; const map = {};
        (q.normalized || []).forEach((n) => { map[n.from] = n.to; });
        (q.redirects || []).forEach((n) => { map[n.from] = n.to; });
        const pages = {}; (q.pages || []).forEach((pg) => { pages[pg.title] = pg; });
        batch.forEach((it) => {
          let t = it.title, guard = 0; while (map[t] && guard++ < 3) t = map[t];
          const out = shape(pages[t]);
          try { sessionStorage.setItem('w3:' + fu + ':' + it.title, JSON.stringify(out)); } catch (e) {}
          it.resolve(out);
        });
      })
      .catch(() => batch.forEach((it) => it.resolve(null)));
  }
  function wiki(title, fuArg) {
    if (!title) return Promise.resolve(null);
    const fu = fuArg ? 1 : 0, key = fu + ':' + title;
    if (wcache.has(key)) return wcache.get(key);
    let stored;
    try { stored = sessionStorage.getItem('w3:' + key); } catch (e) {}
    const p = stored != null ? Promise.resolve(JSON.parse(stored)) : new Promise((resolve) => {
      queues[fu].push({ title, resolve });
      if (!timers[fu]) timers[fu] = setTimeout(() => flush(fu), 40);
    });
    wcache.set(key, p);
    return p;
  }
  window.LX_wiki = wiki; window.LX_IMG_OK = IMG_OK;

  const dlg = document.getElementById('drawer');
  const body = dlg && dlg.querySelector('.body');
  let lastFocus = null;

  function openItem(c, ctx) {
    lastFocus = document.activeElement;
    let h = `<span class="ctx">${esc(ctx)}</span><h2 id="drawer-title">${esc(c.t)}</h2>`;
    if (c.n) h += `<span class="native">${esc(c.n)}</span>`;
    h += `<p class="gloss">${esc(c.d || c.g)}</p>`;
    if (c.era) h += `<p class="era-line">${esc(c.era)}</p>`;
    if (c.x) {
      h += `<div class="exposed"><span class="lab">▲ ONE LEVEL DEEPER</span><button class="reveal" type="button"><span class="stairs" aria-hidden="true"><i></i><i></i><i></i></span><span class="hint">Go a level deeper →</span></button><p hidden>${esc(c.x)}</p></div>`;
    }
    if (c.works) h += `<div class="works"><span class="lab">Key works</span><p>${esc(c.works)}</p></div>`;
    if (c.refs && c.refs.length) h += `<div class="refs"><span class="lab">Read more</span><ul>${c.refs.map((r) => `<li><a href="${esc(r.u)}" target="_blank" rel="noopener">${esc(r.t)} ↗</a></li>`).join('')}</ul></div>`;
    if (c.src) h += `<p class="src">Source: <a href="${esc(c.src)}" target="_blank" rel="noopener">${esc(c.srcName || 'Read more')}</a></p>`;
    body.innerHTML = h;
    const btn = body.querySelector('.reveal');
    if (btn) btn.addEventListener('click', () => {
      btn.hidden = true;
      const p = btn.nextElementSibling; p.hidden = false; p.setAttribute('tabindex', '-1'); p.focus();
    });
    const wt = c.w === false ? null : (c.w || c._w);
    if (wt) {
      const slot = document.createElement('div'); slot.className = 'wiki loading'; slot.setAttribute('aria-busy', 'true');
      const ex = body.querySelector('.exposed');
      body.insertBefore(slot, ex || body.querySelector('.src') || null);
      wiki(wt, c.fu).then((w) => {
        slot.removeAttribute('aria-busy'); slot.classList.remove('loading');
        if (!w) { slot.remove(); return; }
        let h2 = '';
        if (c.nopic) {}
        else if (c.fu && !w.big && w.fair) h2 += `<figure class="fair"><img src="${esc(w.fair)}" alt="${esc(w.title)}" loading="lazy" onerror="this.parentNode.remove()"><figcaption>Low-resolution image shown for identification and commentary under fair use. © the rights holder. <a href="${esc(w.fairFile || w.url)}" target="_blank" rel="noopener">File details</a></figcaption></figure>`;
        else if (IMG_OK && w.big) h2 += `<figure><img src="${esc(w.big)}" alt="${esc(w.title)}" loading="lazy" onerror="if(this.dataset.f!=='1'){this.dataset.f='1';this.src='${esc(w.img)}'}else{this.parentNode.remove()}"><figcaption>Image: ${w.file ? `<a href="${esc(w.file)}" target="_blank" rel="noopener">Wikimedia Commons</a> (see file for licence)` : 'Wikimedia Commons'}</figcaption></figure>`;
        if (w.extract) h2 += `<p class="wx">${esc(w.extract.length > 420 ? w.extract.slice(0, 420).replace(/\s\S*$/, '') + '…' : w.extract)}</p><p class="wsrc">From <a href="${esc(w.url)}" target="_blank" rel="noopener">Wikipedia: ${esc(w.title)}</a> (CC BY-SA)</p>`;
        h2 += `<p class="seeit"><a class="seeit-a" href="${esc(w.url)}" target="_blank" rel="noopener">See it on Wikipedia ↗</a></p>`;
        slot.innerHTML = h2;
      });
    }
    dlg.showModal();
  }
  window.LX_open = openItem;
  if (dlg) {
    dlg.querySelector('.close').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => { if (lastFocus) lastFocus.focus(); });
  }
  const setCount = (n) => { const el = document.getElementById('exposed-count'); if (el) el.textContent = n; };

  // ---------- matrix ----------
  const L = window.LIST, mHost = document.getElementById('matrix');
  if (L && mHost) {
    const minW = 150 + L.cols.length * 170;
    let html = `<div class="matrix-box" tabindex="0" role="region" aria-label="${esc(L.caption)}"><table class="matrix" style="min-width:${minW}px"><caption class="sr">${esc(L.caption)}</caption><thead><tr><th scope="col">${esc(L.corner)}</th>`;
    L.cols.forEach((c) => { html += `<th scope="col"><span class="ch">${esc(c.name)}</span><span class="cs">${esc(c.sub)}</span></th>`; });
    html += '</tr></thead><tbody>';
    L.rows.forEach((r, ri) => {
      html += `<tr><th scope="row"><span class="rn">${esc(r.num)}</span><span class="rl">${esc(r.label)}</span>${r.sub ? `<span class="rs">${esc(r.sub)}</span>` : ''}</th>`;
      r.cells.forEach((c, ci) => {
        if (!c || !c.t || c.t === '—') {
          html += `<td><div class="cell empty"><span class="t">—</span><span class="g">${esc(c && c.g)}</span></div></td>`;
        } else {
          html += `<td><button class="cell" type="button" data-r="${ri}" data-c="${ci}" aria-label="${esc(c.t)}, ${esc(L.cols[ci].name)}${c.x ? ', has a deeper fact' : ''}">${c.x ? '<span class="dot" aria-hidden="true"></span>' : ''}<span class="t">${esc(c.t)}</span>${c.n ? `<span class="n">${esc(c.n)}</span>` : ''}<span class="g">${esc(c.g)}</span></button></td>`;
        }
      });
      html += '</tr>';
    });
    mHost.innerHTML = html + '</tbody></table></div>';
    if (L.cols.length > 6) {
      const bar = document.createElement('div'); bar.className = 'chips colpick'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Show or hide columns');
      bar.innerHTML = '<span class="cp-l">Columns</span>' + L.cols.map((c, i) => `<button type="button" class="chip" data-col="${i}" aria-pressed="true">${esc(c.name)}</button>`).join('') +
        '<button type="button" class="chip" data-col="all">Show all</button>';
      mHost.insertBefore(bar, mHost.firstChild);
      const table = mHost.querySelector('table.matrix');
      const apply = () => {
        const on = [...bar.querySelectorAll('[data-col]:not([data-col=all])')].map((b) => b.getAttribute('aria-pressed') === 'true');
        table.querySelectorAll('tr').forEach((tr) => [...tr.children].slice(1).forEach((cell, i) => { cell.hidden = !on[i]; }));
        table.style.minWidth = (150 + on.filter(Boolean).length * 170) + 'px';
      };
      bar.addEventListener('click', (e) => {
        const b = e.target.closest('[data-col]'); if (!b) return;
        if (b.dataset.col === 'all') bar.querySelectorAll('[data-col]:not([data-col=all])').forEach((x) => x.setAttribute('aria-pressed', 'true'));
        else {
          const onNow = bar.querySelectorAll('[data-col][aria-pressed=true]:not([data-col=all])').length;
          if (b.getAttribute('aria-pressed') === 'true' && onNow === 1) return;
          b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
        }
        apply();
      });
    }
    setCount(L.rows.reduce((a, r) => a + r.cells.filter((c) => c && c.x).length, 0));
    mHost.addEventListener('click', (e) => {
      const b = e.target.closest('button.cell'); if (!b) return;
      const r = L.rows[+b.dataset.r], ci = +b.dataset.c;
      const cell = r.cells[ci];
      if (!cell.w && cell.src && /wikipedia\.org\/wiki\//.test(cell.src)) cell._w = decodeURIComponent(cell.src.split('/wiki/')[1]).replace(/_/g, ' ');
      openItem(cell, `${L.cols[ci].name} · ${r.num} ${r.label}`);
    });
  }

  // ---------- tree ----------
  const T = window.TREE, tHost = document.getElementById('tree');
  if (T && tHost) {
    const flat = []; let count = 0;
    const path = [];
    function node(it, depth) {
      const id = flat.length; flat.push({ it, ctx: path.join(' › ') || 'Root' });
      if (it.x) count++;
      const kids = it.children || [];
      const folded = kids.length && T.openDepth != null && depth >= T.openDepth;
      let h = `<li class="d${Math.min(depth, 4)}${folded ? ' closed' : ''}"><div class="node">`;
      if (kids.length) h += `<button class="tog" type="button" aria-expanded="${!folded}" aria-label="${folded ? 'Expand' : 'Collapse'} ${esc(it.t)}"><span aria-hidden="true">${folded ? '+' : '−'}</span></button>`;
      else h += '<span class="tog leaf" aria-hidden="true"></span>';
      h += `<button class="nbtn" type="button" data-i="${id}">${it.n ? `<span class="rk">${esc(it.n)}</span>` : ''}<span class="nm">${esc(it.t)}</span>${it.x ? '<span class="dot" aria-hidden="true"></span><span class="sr">, has a deeper fact</span>' : ''}</button>`;
      if (it.g) h += `<span class="ng">${esc(it.g)}</span>`;
      h += '</div>';
      if (kids.length) {
        path.push(it.t);
        h += '<ul>' + kids.map((k) => node(k, depth + 1)).join('') + '</ul>';
        path.pop();
      }
      return h + '</li>';
    }
    tHost.innerHTML = `<div class="tree-box" role="region" aria-label="${esc(T.caption)}"><ul class="tree">${node(T.root, 0)}</ul></div>`;
    setCount(count);
    tHost.addEventListener('click', (e) => {
      const tog = e.target.closest('button.tog');
      if (tog) {
        const li = tog.closest('li'); const open = tog.getAttribute('aria-expanded') === 'true';
        tog.setAttribute('aria-expanded', String(!open));
        tog.firstElementChild.textContent = open ? '+' : '−';
        tog.setAttribute('aria-label', (open ? 'Expand ' : 'Collapse ') + li.querySelector('.nm').textContent);
        li.classList.toggle('closed', open);
        return;
      }
      const b = e.target.closest('button.nbtn');
      if (b) { const f = flat[+b.dataset.i]; if (!f.it.w && f.it.w !== false) f.it._w = f.it.t.replace(/"/g, ''); openItem(f.it, f.ctx); }
    });

    // radial graphic (D3 from CDN; the list above stays the accessible version)
    const fig = document.getElementById('tree-graphic');
    if (fig) {
      const sc = document.createElement('script');
      sc.src = '/assets/vendor/d3.min.js';
      sc.onload = () => drawRadial(fig, T.root);
      sc.onerror = () => fig.remove();
      document.head.appendChild(sc);
    }
    function drawRadial(fig, data) {
      const d3 = window.d3;
      const root = d3.hierarchy(data, (d) => d.children);
      const leaves = root.leaves().length;
      const size = Math.max(820, Math.min(2600, leaves * 10.5));
      const R = size / 2 - 150;
      d3.cluster().size([2 * Math.PI, R]).separation((a, b) => (a.parent === b.parent ? 1 : 1.6))(root);
      const svg = d3.create('svg').attr('viewBox', [-size / 2, -size / 2, size, size]).attr('width', size).attr('height', size)
        .attr('role', 'img').attr('aria-label', T.caption + ', drawn as a radial tree');
      svg.append('g').attr('fill', 'none').attr('stroke', '#4a4a44').attr('stroke-width', 1)
        .selectAll('path').data(root.links()).join('path')
        .attr('d', d3.linkRadial().angle((d) => d.x).radius((d) => d.y));
      const pt = (d) => `rotate(${(d.x * 180) / Math.PI - 90}) translate(${d.y},0)`;
      const node = svg.append('g').selectAll('g').data(root.descendants()).join('g')
        .attr('transform', pt).attr('class', 'tg-node').attr('tabindex', 0).attr('role', 'button')
        .attr('aria-label', (d) => d.data.t + (d.data.x ? ', has a deeper fact' : ''))
        .on('click', (e, d) => open(d)).on('keydown', (e, d) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(d); } });
      node.append('circle').attr('r', (d) => (d.depth === 0 ? 9 : d.depth === 1 ? 7 : d.children ? 5 : 4))
        .attr('fill', (d) => (d.data.x ? '#E8B341' : d.children ? '#EDEBE4' : '#A3A097')).attr('stroke', '#0D0D0C').attr('stroke-width', 2);
      node.append('title').text((d) => d.data.t);
      node.filter((d) => d.depth > 0 && !(d.children && d.children.length === 1 && d.depth > 2)).append('text')
        .attr('dy', '0.32em').attr('x', (d) => (d.x < Math.PI === !d.children ? 9 : -9))
        .attr('text-anchor', (d) => (d.x < Math.PI === !d.children ? 'start' : 'end'))
        .attr('transform', (d) => (d.x >= Math.PI ? 'rotate(180)' : null))
        .attr('class', (d) => 'tg-t d' + Math.min(d.depth, 3))
        .text((d) => d.data.t)
        .clone(true).lower().attr('class', (d) => 'tg-t tg-halo d' + Math.min(d.depth, 3));
      fig.appendChild(svg.node());
      fig.scrollLeft = (fig.scrollWidth - fig.clientWidth) / 2; fig.scrollTop = (fig.scrollHeight - fig.clientHeight) / 2;
      function open(d) {
        const it = d.data; const path = d.ancestors().reverse().slice(0, -1).map((a) => a.data.t).join(' › ') || 'Root';
        if (!it.w && it.w !== false) it._w = it.t.replace(/"/g, '');
        openItem(it, path);
      }
    }
  }
})();
