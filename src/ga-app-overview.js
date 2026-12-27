/* --- What is loaded, and what it is safe to say about it --------------------

   Two audiences read this file and they are not the same person. Whoever
   prepared the build ran downloads from four agencies and a command line;
   whoever opens it wants to know what is in front of them and whether they can
   quote it. So the inventory is computed once, here, and rendered in two
   places: as a readiness checklist on the Data tab, and as the briefing the
   atlas opens on.

   Nothing in here measures anything. It reports what the other tabs have
   already computed, and where a figure is modelled rather than counted it says
   so beside the figure rather than three tabs away. */

/* One row per dataset the atlas can carry. `ready` is the checklist's state;
   `detail` is what it amounts to, in the units a reader thinks in. */
function datasetInventory() {
  const n = (v) => (v == null ? 0 : v);
  const rows = [];
  const add = (name, ready, detail, source) => rows.push({ name, ready, detail, source });

  add('Federal polling divisions (2025)', state.fed.all.length > 0,
    `${fmtInt(state.fed.active.length)} in the study area, ${fmtInt(state.fed.all.length)} in the file`,
    'Elections Canada');
  add('Federal results (2025)', Boolean(state.fedResults?.values?.size),
    state.fedResults?.values?.size
      ? `${fmtInt(state.fedResults.values.size)} divisions with votes`
      : 'not loaded',
    'Elections Canada');
  add('Provincial voting areas (2024)', state.prov.all.length > 0,
    state.prov.all.length
      ? `${fmtInt(state.prov.active.length)} in the study area`
      : 'not loaded',
    'Elections BC');
  add('Provincial results (2024)', Boolean(state.provResults?.values?.size),
    state.provResults?.values?.size
      ? `${fmtInt(state.provResults.values.size)} areas with votes`
        + (state.provResults.kind === 'places' ? ', reported by voting place' : '')
      : 'not loaded',
    'Elections BC');
  add(`Municipal results${muniYear() ? ` (${muniYear()})` : ''}`, Boolean(state.muni),
    state.muni ? `${state.muni.race}, ${fmtInt(n(state.muni.ballots))} ballots` : 'not loaded',
    CITY.cityName);
  add('Census geography (2021)', state.da.all.length > 0,
    state.da.all.length
      ? `${fmtInt(state.da.active.length)} dissemination areas`
        + (state.db.all.length ? `, ${fmtInt(state.db.active.length)} blocks` : '')
      : 'not loaded',
    'Statistics Canada');
  add('Census profile (2021)', state.da.variables.length > 0,
    state.da.variables.length
      ? `${fmtInt(state.da.variables.length)} characteristics joined`
      : 'not loaded',
    'Statistics Canada');
  /* Derived rather than loaded, and the one row a reader can act on: without
     it Compare, Turnout and Neighbourhood profile have nothing to say, and
     nothing on those tabs explains that it is one button away. */
  add('Crosswalk between the geographies', Boolean(state.sample),
    state.sample
      ? `built over ${fmtInt(state.sample.ids.length)} layers`
        + (state.weightingShort ? `, weighted by ${state.weightingShort}` : '')
      : 'not built yet',
    'computed here');
  /* The geocoding reference is a dataset like any other once it is baked in,
     and on the day a roll arrives it is the one that has to already be there. */
  if (pointReference || bakedIn()) {
    add('Civic addresses, to place a roll', Boolean(pointReference),
      pointReference ? `${fmtInt(pointReference.keys)} addresses on `
        + `${fmtInt(pointReference.streetCount)} streets` : 'not loaded',
      CITY.cityName);
  }
  if (state.points) {
    add('A file of places', true,
      `${fmtInt(n(state.points.report?.read))} of ${fmtInt(n(state.points.report?.rows))} `
      + `${state.points.noun || 'rows'} placed`,
      'loaded in this tab, never saved');
  }
  /* Derived, like the crosswalk, and listed for the same reason: a reader who
     has loaded a roll and not opened the Non-voters tab has no other signal
     that the subtraction is there to be had. */
  const nv = state.nonvoters;
  if (state.points || (nv && nv.rows)) {
    add('Electors who did not vote', Boolean(nv && nv.rows && nv.pairing),
      nv && nv.rows && nv.pairing
        ? `${fmtInt(nv.rows.length)} areas, ${nv.pairing.label}`
        : 'pick a roll and a ballot side on the Non-voters tab',
      'computed here, never saved');
  }
  return rows;
}

