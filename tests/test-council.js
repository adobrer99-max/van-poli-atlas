/* Who was elected, from the sheets a city publishes. The sheets here are made up. */
const { load } = require('./harness.js');
const { Council } = load(['b-text.js', 'f7-municipal.js', 'fa-council.js'], ['Council']);

let fails = 0;
const ok = (n, c, e = '') => { if (c) console.log(`  PASS  ${n}`); else { console.log(`  FAIL  ${n} ${e}`); fails++; } };
const eq = (n, a, b) => ok(n, JSON.stringify(a) === JSON.stringify(b), `got ${JSON.stringify(a)} want ${JSON.stringify(b)}`);

console.log('\n== Names and slates ==');
eq('a number, capitals and a slate', Council.person('51 OAKES, Ida\n(GREEN) '), { name: 'Ida Oakes', slate: 'Green' });
eq('the mayor\'s sheet repeats the name before the slate', Council.person('MACDONALD, Una (Una MacDonald – Harbour First)'), { name: 'Una MacDonald', slate: 'Harbour First' });
eq('a name where a slate would be means no slate', Council.person("LEE, Sam ''The Fish'' (Sam Lee)"), { name: 'Sam Lee', slate: null });
eq('nothing in brackets means no slate', Council.person('104 McADAM, John\n '), { name: 'John McAdam', slate: null });
eq('a hyphen', Council.person('ROSS-HILL, Amy (Harbour First)'), { name: 'Amy Ross-Hill', slate: 'Harbour First' });

console.log('\n== Seats ==');
const sheet = (race, seats, names, ...rows) => ({ header: [`2026 ${race} Results by Location (Vote for ${seats})`],
  rows: [['Voting Place ID', 'Times Cast', ...names], ...rows] });
const mayor = sheet('MAYOR', 1, ['OAKES, Ida (Ida Oakes – Harbour First)', 'ROE, Bo (Bo Roe)'],
  ['A01 - Hall', '10', '6', '4'], ['MBV - Mail', '1,000', '400', '600']);
const names = ['ASH, Al (Harbour First)', 'BAY, Bea (Upland)', 'COE, Cy (Cy Coe)'];
const councillors = sheet('COUNCILLOR', 2, names, ['A01 - Hall', '10', '9', '1', '8'], ['MBV - Mail', '20', '0', '20', '2']);
const races = (c = councillors, m = mayor) => [{ name: 'Mayor', table: m }, { name: 'Councillor', table: c }];
{
  const c = Council.council(races());
  eq('mail counts, so it decides the mayor', c.groups.flatMap((g) => g.people).filter((p) => p.mayor).map((p) => p.name), ['Bo Roe']);
  eq('the most votes take the seats', c.groups.map((g) => [g.slate, g.people.map((p) => p.name)]), [['Upland', ['Bea Bay']], [null, ['Bo Roe', 'Cy Coe']]]);
  eq('the mayor has a seat too', c.seats, 3);
}
eq('a Total row is read, never added in', Council.tally(sheet('COUNCILLOR', 2, names, ['A01 - Hall', '10', '9', '1', '8'], ['Total', '10', '9', '1', '8'])).candidates.map((x) => x.votes), [9, 8, 1]);
eq('a tie for the last seat is not guessed at', Council.council(races(sheet('COUNCILLOR', 2, names, ['A01 - Hall', '10', '9', '5', '5']))), null);
eq('no mayor\'s sheet, no council', Council.council(races().slice(1)), null);
eq('nothing loaded', Council.council(undefined), null);

console.log(fails ? `\n${fails} FAILURE(S)\n` : '\nAll council tests passed.\n');
process.exit(fails ? 1 : 0);
