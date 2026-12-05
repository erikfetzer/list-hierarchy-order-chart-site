// lists.exposed — renders a list matrix and the "expose" drawer.
// Each page defines window.LIST = { corner, cols:[{name,sub}], rows:[{num,label,sub,cells:[{t,n,g,x,src,srcName}]}] }
// where x is the hidden "exposed" fact (optional).
(function () {
  const L = window.LIST;
  const host = document.getElementById('matrix');
  if (!L || !host) return;

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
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
  html += '</tbody></table></div>';
  host.innerHTML = html;

  const exposedCount = L.rows.reduce((a, r) => a + r.cells.filter((c) => c && c.x).length, 0);
  const counter = document.getElementById('exposed-count');
  if (counter) counter.textContent = exposedCount;

  const dlg = document.getElementById('drawer');
  const body = dlg.querySelector('.body');

  function open(ri, ci) {
    const r = L.rows[ri], c = r.cells[ci], col = L.cols[ci];
    let h = `<span class="ctx">${esc(col.name)} · ${esc(r.num)} ${esc(r.label)}</span><h2 id="drawer-title">${esc(c.t)}</h2>`;
    if (c.n) h += `<span class="native">${esc(c.n)}</span>`;
    h += `<p class="gloss">${esc(c.d || c.g)}</p>`;
    if (c.x) {
      h += `<div class="exposed"><span class="lab">■ EXPOSED</span><button class="reveal" type="button" aria-expanded="false"><span class="bar redact anim" aria-hidden="true"></span><span class="bar redact anim" aria-hidden="true"></span><span class="bar redact anim" aria-hidden="true"></span><span class="hint">Tap to declassify →</span></button><p hidden>${esc(c.x)}</p></div>`;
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

  host.addEventListener('click', (e) => {
    const b = e.target.closest('button.cell');
    if (b) open(+b.dataset.r, +b.dataset.c);
  });
  dlg.querySelector('.close').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
})();
