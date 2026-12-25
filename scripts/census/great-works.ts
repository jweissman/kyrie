// bun scripts/census/great-works.ts                        check the whole design and list the makers
// bun scripts/census/great-works.ts necromancy desert     write the Mint's tabletop key to standard output
import { GreatWorks, type WorkPlan, type WorkRoom } from '../great-works';
import { ContentCycles } from './cycles';

export class WorkBook {
  static index(): string {
    const out: string[] = [], countries = Object.keys(GreatWorks.countries);
    let checked = 0;
    for (const [art, m] of Object.entries(GreatWorks.makers)) {
      for (const terrain of countries) {
        const issues = GreatWorks.problems(GreatWorks.plan(art, terrain));
        if (issues.length) { throw new Error(`${art} in ${terrain} — ${issues.join(', ')}`); }
        checked++;
      }
      out.push(`${m.calling.padEnd(8)}${art.padEnd(16)}${m.title}`);
    }
    return [...out, '', `${checked} plans checked across ${countries.join(', ')}.`].join('\n');
  }
  static key(plan: WorkPlan): string {
    const { maker, art, country } = plan, n = GreatWorks.counts(plan);
    const out = [`# ${maker.title}`, `*${country.title} · ${maker.name}, ${maker.calling === 'mage'
      ? 'wizard of' : 'cleric of'} ${art} · Referee’s key*`,
    `${n.rooms} rooms · ${n.fights} encounters · ${n.traps} room traps · ${n.safe} clean caches · ${n.risky} dangerous caches`,
    `> ${GreatWorks.warning}`, country.omen, maker.omen, '## Running the site',
    maker.law, maker.diversion, maker.end, country.choice,
    `A hidden way from ${maker.secret.from} to 37 opens only by the trick in ${maker.secret.from}. `
      + 'Keep it off the travellers’ map until they find it.',
    'Start on the road outside 1. Each crossing or substantial task takes ten minutes. Give free looks. '
      + 'Sound the bell on the hour, giving a warning ten minutes before. Finish the action before the toll.',
    'Ways run both ways unless barred. The six posts in 3 are individuals. Move them to 4 and 5 as the law dictates. '
      + 'The rear ways into 4 and 5 are bolted on the vault side. Open the shaft in 7 from within. '
      + 'The procession controls the way from 32 to 37. The works survive the death of their maker.',
    'The treasury, barracks, foundry and funeral predate the occupation. Use the country routes in 33–36 '
      + 'and the maker’s own sanctum in 37. A clean cache is safe to take once reached. '
      + 'Keep positions, injuries, looted caches and changes to the building on the key.'];
    for (const r of plan.rooms) {
      const wing = r.id === 33 ? country.title : r.id === 37 ? maker.name
        : r.id % 8 === 1 ? GreatWorks.wings[(r.id - 1) / 8] : undefined;
      if (wing) { out.push(`## ${wing}`); }
      out.push(this.room(r));
    }
    return out.join('\n\n');
  }
  private static room(r: WorkRoom): string {
    const out = [`### ${r.id} · ${r.name}`, `**Ways**  ${r.links.join(' · ')}`, `**${r.challenge}.** ${r.play}`];
    const f = r.fight;
    if (f) {
      const creature = f.species.replaceAll('_', ' ');
      out.push(`**Fight**  ${f.count} × ${creature}, level ${f.level}. ${f.tactics}`);
    }
    for (const trap of r.traps) { out.push(`**Trap**  ${trap}`); }
    if (r.cache) {
      const names = r.cache.items.map(id => ContentCycles.items()[id]!.name);
      out.push(`**${r.cache.risk ? 'Dangerous' : 'Clean'} cache**  ${names.join(', ')}.${r.cache.risk
        ? ' ' + r.cache.risk : ''}`);
    }
    return out.join('\n\n');
  }
}
if (import.meta.main) {
  const [art, where] = process.argv.slice(2);
  if (!art && !where) { console.log(WorkBook.index()); }
  else if (art && where) { console.log(WorkBook.key(GreatWorks.plan(art, where))); }
  else { throw new Error('Supply a school or domain and terrain, or neither for the index.'); }
}
