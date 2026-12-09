// hierarchy.guide — philosophy web: movements placed by date, arrows for influence
(function () {
  const D = window.PHILWEB, host = document.getElementById('phil-web');
  if (!D || !host) return;
  const COL = { west: '#EDEBE4', china: '#E8735A', india: '#E8B341', islam: '#4FB3A9', japan: '#8FA6E8' };
  function draw() {
    const d3 = window.d3;
    const W = Math.max(1200, host.clientWidth), H = 760, P = 70;
    const stops = [-650, -400, -150, 500, 1250, 1650, 1780, 1860, 1920, 1990];
    const x = d3.scaleLinear().domain(stops).range(stops.map((_, i) => P + (i * (W - 2 * P)) / (stops.length - 1)));
    const nodes = D.nodes.map((n, i) => ({ ...n, r: 5 + n.k * 1.6, x: 0, y: H / 2 + ((i % 7) - 3) * 30 }));
    nodes.forEach((n) => { n.x = x(n.yr); });
    const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
    const links = D.links.map((l) => ({ source: byId[l.s], target: byId[l.t] }));
    const svg = d3.create('svg').attr('viewBox', [0, 0, W, H]).attr('width', W).attr('height', H).attr('role', 'img')
      .attr('aria-label', 'Philosophy movements by date, with influence arrows');
    const defs = svg.append('defs');
    defs.append('marker').attr('id', 'pw-arrow').attr('viewBox', '0 -4 8 8').attr('refX', 8).attr('markerWidth', 7).attr('markerHeight', 7).attr('orient', 'auto')
      .append('path').attr('d', 'M0,-4L8,0L0,4').attr('fill', '#6b6a63');
    // era axis
    const ax = svg.append('g').attr('class', 'pw-axis');
    [[-600, '600 BCE'], [-400, '400 BCE'], [-150, '150 BCE'], [500, '500'], [1250, '1250'], [1650, '1650'], [1780, '1780'], [1860, '1860'], [1920, '1920']].forEach(([y, l]) => {
      ax.append('line').attr('x1', x(y)).attr('x2', x(y)).attr('y1', 28).attr('y2', H - 10);
      ax.append('text').attr('x', x(y) + 4).attr('y', 22).text(l);
    });
    const link = svg.append('g').attr('class', 'pw-links').selectAll('path').data(links).join('path').attr('marker-end', 'url(#pw-arrow)');
    const node = svg.append('g').selectAll('g').data(nodes).join('g').attr('class', 'pw-node').attr('tabindex', 0).attr('role', 'button')
      .attr('aria-label', (d) => `${d.t}, from about ${d.yr < 0 ? -d.yr + ' BCE' : d.yr}`);
    node.append('circle').attr('r', (d) => d.r).attr('fill', (d) => COL[d.tr]);
    node.append('text').attr('x', (d) => d.r + 4).attr('y', 4).text((d) => d.t);
    const sim = d3.forceSimulation(nodes)
      .force('x', d3.forceX((d) => x(d.yr)).strength(0.9))
      .force('y', d3.forceY((d) => ({ west: H * 0.5, china: H * 0.14, india: H * 0.9, islam: H * 0.78, japan: H * 0.2 }[d.tr])).strength((d) => (d.tr === 'west' ? 0.03 : 0.15)))
      .force('link', d3.forceLink(links).strength(0.02))
      .force('charge', d3.forceManyBody().strength(-90))
      .force('collide', d3.forceCollide((d) => d.r + 8 + d.t.length * 2.9).iterations(3))
      .stop();
    for (let i = 0; i < 400; i++) sim.tick();
    nodes.forEach((d) => { d.x = Math.max(P / 2, Math.min(W - 40 - d.t.length * 6.6, d.x)); d.y = Math.max(48, Math.min(H - 20, d.y)); });
    link.attr('d', (d) => {
      const dx = d.target.x - d.source.x, dy = d.target.y - d.source.y, len = Math.hypot(dx, dy) || 1;
      const sx = d.source.x + (dx / len) * d.source.r, sy = d.source.y + (dy / len) * d.source.r;
      const tx = d.target.x - (dx / len) * (d.target.r + 2), ty = d.target.y - (dy / len) * (d.target.r + 2);
      return `M${sx},${sy}Q${(sx + tx) / 2 + dy * 0.12},${(sy + ty) / 2 - dx * 0.12} ${tx},${ty}`;
    });
    node.attr('transform', (d) => `translate(${d.x},${d.y})`);
    const nb = (d) => new Set([d.id, ...links.filter((l) => l.source === d || l.target === d).flatMap((l) => [l.source.id, l.target.id])]);
    function focus(d) {
      const s = d ? nb(d) : null;
      node.classed('dim', (n) => s && !s.has(n.id));
      link.classed('on', (l) => d && (l.source === d || l.target === d)).classed('dim', (l) => d && l.source !== d && l.target !== d);
    }
    function open(d) {
      const era = window.TREE.root.children[d.path[0]], item = era.children[d.path[1]];
      if (window.LX_open) window.LX_open(item, era.t);
    }
    node.on('mouseenter focus', (e, d) => focus(d)).on('mouseleave blur', () => focus(null))
      .on('click', (e, d) => open(d)).on('keydown', (e, d) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(d); } });
    host.appendChild(svg.node());
  }
  if (window.d3) draw();
  else { const sc = document.createElement('script'); sc.src = '/assets/vendor/d3.min.js'; sc.onload = draw; document.head.appendChild(sc); }
})();
