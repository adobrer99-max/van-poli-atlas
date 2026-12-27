/* The first screen's answer, drawn the moment the page's words are there.

   Who won takes the whole atlas to work out: a dozen files read, two maps lined
   up. On a phone that was thirteen seconds of an empty card. So a build can
   carry the answer ready-made (tools/make-glance.js asks the finished atlas for
   it), and this draws it before the libraries have even arrived. The atlas then
   works it out again from the results themselves and draws over it with the
   same functions, so there is one way of showing it and nothing to drift. */
window.atlasGlance = (() => {
  const el = (tag, className, text) => {
    const n = document.createElement(tag);
    if (className) n.className = className;
    if (text != null) n.textContent = text;
    return n;
  };
  const share = (v) => `${Math.round((v || 0) * 100)}%`;

  function tiles(host, list) {
    host.textContent = '';
    for (const t of list) {
      const tile = el('div', 'glance-tile');
      tile.style.setProperty('--party', t.colour);
      const bar = el('div', 'glance-bar'), fill = el('span');
      fill.style.width = share(t.share);
      bar.append(fill);
      const name = el('div', 'glance-winner', t.winner);
      if (t.party) name.append(el('span', 'glance-party', t.party));
      tile.append(el('div', 'glance-kicker', t.kicker), name, bar);
      for (const line of t.lines) tile.append(el('div', 'glance-line', line));
      host.append(tile);
    }
  }

  /* c is Council.council()'s answer with a year, and a colour on each group. */
  function council(card, c) {
    card.hidden = !c;
    if (!c) return;
    card.querySelector('#council-lede').textContent =
      `The mayor and ${c.seats - 1} councillors elected in ${c.year}. Each has one vote, so a simple majority is ${Math.floor(c.seats / 2) + 1}.`;
    const list = card.querySelector('#council-list');
    list.textContent = '';
    for (const g of c.groups) {
      const box = el('div', 'council-group'), head = el('h3');
      const mark = el('i', 'council-mark');
      mark.style.background = g.colour;
      head.append(mark, el('span', null, g.slate || 'No slate'), el('b', null, String(g.people.length)));
      const people = el('ul');
      for (const p of g.people) {
        const li = el('li', p.mayor ? 'is-mayor' : null, p.name);
        if (p.mayor) li.append(el('span', null, 'Mayor'));
        people.append(li);
      }
      box.append(head, people);
      list.append(box);
    }
  }

  const titles = (g) => {
    document.getElementById('glance-title').textContent = g.title;
    document.getElementById('glance-lede').textContent = g.lede;
  };

  let ready = null;
  const node = document.getElementById('glance-ready');
  if (node) {
    const m = /(?:^|[#&?])city=([a-z]+)/i.exec(location.hash) || /[?&]city=([a-z]+)/i.exec(location.search);
    ready = JSON.parse(node.textContent)[(m ? m[1] : 'vancouver').toLowerCase()] || null;
  }
  if (ready) {
    titles(ready);
    tiles(document.getElementById('glance-elections'), ready.tiles);
    council(document.getElementById('council-card'), ready.council);
  }
  return { tiles, council, titles, ready };
})();
