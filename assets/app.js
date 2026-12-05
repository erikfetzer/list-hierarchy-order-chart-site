// lists.exposed — renders a list (matrix or tree) and the "expose" drawer.
// Matrix pages: window.LIST = { caption, corner, cols:[{name,sub}], rows:[{num,label,sub,cells:[item]}] }
// Tree pages:   window.TREE = { caption, root: item & { children:[item] } }
// item = { t, n?, g, d?, x?, src?, srcName? }  — x is the hidden "exposed" fact.
(function () {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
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
      openItem(r.cells[ci], `${L.cols[ci].name} · ${r.num} ${r.label}`);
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
      if (b) { const f = flat[+b.dataset.i]; openItem(f.it, f.ctx); }
    });
  }
})();