/* The crosswalk is the only checklist row a reader can do something about, so
   the checklist offers the button rather than sending them to another tab to
   look for it. */
function canBuildCrosswalk() {
  return !state.sample && state.fed.active.length > 0
    && ['prov', 'da', 'db'].some((id) => state[id].active.length > 0);
}

function renderReadiness(host) {
  if (!host) return;
  host.textContent = '';
  for (const row of datasetInventory()) {
    const li = el('li', row.ready ? 'is-ready' : 'is-missing');
    li.append(
      el('span', 'mark', row.ready ? '✓' : '·'),
      el('span', 'readiness-name', row.name),
      el('span', 'readiness-detail text-small text-muted', row.detail));
    if (row.source) li.querySelector('.readiness-name').title = `Source: ${row.source}`;
    host.append(li);
  }
}

function refreshReadiness() {
  const host = $('readiness-list');
  if (!host) return;
  renderReadiness(host);
  const rows = datasetInventory();
  const ready = rows.filter((r) => r.ready).length;
  const note = $('data-ready-note');
  if (note) {
    note.textContent = `${ready} of ${rows.length} ready. `
      + (bakedIn()
        ? 'Everything ticked is built into this file and loads when you open it — '
          + 'nothing is fetched and nothing leaves your machine. '
        : 'Nothing is built into this file, so each dataset is loaded below. ')
      + 'Loading your own copy of anything replaces what is here.';
  }
  const build = $('readiness-build');
  if (build) {
    build.hidden = !canBuildCrosswalk();
    build.disabled = !canBuildCrosswalk();
  }
}

/* Whether this build carries its data with it, which is what separates the
   copy handed to a reader from the one used to prepare it. */
function bakedIn() {
  return [...document.querySelectorAll('script[data-payload]')]
    .some((n) => (n.dataset.city || 'vancouver') === CITY.id);
}

/* --- The briefing ----------------------------------------------------------

   What a senior reader should get from opening the file: what is in it, what it
   says, and what governs quoting any of it. Every figure here is computed by
   another tab and read back -- nothing is measured twice, so nothing can
   disagree with the tab it came from -- and every figure carries how it was
   arrived at, because a headline is exactly where a modelled number gets
   quoted as a counted one. */

const fmtPts = (v) => (v == null || !isFinite(v) ? '--' : `${(v * 100).toFixed(1)} pts`);


