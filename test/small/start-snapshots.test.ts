import { describe, expect, it, spyOn } from 'bun:test';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { EngineCreation } from '../../web/engine/engine-creation';
import { EngineForesight } from '../../web/engine/engine-foresight';
import { EngineStarts } from '../../web/engine/engine-starts';
import { Creation } from '../../web/engine/creation';
import { EngineAhead } from '../../web/engine/engine-ahead';
import { Runner } from '../../src/cli/runner';
import { Journey } from '../../src/session/journey';
import { PlaySession, type SessionCheckpoint } from '../../src/session/play-session';
import type { WrittenFacts } from '../../src/campaign/kept-facts';
import { FallAwaited } from '../../src/campaign/fall-awaited';
import { SharedStrings } from '../../src/campaign/shared-strings';
import { EngineTakeUp } from '../../web/engine/engine-take-up';
import { Digest } from '../../src/session/digest';
import { PresentationResources } from '../../src/ports/presentation-resources';
import { DangerSense } from '../../src/presentation/danger-sense';
import { ScreenModel } from '../../src/ui/screen-model';
import { StartSnapshots, type SnapshotStore } from '../../src/session/start-snapshots';

// A start made ahead and taken up (StartSnapshots, OR-2710), on the ford road's small campaign: what the mechanism
// promises, whatever the world. Taken up, the game is the one kept: its first frame byte for byte, and its next turns
// the same as the game played on from where it was made. A store of other content, a start asked otherwise, or a
// snapshot that will not read is no start: the caller draws the world as ever. The reference worlds' own proof is
// test/start-snapshot-world (the golden walk's, in a process of its own).
class Memory implements SnapshotStore {
  readonly kept = new Map<string, string>();
  constructor(readonly content = 'c1') {}
  read(key: string) { return Promise.resolve(this.kept.get(key)); }
  write(key: string, text: string) { this.kept.set(key, text); return Promise.resolve(); }
}
const party = [{ name: 'Wenna', raceId: 'human', classId: 'warrior' },
  { name: 'Bran', raceId: 'elf', classId: 'ranger' }];
const begun = () => PlaySession.start('test/fixtures/ford-road/campaign.json', 'snapshot', NodeBundleSource.shared,
  party);
const ask = ['ford-road', party];
// The first screen, and how a fight with each of the world's others would go: told whole, and each question of it that
// a page asks alone, by as few of its fights as settle that (OR-13480).
const verdicts = ['asks', 'coming', 'fells', 'beyond', 'doubted', 'outclassed'] as const;
const warned = ({ campaign }: PlaySession) => {
  const { inhabitants, partyIds } = campaign.readout;
  const others = Object.entries(inhabitants).filter(([, who]) => !partyIds.some(id => who.includes(id)));
  return [ScreenModel.build(campaign).prose, others.map(([band]) => [...verdicts.map(of =>
    DangerSense.open(campaign, of, band).answer()), DangerSense.reckon(campaign, band)?.text])];
};
// A few turns played by what each offers first (its first choice not a way out), each turn's page and digest.
async function played(session: PlaySession): Promise<string[]> {
  const j = Journey.of(session), out: string[] = [JSON.stringify(new Runner(session).said())];
  for (let n = 0; n < 4; n++) {
    const choice = j.choices().find(c => !/^(Leave|Go)\b/.test(c.label)) ?? j.choices()[0];
    if (!choice) { break; }
    out.push(`${choice.full} -> ${await j.step(choice.full)} @ ${Digest.of(session.campaign)}`);
  }
  return out;
}

