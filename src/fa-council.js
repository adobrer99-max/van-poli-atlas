/* Who was elected, from the results sheets a city publishes.

   A sheet has a column per candidate and a row per voting place, and says how
   many seats there are ("Vote for 10"). The candidates with the most votes take
   them. Every ballot counts here, advance and mail included. */
const Council = (() => {
  const clean = (s) => String(s ?? '').replace(/''/g, '"').replace(/\s+/g, ' ').trim();
  const number = (s) => { const v = parseInt(String(s ?? '').replace(/[,\s]/g, ''), 10); return isFinite(v) ? v : 0; };
  const cap = (w) => {
    const c = w.slice(0, 1).toUpperCase() + w.slice(1).toLowerCase();
    return /^Mc./.test(c) ? `Mc${c[2].toUpperCase()}${c.slice(3)}` : c;
  };
  const surname = (s) => (/[A-ZÀ-Þ]{2}/.test(s) ? s.split(/([-' ])/).map((w, i) => (i % 2 ? w : cap(w))).join('') : s);
  const words = (s) => new Set(s.toLowerCase().match(/[a-zà-ɏ]+/g) || []);

  /* "51 FRY, Pete (GREEN)" -> Pete Fry, GREEN. "HEED, Kash (Kash Heed)" is
     somebody with no slate: the sheet repeats their name where one would be. */
  function person(label) {
    const raw = clean(label).replace(/^\d+\s+/, '');
    const m = /^(.*?)\s*\((.*)\)$/.exec(raw);
    const who = m ? m[1] : raw;
    let slate = m ? m[2].trim() : '';
    const comma = who.indexOf(',');
    const name = comma < 0 ? who : `${who.slice(comma + 1).trim()} ${surname(who.slice(0, comma).trim())}`;
    /* Where the sheet also spells the name the way its owner does, that is the
       one to use: capitals can't tell Macdonald from MacDonald. */
    let own = null;
    if (slate.includes(' – ')) { own = slate.split(' – ')[0]; slate = slate.split(' – ').slice(1).join(' – '); }
    const parts = words(`${name} ${who}`), said = [...words(slate)];
    const alone = !slate || /^ind(ependent)?$/i.test(slate) || (said.length > 0 && said.every((w) => parts.has(w)));
    if (alone && said.length > 1) own = slate;
    return { name: own || name, slate: alone ? null : slate === 'GREEN' ? 'Green' : slate };
  }

  /* One race: { seats, candidates: [{name, slate, votes, elected}], tie }. */
  function tally(table) {
    const race = Municipal.detectRace(table);
    if (!race || !race.candidates.length || !race.seats) return null;
    const rows = race.body.filter((r) => clean(r[race.idCol]));
    const total = rows.find((r) => /^total/i.test(clean(r[race.idCol])));
    const candidates = race.candidates.map((c) => ({
      ...person(c.label),
      votes: total ? number(total[c.index]) : rows.reduce((a, r) => a + number(r[c.index]), 0),
    })).sort((a, b) => b.votes - a.votes);
    candidates.forEach((c, i) => { c.elected = i < race.seats; });
    const tie = candidates.length > race.seats
      && candidates[race.seats - 1].votes === candidates[race.seats].votes;
    return { seats: race.seats, candidates, tie };
  }

  /* The council: its mayor and councillors, by slate, largest first and people
     with no slate last. Null when a seat is tied or either race is missing,
     since a sheet of votes can't say how a tie was settled. */
  function council(races) {
    const find = (re) => { const r = (races || []).find((x) => re.test(x.name)); return r ? tally(r.table) : null; };
    const mayor = find(/^mayor/i), councillors = find(/^council/i);
    if (!mayor || !councillors || mayor.tie || councillors.tie || mayor.seats !== 1) return null;
    if (councillors.candidates.length < councillors.seats) return null;
    const groups = new Map();
    const seat = (c, isMayor) => {
      const key = c.slate || '';
      if (!groups.has(key)) groups.set(key, { slate: c.slate, people: [] });
      groups.get(key).people.push({ name: c.name, votes: c.votes, mayor: isMayor });
    };
    seat(mayor.candidates[0], true);
    councillors.candidates.filter((c) => c.elected).forEach((c) => seat(c, false));
    return {
      seats: 1 + councillors.seats,
      groups: [...groups.values()].sort((a, b) => (a.slate ? 0 : 1) - (b.slate ? 0 : 1)
        || b.people.length - a.people.length),
    };
  }
  return { person, tally, council };
})();
