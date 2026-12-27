import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import type { CreatureStore } from '../../src/creature-store';
import { Doable, type Row } from '../../src/presentation/doable';
import { FourWords } from '../../src/frame/four-words';
import { MenuTree } from '../../src/frame/menu-tree';
import { PlaceQuestion } from '../../src/frame/place-question';
import type { Frame } from '../../src/creation/protocol';

// A spell that answers what an obstacle asks for is offered where it is asked (OR-11101, OR-11100, DR-395): an act the
// company wants one skill for, that a spell one of it has ready would lend or would do, stands live where it stood
// shut, saying who casts what and what it spends; one press casts it and does the act. What a spell answers is read
// from its effects (SpellAnswers), and the places here know nothing of any spell.
const vault = ({ takes = '', more = '' } = {}) => `
  Place keep "the keep" is settlement.
  Place cell "the strongroom" is room within keep.
  Company party "You" of 2 at cell.
  Relation read(). Relation felt().
  Thing chest "an iron-bound chest" at cell {
    State locked closed "An iron-bound chest, its hasp locked.".
    State open "The chest stands open, its hasp hanging.".
    Change pick "Pick the chest's lock" from locked to open needing lockwork.
  }
  Thing slab "a grey slab" at cell { State sealed "A grey slab, its lid shut.". State open "The slab lies open.". }
  Thing stone "a standing stone" at cell { State standing "A standing stone, letters cut across it.". }
  Action read_stone(actor: group${takes}, site: place) "Read the letters on the stone" {
    Requires at(actor, site) and state(stone, standing) and capable(actor, lore) and not read()${more}.
    Time 1.
    On success { Assert read(). } Result "The letters say who lies here.".
  }
  Action feel_slab "Feel along the slab for the catch" at cell {
    Requires state(slab, sealed) and capable(actor, lockwork) and not felt().
    Time 2.
    Resolve check(actor, lockwork, dc_formidable).
    On success { Retract state(slab, sealed). Assert state(slab, open). Assert felt(). } On failure { Assert felt(). }
    Result "Your fingers find the catch, and it turns.". Otherwise "The catch will not turn.".
  }
  Goal false.`;
// Aud, who plays, and Edric beside her, who has learned the spells named; left: the slots he has left, where some are
// spent.
const start = async (kyr: string, { spells = [], calling = 'cleric', left }:
  { spells?: string[]; calling?: string; left?: [number, number] } = {}) => {
  const party = [{ name: 'Aud', raceId: 'human', classId: 'warrior' },
    { name: 'Edric', raceId: 'human', classId: calling, level: 3 }] as never;
  const t = await Tiny.start(kyr, { horizon: ['elements', 'probing'], party });
  const lease = (t.campaign as unknown as { creatures: CreatureStore }).creatures.acquire(['t__party_2']);
  try {
    const { state } = lease.creatures[0]!;
    state.learnedAbilities.push(...spells);
    if (left) { state.slots = left; state.ready = state.ready?.map((ids, i) => ids.slice(0, left[i])); }
    lease.commit(lease.creatures);
  } finally { lease.release(); }
  // A while waited, and the world has read what the company can cast.
  await t.perform('wait');
  return t;
};
const all = (t: Tiny): Row[] => Doable.flat(Doable.of(t.glance, t.screen));
const rows = (t: Tiny, words: RegExp): Row[] => all(t).filter(r => words.test(r.label) && !r.opens);
const row = (t: Tiny, words: RegExp): Row => rows(t, words)[0]!;
const casts = (t: Tiny) => (t.campaign.history.at(-1)?.combat ?? []).flatMap(e => e.type === 'action' ? [e.command.ability] : []);
const slots = (t: Tiny) => t.campaign.creatureStore.peek('t__party_2').state.slots;
const told = (t: Tiny) => (t.leaf.exchange?.lines ?? []).map(l => l.text).join(' ');