describe('a start made ahead', () => {
  it('loads the country before drawing a custom life and skips it for a complete start', async () => {
    const previous = EngineAhead.store, reads: string[] = [];
    const store = Object.assign(new Memory(), { preload: async (keys: string[]) => { reads.push(...keys); } });
    const creation = new Creation(), starts = new EngineStarts(creation, () => undefined);
    const origin = spyOn(creation, 'origin').mockImplementation(async () => {
      reads.push('draw');
      return { path: 'test/fixtures/ford-road/campaign.json', source: NodeBundleSource.shared };
    });
    const request = { campaign: Creation.generated, seed: 'ford', party };
    const key = StartSnapshots.key(EngineAhead.ask(EngineStarts.key(request)), store.content);
    await store.write('index', JSON.stringify({ content: store.content,
      seeds: { ford: { starts: [key], countries: ['country'] } } }));
    EngineAhead.store = store;
    try {
      starts.readying(request);
      await starts.settled();
      expect(reads).toEqual([]);
      const abandoned = new EngineStarts(creation, () => undefined);
      abandoned.readying({ ...request, origin: 'wanderer' }, 'read');
      const finished = abandoned.settled();
      abandoned.drop();
      await finished;
      expect(reads).toEqual([]);
      const custom = new EngineStarts(creation, () => undefined);
      custom.readying({ ...request, origin: 'wanderer' }, 'read');
      await custom.settled();
      expect(reads).toEqual(['country', 'draw']);
    } finally {
      EngineAhead.store = previous;
      origin.mockRestore();
    }
  });
  it('returns a seed asked on the title without starting its country after a save opens', async () => {
    const pool = Promise.withResolvers<string[]>(), seeds = spyOn(EngineAhead, 'seeds').mockReturnValue(pool.promise);
    const creation = new Creation(), starts = new EngineStarts(creation, () => undefined);
    const foresight = new EngineForesight(creation, new EngineCreation(), starts);
    const ahead = spyOn(foresight, 'ahead').mockImplementation(() => undefined);
    try {
      const asked = foresight.asked({ kind: 'seed' });
      foresight.drop();
      pool.resolve(['ford']);
      expect(await asked).toBe('ford');
      expect(ahead).not.toHaveBeenCalled();
      expect(await foresight.asked({ kind: 'seed' })).toBe('ford');
      expect(ahead).toHaveBeenCalledWith('ford');
    } finally { seeds.mockRestore(); ahead.mockRestore(); }
  });
  it('is taken up as the game it was, its first frame and next turns the same', async () => {
    const store = new Memory(), made = await begun();
    const key = await StartSnapshots.keep(ask, made, store);
    expect(key).toStartWith('c1-');
    const taken = await StartSnapshots.take(ask, store);
    expect(taken).toBeDefined();
    expect(taken!.canonical()).toBe(made.canonical());
    const turns = await played(taken!);
    expect(turns).toHaveLength(5);
    expect(turns).toEqual(await played(await begun()));
  }, 30000);
  // OR-11262: the fights its first screen warns of were fought out by trial again as each was taken up, 0.4 s of a
  // first screen, and who hangs in which painting worked out again, 0.2 s.
  it('brings with it the fights already reckoned and who hangs in which painting', async () => {
    const store = new Memory(), made = await begun(), sittings = PresentationResources.sittings();
    DangerSense.forget();
    const screen = JSON.stringify(warned(made.copy()));
    expect(DangerSense.written(made.campaign)).not.toBeEmpty();
    const key = (await StartSnapshots.keep(ask, made, store))!, hung = sittings.written(made.campaign);
    DangerSense.forget();
    const played = DangerSense.played, taken = (await StartSnapshots.take(ask, store))!;
    expect(JSON.stringify(warned(taken))).toBe(screen);
    expect(DangerSense.played).toBe(played);
    expect(sittings.written(taken.campaign)).toEqual(hung);
    // Read as kept, not worked out again: hung otherwise in the snapshot, someone hangs so in the game.
    const kept = JSON.parse(store.kept.get(key)!) as object, someone = made.campaign.module.entities[0]!.id;
    store.kept.set(key, JSON.stringify({ ...kept, paintings: [[someone, 'as-kept']] }));
    expect(sittings.of((await StartSnapshots.take(ask, store))!.campaign, someone)).toBe('as-kept');
  }, 30000);
  // OR-13225: the world's facts and its module's first ones, nearly all the same, were each written whole and read
  // back, every name of each looked up to be held once, and then each fact.
  it('holds each of its facts written once, and read back once, the game kept to the byte', async () => {
    const store = new Memory(), made = await begun(), { save } = made.checkpoint();
    const text = store.kept.get((await StartSnapshots.keep(ask, made, store))!)!;
    const { checkpoint, facts } = JSON.parse(text) as
      { checkpoint: SessionCheckpoint; facts: WrittenFacts };
    expect([checkpoint.save.state.world.relations.length, facts.held]).toEqual([0, save.state.world.relations.length]);
    const first = save.module.initial.filter(c => c.kind === 'assert').length;
    expect(first).toBeGreaterThan(0);
    expect((checkpoint.save.module.initial as unknown[]).filter(c => typeof c === 'number')).toHaveLength(first);
    expect(new Set(facts.words).size).toBe(facts.words.length);
    const taken = (await StartSnapshots.take(ask, store))!, { world, module } = taken.campaign;
    const held = new Set(world.view.relations);
    const still = module.initial.filter(c => c.kind === 'assert' && world.test(c.call));
    expect(still.length).toBeGreaterThan(0);
    expect(still.filter(c => !held.has(c.call))).toEqual([]);
    expect(JSON.stringify(taken.checkpoint())).toBe(JSON.stringify(made.checkpoint()));
    // The live game it was kept from is not changed by its being written.
    expect(JSON.stringify(made.checkpoint().save)).toBe(JSON.stringify(save));
  }, 30000);
  it('reads nothing of its module whole before its first press, and that while the player reads', async () => {
    const previous = EngineAhead.store, store = new Memory(), whole = spyOn(FallAwaited, 'whole');
    const strings = spyOn(SharedStrings, 'of');
    const request = { campaign: Creation.generated, seed: 'ford', party };
    const key = (await StartSnapshots.keep(EngineAhead.ask(EngineStarts.key(request)), await begun(), store))!;
    await store.write('index', JSON.stringify({ content: store.content, seeds: { ford: { starts: [key] } } }));
    EngineAhead.store = store;
    try {
      const session = await new EngineStarts(new Creation(), () => undefined).take(request);
      expect(whole).not.toHaveBeenCalled();
      // Nor gone through for the names it holds twice, which its facts, written apart, hold once (OR-13480).
      expect(strings).not.toHaveBeenCalled();
      Array.from(EngineTakeUp.reading(session));
      expect(whole).toHaveBeenCalledTimes(1);
    } finally { EngineAhead.store = previous; whole.mockRestore(); strings.mockRestore(); }
  }, 30000);
  // OR-13480: a page holds a text with one letter past ASCII in it at two bytes a letter, and is as long again in
  // reading it.
  it('is written in ASCII alone, and read back with every letter it had', async () => {
    const store = new Memory(), made = await begun(), named = ['ford-road', 'Mìrlan’s “ford”'];
    const text = store.kept.get((await StartSnapshots.keep(named, made, store))!)!;
    expect(/^[\x20-\x7e]+$/.test(text)).toBe(true);
    expect((JSON.parse(text) as { ask: string }).ask).toBe(JSON.stringify(named));
    expect(await StartSnapshots.take(named, store)).toBeDefined();
  }, 30000);
  it('is no start for other content, another ask, or a snapshot that will not read', async () => {
    const store = new Memory(), made = await begun();
    const key = (await StartSnapshots.keep(ask, made, store))!;
    expect(await StartSnapshots.take(ask, new Memory('c2'))).toBeUndefined();
    expect(await StartSnapshots.take(['ford-road', []], store)).toBeUndefined();
    store.kept.set(key, store.kept.get(key)!.slice(0, 1000));
    expect(await StartSnapshots.take(ask, store)).toBeUndefined();
    expect(await StartSnapshots.take(ask, undefined)).toBeUndefined();
  }, 30000);
});
