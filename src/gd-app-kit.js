/* --- Finding your way, and the Dobrer Kit's pieces ----------------------------

   The first half works in every copy: the tabs that don't fit a phone go behind
   More, and the long explanation gets a list of what is in it.

   The second half needs the Dobrer Kit, which only a build made with --kit
   carries (tools/kit_bundle.py). Without it every number is still here, in the
   tables and lists it always was. */
const KIT = window.DobrerKit || null;
if (KIT) { document.documentElement.dataset.kit = ''; KIT.lists.ready(); }

/* --- Tabs on a phone ------------------------------------------------------- */
const navBox = $('atlas-nav'), navMore = $('nav-more');
function showMore(open) {
  navBox.classList.toggle('is-open', open);
  navMore.setAttribute('aria-expanded', String(open));
}
navMore.addEventListener('click', () => {
  const open = !navBox.classList.contains('is-open');
  showMore(open);
  /* The four come before this button in the page, so Tab alone would miss them. */
  if (open) (navBox.querySelector('.nav-tool.active') || navBox.querySelector('.nav-tool')).focus();
});
navBox.addEventListener('click', (e) => {
  const tab = e.target.closest('[role="tab"]');
  if (!tab) return;
  const tool = tab.classList.contains('nav-tool');
  showMore(false);
  navMore.classList.toggle('active', tool);
  if (tool) navMore.setAttribute('aria-label', `More, showing ${tab.textContent.trim()}`); else navMore.removeAttribute('aria-label');
  /* On a phone the tab just pressed has folded away; focus stays with its menu. */
  if (!tab.offsetParent) navMore.focus({ preventScroll: true });
  /* The row stays at the top of a phone, so a new tab starts from its own top
     rather than part-way down wherever the last one was left. */
  const top = navBox.getBoundingClientRect().top + window.scrollY;
  if (window.scrollY > top) window.scrollTo({ top, behavior: 'instant' });
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && navBox.classList.contains('is-open')) { showMore(false); navMore.focus(); }
});

/* --- How to read this: what is in it ---------------------------------------
   Built from the headings themselves, so it can't fall behind them, and only
   from those this city shows. On a phone each part folds under its heading. */
function buildGuide() {
  const guide = $('guide'), list = $('guide-list'), parts = [];
  for (const h of guide.querySelectorAll('h2, h3')) {
    if (h.closest('[data-city][hidden]')) continue;
    const part = el('section', 'guide-part');
    part.id = `guide-${parts.length + 1}`;
    h.before(part);
    const body = el('div', 'guide-text');
    let next = h.nextSibling;
    while (next && !(next.nodeType === 1 && (/^H[23]$/.test(next.tagName) || next.matches('[data-city]')))) {
      const after = next.nextSibling;
      body.append(next);
      next = after;
    }
    const title = h.textContent.replace(/\s+/g, ' ').trim();
    const fold = el('button', 'guide-fold', title);
    fold.type = 'button';
    fold.setAttribute('aria-expanded', 'false');
    h.textContent = '';
    h.append(el('span', 'guide-title', title), fold);
    part.append(h, body);
    const show = (open) => { part.classList.toggle('is-open', open); fold.setAttribute('aria-expanded', String(open)); };
    fold.addEventListener('click', () => show(!part.classList.contains('is-open')));
    const link = el('button', null, title);
    link.type = 'button';
    /* A button and not a link: the address already says which city this is. */
    link.addEventListener('click', () => part.scrollIntoView({ block: 'start', behavior: stillPage() ? 'instant' : 'smooth' }));
    list.append(link);
    parts.push({ part, link });
  }
  show(parts[0]);
  function show(first) { if (first) { first.part.classList.add('is-open'); first.part.querySelector('.guide-fold').setAttribute('aria-expanded', 'true'); } }
  if (!KIT) return;
  const where = KIT.reader.follow({
    sections: parts.map((p) => p.part),
    changed: (id) => {
      for (const { part, link } of parts) {
        if (part.id === id) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current');
      }
    },
  });
  /* The panel is still shut when its tab hears the press. */
  $('tab-method').addEventListener('click', () => setTimeout(where.look, 0));
}
const stillPage = () => document.documentElement.dataset.movement === 'less'
  || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
buildGuide();

