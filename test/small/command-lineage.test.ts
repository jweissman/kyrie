import { CommandRefused } from '../../src/campaign/command-refused';
import { Processes } from '../../src/process';
import { RecordBinding } from '../../src/campaign/record-binding';
import { ModuleParser } from 'kyr-lang';
import { SavedDeclarations } from '../../src/campaign/saved-declarations';
import { PlaySession } from '../../src/session/play-session';
import { Journey } from '../../src/session/journey';
import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// A command carries its authored lineage into the history (OR-9742; the owner's architecture review of 24 December):
// who it bound, the incidents of a Situation it served (by what it writes, OR-9506) and resolved, and each declaration
// whose phase it moved, all by stable identities, so that one causal spine runs from the Kyr into the history. A yard
// with a dog to be quietened, a gate to be opened (the core) and the lane beyond.
const yard = `Place yard "the yard" is room outdoors. Place lane "the lane" is room outdoors.
  Company party "You" of 1 at yard.
  Relation quiet(entity). Relation open(entity). Entity dog: entity "the dog". Entity gate: entity "the gate".
  Action hush(actor: group) "Hush the dog" { Requires at(actor, yard) and not quiet(dog). On success { Assert quiet(dog). } }
  Action unlatch(actor: group) "Lift the latch" { Requires at(actor, yard) and not open(gate). On success { Assert open(gate). } }
  Action whistle(actor: group) "Whistle" { Requires at(actor, yard). Result "You whistle.". }
  Passage out "the gate" is passage between yard and lane opening when open(gate) "The gate is shut.".
  Situation leaving "Leaving the yard" at yard {
    Incident dog "the dog that barks at everyone" of dog resolved when quiet(dog).
    Core gate "the gate onto the lane" of gate resolved when open(gate).
    Turn "the latch lifts" when open(gate).
    Done when at(party, lane).
  }
  Goal false.`;
const last = (t: Tiny) => t.campaign.history.at(-1)!;

