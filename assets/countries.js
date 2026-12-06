// hierarchy.guide — country table: flag, name, system, leaders. Data: window.COUNTRIES, window.SYSTEMS.
(function () {
  const C = window.COUNTRIES, S = window.SYSTEMS, host = document.getElementById('countries');
  if (!C || !S || !host) return;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const order = ['PR', 'SP', 'PA', 'CM', 'SM', 'AM', 'OP', 'TH', 'MI', 'DI'];
  const count = {}; C.forEach((r) => { count[r.s] = (count[r.s] || 0) + 1; });
  let sys = 'ALL', q = '';
  const nLR = C.filter((r) => r.g === 'LR').length;

  const chips = host.querySelector('.chips');
  chips.innerHTML = `<button class="chip" type="button" data-s="ALL" aria-pressed="true">All <b>${C.length}</b></button>` +
    `<button class="chip" type="button" data-s="LR" aria-pressed="false">Limited recognition &amp; associated <b>${nLR}</b></button>` +
    order.filter((k) => count[k]).map((k) => `<button class="chip" type="button" data-s="${k}" aria-pressed="false" style="--sw:${S[k].color}"><span aria-hidden="true" style="display:inline-block;width:8px;height:8px;background:${S[k].color}"></span>${esc(S[k].name)} <b>${count[k]}</b></button>`).join('');
  const desc = host.querySelector('.sysdesc');
  const tbody = host.querySelector('tbody');
  const status = host.querySelector('[role="status"]');
  C.forEach((r) => { r._q = norm([r.n, r.hs, r.hg, r.note || ''].join(' ')); });
  C.sort((a, b) => a.n.localeCompare(b.n));

  function render() {
    const nq = norm(q.trim());
    const rows = C.filter((r) => (sys === 'ALL' || r.s === sys || (sys === 'LR' && r.g === 'LR')) && (!nq || r._q.includes(nq)));
    tbody.innerHTML = rows.length ? rows.map((r) => {
      const s = S[r.s];
      const flag = r.c ? `<img src="/assets/flags/${r.c}.svg" alt="" loading="lazy" width="32" height="24">` : '<span class="noflag" aria-hidden="true"></span>';
      return `<tr${r.g ? ' class="lr"' : ''}><td data-l=""><span class="cn">${flag}<span>${esc(r.n)}${r.note ? `<span class="lrnote">${esc(r.note)}</span>` : ''}</span></span></td>` +
        `<td data-l="System"><span class="sys" style="--sw:${s.color}">${esc(s.name)}</span></td>` +
        `<td data-l="Head of state" class="who"><strong>${esc(r.hs)}</strong></td>` +
        `<td data-l="Head of government" class="who">${r.hg ? `<strong>${esc(r.hg)}</strong>` : 'Same as head of state'}</td></tr>`;
    }).join('') : `<tr><td colspan="4" class="cempty">No countries match. Try another name or system.</td></tr>`;
    desc.textContent = sys === 'ALL' ? '' : sys === 'LR' ? 'Self-governing states that are not UN members, or are recognised by only some or none of them.' : S[sys].desc;
    status.textContent = `${rows.length} ${rows.length === 1 ? 'country' : 'countries'} shown`;
  }
  chips.addEventListener('click', (e) => {
    const b = e.target.closest('.chip'); if (!b) return;
    sys = b.dataset.s;
    chips.querySelectorAll('.chip').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    render();
  });
  host.querySelector('input').addEventListener('input', (e) => { q = e.target.value; render(); });
  render();
})();