describe('a spell for what an act asks', () => {
  it('lends the skill: the act by its own title, who casts what and what it spends beside it, one press for both', async () => {
    const t = await start(vault(), { spells: ['comprehend_languages'] }), had = slots(t)!;
    const read = row(t, /^Read the letters/);
    expect(read).toMatchObject({ label: 'Read the letters on the stone', note: 'Edric casts Comprehend Languages · 1st-level slot' });
    expect(read.shut).toBeUndefined();
    await t.perform(read.does!);
    // The cast and the act, in one command's record: the slot spent, the skill lent for as long as the spell says.
    expect(t.campaign.history.at(-1)).toMatchObject({ action: read.does, result: 'success' });
    expect(casts(t)).toEqual(['comprehend_languages']);
    expect(told(t)).toContain('Edric casts Comprehend Languages. The letters say who lies here.');
    expect(t.world.related('t__read')).toHaveLength(1);
    expect(slots(t)![0]).toBe(had[0]! - 1);
    expect(t.world.test({ kind: 'call', name: 'capable', args: ['party', 'lore'] })).toBe(true);
  });
  // Read for an hour by the light of an hour's spell, the boards had been followed by both ends of it on one page (six
  // second outings, 27 December: OR-12527).
  it('says nothing of a spell\'s coming and going where the act it was cast for outlasts it', async () => {
    const t = await start(vault().replace('    Time 1.\n    On success { Assert read(). }',
      '    Time 60 minutes.\n    On success { Assert read(). }'), { spells: ['comprehend_languages'] });
    await t.perform(row(t, /^Read the letters/).does!);
    expect((t.campaign.history.at(-1)?.combat ?? []).map(e => e.type)).toEqual(['action', 'status', 'expire']);
    expect(told(t)).toBe('Edric casts Comprehend Languages. The letters say who lies here.');
  });
  it('tries what the skill does: Knock at a lock an act asks lockwork for, sure where a hand would be tested', async () => {
    const t = await start(vault(), { spells: ['knock'] });
    const feel = row(t, /^Feel along the slab/);
    expect(feel).toMatchObject({ label: 'Feel along the slab for the catch', note: '20m · Edric casts Knock · 2nd-level slot' });
    await t.perform(feel.does!);
    expect(t.world.one('state', 't__slab')).toBe('t__open');
    expect(casts(t)).toEqual(['knock']);
    // Told as the cast and what stands open, never as a hand's work; and nobody is any better at a lock for it.
    expect(told(t)).toBe('Edric casts Knock. The slab lies open.');
    expect(t.world.test({ kind: 'call', name: 'capable', args: ['party', 'lockwork'] })).toBe(false);
  });
  it('and at a lock a thing declares, whose own row it takes, the spell offered at the thing no second time', async () => {
    const t = await start(vault(), { spells: ['knock'] });
    const pick = row(t, /^Pick the chest's lock/);
    expect(pick.note).toBe('Edric casts Knock · 2nd-level slot');
    expect(rows(t, /cast Knock at/)).toEqual([]);
    await t.perform(pick.does!);
    expect(t.world.one('state', 't__chest')).toBe('t__open');
    expect(told(t)).toBe('Edric casts Knock. The chest stands open, its hasp hanging.');
  });
  it('is not offered where the cast leaves the act impossible', async () => {
    // The act asks for a second spell besides, and the one slot goes to the first; with two, it is offered.
    const both = vault({ takes: ', reader: member', more: ' and memberOf(reader, actor) and canCast(reader, comprehend_languages)' });
    const one = await start(both, { spells: ['comprehend_languages'], left: [1, 0] });
    expect(row(one, /^Read the letters/)?.does).toBeUndefined();
    const two = await start(both, { spells: ['comprehend_languages'], left: [2, 0] });
    expect(row(two, /^Read the letters/).does).toMatch(/^t__read_stone/);
    // Nor for a skill the company has renounced, which no spell gives it.
    const sworn = await start(vault().replace('Goal false.', 'Initially Assert renounced(party, lore). Goal false.'),
      { spells: ['comprehend_languages'] });
    expect(rows(sworn, /^Read the letters/).filter(r => r.does)).toEqual([]);
  });
  it('is said to be known and not ready, where it is, in the words of what is shut', async () => {
    const t = await start(vault(), { spells: ['knock', 'comprehend_languages'], left: [0, 0] });
    expect(row(t, /^Feel along the slab/).does).toBeUndefined();
    expect(row(t, /^Feel along the slab/).shut).toContain('Edric knows a spell for this; it is not ready.');
    expect(row(t, /^Read the letters/).shut).toContain('Edric knows a spell for this; it is not ready.');
    const none = await start(vault());
    expect(row(none, /^Feel along the slab/).shut).not.toContain('spell');
  });
  it('stands where the shut row stood, one of the four and never a fifth, marked by what the act does', async () => {
    const shut = await start(vault()), live = await start(vault(), { spells: ['knock'] });
    const thief = await start(vault(), { calling: 'thief' });
    const under = (t: Tiny) => Doable.of(t.glance, t.screen)
      .find(r => /^Look at an iron-bound chest/.test(r.label))!.opens!.map(r => r.label);
    // Live, it is what its thing is looked at for, and stands first there.
    expect(under(live)).toEqual(["Pick the chest's lock", ...under(shut).filter(l => !l.startsWith('Pick'))]);
    expect(under(shut)).toHaveLength(3);
    const four = (t: Tiny) => {
      const frame = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
      return PlaceQuestion.of({ ...frame, menu: MenuTree.kept(frame) })!.rows;
    };
    for (const t of [shut, live, thief]) { expect(four(t).length).toBeLessThanOrEqual(4); }
    const felt = four(live).find(r => /^Feel along the slab/.test(r.label))!;
    expect(felt.note).toBe('20m · Edric casts Knock · 2nd-level slot');
    // And in the page's own words for the four.
    const frame = MenuTree.framed({ screen: live.screen, leaf: live.leaf } as unknown as Frame);
    const led = FourWords.offered({ glance: live.glance, screen: live.screen, menu: MenuTree.kept(frame) as never })!;
    expect(led.find(a => a.command === felt.command)).toMatchObject({ label: 'Feel along the slab for the catch',
      note: 'Edric casts Knock · 2nd-level slot' });
    // The same Atlas marks as where a hand does it.
    const marks = (t: Tiny) => row(t, /^Feel along the slab/).witnesses.map(w => w.aspects);
    expect(marks(live)).toEqual(marks(thief));
  });
});