/* --- The council, seat by seat ---------------------------------------------- */
let councilChart = null, councilWas = '';
function drawCouncil(c) {
  if (!KIT) return;
  const host = $('council-chart'), key = JSON.stringify(c);
  /* One seat each and no slates is a row of identical dots: the names say more. */
  const worth = Boolean(c) && c.groups.length > 1;
  host.hidden = !worth;
  $('council-card').classList.toggle('has-chart', worth);
  if (!worth || key === councilWas) return;
  councilWas = key;
  const options = {
    title: 'Seats on council', categoryLabel: 'Slate',
    parties: c.groups.map((g) => ({ name: g.slate || 'No slate', seats: g.people.length, color: g.colour })),
  };
  if (councilChart) { councilChart.update(options); return; }
  const charts = KIT.viz.createViz({ theme: KIT.viz.themeFromCss(document.body, { brand: '--ui-brand' }) });
  councilChart = charts.seatArc(options);
  host.append(councilChart.element);
  const plot = host.querySelector('.viz-plot'), still = KIT.play.stillness(window);
  KIT.play.arrive(plot, () => KIT.play.fanIn(plot.querySelectorAll('[data-turn]'), { still }),
    { finisher: KIT.play.createFinisher(), still });
}
if (atlasGlance.ready) drawCouncil(atlasGlance.ready.council);

/* --- The ranking on a phone --------------------------------------------------
   Twelve columns and a thousand rows is a table for a desk. On a phone the same
   rows come as a list, fifty from whichever end is asked for, and one opens
   under a thumb. The whole table is still what Download saves. */
const RANK_SHOWN = 8, RANK_MOST = 50;
let rankEnd = 'top', rankList = null, rankRows = [];
function renderTurnoutRank(rows) {
  if (!KIT) return;
  rankRows = rows.filter((r) => r.agg != null);
  $('turnout-rank').hidden = false;
  const sorted = rankRows.slice().sort((a, b) => (rankEnd === 'top' ? b.agg - a.agg : a.agg - b.agg)).slice(0, RANK_MOST);
  const list = $('turnout-rank-list');
  /* The list is drawn again when the two maps finish lining up, which can be
     while somebody is reading a row: that row stays open. */
  const reading = list.querySelector('.is-open')?.dataset.key, whole = $('turnout-rank-all').getAttribute('aria-expanded') === 'true';
  const held = document.activeElement?.closest?.('#turnout-rank-list li');
  const holding = held && { key: held.dataset.key, at: [...held.querySelectorAll('button')].indexOf(document.activeElement) };
  list.textContent = '';
  sorted.forEach((r, i) => {
    const li = el('li'), id = `rank-more-${i}`;
    li.dataset.key = r.basketKey || '';
    const open = el('button', 'rank-open');
    open.type = 'button';
    open.setAttribute('aria-expanded', 'false');
    open.setAttribute('aria-controls', id);
    const name = el('span', 'rank-name');
    name.append(el('b', null, r.label), el('small', null, `${fmtInt(r.electors)} electors`));
    open.append(name, el('span', 'rank-value', fmtPct(r.agg)));
    const bar = el('div', 'rank-bar'), fill = el('i');
    fill.style.setProperty('--share', Math.min(1, r.agg).toFixed(3));
    bar.append(fill);
    const more = el('div', 'rank-more');
    more.id = id;
    const facts = el('dl');
    for (const [k, v] of [['Federal 2025', fmtPct(r.t.fed)], ['Provincial 2024', fmtPct(r.t.prov)],
      ['Expected ballots', r.expected == null ? '--' : fmtInt(r.expected)]]) facts.append(el('dt', null, k), el('dd', null, v));
    const keys = el('div', 'rank-keys');
    if (state.turnout.unit !== 'atom') {
      const go = el('button', 'btn', 'Show on the map');
      go.type = 'button';
      go.addEventListener('click', () => showOnMap(state.turnout.unit, r.basketKey));
      keys.append(go);
    }
    const pick = el('button', 'btn');
    pick.type = 'button';
    pick.disabled = !r.basketKey;
    pick.dataset.pick = r.basketKey || '';
    pick.addEventListener('click', () => toggleBasket(r.basketKey));
    keys.append(pick);
    more.append(facts, keys);
    li.append(open, bar, more);
    list.append(li);
  });
  if (rankList) rankList.stop();
  rankList = KIT.lists.ranked(list, { first: RANK_SHOWN, all: $('turnout-rank-all'),
    words: { more: (n) => `Show ${n}`, less: 'Show fewer' } });
  if (whole) rankList.all(true);
  const again = reading && [...list.children].find((li) => li.dataset.key === reading && !li.hidden);
  labelPicks();
  if (again) { again.classList.add('is-open'); again.querySelector('.rank-open').setAttribute('aria-expanded', 'true'); }
  if (holding) [...list.children].find((li) => li.dataset.key === holding.key)?.querySelectorAll('button')[holding.at]?.focus({ preventScroll: true });
}
/* Each open row's button says what pressing it would do now, whoever last
   changed the basket. */
