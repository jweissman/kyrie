import { describe, expect, it } from 'bun:test';
import { KyrObservations, ModuleWriter, type Change, type World } from 'kyr-lang';
import { FirstHour } from './support/first-hour';
import { LocalObservations } from '../src/campaign/local-observations';
import { Perceptions } from '../src/campaign/perceptions';

// The court rules on observations (the language lane's brief, lang5-1201 item 2; review-little-language-1129: the
// reference interpreter as the language's court): over every place of the reference country (a warrior's life on s0,
// made as creation makes it), the company set there by day and in the dark, the reference's reading of its
// Observations (KyrObservations: when, by its sense, against a difficulty, noticed by a capability, what it teaches)
// is the host's (LocalObservations, Perceptions.witness), line for line and fact for fact; and again for a company
// keen past every difficulty and capable of everything a line is noticed by, so that what is missed, told for sure
// and noticed only by some is read too. A line near a thing is the
// host's alone (KyrObservations.ruled), and set aside on both sides. A divergence is filed and fixed, never baselined.
// About 6 s: CI's suite (test/lanes.json); test/small/kyr-observations proves the reference's rules on fragments.
const reading = (lines: readonly { id: string; text: string; about?: string; sure?: true }[]) =>
  lines.map(l => `${l.id}${l.sure ? ' (sure)' : ''}${l.about ? ` about ${l.about}` : ''}: ${l.text}`);
describe('the reference and the host reading the reference country\'s observations alike', () => {
  it('perceives and learns the same at every place, by day and in the dark', async () => {
    const { s } = await FirstHour.made('warrior');
    const c = s.campaign, module = c.module, player = 'party';
    const near = new Set((module.observations ?? []).filter(o => !KyrObservations.ruled(o)).map(o => o.id));
    const places = module.entities.filter(e => e.space).map(e => e.id);
    const keen: Change[] = [{ kind: 'set', call: ModuleWriter.call('keenness', player), value: { kind: 'number', value: 30 } },
      ...[...new Set((module.observations ?? []).flatMap(o => o.by ? [o.by] : []))]
        .map(by => ({ kind: 'assert' as const, call: ModuleWriter.call('capable', player, by) }))];
    const differ: string[] = [];
    let lines = 0, facts = 0, sure = 0;
    for (const [place, company] of places.flatMap(p => [[p, []], [p, keen]] as [string, Change[]][])) {
      const w: World = c.world.apply([{ kind: 'assert', call: ModuleWriter.call('at', player, place) }, ...company]);
      for (const dark of [false, true]) {
        const host = LocalObservations.read(w, player, dark);
        const unruled = new Set(host.filter(o => near.has(o.id.split('@')[0]!)).map(o => o.text));
        const ruled = host.filter(o => !near.has(o.id.split('@')[0]!));
        const court = KyrObservations.read(w, player, dark).filter(o => !unruled.has(o.text));
        if (JSON.stringify(reading(court)) !== JSON.stringify(reading(ruled))) {
          differ.push(`${place}${dark ? ' (dark)' : ''}: the host ${JSON.stringify(reading(ruled))}, the reference ${
            JSON.stringify(reading(court))}`);
        }
        const learned = Perceptions.witness(module, w, player, ruled.map(o => ({ ...o, kind: 'observation' as const })))
          .noted.map(n => n.replace(/^\+ knows\(party, (.+)\)$/, '$1'));
        const taught = KyrObservations.taught(w, player, court);
        if (JSON.stringify(taught) !== JSON.stringify(learned)) {
          differ.push(`${place}${dark ? ' (dark)' : ''}: taught by the host ${learned.join(', ')}, by the reference ${
            taught.join(', ')}`);
        }
        lines += court.length; facts += taught.length; sure += court.filter(o => o.sure).length;
      }
    }
    expect(differ.slice(0, 10)).toEqual([]);
    console.log(`${places.length} places, ${lines} lines (${sure} sure) and ${facts} facts read alike`);
    expect(lines).toBeGreaterThan(100);
    expect(sure).toBeGreaterThan(0);
  }, 60000);
});