function headlineFindings() {
  const out = [];
  const push = (headline, figure, detail, badge) => out.push({ headline, figure, detail, badge });

  const rows = (state.turnout.rows || []).filter((r) => r.agg != null);
  if (rows.length) {
    const basis = turnoutBasis();
    const electors = rows.reduce((a, r) => a + r.electors, 0);
    const expected = rows.reduce((a, r) => a + (r.expected || 0), 0);
    push(`${basis.name} across the ranked areas`,
      fmtPct(electors > 0 ? expected / electors : null),
      `${fmtInt(rows.length)} ${UNIT_NAMES[state.turnout.unit]}, ${fmtInt(electors)} electors`
      + basis.note,
      basis.badge);

    /* The question this atlas was built to answer: where turnout is highest,
       and by how much it beats the quietest areas. A decile each end, because
       single areas are small enough to be noise. */
    const sorted = rows.slice().sort((a, b) => b.agg - a.agg);
    const decile = Math.max(1, Math.round(rows.length / 10));
    const mean = (v) => v.reduce((a, r) => a + r.agg, 0) / v.length;
    push('Busiest tenth of areas over the quietest tenth',
      fmtPts(mean(sorted.slice(0, decile)) - mean(sorted.slice(-decile))),
      `${fmtPct(mean(sorted.slice(0, decile)))} against ${fmtPct(mean(sorted.slice(-decile)))}, `
      + `${fmtInt(decile)} areas each end`,
      basis.badge);
    push(`Highest ${basis.name.toLowerCase()}`, sorted[0] ? fmtPct(sorted[0].agg) : '--',
      sorted.slice(0, 3).map((r) => r.label).filter(Boolean).join(' · '),
      basis.badge);
  }

  const c = state.lastCorrelation;
  if (c && c.result && c.result.r != null) {
    /* A negative r headlined "track each other" says the opposite of the
       number underneath it. */
    push(`${c.fedParty} and ${c.provParty} `
      + (c.result.r < 0 ? 'move against each other' : 'track each other'), fmtNum(c.result.r, 2),
      `Pearson r across ${fmtInt(c.result.nEffective ?? c.result.n ?? (c.rows || []).length)} `
      + 'original reporting units'
      /* Party shares move with apportionment too, so an r between two of them
         does. It is a weaker effect than on turnout and it is still a different
         number, and this is a headline. */
      + (turnoutBasis().short ? `, on ${turnoutBasis().short}` : ''),
      'modelled');
  }

  const table = (state.socio.table || []).filter((t) => t.r != null);
  if (table.length) {
    const best = table.slice().sort((a, b) => Math.abs(b.r) - Math.abs(a.r))[0];
    const outcome = socioOutcome(state.socio.outcome).label.toLowerCase();
    push(`Strongest census association with ${outcome}`, fmtNum(best.r, 2),
      `${best.label} — ${outcome} ${best.r < 0 ? 'falls' : 'rises'} as it rises, `
      + `across ${fmtInt(best.nEffective ?? best.n)} original reporting units`
      + (turnoutBasis().short ? `, on ${turnoutBasis().short}` : ''),
      'modelled');
  }

  if (state.muni && CITY.muni === 'divisions') {
    /* Every ballot, advance and mail included: the headline is the city's
       count, and the map's share is the election-day part of it. */
    const r = state.muni.built.report;
    const all = r.ballotsMatched + r.ballotsUnplaced;
    push(`Municipal ${state.muni.race.toLowerCase()}${muniYear() ? ` (${muniYear()})` : ''}`, fmtInt(all),
      `ballots cast citywide; the ${fmtInt(r.ballotsMatched)} cast on election day are mapped by division, `
      + 'and turnout by area is not',
      'divisions');
  } else if (state.muni) {
    push(`Municipal ${state.muni.race.toLowerCase()}${muniYear() ? ` (${muniYear()})` : ''}`, fmtInt(muniBallotsCast()),
      'ballots cast citywide; party share is mapped, turnout by area is not',
      'smoothed');
  }

  /* The subtraction, with both halves named in the detail line -- the same rule
     the tab itself keeps. A headline is the single most quotable line in this
     file, so it is the last place a bare non-voter figure may appear. */
  const nv = state.nonvoters;
  if (nv && nv.rows && nv.rows.length && nv.pairing) {
    const s = Roll.summary(nv.rows);
    push('Electors who did not vote', fmtInt(s.notVoted),
      `${nv.pairing.label}, across ${fmtInt(s.areas)} `
      + `${NV_UNIT_NAMES[nv.unit] || 'areas'} — ${fmtPct(s.share)} of the roll`
      + (s.negative ? `; ${fmtInt(s.negative)} came out with more ballots than roll electors` : ''),
      nv.pairing.route === 'counted' ? 'counted'
        : nv.pairing.route === 'smoothed' ? 'smoothed' : 'modelled');
  }
  return out;
}