describe('a command\'s lineage', () => {
  it('refuses a spent act by its unmet requirement without appending a second command', async () => {
    const t = await Tiny.start(yard, { horizon: [] });
    await Journey.of(t.session, true).play('Hush the dog');
    const event = last(t), before = t.session.transcript.steps.length;
    const key = event.action;
    const refused = await t.session.command({ key }).catch((error: unknown) => error);
    expect(refused).toBeInstanceOf(CommandRefused);
    expect(refused).toMatchObject({ at: 'command', action: key, act: event.act,
      reason: { kind: 'requires', unmet: { kind: 'not', value: { name: 't__quiet', args: ['t__dog'] } } } });
    expect(() => t.campaign.execute(key)).toThrow(CommandRefused);
    await expect(t.session.command({ key: 'missing' })).rejects.toMatchObject({ reason: { kind: 'not-offered' } });
    expect(t.session.transcript.steps.length).toBe(before);
    expect(last(t)).toBe(event);
  });
  it('finds a core by declaration and installation even when the phase words disagree', async () => {
    const t = await Tiny.start(yard.replace('of gate resolved', 'of party resolved')
      .replace('of dog resolved', 'of party resolved'), { horizon: [] });
    const resumed = PlaySession.resume(JSON.parse(JSON.stringify(t.session.checkpoint())));
    const c = resumed.campaign, record = c.module.semantic!.find(r => r.name === 'leaving')!;
    for (const phase of record.phases) { phase.said = phase.id === 'dog' ? 'core: a decoy' : 'no label'; }
    const cores = (installation: string) => Processes.of(c, Object.assign({ id: 'aim', text: '',
      when: record.requires[0]! }, { installation })).openIncidents.filter(i => i.core).flatMap(i => i.of);
    expect(cores('other')).toEqual([]);
    expect(cores('t')).toEqual(['party']);
    await Journey.of(resumed, true).play('Lift the latch');
    expect(cores('t')).toEqual([]);
  });
  it('restores routes, promises, occasions and stagings with each installation’s own names', () => {
    const m = ModuleParser.parse(`Module road "the road" {
      Route walk for keeper priority 10 {
        out "going to market" at green from watch 2.
        home "going home" at yard from watch 5.
      }
      Promise bread "bring a loaf" to keeper
        kept when given(party) "She takes the loaf."
        broken when day(clock) >= 8 "She shuts the gate." { Assert cross(party). }.
      Occasion council "the council" at green when true {
        Matter shelter "Bring the carts in?" for 1 hour until given(party).
        Closes "The captain leaves.".
      }
      Stage night "the night" of hush at green { keeper bound to keeper. Given terrain "marsh". }
    }`);
    const records = ['east', 'west'].flatMap(installation => m.semantic!.map(r =>
      RecordBinding.bind(r, { module: m.id, installation, shared: [],
        entities: { keeper: installation + '_keeper', green: installation + '_green' },
        functions: { given: installation + '_given' } })));
    expect(records).toHaveLength(8);
    const saved = JSON.parse(JSON.stringify(new SavedDeclarations().of({ ...m, semantic: records })));
    const restored = new SavedDeclarations().read(saved).semantic!;
    expect(restored).toEqual(records);
    expect(restored.filter(r => r.kind === 'promise').map(r => r.reads.filter(n => n.endsWith('_given'))))
      .toEqual([['east_given'], ['west_given']]);
  });
  it('keeps the same incident and phase history across successive portable saves', async () => {
    const t = await Tiny.start(yard, { horizon: [], unread: true });
    await t.play('Hush the dog');
    let session = t.session;
    for (const step of ['Lift the latch', 'To the lane']) {
      const checkpoint = session.checkpoint();
      expect(checkpoint.save.module.semantic).toBeUndefined();
      expect(session.checkpoint(true).save.module.declarations).toBe(session.checkpoint(true).save.module.declarations);
      session = PlaySession.resume(JSON.parse(JSON.stringify(checkpoint)));
      expect(session.campaign.module.semantic).toEqual(t.campaign.module.semantic);
      expect(session.campaign.module.semantic).not.toBe(t.campaign.module.semantic);
      await Journey.of(session, true).play(step);
      await t.play(step);
      expect(session.campaign.history.at(-1)?.lineage).toEqual(last(t).lineage);
    }
  });
  it('names the incident it served and resolved, who it bound, and no phase where it moved none', async () => {
    const t = await Tiny.start(yard, { horizon: [], unread: true });
    await t.play('Hush the dog');
    const l = last(t).lineage!;
    expect(l.served?.map(s => s.incident)).toEqual(['dog']);
    expect(l.resolved?.map(s => s.incident)).toEqual(['dog']);
    expect(Object.values(l.bound ?? {})).toContain('party');
    expect(l.advanced).toBeUndefined();
  });
  it('names the phase it moved, from and to, by the authored ids', async () => {
    const t = await Tiny.start(yard, { horizon: [], unread: true });
    await t.play('Lift the latch');
    expect(last(t).lineage?.advanced?.map(a => [a.from, a.to])).toEqual([['gate', 'turned']]);
    expect(last(t).lineage?.resolved?.map(s => s.incident)).toEqual(['gate']);
    await t.play('To the lane');
    expect(last(t).lineage?.advanced?.map(a => [a.from, a.to])).toEqual([['turned', 'done']]);
    expect(last(t).lineage?.served).toBeUndefined();
  });
  it('serves nothing where the act writes nothing an incident reads', async () => {
    const t = await Tiny.start(yard, { horizon: [], unread: true });
    await t.play('Whistle');
    expect([last(t).lineage?.served, last(t).lineage?.resolved, last(t).lineage?.advanced])
      .toEqual([undefined, undefined, undefined]);
  });
  it('is kept with the history as values, its record named by its id', async () => {
    const t = await Tiny.start(yard, { horizon: [], unread: true });
    await t.play('Lift the latch');
    const kept = JSON.parse(JSON.stringify(last(t))) as ReturnType<typeof last>;
    expect(kept.lineage?.advanced?.[0]?.record).toMatch(/^situation:(\w+\/)?leaving$/);
  });
});
