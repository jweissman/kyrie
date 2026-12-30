import { describe, expect, it } from 'bun:test';
import { KyrObservations, ModuleWriter, type Change, type World } from 'kyr-lang';
import { FirstHour } from './support/first-hour';
import { Anchoring } from '../src/campaign/anchoring';
import { Nearby } from '../src/campaign/nearby';
import { Perceptions } from '../src/campaign/perceptions';

// One reader of observations (the language lane's brief, lang6-1201 item 1; lang5-1201 item 2 the court): the host
// reads a company's Observations by the language's reader alone (KyrObservations.read), giving it the one relation
// the setting has and the language does not, what is near the company (Nearby, read from the world's indexes).
// Over every place of the reference country (a warrior's life on s0, made as creation makes it), the company set there
// by day and in the dark, as dealt and again keen past every difficulty and capable of everything a line is noticed
// by, the host's lines are the reference's with near said as a Kyr predicate (Anchoring.nearness), line for line, near
// lines too; and the facts they teach the host (Perceptions.witness) are the reference's (KyrObservations.taught).
// When the host's own reader was deleted (1 December), the two read 2,813 lines alike here, 862 of them near a thing.
// A divergence is filed and fixed, never baselined. About two minutes: CI's suite (test/lanes.json);
// test/small/kyr-observations proves the reference's rules on fragments.
// What is near, said as the Kyr predicate a world rule's words near a thing are anchored by (Anchoring.nearness).
// Asked once of each thing at a place, for the place's four readings: the light is no part of the question, nor is
// what the company is keen or capable of (Anchoring.nearness reads where things are, who goes with whom, who guards,
// carries and holds). At one place in thirty the last reading, keen and in the dark, asks them all again and is held to
// the first (OR-13824: 864 things asked four times over at each of some 3,900 places was the most of the spec's time).
const asked = (known: Map<string, boolean>, again: boolean, differ: string[]) => ({
  near: (w: World, actor: string, thing: string) => {
    const had = known.get(thing);
    if (had !== undefined && !again) { return had; }
    const near = Anchoring.perceives(w, actor, thing, 'near');
    if (had !== undefined && had !== near) { differ.push(`${thing} is near by one reading of a place and not another`); }
    known.set(thing, near);
    return near;
  } });
const reading = (lines: readonly { id: string; text: string; about?: string; sure?: true }[]) =>
  lines.map(l => `${l.id}${l.sure ? ' (sure)' : ''}${l.about ? ` about ${l.about}` : ''}: ${l.text}`);
describe('the host reading the reference country\'s observations by the language\'s reader', () => {
  it('perceives and learns as the reference does at every place, by day and in the dark', async () => {
    const { s } = await FirstHour.made('warrior');
    const c = s.campaign, module = c.module, player = 'party';
    const nearby = new Set((module.observations ?? []).filter(o => o.anchor === 'near').map(o => o.id));
    const places = module.entities.filter(e => e.space).map(e => e.id);
    const keen: Change[] = [{ kind: 'set', call: ModuleWriter.call('keenness', player), value: { kind: 'number', value: 30 } },
      ...[...new Set((module.observations ?? []).flatMap(o => o.by ? [o.by] : []))]
        .map(by => ({ kind: 'assert' as const, call: ModuleWriter.call('capable', player, by) }))];
    const differ: string[] = [];
    let lines = 0, facts = 0, sure = 0, near = 0;
    const known = new Map<string, boolean>();
    for (const [n, [place, company]] of places.flatMap(p => [[p, []], [p, keen]] as [string, Change[]][]).entries()) {
      if (!company.length) { known.clear(); }
      const w: World = c.world.apply([{ kind: 'assert', call: ModuleWriter.call('at', player, place) }, ...company]);
      for (const dark of [false, true]) {
        const host = KyrObservations.read(w, player, dark, Nearby);
        const court = KyrObservations.read(w, player, dark, asked(known, dark && n % 60 === 1, differ));
        if (JSON.stringify(reading(court)) !== JSON.stringify(reading(host))) {
          differ.push(`${place}${dark ? ' (dark)' : ''}: the host ${JSON.stringify(reading(host))}, the reference ${
            JSON.stringify(reading(court))}`);
        }
        const learned = Perceptions.witness(module, w, player, host.map(o => ({ ...o, kind: 'observation' as const })))
          .noted.map(n => n.args[1]!);
        const taught = KyrObservations.taught(w, player, court);
        if (JSON.stringify(taught) !== JSON.stringify(learned)) {
          differ.push(`${place}${dark ? ' (dark)' : ''}: taught by the host ${learned.join(', ')}, by the reference ${
            taught.join(', ')}`);
        }
        lines += court.length; facts += taught.length; sure += court.filter(o => o.sure).length;
        near += court.filter(o => nearby.has(o.id.split('@')[0]!)).length;
      }
    }
    expect(differ.slice(0, 10)).toEqual([]);
    console.log(`${places.length} places, ${lines} lines (${sure} sure, ${near} near a thing) and ${facts} facts read alike`);
    expect(lines).toBeGreaterThan(1000);
    expect(near).toBeGreaterThan(100);
    expect(sure).toBeGreaterThan(0);
  }, 60000);
});