const CAVEATS = [
  ['The three geographies share no boundaries.',
   'Federal polling divisions, provincial voting areas and census areas are drawn by different '
   + 'agencies. Results are moved between them by a measured overlap, so any figure sitting on a '
   + 'geography its source does not use is an estimate, not a count.'],
  ['A correlation here is about neighbourhoods, not people.',
   'It says areas with more of something had more of something else. It does not say the people '
   + 'with the first did the second, and the difference is not a technicality.'],
  ['Spreading one measurement over five areas does not make five observations.',
   'The 2024 provincial results are reported by voting place and shared out over the areas each '
   + 'one served, so every r reports the number of original reporting units beside the number '
   + 'of areas, and widens its confidence interval to match.'],
  ['A non-voter count is a count over areas, and names nobody.',
   'Electors on a roll minus ballots cast says how many did not vote in an area. It cannot say '
   + 'which of them, and the ranking built on it orders areas for a mail drop rather than '
   + 'estimating votes. Both halves of the subtraction are named wherever the figure appears, '
   + 'since they are rarely the same election.'],
  CITY.muni === 'divisions'
    ? ['Richmond\u2019s municipal map covers election-day ballots only.',
       'On election day each elector votes in their own division, so those ballots are placed '
       + 'on the division. Advance and mail ballots (about a third in 2026) were cast at City Hall '
       + 'and a few schools with no division attached, so they count in city-wide figures and '
       + 'nowhere on the map. The division lines are traced from the city\u2019s bylaw maps onto '
       + 'its own street centrelines and are good to about a block.']
    : ['There is no municipal turnout by area, anywhere in this atlas.',
       `You may vote at any place in ${CITY.name} and most people do, so ballots are smoothed by `
       + 'distance rather than assigned. Measured against the federal turnout surface any municipal '
       + 'turnout map agrees at about r 0.2 however it is built. Party share survives that; turnout '
       + 'does not, so it is not offered.'],
];

/* --- At a glance --------------------------------------------------------------

   The first thing on screen: who won each election here, by how much, and how
   many turned out. Read from the Results tab's own summaries, so the two can
   never disagree. */
/* Every ballot in the race on show. state.muni.ballots is only the ones cast at
   a place the map can put somewhere, which leaves out mail and, in some cities,
   the advance vote: right for a map, a third short for a count of the city. */
function muniBallotsCast() {
  const r = state.muni?.built?.report;
  /* UBC and the UEL vote for the city's trustees and are not in the city. */
  return r ? r.ballotsMatched + r.ballotsUnplaced - (r.outsideCity || 0) : state.muni?.ballots;
}
/* "Alexa Loo (Alexa Loo – Richmond Strong)" says her name twice. */
const slateOnly = (s) => String(s).split(' – ').pop();