function labelPicks() {
  for (const b of $('turnout-rank-list').querySelectorAll('[data-pick]')) {
    b.textContent = state.turnout.basket.has(b.dataset.pick) ? 'Take out of the basket' : 'Add to the basket';
  }
}
for (const b of $('turnout-rank').querySelectorAll('[data-end]')) {
  b.addEventListener('click', () => {
    rankEnd = b.dataset.end;
    for (const o of $('turnout-rank').querySelectorAll('[data-end]')) o.setAttribute('aria-pressed', String(o === b));
    renderTurnoutRank(rankRows);
  });
}

function showOnMap(unit, key) {
  $('tab-map').click();
  /* After the map has been told its size, which its own tab does first. */
  setTimeout(() => {
    const find = $(unit === 'fed' ? 'find-poll' : 'find-va');
    find.value = key;
    find.dispatchEvent(new Event('change', { bubbles: true }));
  }, 60);
}

/* --- Words that need a word -------------------------------------------------- */
const WORDS = [
  { id: 'division', names: ['polling divisions', 'polling division'], title: 'Polling division',
    says: 'The smallest area Elections Canada reports votes for. Most have a few hundred electors.' },
  { id: 'voting-area', names: ['voting areas', 'voting area'], title: 'Voting area',
    says: 'The smallest area Elections BC draws for a provincial election. Its lines don\u2019t match the federal ones.' },
  { id: 'dissemination', names: ['dissemination areas', 'dissemination area'], title: 'Dissemination area',
    says: 'The smallest area the census publishes full figures for, usually 400 to 700 people.' },
  { id: 'crosswalk', names: ['crosswalk'], title: 'Crosswalk',
    says: 'How much of each area on one map falls inside each area on another. The atlas uses it to move votes between maps, so any number moved this way is an estimate.' },
  { id: 'correlation', names: ['correlation'], title: 'Correlation',
    says: 'How closely two things rise and fall together from area to area, from \u22121 to 1. It doesn\u2019t show that one causes the other.' },
];
function explainWords() {
  const split = KIT.reader.marker(WORDS);
  for (const panel of root.querySelectorAll('section[role="tabpanel"]:not(#panel-map)')) {
    const seen = new Set();
    for (const p of panel.querySelectorAll('p:not([id]):not(.glance-lede), .guide-text > ul > li')) {
      if (p.closest('.status, .readout, dialog, summary, label, [aria-live], [data-city][hidden]')) continue;
      const walk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), nodes = [];
      while (walk.nextNode()) if (!walk.currentNode.parentElement.closest('a, button, code, b, [data-city-text]')) nodes.push(walk.currentNode);
      for (const n of nodes) {
        const bits = split(n.data, seen);
        if (!bits.some((b) => b.id)) continue;
        n.replaceWith(...bits.map((b) => {
          if (!b.id) return b.text;
          const word = el('span', 'r-word', b.text);
          word.setAttribute('role', 'button');
          word.tabIndex = 0;
          word.dataset.word = b.id;
          word.setAttribute('aria-expanded', 'false');
          return word;
        }));
      }
    }
  }
  KIT.reader.explain({ root, draw: (id) => {
    const w = WORDS.find((x) => x.id === id);
    return [el('strong', null, w.title), el('p', null, w.says)];
  } });
}

/* --- Display: day or night, movement, larger buttons ------------------------- */
function startDisplay() {
  let store = null;
  try { store = window.localStorage; } catch { /* It lasts for this visit. */ }
  const { createComfort, panel, STANDARD } = KIT.comfort;
  const mine = createComfort({ store, name: 'atlasDisplay', settings: STANDARD.filter((s) => s.id !== 'hand') });
  $('display-choices').append(panel(mine).node);
  KIT.dayNight.start({ button: $('display-mode'), words: { day: 'Switch to day', night: 'Switch to night' } });
  const dialog = $('display-dialog');
  $('display-open').hidden = false;
  $('display-open').addEventListener('click', () => dialog.showModal());
  $('display-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
}
if (KIT) { explainWords(); startDisplay(); }
