// lists.exposed — renders a list (matrix or tree) and the "expose" drawer.
// Matrix pages: window.LIST = { caption, corner, cols:[{name,sub}], rows:[{num,label,sub,cells:[item]}] }
// Tree pages:   window.TREE = { caption, root: item & { children:[item] } }
// item = { t, n?, g, d?, x?, src?, srcName? }  — x is the hidden "exposed" fact.
(function () {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // ---------- Wikipedia summaries + Commons images (fetched at view time) ----------
  const IMG_OK = window.LX_IMAGES !== false;
  const wcache = new Map();
  function wiki(title) {
    if (!title) return Promise.resolve(null);
    if (wcache.has(title)) return wcache.get(title);
    let stored = null;
    try { stored = JSON.parse(sessionStorage.getItem('w:' + title) || 'null'); } catch (e) {}
    const p = stored ? Promise.resolve(stored) : fetch('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(title.replace(/ /g, '_')))
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!j || j.type === 'disambiguation') return null;
        let img = j.thumbnail && j.thumbnail.source;
        if (img && img.includes('/wikipedia/en/')) img = null; // local, often non-free, files: skip
        const big = img && j.originalimage ? (j.originalimage.source.includes('/wikipedia/en/') ? img : img.replace(/\/\d+px-/, '/640px-')) : img;
        const m = img && img.match(/\/commons\/(?:thumb\/)?[0-9a-f]\/[0-9a-f]{2}\/([^/]+)/);
        const out = { title: j.title, extract: j.extract || '', url: j.content_urls && j.content_urls.desktop.page, img, big, file: m ? 'https://commons.wikimedia.org/wiki/File:' + m[1] : null };
        try { sessionStorage.setItem('w:' + title, JSON.stringify(out)); } catch (e) {}
        return out;
      }).catch(() => null);
    wcache.set(title, p);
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
    if (c.x) {
      h += `<div class="exposed"><span class="lab">■ EXPOSED</span><button class="reveal" type="button"><span class="bar redact anim" aria-hidden="true"></span><span class="bar redact anim" aria-hidden="true"></span><span class="bar redact anim" aria-hidden="true"></span><span class="hint">Tap to declassify →</span></button><p hidden>${esc(c.x)}</p></div>`;
    }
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
      wiki(wt).then((w) => {
        slot.removeAttribute('aria-busy'); slot.classList.remove('loading');
        if (!w) { slot.remove(); return; }
        let h2 = '';
        if (IMG_OK && w.big) h2 += `<figure><img src="${esc(w.big)}" alt="${esc(w.title)}" loading="lazy"><figcaption>Image: ${w.file ? `<a href="${esc(w.file)}" target="_blank" rel="noopener">Wikimedia Commons</a> (see file for licence)` : 'Wikimedia Commons'}</figcaption></figure>`;
        if (w.extract) h2 += `<p class="wx">${esc(w.extract.length > 420 ? w.extract.slice(0, 420).replace(/\s\S*$/, '') + '…' : w.extract)}</p><p class="wsrc">From <a href="${esc(w.url)}" target="_blank" rel="noopener">Wikipedia: ${esc(w.title)}</a> (CC BY-SA)</p>`;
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
          html += `<td><button class="cell" type="button" data-r="${ri}" data-c="${ci}" aria-label="${esc(c.t)}, ${esc(L.cols[ci].name)}${c.x ? ', has a hidden fact' : ''}">${c.x ? '<span class="dot" aria-hidden="true"></span>' : ''}<span class="t">${esc(c.t)}</span>${c.n ? `<span class="n">${esc(c.n)}</span>` : ''}<span class="g">${esc(c.g)}</span></button></td>`;
        }
      });
      html += '</tr>';
    });
    mHost.innerHTML = html + '</tbody></table></div>';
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
      let h = `<li class="d${Math.min(depth, 4)}"><div class="node">`;
      if (kids.length) h += `<button class="tog" type="button" aria-expanded="true" aria-label="Collapse ${esc(it.t)}"><span aria-hidden="true">−</span></button>`;
      else h += '<span class="tog leaf" aria-hidden="true"></span>';
      h += `<button class="nbtn" type="button" data-i="${id}">${it.n ? `<span class="rk">${esc(it.n)}</span>` : ''}<span class="nm">${esc(it.t)}</span>${it.x ? '<span class="dot" aria-hidden="true"></span><span class="sr">, has a hidden fact</span>' : ''}</button>`;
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
  }
})();