function glanceElections() {
  const out = [];
  for (const [side, kicker] of [['fed', 'Federal election · 2025'], ['prov', 'Provincial election · 2024']]) {
    const s = summaryFor(side);
    if (!s || !s.ballots || !s.winner) continue;
    const won = s.districtsWon ? s.districtsWon.get(s.winner.name) : null;
    const n = s.districts.length;
    const second = s.parties[1];
    out.push({
      kicker, winner: s.winner.name, share: s.winner.share, colour: partyColour(s.winner.name),
      lines: [
        `${fmtPct(s.winner.share)} of the vote`
          + (won != null && n > 1 ? ` · first in ${fmtInt(won)} of the ${fmtInt(n)} ridings here` : ''),
        second ? `Next: ${second.name}, ${fmtPct(second.share)}` : null,
        s.turnout != null ? `Turnout ${fmtPct(s.turnout)}` : null,
      ].filter(Boolean),
    });
  }
  const m = state.muni;
  if (m && m.parties && m.parties.length) {
    const total = m.parties.reduce((a, [, v]) => a + v, 0);
    const [first, second] = m.parties.slice().sort((a, b) => b[1] - a[1]);
    const multi = (m.built?.report?.seats || 1) > 1;
    const ov = m.overview;
    /* For a one-seat race the person, not the slate, is the answer. The sheet's
       heading carries both: "51 FRY, Pete (GREEN)". */
    const person = (group) => {
      if (multi) return null;
      const race = (state.muniFiles.races || []).find((r) => r.name === m.race);
      const want = String(group).toLowerCase();
      const cells = [race?.table?.header || [], ...((race?.table?.rows || []).slice(0, 4))].flat();
      for (const h of cells) {
        const t = String(h).replace(/\s+/g, ' ').trim();
        const hit = /^(?:\d+\s+)?([^,(]+),\s*([^(]+?)\s*\(([^)]*)\)$/.exec(t);
        if (!hit || hit[3].trim().toLowerCase() !== want) continue;
        const last = hit[1].trim();
        const surname = /[A-Z]{3}/.test(last)
          ? last.toLowerCase().replace(/(^|[\s'-])([a-z])/g, (x, a, b) => a + b.toUpperCase())
            .replace(/\bMc([a-z])/g, (x, a) => `Mc${a.toUpperCase()}`) : last;
        return `${hit[2].trim()} ${surname}`;
      }
      return null;
    };
    const same = (a, b) => a && b && String(a).toLowerCase() === String(b).toLowerCase();
    const named = (group) => { const p = person(group); return same(p, group) ? null : p; };
    const who = named(first[0]);
    const nextWho = second ? named(second[0]) : null;
    out.push({
      kicker: `Civic election · ${muniYear() || ''} · ${m.race}`.replace(/ · {2}/, ' · '),
      /* Some cities label a mayoral column "Rob Howard – Richmond Forward"
         already; the slate is then what follows the dash. */
      winner: who || String(first[0]).split(' – ')[0],
      party: String(first[0]).includes(' – ') ? String(first[0]).split(' – ').slice(1).join(' – ')
        : who && who !== first[0] ? first[0] : null,
      share: total ? first[1] / total : null, colour: partyColour(first[0]),
      lines: [
        multi ? `Most votes for ${m.race.toLowerCase()}` : `${fmtPct(total ? first[1] / total : null)} of the vote`,
        second && !multi ? `Next: ${nextWho && nextWho !== second[0] ? `${nextWho} (${slateOnly(second[0])})` : second[0]}, `
          + fmtPct(second[1] / total) : null,
        ov && ov.turnout ? `Turnout ${fmtPct(ov.turnout)}` : `${fmtInt(muniBallotsCast())} ballots`,
      ].filter(Boolean),
    });
  }
  return out;
}

/* The council as elected, from the municipal sheets whatever race the map is
   showing. Null for a city whose sheets are not loaded, and for Metro. */
function glanceCouncil() {
  const year = muniYear();
  const c = year ? Council.council(state.muniFiles.races) : null;
  if (!c) return null;
  return { year, seats: c.seats,
           groups: c.groups.map((g) => ({ ...g, colour: partyColour(g.slate || 'Independent') })) };
}

function glanceNow() {
  const tiles = glanceElections();
  return {
    title: CITY.id === 'metro' ? 'Metro Vancouver at a glance' : `${CITY.name} at a glance`,
    lede: tiles.length
      ? `Who came first in the last ${tiles.length === 3 ? 'three' : tiles.length === 2 ? 'two' : ''} `
        + `election${tiles.length > 1 ? 's' : ''} here. The map shows where each party did well, `
        + 'poll by poll.'
      : 'The results are still loading.',
    tiles, council: glanceCouncil(),
  };
}

/* While this build's own data is still being read, the ready-made answer stays
   up rather than giving way to one election, then two, then three. */
let glanceSettled = false;
function renderGlance() {
  const host = $('glance-elections');
  if (!host || (atlasGlance.ready && !glanceSettled)) return;
  const now = glanceNow();
  atlasGlance.titles(now);
  atlasGlance.tiles(host, now.tiles);
  atlasGlance.council($('council-card'), now.council);
  drawCouncil(now.council);
}

/* The city, small, in the colours of who came first: the way in to the map. It
   is a picture on one canvas, not a second map, so it costs a few milliseconds. */
function drawGlanceMap() {
  const canvas = $('glance-map-picture');
  const box = canvas.getBoundingClientRect();
  $('glance-map-what').textContent = state.fedResults ? 'Federal 2025, by polling division' : 'Federal polling divisions';
  $('glance-map-go').textContent = state.fedResults || atlasGlance.ready ? 'See who won where on the map' : 'Open the map';
  if (!box.width || !state.fed.active.length) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(box.width * dpr); canvas.height = Math.round(box.height * dpr);
  const ctx = canvas.getContext('2d'), css = getComputedStyle(canvas);
  const pad = 14 * dpr;
  const projection = d3.geoMercator().fitExtent(
    [[pad, pad], [canvas.width - pad, canvas.height - pad]],
    { type: 'FeatureCollection', features: state.fed.active });
  const path = d3.geoPath(projection, ctx);
  ctx.lineJoin = 'round';
  for (const f of state.fed.active) {
    const l = state.fedResults ? leadAt('fed', f, 'fed-lead') : null;
    ctx.beginPath(); path(f);
    ctx.globalAlpha = 1; ctx.fillStyle = css.getPropertyValue('--ui-surface'); ctx.fill();
    ctx.globalAlpha = l ? 0.28 + 0.67 * rampT('fed-lead', l.share) : 1;
    ctx.fillStyle = l ? partyColour(l.party) : css.getPropertyValue('--ui-line');
    ctx.fill();
    ctx.globalAlpha = 1; ctx.lineWidth = 0.6 * dpr;
    ctx.strokeStyle = css.getPropertyValue('--ui-surface'); ctx.stroke();
  }
}
new ResizeObserver(() => drawGlanceMap()).observe($('glance-map-picture'));
document.documentElement.addEventListener('ui-mode', drawGlanceMap);
darkScheme.addEventListener('change', drawGlanceMap);

for (const b of document.querySelectorAll('#panel-overview [data-go]')) {
  b.addEventListener('click', () => {
    const tab = $(b.dataset.go);
    if (!tab) return;
    tab.click();
    tab.scrollIntoView({ block: 'nearest', inline: 'center' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

function refreshOverview() {
  const host = $('overview-findings');
  if (!host) return;
  try { renderGlance(); drawGlanceMap(); } catch (err) { console.warn('glance', err); }
  renderReadiness($('overview-readiness'));

  const scope = $('overview-scope');
  const bits = [`${fmtInt(state.fed.active.length)} federal polling divisions`];
  if (state.prov.active.length) bits.push(`${fmtInt(state.prov.active.length)} provincial voting areas`);
  if (state.da.active.length) bits.push(`${fmtInt(state.da.active.length)} dissemination areas`);
  scope.textContent = `${$('area-filter').selectedOptions[0].textContent.trim()} — ${bits.join(', ')}. `
    + ({
      richmond: 'Richmond Centre\u2014Marpole crosses the Fraser; its Marpole divisions are in Vancouver and are ',
      surrey: 'Three ridings cross the city\u2019s edge; their White Rock, Langley and Delta divisions are ',
      burnaby: 'Three ridings cross the city\u2019s edge; their North Vancouver, Vancouver and New Westminster divisions are ',
      coquitlam: 'All three ridings cross the city\u2019s edge; their Port Coquitlam, Port Moody, New Westminster and Burnaby divisions are ',
      mapleridge: "Pitt Meadows\u2014Maple Ridge is the city's only riding and runs into Pitt Meadows and Mission; those divisions are ",
      pittmeadows: "Pitt Meadows\u2014Maple Ridge runs into Maple Ridge and Mission; those divisions are ",
      portmoody: "Port Moody\u2014Coquitlam runs into Coquitlam, Anmore and Belcarra; those divisions are ",
      langley: "Both ridings cross the Township's edge, into Abbotsford and Surrey; those divisions are ",
      metro: 'Three ridings run past Metro Vancouver\u2019s edge; their Abbotsford, Mission and Sea to Sky divisions are ',
    }[CITY.id] || 'UBC and the University Endowment Lands sit in Electoral Area A, outside the city, and are ')
    + 'left out unless Area is widened on the Map tab.';

  host.textContent = '';
  const findings = headlineFindings();
  if (!findings.length) {
    const p = el('p', 'text-small');
    p.textContent = canBuildCrosswalk()
      ? 'Open the Turnout or Neighbourhoods tab and the two elections are lined up in a few '
        + 'seconds; the findings appear here once they are.'
      : 'Nothing is worked out yet. Load results and a second map on the Data tab.';
    host.append(p);
    return;
  }
  const grid = el('div', 'findings');
  for (const f of findings) {
    const card = el('div', 'finding');
    const [badgeLabel, badgeWhy] = PROVENANCE[f.badge] || PROVENANCE.modelled;
    const badge = el('span', `badge badge-${f.badge}`, badgeLabel);
    badge.title = badgeWhy;
    card.append(
      el('div', 'finding-figure', f.figure),
      el('div', 'finding-headline', f.headline),
      el('div', 'finding-detail text-small text-muted', f.detail),
      badge);
    grid.append(card);
  }
  host.append(grid);
}

function renderCaveats() {
  const host = $('overview-caveats');
  if (!host) return;
  host.textContent = '';
  for (const [head, body] of CAVEATS) {
    const li = el('li');
    li.append(el('strong', null, head), document.createTextNode(' '), el('span', 'text-muted', body));
    host.append(li);
  }
}

/* --- Provenance --------------------------------------------------------------

   A build with data baked in redistributes that data to whoever it is handed
   to. Every licence involved permits that with attribution, so the attribution
   travels in the file rather than in a covering email nobody keeps. */

const SOURCES = [
  ['Elections Canada', '2025 polling-division boundaries and poll-by-poll results',
   'Open Government Licence – Canada', 'https://open.canada.ca/en/open-government-licence-canada'],
  ['Elections BC', '2024 voting areas and results by voting place',
   'Elections BC Open Data Licence', 'https://www.elections.bc.ca/docs/EBC-Open-Data-Licence.pdf'],
  ...(CITY.id === 'richmond' ? [
    ['City of Richmond', 'results by voting place (2026, 2022), the voting-division maps of '
     + 'Bylaw 7244, street centrelines and the city boundary',
     'published by the City of Richmond; used with attribution',
     'https://www.richmond.ca/city-hall/elections.htm'],
    ['VoteMate', 'elector organizations of the 2022 candidates',
     'cited as the source', 'https://en.votemate.org/local2022/candidates/?riding=27'],
  ] : CITY.id === 'burnaby' ? [
    ['City of Burnaby', 'votes by voting machine (Attachment 1 to the October 27, 2026 council '
     + 'report), city-wide totals from its results site, and voting locations',
     'published by the City of Burnaby; used with attribution',
     'https://burnaby.ca/our-city/mayor-and-council/elections/results'],
  ] : CITY.id === 'surrey' ? [
    ['City of Surrey', 'results by poll and ballots cast by poll (2026), voting locations, '
     + 'and the geocoder and schools layer used to place them',
     'published by the City of Surrey; used with attribution',
     'https://www.surrey.ca/2026-municipal-election/election-results'],
  ] : CITY.id === 'coquitlam' ? [
    ['City of Coquitlam', 'results per tabulator (2026)', 'published by the City of Coquitlam; used with attribution',
     'https://www.coquitlam.ca/1188/Previous-Election-Information'],
    ['VoteMate', 'the 2026 candidates, all independent', 'cited as the source', 'https://votemate.org/c/13614/?riding=799'],
  ] : CITY.id === 'mapleridge' ? [
    ["City of Maple Ridge", "official results by voting place (2026) and voting places", 'published by the City of Maple Ridge; used with attribution',
     "https://www.mapleridge.ca/media/file/webcopy-fullelectionsresultsataglance-v5-comms-261022"],
  ] : CITY.id === 'pittmeadows' ? [
    ["City of Pitt Meadows", "official results by voting place (2026)", 'published by the City of Pitt Meadows; used with attribution',
     "https://www.pittmeadows.ca/node/73"],
  ] : CITY.id === 'portmoody' ? [
    ["City of Port Moody", "official results by voting place (2026)", 'published by the City of Port Moody; used with attribution',
     "https://www.portmoody.ca/eDocs/PortMoody?docnumber=681693"],
  ] : CITY.id === 'langley' ? [
    ["Township of Langley", "results by precinct (2026, open data) and voting locations", 'published by the Township of Langley; used with attribution',
     "https://www.tol.ca/en/the-township/2026-results.aspx"],
  ] : CITY.id === 'metro' ? [
    ['Province of British Columbia', 'municipal and regional district boundaries (BC Data Catalogue)',
     'Open Government Licence – British Columbia', 'https://www2.gov.bc.ca/gov/content/data/open-data/open-government-licence-bc'],
  ] : [
    ['City of Vancouver', 'municipal election results and voting places',
     'Open Government Licence – Vancouver', 'https://opendata.vancouver.ca/pages/licence/'],
  ]),
  ['Statistics Canada', '2021 Census Profile, dissemination geography and the Geographic Attribute File',
   'Statistics Canada Open Licence', 'https://www.statcan.gc.ca/en/reference/licence'],
  ['OpenStreetMap contributors, CARTO', 'street basemap tiles, fetched at runtime and optional',
   'ODbL', 'https://www.openstreetmap.org/copyright'],
];

function renderSources() {
  const host = $('overview-sources');
  if (!host) return;
  host.textContent = '';
  for (const [who, what, licence, href] of SOURCES) {
    const li = el('li');
    const a = el('a', null, licence);
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener';
    li.append(el('strong', null, who), document.createTextNode(` — ${what}. `), a, document.createTextNode('.'));
    host.append(li);
  }
  const note = $('overview-sources-note');
  if (note) {
    note.textContent = bakedIn()
      ? 'This copy carries those datasets inside it, so passing the file on passes them on too. '
        + 'Every licence above allows that with attribution, which is what this list is. The '
        + 'Elections BC one to read before a copy goes outside the organisation that '
        + 'prepared it.'
      : 'This copy carries no agency data — each dataset is loaded from the Data tab and stays on '
        + 'this machine. A build made with a payload does carry them, and then this list is the '
        + 'attribution that travels with it.';
  }
}

/* Which copy is this. The dirty flag is the one that matters at handoff: a
   build made from a working tree with uncommitted changes matches no commit,
   so it says so instead of showing an id that does not describe it. */
function renderStamp() {
  const host = $('overview-stamp');
  if (!host) return;
  const node = document.getElementById('build-stamp');
  let stamp = null;
  try { stamp = node ? JSON.parse(node.textContent) : null; } catch (err) { stamp = null; }
  host.textContent = '';
  if (!stamp) { host.hidden = true; return; }
  host.hidden = false;
  const bits = [`Built ${stamp.built}`];
  if (stamp.commit) bits.push(`commit ${stamp.commit}`);
  bits.push(bakedIn() ? 'data baked in' : 'no data baked in');
  host.append(el('span', null, bits.join(' · ')));
  if (stamp.dirty) {
    host.append(el('span', 'badge badge-dirty',
      'built from uncommitted changes — not reproducible from that commit'));
  }
}
