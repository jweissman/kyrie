import { describe, expect, it } from 'bun:test';
import { EngineHost } from '../web/engine/engine-host';
import type { Entry, Frame, Member, Setting } from '../src/creation/protocol';
import { Prologue } from '../src/presentation/prologue';
import { Origins } from '../src/world/origins';
import { AtlasOrigins } from '../src/world/origin-atlas';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { Walked } from './support/walked';
import { Charted } from './support/charted';

// Every reason for having come that a country holds sets a life going with a first goal, said plainly once at the first
// place, kept in the log's opening ("Your first goal: …", OR-5140) and held in the notes, that names a place the map
// shows: the company can set out for it from where it begins, or is there (the owner, 7 November: six to eight origins,
// each playable from Set out, the opening leading naturally into its first aim). Kite holds all eight: the five there
// were, and a dead man's map, a sister gone under and a sealed letter, which go to a lesser work of the makers and to
// the next town on.
class Begun {
  static readonly party: Member[] = [{ name: 'Aud', raceId: 'human', classId: 'warrior' }];
  static readonly seed = 'kite';
  static async origins(): Promise<string[]> {
    const setting = await new EngineHost(() => undefined).handle({ kind: 'world', seed: this.seed }) as Setting;
    return (setting.origins ?? []).map(o => o.id);
  }
  static async begin(origin: string): Promise<{ frame: Frame; log: Entry[]; earned: Frame }> {
    const host = new EngineHost(() => undefined);
    const frame = await host.handle({ kind: 'begin', campaign: 'world', seed: this.seed, party: this.party, origin,
      apart: true }) as Frame;
    // The map's places, on the earned stage (OR-1245): a frame without the map charts none (OR-7965).
    const log = await host.handle({ kind: 'story' }) as Entry[], earned = await host.handle({ kind: 'earn' }) as Frame;
    return { frame, log, earned: await Charted.frame(host, earned) };
  }
  // Where the company could set out for from here, or is.
  static reachable(frame: Frame): Set<string> {
    const s = frame.screen;
    return new Set([s.place.id, ...[...s.destinations ?? [], ...s.mapped ?? [], ...s.roads ?? [], ...s.around ?? []]
      .map(d => d.id)]);
  }
}

describe('the first goal of every reason for having come', () => {
  it('is offered in a country that holds them all: nine', async () => {
    // (The lives a country of the strategic atlas begins are its own: see AtlasOrigins.)
    const all = (await Origins.load(NodeBundleSource.shared))
      .filter(o => !AtlasOrigins.binders.includes(o.manifest.binder)).map(o => o.manifest.id);
    expect(all.length).toBe(9);
    expect((await Begun.origins()).sort()).toEqual([...all].sort());
  }, 120000);
  it.each(['kin', 'order', 'debt', 'herbs', 'wanderer', 'map', 'lost', 'wager', 'courier'])(
    'of %s is held from the first, kept in the log\'s opening, and names a place the map shows', async origin => {
      const { frame, log, earned } = await Begun.begin(origin), aim = frame.screen.aims?.[0];
      expect(aim?.text.length).toBeGreaterThan(0);
      expect(frame.leaf.prologue?.aim?.length).toBeGreaterThan(0);
      // The log's opening holds it, before anything is done (OR-5140).
      expect(log[0]?.notes).toEqual([`${Prologue.goal}${frame.leaf.prologue!.aim}`]);
      const reach = Begun.reachable(earned);
      expect(aim!.places?.some(p => reach.has(p))).toBe(true);
    }, 120000);
});

// Whoever is met on the road answered and the opening gone on from, the first place is told as one come to for the
// first time, its first goal with it (OR-11021): it had been the answer's own frame told again, with no word of the
// place and no goal on it, for every life that answered.
describe('the first place after the road\'s meeting is answered', () => {
  const says = (pick: number) => async () => {
    const host = new EngineHost(() => undefined);
    let f = await host.handle({ kind: 'begin', campaign: 'world', seed: Begun.seed, party: Begun.party,
      origin: 'lost', apart: true }) as Frame;
    for (let n = 0; n < 8 && f.question?.opening; n++) {
      const { page, rows } = f.question.opening;
      f = await Walked.fought(host, rows.at(page.kind === 'meeting' ? pick : 0)!.command!);
    }
    const told = f.question?.told ?? [], place = told.find(p => p.kind === 'setting');
    expect(f.screen.place.id).toMatch(/_approach$/);
    expect(told.filter(p => p.kind === 'goal').length).toBe(1);
    expect(place?.kind === 'setting' && !place.look && place.lines.length).toBeGreaterThan(0);
    // Said once: gone from the page as soon as anything is done there.
    const wait = f.screen.running ? await host.handle({ kind: 'perform', command: 'wait' }) as Frame : f;
    expect((wait.question?.told ?? []).filter(p => p.kind === 'goal')).toEqual([]);
  };
  it('says the first goal and something of the place, whoever is met left to it', says(-1), 120000);
  it('says them after the first answer too, a fight or a try', says(0), 120000);
});

describe('the three new origins', () => {
  // Each begins on the way into the first town, where someone is met on the road, and its aim is the place it names.
  it.each([['map', /dead man.s map marks/], ['lost', /Look for your sister \w+ in/], ['courier', /Carry the sealed letter to/]])(
    '%s begins on the road in, with its aim', async (origin, said) => {
      const { frame } = await Begun.begin(origin as string);
      expect(frame.screen.place.id).toMatch(/_approach$/);
      expect(frame.leaf.prologue?.meeting).toBeDefined();
      expect(frame.screen.objectives[0]).toMatch(said as RegExp);
    }, 120000);
  it('a dead man\'s map is seen through by going there, searching, and taking what is under the door-stone',
    async () => {
      const host = new EngineHost(() => undefined);
      let f = await host.handle({ kind: 'begin', campaign: 'world', seed: Begun.seed, party: Begun.party,
        origin: 'map' }) as Frame;
      const to = f.screen.aims![0]!.places!.find(p => Begun.reachable(f).has(p))!;
      f = await host.handle({ kind: 'travel', destination: to }) as Frame;
      expect(f.screen.place.id).toBe(to);
      f = await host.handle({ kind: 'perform', command: `search(${to})` }) as Frame;
      const take = f.screen.things.find(t => t.id === 'origin__cache')?.acts.find(a => a.command)?.command;
      f = await host.handle({ kind: 'perform', command: take! }) as Frame;
      expect(f.screen.items.map(i => i.name)).toContain('the dead man\'s box');
      expect(f.screen.objectives.join(' ')).not.toMatch(/dead man.s map/);
    }, 180000);
});
